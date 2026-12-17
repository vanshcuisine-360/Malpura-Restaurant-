'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { validateAndPriceOrder, validateStaffRoleAssignment, buildMergedStaffClaims } = require('./order-validator');

initializeApp();

const MENU_PATH = path.resolve(__dirname, '../businesses/vansh-cuisine-360-v4/menu-data.json');
let cachedMenuItems = null;

function getMenuItems() {
  if (cachedMenuItems) return cachedMenuItems;
  const raw = JSON.parse(fs.readFileSync(MENU_PATH, 'utf8'));
  cachedMenuItems = (raw.items || []).map(entry => {
    if (Array.isArray(entry)) {
      const [id, category, name, price, priceType, sourcePage, verify] = entry;
      return { id, category, name, price, priceType, sourcePage, verify: Boolean(verify) };
    }
    return entry;
  });
  return cachedMenuItems;
}

/**
 * Trusted server-side order submission callable.
 * Supports unlimited cart size (up to 60 lines), looks up authoritative menu prices,
 * forces status="received" and paymentStatus="Pending", and prevents duplicate clientRequestId writes.
 */
exports.submitOrder = onCall({ region: 'us-central1', cors: true }, async request => {
  const db = getFirestore();
  const uid = request.auth ? request.auth.uid : null;
  const signInProvider = request.auth?.token?.firebase?.sign_in_provider || '';
  const isAnonymous = !request.auth || signInProvider === 'anonymous';

  let taxPercent = 0;
  try {
    const configSnap = await db.doc('settings/publicConfig').get();
    if (configSnap.exists) {
      taxPercent = Number(configSnap.data().taxPercent || 0);
    }
  } catch (_err) {
    taxPercent = 0;
  }

  let validated;
  try {
    validated = validateAndPriceOrder(request.data, getMenuItems(), {
      uid,
      isAnonymous,
      taxPercent
    });
  } catch (err) {
    throw new HttpsError('invalid-argument', err instanceof Error ? err.message : 'Invalid order request.');
  }

  // Basic per-minute rate limiting on authenticated or anonymous UID
  if (uid) {
    const rateRef = db.doc(`rateLimits/${uid}`);
    const allowed = await db.runTransaction(async tx => {
      const snap = await tx.get(rateRef);
      const now = Date.now();
      const prev = snap.exists ? snap.data() : { windowStart: now, count: 0 };
      const resetWindow = now - Number(prev.windowStart || 0) > 60_000;
      const count = resetWindow ? 1 : Number(prev.count || 0) + 1;
      if (count > 8) return false;
      tx.set(rateRef, { windowStart: resetWindow ? now : prev.windowStart, count, updatedAt: FieldValue.serverTimestamp() });
      return true;
    });
    if (!allowed) {
      throw new HttpsError('resource-exhausted', 'Too many order requests. Please wait a minute before trying again.');
    }
  }

  const orderRef = db.doc(`orderRequests/${validated.id}`);
  const existing = await orderRef.get();
  if (existing.exists) {
    throw new HttpsError('already-exists', `Order ID ${validated.id} already exists.`);
  }

  await orderRef.set({
    ...validated,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp()
  });

  return {
    ok: true,
    id: validated.id,
    subtotal: validated.subtotal,
    taxAmount: validated.taxAmount,
    grandTotal: validated.grandTotal,
    mrpUnits: validated.mrpUnits,
    isGuest: validated.isGuest
  };
});

/**
 * Owner-only Cloud Function to assign Firebase Auth Custom Claims (RBAC roles) cleanly from the Owner Portal.
 */
exports.setStaffRole = onCall({ region: 'us-central1', cors: true }, async request => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }
  let parsed;
  try {
    parsed = validateStaffRoleAssignment(
      request.auth.token,
      request.data?.email,
      request.data?.role,
      request.auth.token?.email || ''
    );
  } catch (err) {
    throw new HttpsError('permission-denied', err instanceof Error ? err.message : 'Permission denied.');
  }

  const auth = getAuth();
  let userRecord;
  try {
    userRecord = await auth.getUserByEmail(parsed.email);
  } catch (_err) {
    throw new HttpsError('not-found', `No Firebase user account exists yet for ${parsed.email}. Ask them to sign in once first.`);
  }

  if (userRecord.disabled) {
    throw new HttpsError('failed-precondition', `Account ${parsed.email} is disabled in Firebase Authentication.`);
  }
  if (parsed.role !== 'customer' && !userRecord.emailVerified) {
    throw new HttpsError('failed-precondition', `Account ${parsed.email} must verify their email or sign in with Google before receiving role "${parsed.role}".`);
  }

  const claims = buildMergedStaffClaims(userRecord.customClaims, parsed.role);
  await auth.setCustomUserClaims(userRecord.uid, claims);
  const verifiedRecord = await auth.getUser(userRecord.uid);

  return {
    ok: true,
    uid: verifiedRecord.uid,
    email: parsed.email,
    role: parsed.role,
    claims: verifiedRecord.customClaims || {}
  };
});

