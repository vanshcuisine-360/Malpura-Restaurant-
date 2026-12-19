'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { onCall, onRequest, HttpsError } = require('firebase-functions/v2/https');
const { validateAndPriceOrder, validateStaffRoleAssignment, buildMergedStaffClaims } = require('./order-validator');
const {
  buildInvoicePdfBuffer,
  generateInvoiceAccessToken,
  hashInvoiceAccessToken,
  verifyInvoiceAccessToken
} = require('./pdf-invoice');
const {
  formatWhatsAppE164,
  getWhatsAppConfigStatus,
  buildManualCustomerWhatsAppUrl,
  verifyMetaWebhookSignature,
  parseWebhookStatusEvents,
  parseWebhookCoexistenceEvents,
  sendCustomerInvoiceViaWhatsApp
} = require('./whatsapp-service');
const {
  getCoexistenceUrls,
  getCoexistenceConfigStatus,
  isAllowedReturnOrigin,
  buildEmbeddedSignupAuthUrl,
  generateOAuthStateToken,
  exchangeOAuthCodeForToken,
  inspectTokenAndConnectCoexistence,
  renderOAuthCallbackHtml
} = require('./whatsapp-coexistence');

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
  let menuOverrides = [];
  let dailyOffers = [];
  try {
    const [configSnap, catalogSnap, offersSnap] = await Promise.all([
      db.doc('settings/publicConfig').get(),
      db.collection('menuCatalog').get(),
      db.collection('dailyOffers').where('active', '==', true).get()
    ]);
    if (configSnap.exists) {
      taxPercent = Number(configSnap.data().taxPercent || 0);
    }
    menuOverrides = catalogSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    dailyOffers = offersSnap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (_err) {
    taxPercent = 0;
  }

  let validated;
  try {
    validated = validateAndPriceOrder(request.data, getMenuItems(), {
      uid,
      isAnonymous,
      taxPercent,
      menuOverrides,
      dailyOffers,
      nowMs: Date.now()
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

function buildDownloadUrl(invoiceId, rawToken) {
  const projectId = process.env.GCLOUD_PROJECT || 'vansh-cuisine-360';
  const baseUrl = String(process.env.INVOICE_PUBLIC_BASE_URL || `https://us-central1-${projectId}.cloudfunctions.net`).replace(/\/$/, '');
  return `${baseUrl}/downloadInvoicePdf?invoiceId=${encodeURIComponent(invoiceId)}&token=${encodeURIComponent(rawToken)}`;
}

/**
 * Generates an authoritative PDF invoice once an order/bill is finalized, stores it in /invoices/{invoiceId},
 * enforces idempotency against duplicate sends, and dispatches via Meta WhatsApp Business Cloud API
 * (or honestly returns fallback_manual when Meta credentials are not configured).
 */
exports.generateAndSendInvoice = onCall({ region: 'us-central1', cors: true }, async request => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Staff authentication required.');
  }
  const role = String(request.auth.token?.role || '').trim().toLowerCase();
  const isAnonymous = request.auth.token?.firebase?.sign_in_provider === 'anonymous';
  if (isAnonymous || !['owner', 'manager', 'waiter', 'delivery'].includes(role)) {
    throw new HttpsError('permission-denied', 'Only verified staff roles (owner, manager, waiter, delivery) can generate invoices.');
  }

  const rawOrderId = String(request.data?.orderId || '').trim();
  if (!/^[a-zA-Z0-9_-]{3,40}$/.test(rawOrderId)) {
    throw new HttpsError('invalid-argument', 'Valid orderId is required.');
  }
  const forceRetry = Boolean(request.data?.forceRetry);

  const db = getFirestore();
  const billId = `BILL-${rawOrderId}`;
  const invoiceId = `INV-${rawOrderId}`;

  const [billSnap, orderSnap, configSnap, existingInvSnap, coexSecretSnap] = await Promise.all([
    db.doc(`bills/${billId}`).get(),
    db.doc(`orderRequests/${rawOrderId}`).get(),
    db.doc('settings/publicConfig').get(),
    db.doc(`invoices/${invoiceId}`).get(),
    db.doc('privateSecrets/whatsappCoexistence').get().catch(() => ({ exists: false }))
  ]);
  const coexistenceSecrets = coexSecretSnap && coexSecretSnap.exists ? coexSecretSnap.data() : null;

  const sourceBill = billSnap.exists ? billSnap.data() : null;
  const sourceOrder = orderSnap.exists ? orderSnap.data() : null;
  if (!sourceBill && !sourceOrder) {
    throw new HttpsError('not-found', `No order or finalized bill found for ${rawOrderId}.`);
  }
  if (role === 'delivery' && (sourceBill?.orderType || sourceOrder?.orderType) !== 'Home Delivery') {
    throw new HttpsError('permission-denied', 'Delivery role can only process Home Delivery invoices.');
  }

  if (existingInvSnap.exists && !forceRetry) {
    const existingInv = existingInvSnap.data();
    if (['sent', 'delivered', 'read'].includes(String(existingInv.whatsappStatus || '').toLowerCase())) {
      return {
        ok: true,
        duplicatePrevented: true,
        deliveryStatus: existingInv.whatsappStatus,
        invoiceId,
        invoiceNumber: existingInv.invoiceNumber,
        invoiceUrl: existingInv.invoiceUrl || '',
        whatsappMessageId: existingInv.whatsappMessageId || '',
        manualWaUrl: buildManualCustomerWhatsAppUrl(existingInv)
      };
    }
  }

  const base = sourceBill || sourceOrder;
  const cfg = configSnap.exists ? configSnap.data() : {};
  const signingSecret = String(process.env.INVOICE_SIGNING_SECRET || '').trim();
  const rawToken = generateInvoiceAccessToken();
  const tokenHash = hashInvoiceAccessToken(rawToken, signingSecret);
  const invoiceUrl = buildDownloadUrl(invoiceId, rawToken);

  const recipientPhone = base.whatsappPhone || base.whatsappRecipient || base.phone || sourceOrder?.whatsappPhone || sourceOrder?.phone || '';
  const whatsappRecipient = formatWhatsAppE164(recipientPhone) || String(recipientPhone || '').trim();
  const whatsappOptIn = base.whatsappOptIn !== false && sourceOrder?.whatsappOptIn !== false;

  const subtotal = Number(base.subtotal || 0);
  const discount = Math.min(subtotal, Math.max(0, Number(base.discount || 0)));
  const taxPercent = Number(base.taxPercent !== undefined ? base.taxPercent : cfg.taxPercent || 0);
  const taxable = Math.max(0, subtotal - discount);
  const taxAmount = Number(
    base.taxAmount !== undefined ? base.taxAmount : taxPercent > 0 ? Math.round((taxable * taxPercent) / 100) : 0
  );
  const grandTotal = Number(base.grandTotal !== undefined ? base.grandTotal : taxable + taxAmount);

  const invoicePayload = {
    id: invoiceId,
    invoiceId,
    invoiceNumber: invoiceId,
    billNumber: base.billNumber || billId,
    orderId: rawOrderId,
    customerUid: base.customerUid || sourceOrder?.customerUid || null,
    isGuest: base.isGuest !== undefined ? Boolean(base.isGuest) : Boolean(sourceOrder?.isGuest ?? true),
    orderType: base.orderType || 'Dine-in / Table Service',
    tableNumber: base.tableNumber || null,
    tableLabel: base.tableLabel || base.orderType || 'Dine-in',
    guest: base.guest || 'Guest',
    phone: base.phone || sourceOrder?.phone || '',
    whatsappRecipient,
    whatsappOptIn,
    address: base.address || sourceOrder?.address || '',
    gstNumber: String(cfg.gstNumber || base.gstNumber || '').trim().slice(0, 20),
    items: Array.isArray(base.items) ? base.items : [],
    units: Number(base.units || 1),
    subtotal,
    discount,
    taxPercent,
    taxAmount,
    grandTotal,
    mrpUnits: Number(base.mrpUnits || 0),
    paymentStatus: base.paymentStatus || 'Pending',
    paymentMethod: base.paymentMethod || 'Pending',
    invoiceStatus: 'generated',
    invoiceUrl,
    accessTokenHash: tokenHash,
    completedAt: base.completedAt || Date.now(),
    createdAt: existingInvSnap.exists ? existingInvSnap.data().createdAt : FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp()
  };

  const pdfBuffer = buildInvoicePdfBuffer(invoicePayload);
  let deliveryResult;
  try {
    deliveryResult = await sendCustomerInvoiceViaWhatsApp({
      invoice: invoicePayload,
      pdfBuffer,
      env: process.env,
      coexistenceSecrets
    });
  } catch (err) {
    deliveryResult = {
      status: 'failed',
      recipientE164: whatsappRecipient,
      messageId: '',
      mediaId: '',
      error: err instanceof Error ? err.message : 'WhatsApp delivery error',
      manualWaUrl: buildManualCustomerWhatsAppUrl(invoicePayload)
    };
  }

  const nowMs = Date.now();
  const finalInvoiceDoc = {
    ...invoicePayload,
    whatsappStatus: deliveryResult.status,
    whatsappMessageId: deliveryResult.messageId || '',
    whatsappMediaId: deliveryResult.mediaId || '',
    whatsappError: deliveryResult.error || '',
    whatsappSentAt: deliveryResult.sentAt || null,
    whatsappUpdatedAt: nowMs
  };

  await db.doc(`invoices/${invoiceId}`).set(finalInvoiceDoc, { merge: true });

  const mirrorFields = {
    invoiceId,
    invoiceNumber: invoiceId,
    invoiceStatus: 'generated',
    invoiceUrl,
    whatsappRecipient,
    whatsappOptIn,
    whatsappStatus: deliveryResult.status,
    whatsappMessageId: deliveryResult.messageId || '',
    whatsappError: deliveryResult.error || '',
    whatsappSentAt: deliveryResult.sentAt || null,
    whatsappUpdatedAt: nowMs,
    gstNumber: invoicePayload.gstNumber,
    updatedAt: FieldValue.serverTimestamp()
  };

  await Promise.all([
    billSnap.exists ? db.doc(`bills/${billId}`).set(mirrorFields, { merge: true }) : Promise.resolve(),
    orderSnap.exists ? db.doc(`orderRequests/${rawOrderId}`).set(mirrorFields, { merge: true }) : Promise.resolve(),
    db.collection('whatsappLogs').add({
      invoiceId,
      orderId: rawOrderId,
      billNumber: invoicePayload.billNumber,
      recipient: whatsappRecipient,
      status: deliveryResult.status,
      messageId: deliveryResult.messageId || '',
      error: deliveryResult.error || '',
      triggeredByUid: request.auth.uid,
      triggeredByRole: role,
      createdAt: FieldValue.serverTimestamp()
    })
  ]);

  const { accessTokenHash: _strippedHash, ...publicInvoice } = finalInvoiceDoc;
  return {
    ok: true,
    duplicatePrevented: false,
    invoice: publicInvoice,
    deliveryStatus: deliveryResult.status,
    missingConfig: deliveryResult.missing || [],
    error: deliveryResult.error || '',
    manualWaUrl: deliveryResult.manualWaUrl
  };
});

/**
 * Serves the real PDF invoice binary when presented with a valid cryptographic invoice token
 * or verified Firebase staff / matching customer Bearer token.
 */
exports.downloadInvoicePdf = onRequest({ region: 'us-central1', cors: true }, async (req, res) => {
  if (req.method !== 'GET') {
    res.status(405).send('Method Not Allowed');
    return;
  }
  const invoiceId = String(req.query.invoiceId || '').trim();
  const rawToken = String(req.query.token || '').trim();
  if (!/^[a-zA-Z0-9_-]{4,60}$/.test(invoiceId)) {
    res.status(400).send('Invalid invoiceId.');
    return;
  }

  const db = getFirestore();
  const snap = await db.doc(`invoices/${invoiceId}`).get();
  if (!snap.exists) {
    res.status(404).send('Invoice not found.');
    return;
  }
  const invoice = snap.data();
  const signingSecret = String(process.env.INVOICE_SIGNING_SECRET || '').trim();

  let authorized = false;
  if (rawToken && invoice.accessTokenHash && verifyInvoiceAccessToken(rawToken, invoice.accessTokenHash, signingSecret)) {
    authorized = true;
  } else {
    const authHeader = String(req.headers.authorization || '');
    if (authHeader.startsWith('Bearer ')) {
      try {
        const decoded = await getAuth().verifyIdToken(authHeader.slice(7).trim());
        const role = String(decoded.role || '').toLowerCase();
        const isAnon = decoded.firebase?.sign_in_provider === 'anonymous';
        if (!isAnon && ['owner', 'manager', 'waiter', 'delivery'].includes(role)) {
          authorized = true;
        } else if (!isAnon && invoice.customerUid && invoice.customerUid === decoded.uid && invoice.isGuest === false) {
          authorized = true;
        }
      } catch (_err) {
        authorized = false;
      }
    }
  }

  if (!authorized) {
    res.status(403).send('Unauthorized invoice access.');
    return;
  }

  const pdfBuffer = buildInvoicePdfBuffer(invoice);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Disposition', `inline; filename="VanshCuisine360-${invoiceId}.pdf"`);
  res.status(200).send(pdfBuffer);
});

/**
 * Meta WhatsApp Business Cloud API Webhook endpoint:
 * - GET: hub challenge verification using WHATSAPP_VERIFY_TOKEN
 * - POST: HMAC-SHA256 verified delivery receipts (sent -> delivered -> read / failed)
 */
exports.whatsappWebhook = onRequest({ region: 'us-central1' }, async (req, res) => {
  if (req.method === 'GET') {
    const mode = String(req.query['hub.mode'] || '');
    const token = String(req.query['hub.verify_token'] || '');
    const challenge = String(req.query['hub.challenge'] || '');
    const expected = String(process.env.WHATSAPP_VERIFY_TOKEN || '').trim();
    if (!expected || mode !== 'subscribe') {
      res.status(403).send('Forbidden');
      return;
    }
    const a = Buffer.from(token, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length > 0 && a.length === b.length && crypto.timingSafeEqual(a, b)) {
      res.status(200).send(challenge);
      return;
    }
    res.status(403).send('Forbidden');
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).send('Method Not Allowed');
    return;
  }

  const appSecret = String(process.env.META_APP_SECRET || process.env.WHATSAPP_APP_SECRET || '').trim();
  const sigHeader = String(req.headers['x-hub-signature-256'] || '');
  const rawBody = req.rawBody || JSON.stringify(req.body || {});
  const sigCheck = verifyMetaWebhookSignature(rawBody, sigHeader, appSecret);
  if (!sigCheck.ok) {
    res.status(403).send(`Webhook signature verification failed: ${sigCheck.reason}`);
    return;
  }

  const db = getFirestore();
  const events = parseWebhookStatusEvents(req.body || {});
  if (events.length > 0) {
    for (const ev of events) {
      const invSnap = await db.collection('invoices').where('whatsappMessageId', '==', ev.messageId).limit(1).get();
      if (!invSnap.empty) {
        const invDoc = invSnap.docs[0];
        const invData = invDoc.data();
        const updates = {
          whatsappStatus: ev.status,
          whatsappUpdatedAt: ev.timestampMs,
          updatedAt: FieldValue.serverTimestamp()
        };
        if (ev.status === 'delivered') updates.whatsappDeliveredAt = ev.timestampMs;
        if (ev.status === 'failed' && ev.errorMessage) {
          updates.whatsappError = `${ev.errorCode ? `[${ev.errorCode}] ` : ''}${ev.errorMessage}`;
        }

        await Promise.all([
          invDoc.ref.set(updates, { merge: true }),
          invData.billNumber ? db.doc(`bills/${invData.billNumber}`).set(updates, { merge: true }).catch(() => {}) : Promise.resolve(),
          invData.orderId ? db.doc(`orderRequests/${invData.orderId}`).set(updates, { merge: true }).catch(() => {}) : Promise.resolve(),
          db.collection('whatsappLogs').add({
            invoiceId: invDoc.id,
            orderId: invData.orderId || '',
            billNumber: invData.billNumber || '',
            recipient: ev.recipientId || invData.whatsappRecipient || '',
            status: ev.status,
            messageId: ev.messageId,
            error: updates.whatsappError || '',
            source: 'meta-webhook',
            createdAt: FieldValue.serverTimestamp()
          })
        ]);
      }
    }
  }

  // Coexistence events: incoming customer messages, WhatsApp Business mobile app echoes, history sync & account updates
  const coexEvents = parseWebhookCoexistenceEvents(req.body || {});
  const allMsgs = [
    ...coexEvents.messages,
    ...coexEvents.echoes,
    ...coexEvents.historyMessages.slice(0, 40)
  ];
  if (allMsgs.length > 0) {
    await Promise.all(
      allMsgs.map(msg => {
        const safeId = String(msg.messageId).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
        return db.doc(`whatsappMessages/${safeId}`).set(
          {
            id: safeId,
            ...msg,
            updatedAt: FieldValue.serverTimestamp()
          },
          { merge: true }
        );
      })
    );
  }

  const coexUpdates = {};
  if (allMsgs.length > 0 || coexEvents.appStateSyncCount > 0 || coexEvents.accountUpdates.length > 0) {
    coexUpdates.lastWebhookAt = Date.now();
    coexUpdates.updatedAt = FieldValue.serverTimestamp();
  }
  if (coexEvents.messages.length > 0) {
    coexUpdates.incomingMessagesCount = FieldValue.increment(coexEvents.messages.length);
  }
  if (coexEvents.echoes.length > 0) {
    coexUpdates.echoesCount = FieldValue.increment(coexEvents.echoes.length);
  }
  if (coexEvents.historyMessages.length > 0) {
    coexUpdates.historySyncStatus = 'synced';
    coexUpdates.lastHistorySyncAt = Date.now();
  }
  if (coexEvents.appStateSyncCount > 0) {
    coexUpdates.lastAppStateSyncAt = Date.now();
  }
  if (coexEvents.accountUpdates.length > 0) {
    const latestUpdate = coexEvents.accountUpdates[coexEvents.accountUpdates.length - 1];
    coexUpdates.lastAccountEvent = latestUpdate.event;
    if (/DISCONNECT|DISABLE|OFFBOARD|REVOKE/i.test(latestUpdate.event)) {
      coexUpdates.connected = false;
      coexUpdates.coexistenceStatus = 'disconnected_by_meta';
    }
  }
  if (Object.keys(coexUpdates).length > 0) {
    await db.doc('settings/whatsappCoexistence').set(coexUpdates, { merge: true }).catch(() => {});
  }

  res.status(200).json({
    ok: true,
    processedStatuses: events.length,
    processedMessages: coexEvents.messages.length,
    processedEchoes: coexEvents.echoes.length,
    processedHistory: coexEvents.historyMessages.length
  });
});

/**
 * Safe status check telling Owner Dashboard whether Meta WhatsApp Cloud API & Coexistence
 * are configured/connected (exposes ONLY booleans, public IDs & missing var names, never secrets).
 */
exports.getWhatsAppIntegrationStatus = onCall({ region: 'us-central1', cors: true }, async request => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Staff authentication required.');
  }
  const role = String(request.auth.token?.role || '').trim().toLowerCase();
  const isAnonymous = request.auth.token?.firebase?.sign_in_provider === 'anonymous';
  if (isAnonymous || !['owner', 'manager'].includes(role)) {
    throw new HttpsError('permission-denied', 'Only Owner or Manager can inspect WhatsApp API readiness.');
  }

  const db = getFirestore();
  const [secretSnap, publicCoexSnap] = await Promise.all([
    db.doc('privateSecrets/whatsappCoexistence').get().catch(() => ({ exists: false })),
    db.doc('settings/whatsappCoexistence').get().catch(() => ({ exists: false }))
  ]);
  const coexSecret = secretSnap && secretSnap.exists ? secretSnap.data() : null;
  const coexPublic = publicCoexSnap && publicCoexSnap.exists ? publicCoexSnap.data() : null;

  const cloudStatus = getWhatsAppConfigStatus(process.env, coexSecret);
  const coexistence = getCoexistenceConfigStatus(process.env, coexPublic);

  return {
    ...cloudStatus,
    coexistence
  };
});

async function persistCoexistenceConnection({
  db,
  connectionInfo,
  tokenResult,
  metaAppId,
  actorUid,
  actorEmail
}) {
  const nowMs = Date.now();
  await db.doc('privateSecrets/whatsappCoexistence').set(
    {
      accessToken: tokenResult.accessToken,
      tokenType: tokenResult.tokenType || 'bearer',
      wabaId: connectionInfo.wabaId,
      phoneNumberId: connectionInfo.phoneNumberId,
      displayPhoneNumber: connectionInfo.displayPhoneNumber,
      metaAppId,
      updatedAt: FieldValue.serverTimestamp(),
      connectedAtMs: nowMs
    },
    { merge: true }
  );

  const publicDoc = {
    connected: true,
    coexistenceStatus: connectionInfo.coexistenceStatus,
    metaAppId,
    wabaId: connectionInfo.wabaId,
    phoneNumberId: connectionInfo.phoneNumberId,
    displayPhoneNumber: connectionInfo.displayPhoneNumber,
    verifiedName: connectionInfo.verifiedName,
    businessAccountName: connectionInfo.businessAccountName,
    isOnBizApp: Boolean(connectionInfo.isOnBizApp),
    expectedNumberMatch: Boolean(connectionInfo.expectedNumberMatch),
    webhookSubscribed: Boolean(connectionInfo.webhookSubscribed),
    webhookSubscribeError: connectionInfo.webhookSubscribeError || '',
    scopesGranted: connectionInfo.scopesGranted || [],
    historySyncStatus: connectionInfo.isOnBizApp ? 'awaiting_sync' : 'not_applicable',
    connectedByUid: actorUid || '',
    connectedByEmail: actorEmail || '',
    connectedAt: nowMs,
    updatedAt: nowMs
  };

  await Promise.all([
    db.doc('settings/whatsappCoexistence').set(publicDoc, { merge: true }),
    db.collection('whatsappLogs').add({
      id: `WCOEX-${nowMs}`,
      invoiceId: 'COEXISTENCE-SETUP',
      orderId: 'META-OAUTH',
      recipientE164: formatWhatsAppE164(connectionInfo.displayPhoneNumber) || connectionInfo.displayPhoneNumber,
      channel: 'coexistence_oauth',
      status: connectionInfo.isOnBizApp ? 'sent' : 'pending',
      messageId: connectionInfo.wabaId,
      error: connectionInfo.webhookSubscribeError || '',
      triggeredByUid: actorUid || '',
      createdAt: FieldValue.serverTimestamp()
    })
  ]);

  return publicDoc;
}

/**
 * Owner-only callable to generate a single-use CSRF-protected Meta Embedded Signup OAuth URL
 * configured specifically for WhatsApp Business App Coexistence (`whatsapp_business_app_onboarding`).
 */
exports.startWhatsAppEmbeddedSignup = onCall({ region: 'us-central1', cors: true }, async request => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Owner authentication required.');
  }
  const role = String(request.auth.token?.role || '').trim().toLowerCase();
  const isAnonymous = request.auth.token?.firebase?.sign_in_provider === 'anonymous';
  if (isAnonymous || role !== 'owner') {
    throw new HttpsError('permission-denied', 'Only verified Owner accounts can connect Meta WhatsApp Business.');
  }

  const coexStatus = getCoexistenceConfigStatus(process.env, null);
  if (!coexStatus.embeddedSignupReady) {
    return {
      ok: false,
      ready: false,
      missingMetaSetup: coexStatus.missingMetaSetup,
      oauthCallbackUrl: coexStatus.oauthCallbackUrl,
      webhookUrl: coexStatus.webhookUrl,
      requiredPermissions: coexStatus.requiredPermissions,
      requiredWebhookFields: coexStatus.requiredWebhookFields,
      message: `Meta App configuration is incomplete on Cloud Functions (${coexStatus.missingMetaSetup.join(', ')}).`
    };
  }

  const returnOrigin = isAllowedReturnOrigin(request.data?.returnOrigin, process.env);
  if (!returnOrigin) {
    throw new HttpsError('invalid-argument', 'Untrusted application origin for OAuth callback.');
  }

  const state = generateOAuthStateToken();
  const urls = getCoexistenceUrls(process.env);
  const authUrl = buildEmbeddedSignupAuthUrl({
    appId: process.env.META_APP_ID,
    configId: process.env.META_EMBEDDED_SIGNUP_CONFIG_ID,
    redirectUri: urls.oauthCallbackUrl,
    state
  });

  const db = getFirestore();
  await db.doc(`privateSecrets/waOAuthState_${state}`).set({
    state,
    ownerUid: request.auth.uid,
    ownerEmail: String(request.auth.token?.email || ''),
    returnOrigin,
    redirectUri: urls.oauthCallbackUrl,
    expiresAt: Date.now() + 10 * 60 * 1000,
    createdAt: FieldValue.serverTimestamp()
  });

  return {
    ok: true,
    ready: true,
    authUrl,
    oauthCallbackUrl: urls.oauthCallbackUrl,
    webhookUrl: urls.webhookUrl
  };
});

/**
 * Meta Embedded Signup OAuth Redirect URI callback endpoint.
 * Validates single-use CSRF state, exchanges authorization code for Business Access Token server-side,
 * inspects WABA + phone number Coexistence flag (`is_on_biz_app`), subscribes webhooks, and saves token privately.
 */
exports.whatsappOAuthCallback = onRequest({ region: 'us-central1' }, async (req, res) => {
  if (req.method !== 'GET') {
    res.status(405).send('Method Not Allowed');
    return;
  }

  const state = String(req.query.state || '').trim();
  const code = String(req.query.code || '').trim();
  const oauthError = String(req.query.error_description || req.query.error_message || req.query.error || '').trim();

  if (!/^[a-f0-9]{32,128}$/i.test(state)) {
    res.status(400).setHeader('Content-Type', 'text/html; charset=utf-8').send(
      renderOAuthCallbackHtml({
        ok: false,
        returnOrigin: '',
        status: 'invalid_state',
        message: 'Invalid or missing OAuth state parameter.'
      })
    );
    return;
  }

  const db = getFirestore();
  const stateRef = db.doc(`privateSecrets/waOAuthState_${state}`);
  const stateSnap = await stateRef.get();
  if (!stateSnap.exists) {
    res.status(403).setHeader('Content-Type', 'text/html; charset=utf-8').send(
      renderOAuthCallbackHtml({
        ok: false,
        returnOrigin: '',
        status: 'state_consumed',
        message: 'OAuth session expired or already used. Close this popup and click Connect WhatsApp Business again.'
      })
    );
    return;
  }

  const stateData = stateSnap.data();
  await stateRef.delete().catch(() => {});

  const returnOrigin = isAllowedReturnOrigin(stateData.returnOrigin, process.env) || '';
  if (Number(stateData.expiresAt || 0) < Date.now()) {
    res.status(403).setHeader('Content-Type', 'text/html; charset=utf-8').send(
      renderOAuthCallbackHtml({
        ok: false,
        returnOrigin,
        status: 'state_expired',
        message: 'OAuth session timed out (10 minute limit). Please start Embedded Signup again.'
      })
    );
    return;
  }

  if (oauthError || !code) {
    res.status(400).setHeader('Content-Type', 'text/html; charset=utf-8').send(
      renderOAuthCallbackHtml({
        ok: false,
        returnOrigin,
        status: 'oauth_cancelled',
        message: oauthError || 'Meta authorization was cancelled before completion. Your WhatsApp Business account was unchanged.'
      })
    );
    return;
  }

  const appId = String(process.env.META_APP_ID || '').trim();
  const appSecret = String(process.env.META_APP_SECRET || process.env.WHATSAPP_APP_SECRET || '').trim();
  if (!appId || !appSecret) {
    res.status(500).setHeader('Content-Type', 'text/html; charset=utf-8').send(
      renderOAuthCallbackHtml({
        ok: false,
        returnOrigin,
        status: 'missing_server_secrets',
        message: 'Server Meta App credentials (META_APP_ID / META_APP_SECRET) are not configured.'
      })
    );
    return;
  }

  try {
    const tokenResult = await exchangeOAuthCodeForToken({
      code,
      appId,
      appSecret,
      redirectUri: stateData.redirectUri
    });

    const connectionInfo = await inspectTokenAndConnectCoexistence({
      accessToken: tokenResult.accessToken,
      appId,
      appSecret
    });

    await persistCoexistenceConnection({
      db,
      connectionInfo,
      tokenResult,
      metaAppId: appId,
      actorUid: stateData.ownerUid,
      actorEmail: stateData.ownerEmail
    });

    const successMsg = connectionInfo.isOnBizApp
      ? `Coexistence verified for ${connectionInfo.displayPhoneNumber || '+91 93685 76483'} (WABA ${connectionInfo.wabaId}). Automatic PDF invoices are now active.`
      : `Connected ${connectionInfo.displayPhoneNumber || connectionInfo.wabaId} via Cloud API (Meta did not flag is_on_biz_app; check Coexistence onboarding in Meta App).`;

    res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').send(
      renderOAuthCallbackHtml({
        ok: true,
        returnOrigin,
        status: connectionInfo.coexistenceStatus,
        message: successMsg,
        displayPhoneNumber: connectionInfo.displayPhoneNumber,
        wabaId: connectionInfo.wabaId,
        isOnBizApp: connectionInfo.isOnBizApp
      })
    );
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Meta token exchange failed.';
    await db.doc('settings/whatsappCoexistence').set(
      {
        coexistenceStatus: 'error',
        lastError: errMsg,
        updatedAt: Date.now()
      },
      { merge: true }
    ).catch(() => {});

    res.status(400).setHeader('Content-Type', 'text/html; charset=utf-8').send(
      renderOAuthCallbackHtml({
        ok: false,
        returnOrigin,
        status: 'exchange_failed',
        message: errMsg
      })
    );
  }
});

/**
 * Optional Owner-only callable for JS-SDK Embedded Signup sessions that receive an auth code
 * plus WA_EMBEDDED_SIGNUP waba_id/phone_number_id hints directly on the client.
 */
exports.completeWhatsAppEmbeddedSignup = onCall({ region: 'us-central1', cors: true }, async request => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Owner authentication required.');
  }
  const role = String(request.auth.token?.role || '').trim().toLowerCase();
  const isAnonymous = request.auth.token?.firebase?.sign_in_provider === 'anonymous';
  if (isAnonymous || role !== 'owner') {
    throw new HttpsError('permission-denied', 'Only verified Owner accounts can complete Meta Coexistence.');
  }

  const code = String(request.data?.code || '').trim();
  const hintWabaId = String(request.data?.wabaId || '').trim();
  const hintPhoneNumberId = String(request.data?.phoneNumberId || '').trim();
  if (!code) {
    throw new HttpsError('invalid-argument', 'Authorization code is required.');
  }

  const appId = String(process.env.META_APP_ID || '').trim();
  const appSecret = String(process.env.META_APP_SECRET || process.env.WHATSAPP_APP_SECRET || '').trim();
  if (!appId || !appSecret) {
    throw new HttpsError('failed-precondition', 'META_APP_ID and META_APP_SECRET / WHATSAPP_APP_SECRET must be configured on the server.');
  }

  const tokenResult = await exchangeOAuthCodeForToken({ code, appId, appSecret, redirectUri: '' });
  const connectionInfo = await inspectTokenAndConnectCoexistence({
    accessToken: tokenResult.accessToken,
    appId,
    appSecret,
    hintWabaId,
    hintPhoneNumberId
  });

  const db = getFirestore();
  const publicDoc = await persistCoexistenceConnection({
    db,
    connectionInfo,
    tokenResult,
    metaAppId: appId,
    actorUid: request.auth.uid,
    actorEmail: String(request.auth.token?.email || '')
  });

  return { ok: true, coexistence: publicDoc };
});

/**
 * Safely clears only this web app's stored API bridge credentials in Firestore.
 * NEVER disconnects, unlinks, or deletes the restaurant's mobile WhatsApp Business account.
 */
exports.clearWhatsAppCoexistenceBridge = onCall({ region: 'us-central1', cors: true }, async request => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Owner authentication required.');
  }
  const role = String(request.auth.token?.role || '').trim().toLowerCase();
  const isAnonymous = request.auth.token?.firebase?.sign_in_provider === 'anonymous';
  if (isAnonymous || role !== 'owner') {
    throw new HttpsError('permission-denied', 'Only verified Owner accounts can reset the app bridge.');
  }

  const db = getFirestore();
  await Promise.all([
    db.doc('privateSecrets/whatsappCoexistence').delete().catch(() => {}),
    db.doc('settings/whatsappCoexistence').set(
      {
        connected: false,
        coexistenceStatus: 'not_connected',
        updatedAt: Date.now()
      },
      { merge: true }
    )
  ]);

  return { ok: true };
});

