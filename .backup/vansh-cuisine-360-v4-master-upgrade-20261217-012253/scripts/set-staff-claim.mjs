#!/usr/bin/env node
/**
 * VANSH CUISINE 360 — Server-Side Firebase Custom Claims Provisioner
 *
 * Assigns verified Firebase Auth custom claims (`role`) to staff accounts.
 * NEVER bundle this script or service-account credentials into frontend code.
 *
 * Usage:
 *   export GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json
 *   node scripts/set-staff-claim.mjs vanshcuisine@gmail.com owner
 *
 * Allowed roles: owner | manager | kitchen | waiter | delivery | customer
 */

import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const ALLOWED_ROLES = new Set(['owner', 'manager', 'kitchen', 'waiter', 'delivery', 'customer']);
const PROJECT_ID = 'vansh-cuisine-360';

const [, , emailArg, roleArg] = process.argv;

if (!emailArg || !roleArg) {
  console.error('Usage: node scripts/set-staff-claim.mjs <user-email> <owner|manager|kitchen|waiter|delivery|customer>');
  process.exit(1);
}

const normalizedRole = roleArg.trim().toLowerCase();
if (!ALLOWED_ROLES.has(normalizedRole)) {
  console.error(`Invalid role "${roleArg}". Allowed: ${Array.from(ALLOWED_ROLES).join(', ')}`);
  process.exit(1);
}

initializeApp({
  credential: applicationDefault(),
  projectId: PROJECT_ID
});

const auth = getAuth();
const user = await auth.getUserByEmail(emailArg.trim());
const nextClaims = normalizedRole === 'customer' ? { role: null } : { role: normalizedRole };
await auth.setCustomUserClaims(user.uid, nextClaims);
console.log(`Updated custom claims for ${user.email} (${user.uid}) on project ${PROJECT_ID}:`, nextClaims);
