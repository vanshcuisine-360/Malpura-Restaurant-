#!/usr/bin/env node
/**
 * VANSH CUISINE 360 — Server-Side Firebase Admin SDK Custom Claims Provisioner
 *
 * Assigns and verifies Firebase Auth custom claims (`role`) for staff accounts
 * on Firebase project `vansh-cuisine-360`.
 * NEVER bundle this script or service-account credentials into frontend code.
 *
 * Prerequisites (Google Cloud Shell or local terminal):
 *   gcloud config set project vansh-cuisine-360
 *   # Authenticate via ADC (`gcloud auth application-default login`)
 *   # OR set `export GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json`
 *
 * Usage:
 *   node scripts/set-staff-claim.mjs --check vanshcuisine@gmail.com
 *   node scripts/set-staff-claim.mjs vanshcuisine@gmail.com owner
 *   node scripts/set-staff-claim.mjs manager@vanshcuisine360.com manager
 *   node scripts/set-staff-claim.mjs kitchen@vanshcuisine360.com kitchen
 *   node scripts/set-staff-claim.mjs waiter@vanshcuisine360.com waiter
 *   node scripts/set-staff-claim.mjs rider@vanshcuisine360.com delivery
 *   node scripts/set-staff-claim.mjs user@example.com customer
 *
 * Allowed roles: owner | manager | kitchen | waiter | delivery | customer
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const EXPECTED_PROJECT_ID = 'vansh-cuisine-360';
export const PRIMARY_OWNER_EMAIL = 'vanshcuisine@gmail.com';
export const STAFF_ROLES = new Set(['owner', 'manager', 'kitchen', 'waiter', 'delivery']);
export const ALLOWED_ROLES = new Set([...STAFF_ROLES, 'customer']);
const MAX_CUSTOM_CLAIMS_BYTES = 1000;

export function parseCliArgs(argv) {
  const args = Array.isArray(argv) ? argv.map((a) => String(a).trim()).filter(Boolean) : [];
  if (args.includes('--help') || args.includes('-h')) {
    return { help: true, checkOnly: false, email: '', role: '' };
  }
  const checkOnly = args.includes('--check');
  const positional = args.filter((a) => a !== '--check');
  return {
    help: false,
    checkOnly,
    email: positional[0] || '',
    role: checkOnly ? '' : (positional[1] || '').toLowerCase()
  };
}

export function validateEmailFormat(email) {
  const normalized = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    throw new Error(`Invalid email address "${email}".`);
  }
  return normalized;
}

export function validateProjectContext(env = process.env, existsSync = fs.existsSync, readFileSync = fs.readFileSync) {
  const mismatchedEnvVars = [
    ['GOOGLE_CLOUD_PROJECT', env.GOOGLE_CLOUD_PROJECT],
    ['GCLOUD_PROJECT', env.GCLOUD_PROJECT],
    ['FIREBASE_PROJECT_ID', env.FIREBASE_PROJECT_ID]
  ].filter(([, val]) => val && String(val).trim() !== EXPECTED_PROJECT_ID);

  if (mismatchedEnvVars.length > 0) {
    const details = mismatchedEnvVars.map(([k, v]) => `${k}=${v}`).join(', ');
    throw new Error(
      `Project mismatch (${details}). Expected "${EXPECTED_PROJECT_ID}". Run "gcloud config set project ${EXPECTED_PROJECT_ID}" or unset mismatched variables.`
    );
  }

  const credPath = env.GOOGLE_APPLICATION_CREDENTIALS ? String(env.GOOGLE_APPLICATION_CREDENTIALS).trim() : '';
  if (!credPath) {
    return {
      projectId: EXPECTED_PROJECT_ID,
      credentialSource: 'application_default_credentials'
    };
  }

  if (!existsSync(credPath)) {
    throw new Error(`GOOGLE_APPLICATION_CREDENTIALS file not found at "${credPath}".`);
  }

  let parsedMeta;
  try {
    const raw = JSON.parse(readFileSync(credPath, 'utf8'));
    // Extract ONLY non-secret metadata fields; never read or log private_key / private_key_id.
    parsedMeta = {
      type: raw && typeof raw.type === 'string' ? raw.type : '',
      projectId: raw && typeof raw.project_id === 'string' ? raw.project_id : ''
    };
  } catch {
    throw new Error('GOOGLE_APPLICATION_CREDENTIALS does not contain valid JSON.');
  }

  if (parsedMeta.type !== 'service_account') {
    throw new Error(`GOOGLE_APPLICATION_CREDENTIALS must be a service_account JSON (got "${parsedMeta.type || 'unknown'}").`);
  }
  if (parsedMeta.projectId !== EXPECTED_PROJECT_ID) {
    throw new Error(
      `Service account project_id "${parsedMeta.projectId || 'unknown'}" does not match expected "${EXPECTED_PROJECT_ID}".`
    );
  }

  return {
    projectId: EXPECTED_PROJECT_ID,
    credentialSource: 'service_account_file'
  };
}

export function verifyUserAccountForRole(user, normalizedEmail, targetRole) {
  if (!user || !user.uid) {
    throw new Error(`Firebase Auth user not found for "${normalizedEmail}".`);
  }
  const accountEmail = String(user.email || '').trim().toLowerCase();
  if (!accountEmail || accountEmail !== normalizedEmail) {
    throw new Error(`Account identity mismatch: requested "${normalizedEmail}", found "${user.email || 'none'}".`);
  }
  const providers = Array.isArray(user.providerData) ? user.providerData.map((p) => p && p.providerId).filter(Boolean) : [];
  if (providers.length === 0) {
    throw new Error(`Account "${user.email}" (${user.uid}) has no linked sign-in providers (anonymous accounts cannot receive staff roles).`);
  }
  if (user.disabled === true) {
    throw new Error(`Account "${user.email}" (${user.uid}) is disabled in Firebase Auth. Enable it before modifying roles.`);
  }
  if (STAFF_ROLES.has(targetRole) && user.emailVerified !== true) {
    throw new Error(
      `Refusing to grant "${targetRole}" to "${user.email}" because emailVerified is false. Sign in once with Google or verify the email address in Firebase Authentication first.`
    );
  }
  return {
    uid: user.uid,
    email: user.email,
    emailVerified: Boolean(user.emailVerified),
    disabled: Boolean(user.disabled),
    providers,
    isPrimaryOwnerAccount: accountEmail === PRIMARY_OWNER_EMAIL
  };
}

export function buildNextCustomClaims(existingClaims, normalizedRole) {
  if (!ALLOWED_ROLES.has(normalizedRole)) {
    throw new Error(`Invalid role "${normalizedRole}". Allowed: ${Array.from(ALLOWED_ROLES).join(', ')}`);
  }

  const nextClaims =
    existingClaims && typeof existingClaims === 'object' && !Array.isArray(existingClaims)
      ? { ...existingClaims }
      : {};

  if (normalizedRole === 'customer') {
    delete nextClaims.role;
  } else {
    nextClaims.role = normalizedRole;
  }

  const payload = Object.keys(nextClaims).length === 0 ? null : nextClaims;
  const payloadBytes = Buffer.byteLength(JSON.stringify(payload || {}), 'utf8');
  if (payloadBytes > MAX_CUSTOM_CLAIMS_BYTES) {
    throw new Error(`Custom claims payload (${payloadBytes} bytes) exceeds Firebase's ${MAX_CUSTOM_CLAIMS_BYTES}-byte limit.`);
  }

  return payload;
}

export function buildCheckReport(user) {
  const customClaims =
    user.customClaims && typeof user.customClaims === 'object' && !Array.isArray(user.customClaims)
      ? { ...user.customClaims }
      : {};
  const rawRole = typeof customClaims.role === 'string' ? customClaims.role.trim().toLowerCase() : '';
  const effectiveRole = STAFF_ROLES.has(rawRole) ? rawRole : 'customer';
  const providers = Array.isArray(user.providerData) ? user.providerData.map((p) => p && p.providerId).filter(Boolean) : [];
  const emailVerified = Boolean(user.emailVerified);
  const disabled = Boolean(user.disabled);
  const hasVerifiedIdentity = emailVerified && !disabled && providers.length > 0 && Boolean(user.email);

  return {
    projectId: EXPECTED_PROJECT_ID,
    uid: user.uid,
    email: user.email || null,
    emailVerified,
    disabled,
    providers,
    customClaims,
    effectiveRole,
    kitchenDashboardAccess: STAFF_ROLES.has(effectiveRole) && hasVerifiedIdentity,
    ownerPortalAccess: effectiveRole === 'owner' && hasVerifiedIdentity,
    isPrimaryOwnerEmail: String(user.email || '').trim().toLowerCase() === PRIMARY_OWNER_EMAIL
  };
}

async function loadFirebaseAdmin() {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const repoRoot = path.resolve(__dirname, '..');
  const candidateRequires = [
    createRequire(path.join(process.cwd(), 'package.json')),
    createRequire(path.join(__dirname, 'package.json')),
    createRequire(path.join(repoRoot, 'package.json')),
    createRequire(path.join(repoRoot, 'functions', 'package.json'))
  ];

  for (const req of candidateRequires) {
    try {
      const appEntry = req.resolve('firebase-admin/app');
      const authEntry = req.resolve('firebase-admin/auth');
      const [{ initializeApp, applicationDefault }, { getAuth }] = await Promise.all([
        import(pathToFileURL(appEntry).href),
        import(pathToFileURL(authEntry).href)
      ]);
      return { initializeApp, applicationDefault, getAuth };
    } catch {
      // Try next node_modules location
    }
  }

  throw new Error(
    'Could not locate "firebase-admin". Run "npm --prefix functions install" (or "npm install --no-save firebase-admin") first.'
  );
}

function printUsage() {
  console.error('Usage:');
  console.error('  node scripts/set-staff-claim.mjs --check <user-email>');
  console.error('  node scripts/set-staff-claim.mjs <user-email> <owner|manager|kitchen|waiter|delivery|customer>');
}

async function main() {
  const parsed = parseCliArgs(process.argv.slice(2));
  if (parsed.help || !parsed.email || (!parsed.checkOnly && !parsed.role)) {
    printUsage();
    process.exit(parsed.help ? 0 : 1);
  }

  const normalizedEmail = validateEmailFormat(parsed.email);
  if (!parsed.checkOnly && !ALLOWED_ROLES.has(parsed.role)) {
    console.error(`Invalid role "${parsed.role}". Allowed: ${Array.from(ALLOWED_ROLES).join(', ')}`);
    process.exit(1);
  }

  const projectContext = validateProjectContext();
  const { initializeApp, applicationDefault, getAuth } = await loadFirebaseAdmin();

  const app = initializeApp({
    credential: applicationDefault(),
    projectId: projectContext.projectId
  });
  if (app.options.projectId !== EXPECTED_PROJECT_ID) {
    throw new Error(`Initialized Firebase project "${app.options.projectId}" does not match "${EXPECTED_PROJECT_ID}".`);
  }

  const auth = getAuth(app);
  const user = await auth.getUserByEmail(normalizedEmail);

  if (parsed.checkOnly) {
    console.log(JSON.stringify(buildCheckReport(user), null, 2));
    return;
  }

  const identity = verifyUserAccountForRole(user, normalizedEmail, parsed.role);
  const nextClaims = buildNextCustomClaims(user.customClaims, parsed.role);

  await auth.setCustomUserClaims(user.uid, nextClaims);
  const verified = await auth.getUser(user.uid);
  const verifiedRole = verified.customClaims && verified.customClaims.role ? verified.customClaims.role : 'customer';
  const expectedStoredRole = parsed.role === 'customer' ? 'customer' : parsed.role;

  if (verifiedRole !== expectedStoredRole) {
    throw new Error(`Post-write verification failed: expected role "${expectedStoredRole}", got "${verifiedRole}".`);
  }

  console.log(
    JSON.stringify(
      {
        status: 'updated',
        projectId: EXPECTED_PROJECT_ID,
        credentialSource: projectContext.credentialSource,
        uid: verified.uid,
        email: verified.email,
        emailVerified: identity.emailVerified,
        providers: identity.providers,
        isPrimaryOwnerAccount: identity.isPrimaryOwnerAccount,
        customClaims: verified.customClaims || {},
        nextStep: 'Ask the user to tap Refresh Staff Claims or sign out and sign back in so getIdToken(true) picks up the updated claim.'
      },
      null,
      2
    )
  );
}

const isMainModule =
  Boolean(process.argv[1]) && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  main().catch((err) => {
    console.error(`Error: ${err && err.message ? err.message : String(err)}`);
    process.exit(1);
  });
}
