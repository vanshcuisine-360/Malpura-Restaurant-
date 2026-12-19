import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const ROOT = process.cwd();
const V3_DIR = path.join(ROOT, 'businesses', 'vansh-cuisine-360-v3');
const V4_DIR = path.join(ROOT, 'businesses', 'vansh-cuisine-360-v4');

const core = require(path.join(V4_DIR, 'app.js'));
const v3MenuBuf = fs.readFileSync(path.join(V3_DIR, 'menu-data.json'));
const v4MenuBuf = fs.readFileSync(path.join(V4_DIR, 'menu-data.json'));
const v4Html = fs.readFileSync(path.join(V4_DIR, 'index.html'), 'utf8');
const v4AppJs = fs.readFileSync(path.join(V4_DIR, 'app.js'), 'utf8');
const v4FirebaseJs = fs.readFileSync(path.join(V4_DIR, 'firebase-client.js'), 'utf8');
const v4SwJs = fs.readFileSync(path.join(V4_DIR, 'service-worker.js'), 'utf8');
const v4Manifest = JSON.parse(fs.readFileSync(path.join(V4_DIR, 'manifest.json'), 'utf8'));
const firestoreRules = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');

function sha256(buf: Buffer): string {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function walkFiles(dir: string, base = dir): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, base));
    } else {
      out.push('./' + path.relative(base, full).replace(/\\/g, '/'));
    }
  }
  return out.sort();
}

test('V4 menu-data.json is byte-for-byte identical to V3 baseline (27 categories, 181 dishes, exact prices & MRP)', () => {
  assert.equal(sha256(v4MenuBuf), sha256(v3MenuBuf), 'V4 menu-data.json drifted from V3');
  const raw = JSON.parse(v4MenuBuf.toString('utf8'));
  const normalized = core.normalizeMenuData(raw);

  assert.equal(normalized.categories.length, 27);
  assert.equal(normalized.items.length, 181);

  const mrpItems = normalized.items.filter((i: { priceType: string }) => i.priceType === 'MRP');
  assert.equal(mrpItems.length, 3);
  assert.deepEqual(
    mrpItems.map((i: { id: string }) => i.id),
    ['dish-9', 'dish-180', 'dish-181']
  );

  const fixedItems = normalized.items.filter(
    (i: { priceType: string; price: number | null }) =>
      i.priceType === 'fixed' && typeof i.price === 'number' && i.price > 0
  );
  assert.equal(fixedItems.length, 178);
});

test('V4 app.js and firebase-client.js contain zero unsafe DOM sinks or dynamic code evaluation', () => {
  const forbiddenPatterns: Array<[string, RegExp]> = [
    ['innerHTML', /\.innerHTML\b/],
    ['outerHTML', /\.outerHTML\b/],
    ['insertAdjacentHTML', /\.insertAdjacentHTML\b/],
    ['document.write', /document\.write\b/],
    ['eval()', /\beval\s*\(/],
    ['new Function', /\bnew\s+Function\s*\(/]
  ];
  for (const [label, regex] of forbiddenPatterns) {
    assert.equal(regex.test(v4AppJs), false, `Forbidden pattern found in V4 app.js: ${label}`);
    assert.equal(regex.test(v4FirebaseJs), false, `Forbidden pattern found in V4 firebase-client.js: ${label}`);
  }
});

test('V4 index.html enforces strict CSP, referrer policy, zero duplicate IDs, and removes insecure browser PIN gate', () => {
  assert.match(v4Html, /<meta\s+name="referrer"\s+content="strict-origin-when-cross-origin"/i);
  assert.match(v4Html, /<meta\s+http-equiv="Content-Security-Policy"/i);
  assert.match(v4Html, /script-src\s+'self'\s+https:\/\/www\.gstatic\.com/i);
  assert.match(v4Html, /object-src\s+'none'/i);

  // Insecure browser-side PIN gate must be completely removed
  assert.equal(/id="vcStaffGate"/.test(v4Html), false, 'Insecure vcStaffGate modal must be removed');
  assert.equal(/id="vcStaffPanel"/.test(v4Html), false, 'Insecure vcStaffPanel must be removed');
  assert.equal(/vc360_staff_pin_hash_v1/.test(v4AppJs), false, 'Browser localStorage PIN hash must be removed');
  assert.equal(/vc360_hotel_mode_v1/.test(v4AppJs), false, 'Browser sessionStorage staff bypass must be removed');

  // Customer Account / Guest Checkout & Staff Firebase Auth controls must exist cleanly
  assert.match(v4Html, /frame-src[^"]*https:\/\/vansh-cuisine-360\.firebaseapp\.com/);
  assert.match(v4Html, /id="customerAccountBar"/);
  assert.match(v4Html, /id="customerAuthPanel"/);
  assert.match(v4Html, /id="customerAuthForm"/);
  assert.match(v4Html, /id="custGoogleSignInBtn"/);
  assert.match(v4Html, /id="custContinueGuestBtn"/);
  assert.match(v4Html, /id="customerOrdersPanel"/);

  assert.match(v4Html, /id="kitchenAuthGate"/);
  assert.match(v4Html, /id="kitchenAppShell"/);
  assert.match(v4Html, /id="view-owner"/);
  assert.match(v4Html, /id="ownerGoogleSignInBtn"/);
  assert.match(v4Html, />Sign in with Google</);
  assert.match(v4Html, /id="staffEmailLoginForm"/);
  assert.match(v4Html, /id="ownerVerifyCard"/);
  assert.match(v4Html, /id="ownerAppShell"/);
  assert.match(v4Html, /id="ownerPaneRoles"/);

  const ids = [...v4Html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  const seen = new Set<string>();
  const duplicates: string[] = [];
  for (const id of ids) {
    if (seen.has(id)) duplicates.push(id);
    seen.add(id);
  }
  assert.deepEqual(duplicates, [], `Duplicate IDs found: ${duplicates.join(', ')}`);

  // Every target="_blank" link must include rel="noopener noreferrer"
  const blankLinks = [...v4Html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/gi)].map(m => m[0]);
  assert.ok(blankLinks.length >= 4, 'Expected external target="_blank" links');
  for (const tag of blankLinks) {
    assert.match(tag, /rel="noopener noreferrer"/i, `Missing noopener noreferrer on ${tag}`);
  }
});

test('Production firestore.rules and client enforce Firebase project vansh-cuisine-360, Custom-Claim RBAC, Customer Isolation, and Guest Checkout', () => {
  // Zero old project/owner credentials or private keys in code or rules
  assert.equal(/vansh-cuisine-360-v5/.test(v4FirebaseJs + v4AppJs + v4Html + firestoreRules), false, 'Old project ID must be removed everywhere');
  assert.equal(/pDzk1LQdLkTPgzR0hw6AB4RUzDp1/.test(v4FirebaseJs + v4AppJs + firestoreRules), false, 'Old Owner UID must be removed');
  assert.equal(/vanshcuisine360@gmail\.com|vanshcuisine@gmail\.com/.test(v4FirebaseJs + v4AppJs + firestoreRules), false, 'Staff privilege must use Custom Claims, never hardcoded emails');
  assert.equal(/BEGIN PRIVATE KEY|service_account|private_key/.test(v4FirebaseJs + v4AppJs), false, 'Never store service-account credentials or private keys in frontend');
  assert.equal('OWNER_EMAIL' in core, false, 'Legacy OWNER_EMAIL privilege constant must not exist');

  // New Firebase configuration verification
  assert.match(v4FirebaseJs, /apiKey:\s*'AIzaSyAHQbR2DByfTBawO_nLBcno4qvZPjjO2QE'/);
  assert.match(v4FirebaseJs, /authDomain:\s*'vansh-cuisine-360\.firebaseapp\.com'/);
  assert.match(v4FirebaseJs, /projectId:\s*'vansh-cuisine-360'/);
  assert.match(v4FirebaseJs, /appId:\s*'1:102961073431:web:76fbefbe02041e99907b52'/);
  assert.match(v4FirebaseJs, /getIdTokenResult/);
  assert.match(v4FirebaseJs, /getIdToken\(true\)/);
  assert.match(v4FirebaseJs, /onIdTokenChanged/);
  assert.match(v4FirebaseJs, /createUserWithEmailAndPassword/);
  assert.match(v4FirebaseJs, /signInWithEmailAndPassword/);
  assert.match(v4FirebaseJs, /GoogleAuthProvider/);
  assert.match(v4FirebaseJs, /signInWithPopup/);
  assert.match(v4FirebaseJs, /signInWithRedirect/);
  assert.match(v4FirebaseJs, /where\('customerUid',\s*'==',\s*uid\)/);
  assert.match(v4FirebaseJs, /where\('orderType',\s*'==',\s*'Home Delivery'\)/);

  // Firestore rules assertions (schema validators, RBAC claims, transitions, and catch-all deny)
  assert.match(firestoreRules, /request\.auth\.token\.role/);
  assert.match(firestoreRules, /'owner',\s*'manager',\s*'kitchen',\s*'waiter',\s*'delivery'/);
  assert.match(firestoreRules, /function\s+isValidOrderTransition\s*\(/);
  assert.match(firestoreRules, /function\s+isValidPartyTransition\s*\(/);
  assert.match(firestoreRules, /function\s+isValidOrderCreate\s*\(/);
  assert.match(firestoreRules, /function\s+isValidKitchenOrder\s*\(/);
  assert.match(firestoreRules, /function\s+isValidTableDoc\s*\(/);
  assert.match(firestoreRules, /function\s+isValidBillRecord\s*\(/);
  assert.match(firestoreRules, /function\s+isValidDailyLedger\s*\(/);
  assert.match(firestoreRules, /function\s+isValidPublicPartyCreate\s*\(/);
  assert.match(firestoreRules, /function\s+isValidPublicConfig\s*\(/);
  assert.match(firestoreRules, /match\s+\/users\/\{userId\}/);
  assert.match(firestoreRules, /match\s+\/orderRequests\/\{orderId\}/);
  assert.match(firestoreRules, /resource\.data\.customerUid\s*==\s*request\.auth\.uid/);
  assert.match(firestoreRules, /data\.isGuest\s*==\s*true/);
  assert.match(firestoreRules, /data\.status\s*==\s*'received'/);
  assert.match(firestoreRules, /data\.paymentStatus\s*==\s*'Pending'/);
  assert.match(firestoreRules, /match\s+\/partyEnquiries\/\{enquiryId\}/);
  assert.match(firestoreRules, /data\.status\s*==\s*'new'/);
  assert.match(firestoreRules, /match\s+\/kitchenOrders\/\{ticketId\}/);
  assert.match(firestoreRules, /match\s+\/tables\/\{tableId\}/);
  assert.match(firestoreRules, /match\s+\/bills\/\{billId\}/);
  assert.match(firestoreRules, /match\s+\/dailyLedger\/\{dateKey\}/);
  assert.match(firestoreRules, /match\s+\/settings\/\{docId\}/);
  assert.match(firestoreRules, /match\s+\/test\/connection/);
  assert.match(firestoreRules, /match\s+\/\{document=\*\*\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;/);

  // Unit tests for Custom-Claim Staff RBAC & Customer Isolation
  assert.deepEqual(core.STAFF_ROLES, ['owner', 'manager', 'kitchen', 'waiter', 'delivery']);
  assert.equal(core.evaluateStaffRole(null).status, 'signed_out');
  assert.equal(core.evaluateStaffRole(null).role, 'guest');
  assert.equal(core.evaluateStaffRole(null).isStaff, false);

  const anonState = core.evaluateStaffRole({ uid: 'anon-1', isAnonymous: true }, { role: 'owner' });
  assert.equal(anonState.status, 'anonymous_guest');
  assert.equal(anonState.role, 'guest');
  assert.equal(anonState.isStaff, false);
  assert.equal(anonState.isCustomer, false);

  const regularCustomer = core.evaluateStaffRole(
    { uid: 'cust-1', email: 'guest@example.com', emailVerified: true },
    {}
  );
  assert.equal(regularCustomer.status, 'customer_signed_in');
  assert.equal(regularCustomer.role, 'customer');
  assert.equal(regularCustomer.claimStatus, 'missing_claim');
  assert.equal(regularCustomer.isCustomer, true);
  assert.equal(regularCustomer.isStaff, false);
  assert.equal(regularCustomer.permissions.canViewKitchen, false);
  assert.equal(regularCustomer.permissions.canViewBills, false);

  // Forged email without custom claim MUST stay customer
  const spoofAttempt = core.evaluateStaffRole(
    { uid: 'uid-spoof', email: 'vanshcuisine@gmail.com', emailVerified: true },
    { role: 'admin_fake' }
  );
  assert.equal(spoofAttempt.role, 'customer');
  assert.equal(spoofAttempt.claimStatus, 'unauthorized_claim');
  assert.equal(spoofAttempt.isStaff, false);

  // All 5 custom-claimed staff roles
  const ownerState = core.evaluateStaffRole({ uid: 'u1', email: 'owner@vc360.in' }, { role: 'owner' });
  assert.equal(ownerState.isStaff, true);
  assert.equal(ownerState.isOwner, true);
  assert.equal(ownerState.claimStatus, 'verified_staff');
  assert.equal(ownerState.permissions.canManageSettings, true);
  assert.equal(ownerState.permissions.canViewRoles, true);

  const managerState = core.evaluateStaffRole({ uid: 'u2', email: 'mgr@vc360.in' }, { role: 'manager' });
  assert.equal(managerState.isStaff, true);
  assert.equal(managerState.isOwner, false);
  assert.equal(managerState.permissions.canViewBills, true);
  assert.equal(managerState.permissions.canManageParties, true);
  assert.equal(managerState.permissions.canManageSettings, false);

  const kitchenState = core.evaluateStaffRole({ uid: 'u3', email: 'chef@vc360.in' }, { role: 'kitchen' });
  assert.equal(kitchenState.isStaff, true);
  assert.deepEqual(kitchenState.permissions.canAdvanceTo, ['confirmed', 'preparing', 'ready']);
  assert.equal(kitchenState.permissions.canViewBills, false);

  const waiterState = core.evaluateStaffRole({ uid: 'u4', email: 'waiter@vc360.in' }, { role: 'waiter' });
  assert.equal(waiterState.isStaff, true);
  assert.equal(waiterState.permissions.canViewFloor, true);
  assert.equal(waiterState.permissions.canEditDiscounts, false);

  const deliveryState = core.evaluateStaffRole({ uid: 'u5', email: 'rider@vc360.in' }, { role: 'delivery' });
  assert.equal(deliveryState.isStaff, true);
  assert.equal(deliveryState.permissions.canViewFloor, false);
  assert.equal(deliveryState.permissions.canViewAllOrderTypes, false);
  assert.deepEqual(deliveryState.permissions.canAdvanceTo, ['served', 'completed']);

  assert.match(v4FirebaseJs, /isEmbeddedIframe/);
  assert.match(v4FirebaseJs, /auth\/iframe-popup-blocked/);
  assert.match(v4Html, /id="ownerOpenTabLink"/);
  assert.match(core.formatOwnerAuthError('auth/iframe-popup-blocked', ''), /Open in Browser Tab/);
  assert.match(core.formatOwnerAuthError('auth/unauthorized-domain', ''), /vansh-cuisine-360/);
  assert.match(core.formatOwnerAuthError('auth/invalid-credential', ''), /Invalid email or password/);
  assert.match(core.formatOwnerAuthError('auth/email-already-in-use', ''), /Customer Login/);
});

test('V4 input sanitization strips control characters and preserves exact WhatsApp/tel destinations', () => {
  const dirty = '  Aarav\x00\x07\x1F\r\nSharma  ';
  assert.equal(core.sanitizeText(dirty, 80), 'Aarav\nSharma');

  const raw = JSON.parse(v4MenuBuf.toString('utf8'));
  const normalized = core.normalizeMenuData(raw);
  const msg = core.buildOrderMessage({
    cartObj: { 'dish-127': 2, 'dish-180': 1 },
    items: normalized.items,
    customer: {
      name: '<img src=x onerror=alert(1)>\x00',
      phone: '9876543210',
      orderType: 'Home Delivery',
      address: 'Near Badi Nahar\x07, Malpura',
      landmark: 'Katara Market',
      instructions: 'Extra spicy\x1B'
    }
  });
  assert.equal(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(msg), false);
  assert.match(msg, /Priced items subtotal: ₹400/);
  assert.match(msg, /MRP items: 1 unit\(s\)/);

  const waUrl = core.buildWhatsAppUrl(msg);
  assert.ok(waUrl.startsWith('https://wa.me/919368576483?text='));

  const waLinks = [...v4Html.matchAll(/https:\/\/wa\.me\/(\d+)/g)].map(m => m[1]);
  assert.ok(waLinks.length >= 6);
  for (const num of waLinks) {
    assert.equal(num, '919368576483');
  }

  const telLinks = [...v4Html.matchAll(/href="tel:([^"]+)"/g)].map(m => m[1]);
  assert.ok(telLinks.length >= 5);
  for (const num of telLinks) {
    assert.equal(num, '+918104689152');
  }

  // Old contact number 9368576489 must be completely removed across V4 & Cloud Functions
  const v4Readme = fs.readFileSync(path.join(V4_DIR, 'README.md'), 'utf8');
  for (const [label, src] of [
    ['v4 index.html', v4Html],
    ['v4 app.js', v4AppJs],
    ['v4 firebase-client.js', v4FirebaseJs],
    ['v4 README.md', v4Readme]
  ] as const) {
    assert.equal(/93685\s*76489/.test(src), false, `Old contact number found in ${label}`);
  }
  assert.equal(core.CALL_NUMBER, '918104689152');
  assert.equal(core.CALL_NUMBER_DISPLAY, '+91 81046 89152');
  assert.equal(core.WA_NUMBER, '919368576483');
  assert.equal(core.WA_NUMBER_DISPLAY, '+91 93685 76483');
});

test('V4 has zero broken references, zero orphaned assets, and clean SW cache versioning', () => {
  const allFiles = new Set(walkFiles(V4_DIR));
  const referenced = new Set<string>([
    './index.html',
    './README.md',
    './service-worker.js',
    './menu-data.json'
  ]);

  for (const match of v4Html.matchAll(/(?:href|src|imagesrcset|srcset)="([^"]+)"/g)) {
    const val = match[1];
    for (const token of val.split(',')) {
      const candidate = token.trim().split(/\s+/)[0];
      if (candidate.startsWith('./')) {
        assert.ok(allFiles.has(candidate), `Missing asset referenced in index.html: ${candidate}`);
        referenced.add(candidate);
      }
    }
  }

  assert.ok(Array.isArray(v4Manifest.icons) && v4Manifest.icons.length >= 4);
  for (const icon of v4Manifest.icons) {
    assert.ok(allFiles.has(icon.src), `Missing icon referenced in manifest.json: ${icon.src}`);
    referenced.add(icon.src);
  }

  assert.match(v4SwJs, /v4-prod-\d+/);
  const coreMatch = v4SwJs.match(/const\s+CORE\s*=\s*\[([\s\S]*?)\];/);
  assert.ok(coreMatch, 'Service worker CORE array not found');
  const coreEntries = [...coreMatch[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  assert.ok(coreEntries.length >= 30);
  assert.ok(coreEntries.includes('./firebase-client.js'), 'SW CORE must include ./firebase-client.js');
  for (const entry of coreEntries) {
    if (entry === './') continue;
    assert.ok(allFiles.has(entry), `Missing asset in SW CORE: ${entry}`);
    referenced.add(entry);
  }

  const orphans = [...allFiles].filter(f => !referenced.has(f));
  assert.deepEqual(orphans, [], `Orphaned unreferenced files in V4: ${orphans.join(', ')}`);
});

test('V4 Share via QR Code button, modal, PWA URL resolver, and ISO QR matrix generator work cleanly', () => {
  assert.match(v4Html, /id="shareQrBtn"[^>]*>Share via QR Code<\/button>/);
  assert.match(v4Html, /id="qrShareModal"/);
  assert.match(v4Html, /id="qrCodeContainer"/);

  const normalizedUrl = core.getPwaShareUrl(
    'https://wonderworldindia.github.io/WONDER-WORLD-BUSINESS-HUB/vansh-cuisine-360-v4/index.html?ref=1#home'
  );
  assert.equal(
    normalizedUrl,
    'https://wonderworldindia.github.io/WONDER-WORLD-BUSINESS-HUB/vansh-cuisine-360-v4/'
  );

  const small = core.generateQrMatrix('https://a.co');
  assert.equal(small.length, 21);

  const prodMatrix = core.generateQrMatrix(normalizedUrl);
  const n = prodMatrix.length;
  assert.ok(n >= 37 && n <= 45);
  assert.ok(prodMatrix.every((row: boolean[]) => row.length === n));
  assert.equal(prodMatrix[0][0], true);
  assert.equal(prodMatrix[3][3], true);
  assert.equal(prodMatrix[1][1], false);
  assert.equal(prodMatrix[0][n - 1], true);
  assert.equal(prodMatrix[n - 1][0], true);
  assert.equal(prodMatrix[n - 8][8], true, 'Fixed dark module must be dark');
});

test('V4 image preloading covers all 12 menu categories and 3 gallery images with deduplication and bounded concurrency', async () => {
  const allFiles = new Set(walkFiles(V4_DIR));
  const menuTargets = core.getPreloadTargets('menu');
  assert.equal(menuTargets.length, 12);
  const galleryTargets = core.getPreloadTargets('gallery');
  assert.equal(galleryTargets.length, 3);
  const allTargets = core.getPreloadTargets('all');
  assert.equal(allTargets.length, 13);

  for (const t of allTargets) {
    assert.ok(allFiles.has(t.src));
    assert.ok(allFiles.has(t.srcSm));
  }

  let active = 0;
  let maxActive = 0;
  const fetchCounts = new Map<string, number>();
  let failOnceKey = './assets/images/cat-pizza.webp';

  const preloader = core.createImagePreloader(
    async (target: { key: string }) => {
      active++;
      maxActive = Math.max(maxActive, active);
      fetchCounts.set(target.key, (fetchCounts.get(target.key) || 0) + 1);
      await new Promise(r => setTimeout(r, 5));
      active--;
      if (target.key === failOnceKey) {
        failOnceKey = '';
        throw new Error('transient network error');
      }
      return { ok: true, key: target.key };
    },
    { concurrency: 3 }
  );

  await Promise.all([
    preloader.preload(menuTargets),
    preloader.preload(galleryTargets),
    preloader.preload(allTargets)
  ]);

  assert.ok(maxActive <= 3);
  assert.equal(preloader.getStats().loaded, 12);
  const rRetry = await preloader.preload(menuTargets);
  assert.equal(rRetry.loadedCount, 12);
  assert.equal(preloader.getStats().loaded, 13);
});

test('V4 5-stage KOT workflow, 12-table status map, duplicate-safe billing, discount/tax math, date filter, and CSV export', () => {
  const raw = JSON.parse(v4MenuBuf.toString('utf8'));
  const normalized = core.normalizeMenuData(raw);

  // Table parameter parsing & offline QR URL generation
  assert.equal(core.parseTableParam('?table=5'), 5);
  assert.equal(core.parseTableParam('?utm_source=chatgpt.com&table=12'), 12);
  assert.equal(core.parseTableParam('?table=0'), null);
  assert.equal(core.parseTableParam('?table=13'), null);

  const tableUrl = core.buildTableQrUrl(
    'https://wonderworldindia.github.io/WONDER-WORLD-BUSINESS-HUB/vansh-cuisine-360-v4/?utm_source=chatgpt.com',
    7
  );
  assert.equal(
    tableUrl,
    'https://wonderworldindia.github.io/WONDER-WORLD-BUSINESS-HUB/vansh-cuisine-360-v4/?table=7'
  );

  // Order creation with initial status strictly "received" and configurable tax
  const cartObj = { 'dish-127': 2, 'dish-180': 1 }; // 2 × 200 = 400 + 1 MRP
  const t0 = 1760000000000;
  const order = core.createOrderRecord({
    cartObj,
    items: normalized.items,
    customer: {
      name: 'Aarav, "VIP"',
      phone: '9876543210',
      orderType: 'Dine-in / Table Service',
      tableNumber: '5',
      instructions: 'Less spicy'
    },
    now: t0,
    seq: 1001,
    taxPercent: 5
  });
  assert.equal(order.id, 'VC-1001');
  assert.equal(order.tableNumber, 5);
  assert.equal(order.status, 'received', 'New order must start as received, never auto-confirmed');
  assert.equal(order.paymentStatus, 'Pending');
  assert.equal(order.subtotal, 400);
  assert.equal(order.taxPercent, 5);
  assert.equal(order.taxAmount, 20);
  assert.equal(order.grandTotal, 420);
  assert.equal(order.mrpUnits, 1);

  let active = [order];
  let bills: unknown[] = [];

  // 12-table map reflects Table 5 as received
  let tMap = core.computeTableStatusMap(active, bills);
  assert.equal(tMap[5].state, 'received');
  assert.equal(tMap[5].occupied, true);
  assert.equal(tMap[1].state, 'available');

  // Advance Received → Preparing → Ready → Served
  active = core.advanceOrderStatus(active, 'VC-1001', 'preparing', t0 + 10000).orders;
  assert.equal(core.computeTableStatusMap(active, bills)[5].state, 'preparing');

  active = core.advanceOrderStatus(active, 'VC-1001', 'ready', t0 + 20000).orders;
  assert.equal(core.computeTableStatusMap(active, bills)[5].state, 'ready');

  active = core.advanceOrderStatus(active, 'VC-1001', 'served', t0 + 30000).orders;
  assert.equal(active[0].status, 'served');
  assert.equal(core.computeTableStatusMap(active, bills)[5].state, 'bill_pending');

  // Complete order to deterministic unique bill number
  const done = core.completeOrderToBill(active, bills, 'VC-1001', t0 + 45000);
  assert.equal(done.activeOrders.length, 0);
  assert.equal(done.completedBills.length, 1);
  assert.equal(done.duplicatePrevented, false);
  assert.equal(done.bill?.billNumber, 'BILL-VC-1001');
  assert.equal(done.bill?.tableReleased, false);

  // Duplicate bill prevention if invoked again for same order
  const dupAttempt = core.completeOrderToBill([order], done.completedBills, 'VC-1001', t0 + 50000);
  assert.equal(dupAttempt.duplicatePrevented, true);
  assert.equal(dupAttempt.completedBills.length, 1, 'Must never create duplicate bill for same order');

  // Table 5 stays bill_pending until paid & released
  tMap = core.computeTableStatusMap(done.activeOrders, done.completedBills);
  assert.equal(tMap[5].state, 'bill_pending');
  assert.equal(tMap[5].occupied, true);

  // Apply ₹20 discount and record UPI (Manual) payment: (400 - 20) = 380, + 5% tax (19) = 399
  const settled = core.updateBillPaymentStatus(done.completedBills, 'VC-1001', 'UPI Recorded (Manual)', {
    paymentMethod: 'UPI',
    discount: 20
  });
  assert.equal(settled.updated?.discount, 20);
  assert.equal(settled.updated?.taxAmount, 19);
  assert.equal(settled.updated?.grandTotal, 399);
  assert.equal(settled.updated?.paymentMethod, 'UPI');
  assert.equal(settled.updated?.paymentStatus, 'UPI Recorded (Manual)');

  // Table 5 moves to 'completed' until explicitly released
  assert.equal(core.computeTableStatusMap([], settled.bills)[5].state, 'completed');

  // Release Table 5 → returns to 'available'
  const released = core.updateBillPaymentStatus(settled.bills, 'VC-1001', settled.updated.paymentStatus, {
    paymentMethod: settled.updated.paymentMethod,
    releaseTable: true
  });
  assert.equal(released.updated?.tableReleased, true);
  assert.equal(core.computeTableStatusMap([], released.bills)[5].state, 'available');

  // Date filter & daily sales stats
  const billDateObj = new Date(t0 + 45000);
  const billIsoDate = `${billDateObj.getFullYear()}-${String(billDateObj.getMonth() + 1).padStart(2, '0')}-${String(billDateObj.getDate()).padStart(2, '0')}`;
  assert.equal(core.filterBillsByDate(released.bills, billIsoDate).length, 1);
  assert.equal(core.filterBillsByDate(released.bills, '2020-01-01').length, 0);

  const stats = core.computeDailySalesStats([], released.bills, billIsoDate);
  assert.equal(stats.completedCount, 1);
  assert.equal(stats.settledCount, 1);
  assert.equal(stats.pendingCount, 0);
  assert.equal(stats.revenue, 399);
  assert.equal(stats.pendingAmount, 0);

  // Bill text & RFC-4180 CSV ledger export
  const billText = core.buildBillText(released.updated);
  assert.match(billText, /Bill No: BILL-VC-1001/);
  assert.match(billText, /Discount: -₹20/);
  assert.match(billText, /Tax \(5%\): ₹19/);
  assert.match(billText, /Grand Total: ₹399/);
  assert.match(billText, /UPI Recorded \(Manual\)/);

  const csv = core.buildBillsCsv(released.bills);
  const lines = csv.split('\n');
  assert.equal(lines.length, 2);
  assert.match(lines[0], /^Bill Number,Order ID,Order Type,Table,Customer/);
  assert.match(lines[1], /BILL-VC-1001/);
  assert.match(lines[1], /"Aarav, ""VIP"""/);
  assert.match(lines[1], /UPI Recorded \(Manual\)/);

  // Zero external QR server dependency
  assert.equal(/api\.qrserver\.com/i.test(v4Html + v4AppJs), false);
});

test('V4 Party & Function enquiry record creation and owner status workflow work accurately', () => {
  const t0 = 1760000000000;
  const enquiry = core.createPartyEnquiryRecord({
    customerName: 'Priya Verma',
    phone: '9876543210',
    partyType: 'Ring Ceremony',
    eventDate: '2026-12-25',
    guestCount: 80,
    foodPreferences: 'Pure Veg Thali, Paneer Starters, Eggless Cake',
    specialRequirements: 'Evening slot 7 PM',
    now: t0,
    seq: 1
  });
  assert.equal(enquiry.status, 'new', 'Party enquiry must start as new until owner confirms');
  assert.equal(enquiry.guestCount, 80);
  assert.match(enquiry.foodPreferences, /Pure Veg Thali/);
  assert.match(enquiry.message, /Food Preferences: Pure Veg Thali/);

  const step1 = core.updatePartyEnquiryStatusList([enquiry], enquiry.id, 'contacted', t0 + 1000);
  assert.equal(step1.updated?.status, 'contacted');
  const step2 = core.updatePartyEnquiryStatusList(step1.enquiries, enquiry.id, 'confirmed', t0 + 2000);
  assert.equal(step2.updated?.status, 'confirmed');
  const invalid = core.updatePartyEnquiryStatusList(step2.enquiries, enquiry.id, 'hacked', t0 + 3000);
  assert.equal(invalid.updated, null);
});

test('V4 Full-Screen Table Ordering and Online Ordering Panel structure and mode resolver work accurately', () => {
  const v4Css = fs.readFileSync(path.join(V4_DIR, 'style.css'), 'utf8');

  // Full-screen markup & controls exist cleanly
  assert.match(v4Html, /id="orderingFullscreenBtn"/);
  assert.match(v4Html, /id="menuFullscreenBtn"/);
  assert.match(v4Html, /id="modeOnlineBtn"/);
  assert.match(v4Html, /id="modeTableBtn"/);
  assert.match(v4Html, /id="onlineDeliveryBtn"/);
  assert.match(v4Html, /id="onlineTakeawayBtn"/);
  assert.match(v4Html, /id="orderingTableStrip"/);
  assert.match(v4Html, /id="orderingMenuGrid"/);
  assert.match(v4Html, /id="orderingSearchInput"/);

  // Full-screen CSS rules apply edge-to-edge width and immersive fullscreen mode
  assert.match(v4Css, /\.ordering-wrap\s*\{[\s\S]*max-width:\s*100%/);
  assert.match(v4Css, /body\.ordering-fullscreen\s+#netbar/);
  assert.match(v4Css, /\.ordering-workspace\s*\{[\s\S]*grid-template-columns:/);

  // Pure resolveOrderingPanelMode helper accurately classifies Table vs Online modes
  assert.deepEqual(core.resolveOrderingPanelMode('Dine-in / Table Service', '4'), {
    mode: 'table',
    orderType: 'Dine-in / Table Service',
    fulfillment: 'table',
    tableNumber: 4
  });
  assert.deepEqual(core.resolveOrderingPanelMode('Dine-in / Table Service', '99'), {
    mode: 'table',
    orderType: 'Dine-in / Table Service',
    fulfillment: 'table',
    tableNumber: null
  });
  assert.deepEqual(core.resolveOrderingPanelMode('Takeaway / Pickup', '4'), {
    mode: 'online',
    orderType: 'Takeaway / Pickup',
    fulfillment: 'takeaway',
    tableNumber: null
  });
  assert.deepEqual(core.resolveOrderingPanelMode('Home Delivery', ''), {
    mode: 'online',
    orderType: 'Home Delivery',
    fulfillment: 'delivery',
    tableNumber: null
  });
});

test('V4 dish visuals, descriptions, 27-category home coverage, SEO assets, and Firebase Rules/Indexes/Functions validator work cleanly', () => {
  const raw = JSON.parse(v4MenuBuf.toString('utf8'));
  const normalized = core.normalizeMenuData(raw);
  const allFiles = new Set(walkFiles(V4_DIR));

  // Every single one of 181 dishes resolves to a valid crisp .webp asset and pure-veg description
  for (const item of normalized.items) {
    const visual = core.getDishVisual(item);
    assert.ok(allFiles.has(visual.src), `Missing dish visual src ${visual.src} for ${item.name}`);
    assert.ok(allFiles.has(visual.srcSm), `Missing dish visual srcSm ${visual.srcSm} for ${item.name}`);
    const desc = core.getDishDescription(item);
    assert.equal(typeof desc, 'string');
    assert.ok(desc.length >= 15, `Description too short for ${item.id}`);
  }

  // Remaining 15 categories beyond 12 featured hero cards appear cleanly for Home strip
  const extras = core.getExtraHomepageCategories(normalized.items);
  assert.equal(extras.length, 15);
  assert.equal(
    core.FEATURED_HOME_CATEGORIES.length + extras.length,
    normalized.categories.length
  );

  // SEO files, JSON-LD, password reset & promo banner controls exist cleanly
  assert.equal(fs.existsSync(path.join(V4_DIR, 'robots.txt')), true);
  assert.equal(fs.existsSync(path.join(V4_DIR, 'sitemap.xml')), true);
  assert.match(v4Html, /"@type":\s*"Restaurant"/);
  assert.match(v4Html, /id="livePromoBanner"/);
  assert.match(v4Html, /id="extraCategoriesStrip"/);
  assert.match(v4Html, /id="offersSection"/);
  assert.match(v4Html, /id="storySection"/);
  assert.match(v4Html, /id="testimonialsSection"/);
  assert.match(v4Html, /id="custForgotPwdBtn"/);
  assert.match(v4Html, /id="staffForgotPwdBtn"/);
  assert.match(v4Html, /id="assignRoleForm"/);
  assert.match(v4Html, /id="settingPromoHeadline"/);
  assert.match(v4Html, /id="settingPromoActive"/);

  // Storage rules, composite indexes & firebase.json configuration exist and parse cleanly
  const storageRules = fs.readFileSync(path.join(ROOT, 'storage.rules'), 'utf8');
  assert.match(storageRules, /request\.auth\.token\.role == 'owner'/);
  assert.match(storageRules, /allow read, write: if false;/);

  const indexesJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'firestore.indexes.json'), 'utf8'));
  assert.ok(Array.isArray(indexesJson.indexes) && indexesJson.indexes.length >= 4);

  const firebaseJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'firebase.json'), 'utf8'));
  assert.equal(firebaseJson.firestore.rules, 'firestore.rules');
  assert.equal(firebaseJson.firestore.indexes, 'firestore.indexes.json');
  assert.equal(firebaseJson.storage.rules, 'storage.rules');
  assert.ok(Array.isArray(firebaseJson.functions) && firebaseJson.functions[0].source === 'functions');

  // Server-side Cloud Function authoritative order pricing & >4 item validation
  const validator = require(path.join(ROOT, 'functions', 'order-validator.js'));
  const sixItems = [
    { id: 'dish-1', qty: 1, price: 1, lineTotal: 1 }, // forged low price must be ignored
    { id: 'dish-2', qty: 2 },
    { id: 'dish-18', qty: 1 },
    { id: 'dish-127', qty: 1 },
    { id: 'dish-151', qty: 1 },
    { id: 'dish-180', qty: 1 } // MRP item
  ];
  const validated = validator.validateAndPriceOrder(
    {
      id: 'VC-9001',
      guest: 'Rohan Sharma',
      phone: '9876543210',
      orderType: 'Home Delivery',
      address: 'Katara Market, Malpura, Agra',
      items: sixItems
    },
    normalized.items,
    { uid: 'cust-99', isAnonymous: false, taxPercent: 5 }
  );

  // Authoritative subtotal ignores forged client price=1 and sums real menu prices
  const typedItems = normalized.items as Array<{ id: string; price: number | null }>;
  const itemById = new Map<string, { id: string; price: number | null }>(
    typedItems.map(d => [d.id, d])
  );
  const expectedSub =
    Number(itemById.get('dish-1')!.price) * 1 +
    Number(itemById.get('dish-2')!.price) * 2 +
    Number(itemById.get('dish-18')!.price) * 1 +
    Number(itemById.get('dish-127')!.price) * 1 +
    Number(itemById.get('dish-151')!.price) * 1;
  assert.equal(validated.subtotal, expectedSub);
  assert.equal(validated.taxAmount, Math.round((expectedSub * 5) / 100));
  assert.equal(validated.grandTotal, expectedSub + validated.taxAmount);
  assert.equal(validated.mrpUnits, 1);
  assert.equal(validated.status, 'received');
  assert.equal(validated.isGuest, false);

  assert.throws(
    () =>
      validator.validateAndPriceOrder(
        { guest: 'Bad', phone: '12345', orderType: 'Takeaway / Pickup', items: [{ id: 'dish-1', qty: 1 }] },
        normalized.items
      ),
    /10-digit Indian mobile/
  );

  // Staff role assignment validator blocks anonymous tokens, non-owners, and owner self-demotion
  assert.throws(
    () =>
      validator.validateStaffRoleAssignment(
        { role: 'owner', firebase: { sign_in_provider: 'anonymous' } },
        'chef@vansh.in',
        'kitchen',
        ''
      ),
    /Anonymous accounts cannot assign/
  );
  assert.throws(
    () => validator.validateStaffRoleAssignment({ role: 'manager' }, 'chef@vansh.in', 'kitchen', 'mgr@vansh.in'),
    /Only a verified owner/
  );
  assert.throws(
    () => validator.validateStaffRoleAssignment({ role: 'owner' }, 'owner@vansh.in', 'kitchen', 'owner@vansh.in'),
    /Self-demotion is blocked/
  );
  assert.deepEqual(
    validator.validateStaffRoleAssignment({ role: 'owner' }, ' Kitchen@Vansh.in ', 'kitchen', 'owner@vansh.in'),
    { email: 'kitchen@vansh.in', role: 'kitchen' }
  );
  assert.deepEqual(
    validator.buildMergedStaffClaims({ branch: 'malpura', role: 'waiter' }, 'owner'),
    { branch: 'malpura', role: 'owner' }
  );
  assert.deepEqual(
    validator.buildMergedStaffClaims({ branch: 'malpura', role: 'kitchen' }, 'customer'),
    { branch: 'malpura' }
  );
  assert.equal(validator.buildMergedStaffClaims({ role: 'kitchen' }, 'customer'), null);

  const functionsIndexSrc = fs.readFileSync(path.join(ROOT, 'functions', 'index.js'), 'utf8');
  assert.match(functionsIndexSrc, /userRecord\.disabled/);
  assert.match(functionsIndexSrc, /userRecord\.emailVerified/);
  assert.match(functionsIndexSrc, /buildMergedStaffClaims/);
  assert.match(v4FirebaseJs, /persistencePromise\s*=\s*setPersistence\(auth,\s*browserLocalPersistence\)/);
  assert.match(v4FirebaseJs, /persistencePromise\.then\(\(\)\s*=>\s*\{\s*onIdTokenChanged/);
  assert.match(v4AppJs, /addEventListener\('pageshow'/);
  assert.match(v4AppJs, /addEventListener\('visibilitychange'/);

  // Dish visual resolver maps every specialty dish to authentic dish-specific photography
  assert.equal(
    core.getDishVisual({ id: 'dish-3', name: 'Veggie Burger with Cheese French Fries', category: 'Burger' }).src,
    './assets/images/cat-burger.webp'
  );
  assert.equal(
    core.getDishVisual({ id: 'dish-9', name: 'French Fries', category: 'Burger' }).src,
    './assets/images/dish-fries-nachos.webp'
  );
  assert.equal(
    core.getDishVisual({ id: 'dish-29', name: 'Garlic Bread with Cheese', category: 'Sides' }).src,
    './assets/images/cat-garlic-sides.webp'
  );
  assert.equal(
    core.getDishVisual({ id: 'dish-32', name: 'Saucy Veg Hot Dog', category: 'Veg. Hot Dog' }).src,
    './assets/images/cat-hotdog.webp'
  );
  assert.equal(
    core.getDishVisual({ id: 'dish-48', name: 'Cream of Tomato', category: 'Soup' }).src,
    './assets/images/cat-soup.webp'
  );
  assert.equal(
    core.getDishVisual({ id: 'dish-74', name: 'Manchurian in Gravy', category: 'Main Course' }).src,
    './assets/images/dish-manchurian-sizzler.webp'
  );
  assert.equal(
    core.getDishVisual({ id: 'dish-77', name: 'Soupy Noodles', category: 'Main Course' }).src,
    './assets/images/cat-soup-noodles.webp'
  );
  assert.equal(
    core.getDishVisual({ id: 'dish-87', name: 'Hot Coffee', category: 'Coffee' }).src,
    './assets/images/cat-coffee-chai.webp'
  );
  assert.equal(
    core.getDishVisual({ id: 'dish-90', name: 'Orio Milk Shake', category: 'Milk Shakes' }).src,
    './assets/images/cat-milkshakes.webp'
  );
  assert.equal(
    core.getDishVisual({ id: 'dish-98', name: 'Mango Milk Shake', category: 'Milk Shakes' }).src,
    './assets/images/dish-fruit-shakes.webp'
  );
  assert.equal(
    core.getDishVisual({ id: 'dish-109', name: 'Orange Juice', category: 'Juice' }).src,
    './assets/images/cat-juice.webp'
  );
  assert.equal(
    core.getDishVisual({ id: 'dish-113', name: 'Pine Apple Cake 1 kg', category: 'Cakes Without Egg' }).src,
    './assets/images/dish-fruit-cake.webp'
  );
  assert.equal(
    core.getDishVisual({ id: 'dish-118', name: 'Black Forest Cake 1 kg', category: 'Cakes Without Egg' }).src,
    './assets/images/cat-eggless-cakes.webp'
  );
  assert.equal(
    core.getDishVisual({ id: 'dish-128', name: 'Roasted Papad', category: 'Papad & Sides' }).src,
    './assets/images/dish-papad-raita.webp'
  );
  assert.equal(
    core.getDishVisual({ id: 'dish-143', name: 'Chole Bhature', category: 'Indian Food' }).src,
    './assets/images/cat-chole-feast.webp'
  );
  assert.equal(
    core.getDishVisual({ id: 'dish-153', name: 'Palak Paneer', category: 'Indian Food' }).src,
    './assets/images/dish-palak-sabzi.webp'
  );
  assert.equal(
    core.getDishVisual({ id: 'dish-176', name: 'Masala Chai', category: 'Beverages' }).src,
    './assets/images/cat-coffee-chai.webp'
  );

  for (const item of normalized.items) {
    const vis = core.getDishVisual(item);
    assert.ok(vis.src.startsWith('./assets/images/'), `Missing image for ${item.id}: ${item.name}`);
    const fullDiskPath = path.join(V4_DIR, vis.src.replace(/^\.\//, ''));
    const smDiskPath = path.join(V4_DIR, (vis.srcSm || vis.src).replace(/^\.\//, ''));
    assert.equal(fs.existsSync(fullDiskPath), true, `Full image missing on disk for ${item.id}: ${fullDiskPath}`);
    assert.equal(fs.existsSync(smDiskPath), true, `Small image missing on disk for ${item.id}: ${smDiskPath}`);
  }
});

test('scripts/set-staff-claim.mjs enforces vansh-cuisine-360, email verification, claim preservation, and --check diagnostics', async () => {
  const claimCli = await import('../scripts/set-staff-claim.mjs');
  const scriptSrc = fs.readFileSync(path.join(ROOT, 'scripts', 'set-staff-claim.mjs'), 'utf8');

  // 1. Project ID locked to vansh-cuisine-360 & no embedded secrets
  assert.equal(claimCli.EXPECTED_PROJECT_ID, 'vansh-cuisine-360');
  assert.equal(claimCli.PRIMARY_OWNER_EMAIL, 'vanshcuisine@gmail.com');
  assert.doesNotMatch(scriptSrc, /BEGIN PRIVATE KEY|AIzaSy/);

  assert.deepEqual(claimCli.validateProjectContext({}), {
    projectId: 'vansh-cuisine-360',
    credentialSource: 'application_default_credentials'
  });
  assert.throws(
    () => claimCli.validateProjectContext({ GOOGLE_CLOUD_PROJECT: 'wrong-project' }),
    /Project mismatch/
  );
  assert.throws(
    () =>
      claimCli.validateProjectContext(
        { GOOGLE_APPLICATION_CREDENTIALS: '/tmp/fake-sa.json' },
        () => true,
        (() => JSON.stringify({ type: 'service_account', project_id: 'other-project', private_key: 'SECRET' })) as unknown as typeof fs.readFileSync
      ),
    /does not match expected "vansh-cuisine-360"/
  );
  assert.deepEqual(
    claimCli.validateProjectContext(
      { GOOGLE_APPLICATION_CREDENTIALS: '/tmp/good-sa.json' },
      () => true,
      (() => JSON.stringify({ type: 'service_account', project_id: 'vansh-cuisine-360' })) as unknown as typeof fs.readFileSync
    ),
    {
      projectId: 'vansh-cuisine-360',
      credentialSource: 'service_account_file'
    }
  );

  // 2. Email verification, disabled account, identity match, and anonymous rejection
  assert.throws(
    () =>
      claimCli.verifyUserAccountForRole(
        { uid: 'u1', email: 'vanshcuisine@gmail.com', emailVerified: false, disabled: false, providerData: [{ providerId: 'password' }] },
        'vanshcuisine@gmail.com',
        'owner'
      ),
    /emailVerified is false/
  );
  assert.throws(
    () =>
      claimCli.verifyUserAccountForRole(
        { uid: 'u1', email: 'vanshcuisine@gmail.com', emailVerified: true, disabled: true, providerData: [{ providerId: 'google.com' }] },
        'vanshcuisine@gmail.com',
        'owner'
      ),
    /is disabled/
  );
  assert.throws(
    () =>
      claimCli.verifyUserAccountForRole(
        { uid: 'u1', email: 'other@gmail.com', emailVerified: true, disabled: false, providerData: [{ providerId: 'google.com' }] },
        'vanshcuisine@gmail.com',
        'owner'
      ),
    /identity mismatch/
  );
  assert.throws(
    () =>
      claimCli.verifyUserAccountForRole(
        { uid: 'u-anon', email: 'vanshcuisine@gmail.com', emailVerified: true, disabled: false, providerData: [] },
        'vanshcuisine@gmail.com',
        'owner'
      ),
    /no linked sign-in providers/
  );

  const verifiedIdentity = claimCli.verifyUserAccountForRole(
    {
      uid: 'owner-uid-1',
      email: 'vanshcuisine@gmail.com',
      emailVerified: true,
      disabled: false,
      providerData: [{ providerId: 'google.com' }]
    },
    'vanshcuisine@gmail.com',
    'owner'
  );
  assert.equal(verifiedIdentity.isPrimaryOwnerAccount, true);
  assert.deepEqual(verifiedIdentity.providers, ['google.com']);

  // 3. Existing custom claims preservation & clean customer demotion
  assert.deepEqual(
    claimCli.buildNextCustomClaims({ branch: 'agra-main', tier: 'vip' }, 'owner'),
    { branch: 'agra-main', tier: 'vip', role: 'owner' }
  );
  assert.deepEqual(
    claimCli.buildNextCustomClaims({ branch: 'agra-main', role: 'kitchen' }, 'customer'),
    { branch: 'agra-main' }
  );
  assert.equal(claimCli.buildNextCustomClaims({ role: 'kitchen' }, 'customer'), null);

  // 4. --check argument parsing (either order) & verification output
  assert.deepEqual(claimCli.parseCliArgs(['--check', 'vanshcuisine@gmail.com']), {
    help: false,
    checkOnly: true,
    email: 'vanshcuisine@gmail.com',
    role: ''
  });
  assert.deepEqual(claimCli.parseCliArgs(['vanshcuisine@gmail.com', '--check']), {
    help: false,
    checkOnly: true,
    email: 'vanshcuisine@gmail.com',
    role: ''
  });

  const ownerReport = claimCli.buildCheckReport({
    uid: 'owner-uid-1',
    email: 'vanshcuisine@gmail.com',
    emailVerified: true,
    disabled: false,
    providerData: [{ providerId: 'google.com' }],
    customClaims: { role: 'owner', branch: 'agra-main' }
  });
  assert.equal(ownerReport.projectId, 'vansh-cuisine-360');
  assert.equal(ownerReport.effectiveRole, 'owner');
  assert.equal(ownerReport.kitchenDashboardAccess, true);
  assert.equal(ownerReport.ownerPortalAccess, true);
  assert.equal(ownerReport.isPrimaryOwnerEmail, true);
  assert.deepEqual(ownerReport.customClaims, { role: 'owner', branch: 'agra-main' });

  const missingClaimReport = claimCli.buildCheckReport({
    uid: 'owner-uid-1',
    email: 'vanshcuisine@gmail.com',
    emailVerified: true,
    disabled: false,
    providerData: [{ providerId: 'google.com' }],
    customClaims: {}
  });
  assert.equal(missingClaimReport.effectiveRole, 'customer');
  assert.equal(missingClaimReport.kitchenDashboardAccess, false);
  assert.equal(missingClaimReport.ownerPortalAccess, false);
});

test('WhatsApp Ordering, PDF Invoice generation, Cloud API payload, webhook HMAC verification, and Invoice Rules/Indexes work cleanly', async () => {
  const pdfMod = require(path.join(ROOT, 'functions', 'pdf-invoice.js'));
  const waMod = require(path.join(ROOT, 'functions', 'whatsapp-service.js'));
  const validator = require(path.join(ROOT, 'functions', 'order-validator.js'));
  const indexesJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'firestore.indexes.json'), 'utf8'));
  const rawMenu = JSON.parse(v4MenuBuf.toString('utf8'));
  const normalized = core.normalizeMenuData(rawMenu);

  // 1. Official WhatsApp contact & phone E.164 normalization
  assert.equal(waMod.OFFICIAL_WHATSAPP_NUMBER, '919368576483');
  assert.equal(core.WA_NUMBER, '919368576483');
  assert.equal(core.CALL_NUMBER, '918104689152');
  assert.equal(waMod.formatWhatsAppE164('9876543210'), '919876543210');
  assert.equal(waMod.formatWhatsAppE164('+91 98765-43210'), '919876543210');
  assert.equal(waMod.formatWhatsAppE164('09876543210'), '919876543210');
  assert.equal(waMod.formatWhatsAppE164('12345'), null);
  assert.equal(core.formatWhatsAppPhone('9876543210'), '919876543210');
  assert.equal(core.formatWhatsAppPhone('12345'), '');
  assert.ok(core.buildWhatsAppCustomerUrl('9876543210', 'Hi').startsWith('https://wa.me/919876543210?text='));
  assert.ok(core.buildWhatsAppCustomerUrl('invalid', 'Hi').startsWith('https://wa.me/919368576483?text='));

  // 2. Order validator handles explicit whatsappPhone, defaults to phone, rejects bad WhatsApp, and preserves opt-in
  const explicitWa = validator.validateAndPriceOrder(
    {
      id: 'VC-7701',
      guest: 'Neha Agarwal',
      phone: '9876543210',
      whatsappPhone: '9811223344',
      whatsappOptIn: true,
      orderType: 'Takeaway / Pickup',
      items: [{ id: 'dish-127', qty: 2 }]
    },
    normalized.items,
    { uid: 'cust-77', isAnonymous: false }
  );
  assert.equal(explicitWa.whatsappPhone, '9811223344');
  assert.equal(explicitWa.whatsappOptIn, true);

  const defaultWa = validator.validateAndPriceOrder(
    {
      id: 'VC-7702',
      guest: 'Neha Agarwal',
      phone: '9876543210',
      whatsappOptIn: false,
      orderType: 'Takeaway / Pickup',
      items: [{ id: 'dish-127', qty: 1 }]
    },
    normalized.items
  );
  assert.equal(defaultWa.whatsappPhone, '9876543210');
  assert.equal(defaultWa.whatsappOptIn, false);

  assert.throws(
    () =>
      validator.validateAndPriceOrder(
        {
          guest: 'Bad WA',
          phone: '9876543210',
          whatsappPhone: '123',
          orderType: 'Takeaway / Pickup',
          items: [{ id: 'dish-127', qty: 1 }]
        },
        normalized.items
      ),
    /10-digit Indian WhatsApp mobile number/
  );

  // 3. Server & client PDF-1.4 invoice buffer & token HMAC roundtrip
  const sampleInvoice = {
    id: 'INV-VC-7701',
    invoiceNumber: 'INV-VC-7701',
    billNumber: 'BILL-VC-7701',
    orderId: 'VC-7701',
    guest: 'Neha Agarwal',
    phone: '9876543210',
    whatsappRecipient: '919811223344',
    orderType: 'Takeaway / Pickup',
    gstNumber: '09AABCV1234F1Z5',
    items: [{ name: 'Paneer Butter Masala', qty: 2, price: 200, lineTotal: 400 }],
    subtotal: 400,
    discount: 20,
    taxPercent: 5,
    taxAmount: 19,
    grandTotal: 399,
    paymentStatus: 'UPI Recorded (Manual)',
    paymentMethod: 'UPI',
    invoiceUrl: 'https://us-central1-vansh-cuisine-360.cloudfunctions.net/downloadInvoicePdf?invoiceId=INV-VC-7701'
  };

  const serverPdf = pdfMod.buildInvoicePdfBuffer(sampleInvoice);
  assert.ok(Buffer.isBuffer(serverPdf));
  const serverPdfStr = serverPdf.toString('latin1');
  assert.ok(serverPdfStr.startsWith('%PDF-1.4'));
  assert.match(serverPdfStr, /%%EOF\s*$/);
  assert.match(serverPdfStr, /INV-VC-7701/);
  assert.match(serverPdfStr, /09AABCV1234F1Z5/);
  assert.match(serverPdfStr, /Paneer Butter Masala/);
  assert.match(serverPdfStr, /UPI Recorded \\\(Manual\\\)/);
  assert.match(serverPdfStr, /Call: \+91 81046 89152/);
  assert.match(serverPdfStr, /WhatsApp: \+91 93685 76483/);
  assert.equal(/93685\s*76489/.test(serverPdfStr), false);

  const rawToken = pdfMod.generateInvoiceAccessToken();
  const tokenHash = pdfMod.hashInvoiceAccessToken(rawToken, 'unit-test-secret');
  assert.equal(pdfMod.verifyInvoiceAccessToken(rawToken, tokenHash, 'unit-test-secret'), true);
  assert.equal(pdfMod.verifyInvoiceAccessToken(rawToken + 'x', tokenHash, 'unit-test-secret'), false);
  assert.equal(pdfMod.verifyInvoiceAccessToken(rawToken, tokenHash, 'wrong-secret'), false);

  // Client invoice builder, PDF Uint8Array generator, confirmed order stage, & delivery KPI stats
  const clientInv = core.buildClientInvoiceRecord(
    {
      id: 'VC-7701',
      orderId: 'VC-7701',
      billNumber: 'BILL-VC-7701',
      guest: 'Neha Agarwal',
      phone: '9876543210',
      whatsappPhone: '9811223344',
      items: [{ name: 'Paneer Butter Masala', qty: 2, price: 200, lineTotal: 400 }],
      subtotal: 400,
      discount: 20,
      taxPercent: 5,
      paymentStatus: 'UPI Recorded (Manual)'
    },
    { gstNumber: '09aabcv1234f1z5', restaurantLegalName: 'VANSH CUISINE 360' }
  );
  assert.equal(clientInv.id, 'INV-VC-7701');
  assert.equal(clientInv.recipientE164, '919811223344');
  assert.equal(clientInv.gstNumber, '09AABCV1234F1Z5');
  assert.equal(clientInv.grandTotal, 399);

  const clientPdfBytes = core.buildInvoicePdfBytes(clientInv);
  assert.ok(clientPdfBytes instanceof Uint8Array);
  const clientPdfText = Buffer.from(clientPdfBytes).toString('latin1');
  assert.ok(clientPdfText.startsWith('%PDF-1.4'));
  assert.match(clientPdfText, /%%EOF$/);
  assert.match(clientPdfText, /INV-VC-7701/);
  assert.match(clientPdfText, /Call: \+91 81046 89152/);
  assert.match(clientPdfText, /WhatsApp: \+91 93685 76483/);
  assert.equal(/93685\s*76489/.test(clientPdfText), false);
  const billText = core.buildBillText(clientInv, clientInv);
  assert.match(billText, /Call: \+91 81046 89152/);
  assert.match(billText, /WhatsApp Ordering & Support: \+91 93685 76483/);
  assert.equal(/93685\s*76489/.test(billText), false);

  const confirmedRes = core.advanceOrderStatus([{ id: 'VC-7701', status: 'received' }], 'VC-7701', 'confirmed', 1760000000000);
  assert.equal(confirmedRes.updated?.status, 'confirmed');

  const invStats = core.computeInvoiceDeliveryStats([
    { deliveryStatus: 'delivered' },
    { deliveryStatus: 'sent' },
    { deliveryStatus: 'fallback_manual' },
    { deliveryStatus: 'failed' },
    { deliveryStatus: 'generated' }
  ]);
  assert.deepEqual(invStats, {
    totalCount: 5,
    deliveredCount: 1,
    sentCount: 1,
    deliveredOrSentCount: 2,
    fallbackCount: 1,
    failedCount: 1,
    pendingCount: 1,
    pendingOrFallbackCount: 2
  });

  // 4. WhatsApp Cloud API config, honest fallback_manual, template payload & webhook HMAC
  const unconfigured = waMod.getWhatsAppConfigStatus({});
  assert.equal(unconfigured.configured, false);
  assert.deepEqual(unconfigured.missing, ['WHATSAPP_ACCESS_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID']);

  const configured = waMod.getWhatsAppConfigStatus({
    WHATSAPP_ACCESS_TOKEN: 'secret-token',
    WHATSAPP_PHONE_NUMBER_ID: '12345678901234',
    WHATSAPP_VERIFY_TOKEN: 'verify-me',
    WHATSAPP_APP_SECRET: 'app-secret'
  });
  assert.equal(configured.configured, true);
  assert.equal(configured.webhookConfigured, true);
  assert.equal(configured.phoneNumberIdMasked, '***1234');

  const fallbackSend = await waMod.sendCustomerInvoiceViaWhatsApp({
    invoice: sampleInvoice,
    pdfBuffer: serverPdf,
    env: {}
  });
  assert.equal(fallbackSend.status, 'fallback_manual');
  assert.equal(fallbackSend.recipientE164, '919811223344');
  assert.ok(fallbackSend.manualWaUrl.startsWith('https://wa.me/919811223344?text='));

  const optedOutSend = await waMod.sendCustomerInvoiceViaWhatsApp({
    invoice: { ...sampleInvoice, whatsappOptIn: false },
    pdfBuffer: serverPdf,
    env: {}
  });
  assert.equal(optedOutSend.status, 'opted_out');

  const tpl = waMod.buildWhatsAppTemplatePayload({
    toE164: '919811223344',
    mediaId: 'media-999',
    filename: 'INV-VC-7701.pdf',
    customerName: 'Neha Agarwal',
    invoiceNumber: 'INV-VC-7701',
    orderId: 'VC-7701',
    totalFormatted: '₹399',
    paymentStatus: 'UPI Recorded (Manual)'
  });
  assert.equal(tpl.to, '919811223344');
  assert.equal(tpl.template.components[0].parameters[0].document.id, 'media-999');

  const webhookBody = JSON.stringify({
    entry: [
      {
        changes: [
          {
            value: {
              statuses: [{ id: 'wamid.123', recipient_id: '919811223344', status: 'delivered', timestamp: '1760000100' }]
            }
          }
        ]
      }
    ]
  });
  const goodSig = 'sha256=' + crypto.createHmac('sha256', 'my-app-secret').update(webhookBody).digest('hex');
  assert.equal(waMod.verifyMetaWebhookSignature(webhookBody, goodSig, 'my-app-secret').ok, true);
  assert.equal(waMod.verifyMetaWebhookSignature(webhookBody, 'sha256=' + '0'.repeat(64), 'my-app-secret').ok, false);
  const parsedEvents = waMod.parseWebhookStatusEvents(JSON.parse(webhookBody));
  assert.equal(parsedEvents.length, 1);
  assert.equal(parsedEvents[0].messageId, 'wamid.123');
  assert.equal(parsedEvents[0].status, 'delivered');

  // 5. Firestore Rules & Composite Indexes include confirmed stage, /invoices, /whatsappLogs
  assert.match(firestoreRules, /'confirmed'/);
  assert.match(firestoreRules, /match\s+\/invoices\/\{invoiceId\}/);
  assert.match(firestoreRules, /match\s+\/whatsappLogs\/\{logId\}/);
  assert.ok(indexesJson.indexes.some((idx: { collectionGroup: string }) => idx.collectionGroup === 'invoices'));
  assert.ok(indexesJson.indexes.some((idx: { collectionGroup: string }) => idx.collectionGroup === 'whatsappLogs'));
});

test('Meta WhatsApp Business App Coexistence OAuth, webhook echoes/history, Firestore rules, and Owner UI work cleanly', async () => {
  const coexMod = require(path.join(ROOT, 'functions', 'whatsapp-coexistence.js'));
  const waMod = require(path.join(ROOT, 'functions', 'whatsapp-service.js'));
  const indexesJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'firestore.indexes.json'), 'utf8'));

  // 1. Exact project, official number, permissions, webhook fields & URLs
  assert.equal(coexMod.EXPECTED_PROJECT_ID, 'vansh-cuisine-360');
  assert.equal(coexMod.OFFICIAL_WHATSAPP_DISPLAY, '+91 93685 76483');
  assert.deepEqual(coexMod.REQUIRED_COEXISTENCE_PERMISSIONS, [
    'whatsapp_business_management',
    'whatsapp_business_messaging'
  ]);
  assert.deepEqual(coexMod.REQUIRED_COEXISTENCE_WEBHOOK_FIELDS, [
    'messages',
    'smb_message_echoes',
    'smb_app_state_sync',
    'history',
    'account_update'
  ]);

  const urls = coexMod.getCoexistenceUrls({});
  assert.equal(urls.oauthCallbackUrl, 'https://us-central1-vansh-cuisine-360.cloudfunctions.net/whatsappOAuthCallback');
  assert.equal(urls.webhookUrl, 'https://us-central1-vansh-cuisine-360.cloudfunctions.net/whatsappWebhook');

  // 2. Honest unconfigured Meta App status when META_APP_ID / CONFIG_ID / APP_SECRET are absent
  const unconfiguredCoex = coexMod.getCoexistenceConfigStatus({}, null);
  assert.equal(unconfiguredCoex.metaAppId, '');
  assert.equal(unconfiguredCoex.embeddedSignupReady, false);
  assert.equal(unconfiguredCoex.connected, false);
  assert.deepEqual(unconfiguredCoex.missingMetaSetup, [
    'META_APP_ID',
    'META_EMBEDDED_SIGNUP_CONFIG_ID',
    'META_APP_SECRET / WHATSAPP_APP_SECRET',
    'WHATSAPP_VERIFY_TOKEN'
  ]);

  // 3. Return origin allowlist & Embedded Signup URL generation
  assert.equal(coexMod.isAllowedReturnOrigin('https://vansh-cuisine-360.ai.studio/owner', {}), 'https://vansh-cuisine-360.ai.studio');
  assert.equal(coexMod.isAllowedReturnOrigin('https://vansh-cuisine-360.web.app', {}), 'https://vansh-cuisine-360.web.app');
  assert.equal(coexMod.isAllowedReturnOrigin('http://localhost:3000', {}), 'http://localhost:3000');
  assert.equal(coexMod.isAllowedReturnOrigin('https://evil.example.com', {}), null);

  assert.throws(
    () =>
      coexMod.buildEmbeddedSignupAuthUrl({
        appId: '',
        configId: '1234567890',
        redirectUri: urls.oauthCallbackUrl,
        state: coexMod.generateOAuthStateToken()
      }),
    /Valid META_APP_ID/
  );

  const csrfState = coexMod.generateOAuthStateToken();
  const authUrl = coexMod.buildEmbeddedSignupAuthUrl({
    appId: '123456789012345',
    configId: '987654321098765',
    redirectUri: urls.oauthCallbackUrl,
    state: csrfState
  });
  const parsedAuth = new URL(authUrl);
  assert.equal(parsedAuth.origin, 'https://www.facebook.com');
  assert.equal(parsedAuth.searchParams.get('client_id'), '123456789012345');
  assert.equal(parsedAuth.searchParams.get('config_id'), '987654321098765');
  assert.equal(parsedAuth.searchParams.get('redirect_uri'), urls.oauthCallbackUrl);
  assert.equal(parsedAuth.searchParams.get('state'), csrfState);
  assert.equal(parsedAuth.searchParams.get('override_default_response_type'), 'true');
  const extras = JSON.parse(parsedAuth.searchParams.get('extras') || '{}');
  assert.equal(extras.featureType, 'whatsapp_business_app_onboarding');
  assert.equal(extras.sessionInfoVersion, '3');

  // 4. Server-side OAuth code exchange, WABA discovery, official number +91 93685 76483 match & webhook subscription
  const mockFetch = async (targetUrl: string, opts: { method?: string } = {}) => {
    if (targetUrl.includes('/oauth/access_token')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ access_token: 'EAAG_TEST_TOKEN', token_type: 'bearer', expires_in: 5184000 })
      };
    }
    if (targetUrl.includes('/debug_token')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            is_valid: true,
            scopes: ['whatsapp_business_management', 'whatsapp_business_messaging'],
            granular_scopes: [{ scope: 'whatsapp_business_messaging', target_ids: ['WABA-360-LIVE'] }]
          }
        })
      };
    }
    if (targetUrl.includes('/WABA-360-LIVE/phone_numbers')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: [
            {
              id: 'PHONE-ID-93685',
              display_phone_number: '+91 93685 76483',
              verified_name: 'VANSH CUISINE 360',
              is_on_biz_app: true
            }
          ]
        })
      };
    }
    if (targetUrl.includes('/WABA-360-LIVE/subscribed_apps') && opts.method === 'POST') {
      return { ok: true, status: 200, json: async () => ({ success: true }) };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({ id: 'WABA-360-LIVE', name: 'VANSH CUISINE 360 Portfolio' })
    };
  };

  const tokenRes = await coexMod.exchangeOAuthCodeForToken(
    { code: 'meta-code-123', appId: '123456789012345', appSecret: 'sec-123', redirectUri: urls.oauthCallbackUrl },
    mockFetch
  );
  assert.equal(tokenRes.accessToken, 'EAAG_TEST_TOKEN');

  const connInfo = await coexMod.inspectTokenAndConnectCoexistence(
    { accessToken: tokenRes.accessToken, appId: '123456789012345', appSecret: 'sec-123' },
    mockFetch
  );
  assert.equal(connInfo.wabaId, 'WABA-360-LIVE');
  assert.equal(connInfo.phoneNumberId, 'PHONE-ID-93685');
  assert.equal(connInfo.isOnBizApp, true);
  assert.equal(connInfo.expectedNumberMatch, true);
  assert.equal(connInfo.coexistenceStatus, 'connected_coexistence');
  assert.equal(connInfo.webhookSubscribed, true);

  // Coexistence secrets automatically power invoice WhatsApp sending
  const resolved = waMod.resolveEffectiveWhatsAppEnv({}, {
    accessToken: tokenRes.accessToken,
    phoneNumberId: connInfo.phoneNumberId,
    wabaId: connInfo.wabaId
  });
  assert.equal(resolved.credentialSource, 'coexistence_oauth');
  assert.equal(resolved.phoneId, 'PHONE-ID-93685');

  const waCfgFromCoex = waMod.getWhatsAppConfigStatus({}, {
    accessToken: tokenRes.accessToken,
    phoneNumberId: connInfo.phoneNumberId,
    wabaId: connInfo.wabaId
  });
  assert.equal(waCfgFromCoex.configured, true);
  assert.equal(waCfgFromCoex.credentialSource, 'coexistence_oauth');

  // Callback HTML safely escapes untrusted messages and never uses wildcard postMessage
  const callbackHtml = coexMod.renderOAuthCallbackHtml({
    ok: false,
    returnOrigin: 'https://vansh-cuisine-360.ai.studio',
    status: 'failed',
    message: '<script>alert(1)</script>'
  });
  assert.equal(/<script>alert\(1\)<\/script>/.test(callbackHtml), false);
  assert.match(callbackHtml, /window\.opener\.postMessage\(payload, targetOrigin\)/);
  assert.equal(/postMessage\([^,]+,\s*['"]\*['"]/.test(callbackHtml), false);

  // 5. Parse inbound messages, mobile Business App echoes, chat history sync & account updates
  const coexEvents = waMod.parseWebhookCoexistenceEvents({
    entry: [
      {
        id: 'WABA-360-LIVE',
        changes: [
          {
            field: 'messages',
            value: {
              metadata: { display_phone_number: '919368576483', phone_number_id: 'PHONE-ID-93685' },
              contacts: [{ wa_id: '919876543210', profile: { name: 'Aarav' } }],
              messages: [{ id: 'wamid.in1', from: '919876543210', type: 'text', timestamp: '1760000200', text: { body: 'Send paneer menu' } }]
            }
          },
          {
            field: 'smb_message_echoes',
            value: {
              metadata: { display_phone_number: '919368576483', phone_number_id: 'PHONE-ID-93685' },
              message_echoes: [{ id: 'wamid.echo1', from: '919368576483', to: '919876543210', type: 'text', timestamp: '1760000250', text: { body: 'Sent from mobile app' } }]
            }
          },
          {
            field: 'history',
            value: {
              metadata: { display_phone_number: '919368576483', phone_number_id: 'PHONE-ID-93685' },
              history: [{ threads: [{ id: 'th-1', messages: [{ id: 'wamid.h1', from: '919876543210', to: '919368576483', type: 'text', timestamp: '1759999000', text: { body: 'Old chat' } }] }] }]
            }
          },
          {
            field: 'smb_app_state_sync',
            value: { state_sync: [{ type: 'contact', action: 'add' }] }
          },
          {
            field: 'account_update',
            value: { event: 'CAPABILITY_UPDATE', phone_number: '919368576483' }
          }
        ]
      }
    ]
  });
  assert.equal(coexEvents.messages.length, 1);
  assert.equal(coexEvents.messages[0].direction, 'inbound');
  assert.equal(coexEvents.messages[0].profileName, 'Aarav');
  assert.equal(coexEvents.echoes.length, 1);
  assert.equal(coexEvents.echoes[0].direction, 'outbound_app_echo');
  assert.equal(coexEvents.historyMessages.length, 1);
  assert.equal(coexEvents.appStateSyncCount, 1);
  assert.equal(coexEvents.accountUpdates[0].event, 'CAPABILITY_UPDATE');

  // 6. Firestore rules protect /privateSecrets & restrict /whatsappMessages to Owner/Manager
  assert.match(firestoreRules, /match\s+\/privateSecrets\/\{docId\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;/);
  assert.match(firestoreRules, /match\s+\/whatsappMessages\/\{msgId\}/);
  assert.match(firestoreRules, /'coexistence_oauth'/);
  assert.ok(indexesJson.indexes.some((idx: { collectionGroup: string }) => idx.collectionGroup === 'whatsappMessages'));

  // 7. Owner Portal Coexistence UI markup & state summarizer
  assert.match(v4Html, /id="ownerCoexistenceCard"/);
  assert.match(v4Html, /id="connectWhatsAppCoexBtn"[^>]*>Connect WhatsApp Business</);
  assert.match(v4Html, /id="coexOAuthCallbackUrl"/);
  assert.match(v4Html, /id="coexWebhookUrl"/);
  assert.match(v4Html, /id="ownerCoexMessagesList"/);

  const notConn = core.summarizeCoexistenceState({ coexistence: unconfiguredCoex }, null);
  assert.equal(notConn.connected, false);
  assert.equal(notConn.badgeLabel, 'Not Connected');
  assert.equal(notConn.metaAppIdLabel, 'Not Configured (META_APP_ID missing)');

  const activeCoex = core.summarizeCoexistenceState(
    { coexistence: { embeddedSignupReady: true, metaAppId: '123456789012345' } },
    { connected: true, isOnBizApp: true, wabaId: 'WABA-360-LIVE', phoneNumberId: 'PHONE-ID-93685', echoesCount: 3, incomingMessagesCount: 4, historySyncStatus: 'synced' }
  );
  assert.equal(activeCoex.connected, true);
  assert.equal(activeCoex.badgeLabel, 'Coexistence Active');
  assert.match(activeCoex.syncLine, /4 inbound · 3 mobile app echoes · History sync: synced/);
});

test('Daily Offers, Owner Master Menu Control, Bulk Updates, Rollback, Server Offer Pricing & Owner-Only RBAC work cleanly', () => {
  const rawMenu = JSON.parse(v4MenuBuf.toString('utf8'));
  const baseMenu = core.normalizeMenuData(rawMenu);
  const v4Css = fs.readFileSync(path.join(V4_DIR, 'style.css'), 'utf8');
  const storageRules = fs.readFileSync(path.join(ROOT, 'storage.rules'), 'utf8');
  const validator = require(path.join(ROOT, 'functions', 'order-validator.js'));

  // 1. Strict Owner-only RBAC for Menu & Daily Offers (Manager & all other roles denied)
  assert.equal(core.ROLE_PERMISSIONS.owner.canManageMenu, true);
  for (const r of ['manager', 'kitchen', 'waiter', 'delivery', 'customer', 'guest']) {
    assert.equal(core.ROLE_PERMISSIONS[r].canManageMenu, false, `${r} must not have canManageMenu permission`);
  }

  // 2. HTML UI IDs & Security Rules for Daily Offers + Master Menu Control
  assert.match(v4Html, /id="dailyOffersSection"/);
  assert.match(v4Html, /id="dailyOffersGrid"/);
  assert.match(v4Html, /id="popularDishesSection"/);
  assert.match(v4Html, /id="newArrivalsSection"/);
  assert.match(v4Html, /id="familyCombosSection"/);
  assert.match(v4Html, /id="ownerTabMenuBtn"/);
  assert.match(v4Html, /id="ownerTabOffersBtn"/);
  assert.match(v4Html, /id="ownerPaneMenu"/);
  assert.match(v4Html, /id="ownerPaneOffers"/);
  assert.match(v4Html, /id="dishEditorModal"/);
  assert.match(v4Css, /\.daily-offer-card\b/);
  assert.match(v4Css, /\.owner-menu-table\b/);

  assert.match(firestoreRules, /match\s+\/menuCatalog\/\{dishId\}/);
  assert.match(firestoreRules, /'imageSha256'/);
  assert.match(v4FirebaseJs, /imageSha256:/);
  assert.match(firestoreRules, /match\s+\/dailyOffers\/\{offerId\}/);
  assert.match(firestoreRules, /match\s+\/menuBackups\/\{backupId\}/);
  assert.match(firestoreRules, /match\s+\/menuAuditLogs\/\{logId\}/);
  assert.match(storageRules, /match\s+\/public\/menu-images\/\{fileName\}/);
  assert.match(storageRules, /isOwnerWriteRole\(\)/);

  // 3. Safe image URL validation blocks javascript:/data: XSS schemes
  assert.equal(core.isSafeImageUrl('./assets/images/cat-pizza.webp'), true);
  assert.equal(core.isSafeImageUrl('https://firebasestorage.googleapis.com/v0/b/vansh-cuisine-360/o/test.webp'), true);
  assert.equal(core.isSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(core.isSafeImageUrl('data:text/html,<script>alert(1)</script>'), false);

  // 4. Offer Pricing & Lifecycle Engine (active, scheduled, expired, sold-out, inactive dish)
  assert.equal(core.DAILY_OFFER_TYPES.length, 8);
  const pctCalc = core.calculateOfferPricing(200, 'percent', 25);
  assert.equal(pctCalc.valid, true);
  assert.equal(pctCalc.offerPrice, 150);
  assert.equal(pctCalc.discountPercent, 25);

  const flatCalc = core.calculateOfferPricing(200, 'fixed', 30);
  assert.equal(flatCalc.valid, true);
  assert.equal(flatCalc.offerPrice, 170);
  assert.equal(flatCalc.discountPercent, 15);

  const tNow = 1760000000000;
  const activeOffer = {
    id: 'OFFER-ACTIVE',
    offerType: "Today's Special Offer",
    dishId: 'dish-151',
    dishName: 'Paneer Butter Masala',
    originalPrice: 170,
    discountType: 'percent',
    discountValue: 20,
    offerPrice: 136,
    discountPercent: 20,
    startAt: tNow - 3600000,
    expiresAt: tNow + 3600000,
    maxQty: 20,
    remainingQty: 12,
    active: true
  };
  const expiredOffer = { ...activeOffer, id: 'OFFER-EXP', startAt: tNow - 7200000, expiresAt: tNow - 1000, offerPrice: 99 };
  const scheduledOffer = { ...activeOffer, id: 'OFFER-SCHED', startAt: tNow + 3600000, expiresAt: tNow + 7200000, offerPrice: 80 };
  const soldOutOffer = { ...activeOffer, id: 'OFFER-SOLD', remainingQty: 0, offerPrice: 70 };
  const disabledOffer = { ...activeOffer, id: 'OFFER-OFF', active: false, offerPrice: 60 };

  assert.equal(core.getOfferLifecycleStatus(activeOffer, tNow), 'active');
  assert.equal(core.getOfferLifecycleStatus(expiredOffer, tNow), 'expired');
  assert.equal(core.getOfferLifecycleStatus(scheduledOffer, tNow), 'scheduled');
  assert.equal(core.getOfferLifecycleStatus(soldOutOffer, tNow), 'sold_out');
  assert.equal(core.getOfferLifecycleStatus(disabledOffer, tNow), 'disabled');
  assert.equal(core.isOfferActiveAt(activeOffer, tNow), true);
  assert.equal(core.isOfferActiveAt(expiredOffer, tNow), false);
  assert.equal(core.isOfferActiveAt(activeOffer, tNow, { isActive: false, inStock: true, priceType: 'fixed' }), false);
  assert.equal(core.isOfferActiveAt(activeOffer, tNow, { isActive: true, inStock: false, priceType: 'fixed' }), false);

  // 5. Merge preserves all 181 dishes / 27 categories, picks best active offer, hides inactive dishes from customer menu
  const overrides = {
    'dish-151': {
      id: 'dish-151',
      nameHi: 'पनीर बटर मसाला',
      isBestseller: true,
      specialTags: ['Popular', 'Chef Special']
    },
    'dish-1': {
      id: 'dish-1',
      isActive: false,
      inStock: false
    }
  };
  const merged = core.mergeMenuWithOverrides(
    baseMenu,
    overrides,
    [expiredOffer, scheduledOffer, soldOutOffer, disabledOffer, activeOffer],
    tNow
  );
  assert.equal(merged.categories.length, 27);
  assert.equal(merged.items.length, 181);

  const paneer = merged.items.find((d: { id: string }) => d.id === 'dish-151');
  assert.equal(paneer.price, 136, 'Must apply active Daily Offer, never expired/scheduled/soldOut offers');
  assert.equal(paneer.regularPrice, 170);
  assert.equal(paneer.hasDiscount, true);
  assert.equal(paneer.discountPercent, 20);
  assert.equal(core.getDishDisplayName(paneer, 'hi'), 'पनीर बटर मसाला');

  const customerVisible = core.filterAndSortMenu(merged.items, { category: 'All', query: '', sort: 'default' });
  assert.equal(customerVisible.length, 180, 'Hidden dish-1 excluded from customer storefront');
  const ownerVisible = core.filterAndSortMenu(merged.items, { category: 'All', query: '', sort: 'default', includeInactive: true });
  assert.equal(ownerVisible.length, 181, 'Owner Master Menu still sees all 181 dishes');

  // 6. Bulk Price Update skips MRP items & creates accurate preview/overrides
  const bulkRes = core.applyBulkPriceChange(merged.items, ['dish-127', 'dish-180'], { mode: 'percent_dec', value: 10 });
  assert.equal(bulkRes.updatedOverrides.length, 1, 'MRP dish-180 must be skipped in bulk fixed price updates');
  assert.equal(bulkRes.updatedOverrides[0].id, 'dish-127');
  assert.equal(bulkRes.updatedOverrides[0].price, 180);

  // 7. Backup & JSON Import Validation
  const backup = core.createMenuBackupPayload(overrides, 'Pre-Upgrade Test Snapshot');
  assert.equal(backup.dishCount, 181);
  assert.equal(backup.overrideCount, 2);
  const badImport = core.validateMenuImportPayload(JSON.stringify({ items: [merged.items[0]] }), baseMenu.items);
  assert.equal(badImport.ok, false, 'Import deleting base dishes must be rejected');
  const goodImport = core.validateMenuImportPayload(JSON.stringify({ items: merged.items }), baseMenu.items);
  assert.equal(goodImport.ok, true);
  assert.equal(goodImport.count, 181);

  // 8. Server-side Cloud Function order validator honors active Daily Offers & blocks unavailable dishes
  const pricedWithOffer = validator.validateAndPriceOrder(
    {
      id: 'VC-8801',
      guest: 'Ritu Verma',
      phone: '9876543210',
      orderType: 'Takeaway / Pickup',
      items: [{ id: 'dish-151', qty: 2, price: 1 }]
    },
    baseMenu.items,
    {
      menuOverrides: Object.values(overrides),
      dailyOffers: [expiredOffer, activeOffer],
      nowMs: tNow,
      taxPercent: 0
    }
  );
  assert.equal(pricedWithOffer.subtotal, 272, 'Server validator charges 2 × ₹136 active Daily Offer');

  assert.throws(
    () =>
      validator.validateAndPriceOrder(
        {
          id: 'VC-8802',
          guest: 'Ritu Verma',
          phone: '9876543210',
          orderType: 'Takeaway / Pickup',
          items: [{ id: 'dish-1', qty: 1 }]
        },
        baseMenu.items,
        { menuOverrides: Object.values(overrides), nowMs: tNow }
      ),
    /currently unavailable/
  );
});

test('181-dish unique food image audit engine, duplicate prevention, manifest, backup, and batch generator CLI work accurately', async () => {
  const auditMod = await import('../scripts/dish-image-audit.mjs');
  const genMod = await import('../scripts/generate-unique-dish-images.mjs');
  const rawMenu = JSON.parse(v4MenuBuf.toString('utf8'));
  const items = auditMod.normalizeMenuItems(rawMenu);
  const allFiles = new Set(walkFiles(V4_DIR));

  assert.equal(items.length, 181);
  assert.equal(rawMenu.categories.length, 27);

  // 1. Unique filename builder yields 181 distinct safe WebP filenames
  const manifestData = JSON.parse(fs.readFileSync(path.join(V4_DIR, 'dish-images-manifest.json'), 'utf8'));
  assert.equal(manifestData.totalCategories, 27);
  assert.equal(manifestData.totalDishes, 181);
  assert.equal(manifestData.uniqueFilenameCount, 181);
  assert.equal(Object.keys(manifestData.dishes || {}).length, 181);

  const uniqueFilenames = new Set<string>();
  for (const item of items) {
    const entry = manifestData.dishes[item.id];
    assert.ok(entry, `Missing manifest entry for ${item.id}`);
    assert.match(entry.filename, /^[a-z0-9_]+_unique\.webp$/);
    assert.equal(entry.filenameSm, auditMod.buildSmallFilename(entry.filename));
    assert.ok(allFiles.has(entry.fallbackSrc), `Invalid fallbackSrc in manifest for ${item.id}: ${entry.fallbackSrc}`);
    assert.ok(allFiles.has(entry.fallbackSrcSm), `Invalid fallbackSrcSm in manifest for ${item.id}: ${entry.fallbackSrcSm}`);
    assert.match(entry.prompt, /100% pure vegetarian/i);
    assert.match(entry.prompt, /NO text, NO labels/i);
    uniqueFilenames.add(entry.filename);
  }
  assert.equal(uniqueFilenames.size, 181);

  // 2. Backup file & audit report exist and preserve all 181 dishes
  const backupPath = path.join(ROOT, 'backups', 'dish-images-backup-2026-12-17.json');
  const auditMdPath = path.join(ROOT, 'backups', 'dish-images-audit-report.md');
  assert.equal(fs.existsSync(backupPath), true);
  assert.equal(fs.existsSync(auditMdPath), true);
  const backupJson = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
  assert.equal(backupJson.totalDishes, 181);
  assert.equal(backupJson.dishes.length, 181);
  assert.equal(new Set(backupJson.dishes.map((d: { category: string }) => d.category)).size, 27);

  // 3. Duplicate prevention catches reused filenames, active refs, SHA-256 hashes, and near-duplicate perceptual dHashes
  const dupReport = auditMod.validateUniqueDishImageInventory([
    {
      id: 'dish-1',
      name: 'Burger A',
      category: 'Burger',
      filename: 'same.webp',
      activeImageRef: './assets/images/cat-burger.webp',
      fileExists: true,
      sha256: 'abc123',
      dhash: '0000000000000000'
    },
    {
      id: 'dish-2',
      name: 'Burger B',
      category: 'Burger',
      filename: 'same.webp',
      activeImageRef: './assets/images/cat-burger.webp',
      fileExists: true,
      sha256: 'abc123',
      dhash: '0000000000000000'
    },
    {
      id: 'dish-3',
      name: 'Burger C',
      category: 'Burger',
      filename: 'unique_c.webp',
      activeImageRef: './assets/images/dishes/unique_c.webp',
      fileExists: true,
      sha256: 'def456',
      dhash: '0000000000000003' // hamming distance 2 <= 4 from dish-1
    }
  ]);
  assert.equal(dupReport.complete, false);
  assert.equal(dupReport.duplicateFilenameCount, 1);
  assert.equal(dupReport.duplicateReferenceCount, 1);
  assert.equal(dupReport.duplicateHashCount, 1);
  assert.equal(dupReport.nearDuplicateVisualCount, 1);
  assert.equal(auditMod.hammingDistanceHex64('0000000000000000', '000000000000000f'), 4);

  const md = auditMod.formatAuditMarkdown(dupReport);
  assert.match(md, /\| Dish ID \| Dish Name \| Category \| Image Filename \| Unique Status \| Display Status \|/);
  assert.match(md, /\| dish-1 \| Burger A \| Burger \| same\.webp \| UNIQUE_OK \| UNIQUE_ASSET_LOADED \|/);

  // 4. Free-mode batch workflow CLI parsing & dish filename matching
  assert.deepEqual(
    genMod.parseGeneratorArgs(['--batch-size=15', '--start=20', '--dry-run', '--sync-firebase', '--delay-ms=500']),
    {
      mode: 'status',
      sourceDir: '',
      batchSize: 15,
      start: 20,
      dishId: '',
      dryRun: true,
      regenerateDuplicates: false,
      syncFirebase: true,
      forceAll: false,
      delayMs: 500
    }
  );
  assert.deepEqual(
    genMod.parseGeneratorArgs(['--source-dir=./owner-photos', '--dry-run']),
    {
      mode: 'import',
      sourceDir: './owner-photos',
      batchSize: 10,
      start: 0,
      dishId: '',
      dryRun: true,
      regenerateDuplicates: false,
      syncFirebase: false,
      forceAll: false,
      delayMs: 1200
    }
  );
  assert.equal(genMod.parseGeneratorArgs(['--dish=dish-151']).dishId, 'dish-151');
  assert.equal(genMod.matchDishFromFilename('dish-15.jpg', items, manifestData)?.id, 'dish-15');
  assert.equal(genMod.matchDishFromFilename('kadai_paneer.png', items, manifestData)?.id, 'dish-150');
  assert.equal(
    genMod.matchDishFromFilename('indian_food_paneer_butter_masala_unique.webp', items, manifestData)?.id,
    'dish-151'
  );

  // 5. Verify exact live free-mode progress (104 / 181 unique WebP pairs on disk, 0 duplicate hashes)
  const readyEntries = Object.values(manifestData.dishes || {}).filter((e: any) => e && e.ready);
  assert.equal(readyEntries.length, 104);
  for (const entry of readyEntries as any[]) {
    const fullDisk = path.join(V4_DIR, 'assets', 'images', 'dishes', entry.filename);
    const smDisk = path.join(V4_DIR, 'assets', 'images', 'dishes', entry.filenameSm);
    assert.equal(fs.existsSync(fullDisk), true, `Missing generated unique WebP: ${fullDisk}`);
    assert.equal(fs.existsSync(smDisk), true, `Missing generated unique small WebP: ${smDisk}`);
    assert.ok(entry.sha256 && entry.sha256.length === 64, `Missing sha256 for ${entry.id}`);
    assert.ok(entry.dhash && entry.dhash.length === 16, `Missing dhash for ${entry.id}`);
  }

  // 6. Storefront VC360Core manifest resolver, coverage counter & owner duplicate-upload guards
  try {
    core.setUniqueDishImageManifest(manifestData);

    const liveCoverage = core.computeUniqueImageCoverage(items, manifestData, {});
    assert.equal(liveCoverage.total, 181);
    assert.equal(liveCoverage.uniqueReadyCount, 104);
    assert.equal(liveCoverage.pendingCount, 77);

    const livePbmVis = core.getDishVisual({ id: 'dish-151', name: 'Paneer Butter Masala', category: 'Indian Food' });
    assert.equal(livePbmVis.src, './assets/images/dishes/indian_food_paneer_butter_masala_unique.webp');
    assert.equal(livePbmVis.isUnique, true);

    const livePizzaVis = core.getDishVisual({ id: 'dish-18', name: 'Indo Masala Paneer Pizza (8 inches)', category: 'Pizza' });
    assert.equal(livePizzaVis.src, './assets/images/dishes/pizza_indo_masala_paneer_pizza_8_inches_unique.webp');
    assert.equal(livePizzaVis.isUnique, true);

    const liveDalVis = core.getDishVisual({ id: 'dish-147', name: 'Dal Makhani', category: 'Indian Food' });
    assert.equal(liveDalVis.src, './assets/images/dishes/indian_food_dal_makhani_unique.webp');
    assert.equal(liveDalVis.isUnique, true);

    const sampleHash = manifestData.dishes['dish-151'].sha256;
    assert.equal(core.findDuplicateImageHashOwner(sampleHash, 'dish-151', manifestData, {}, items), null);
    assert.equal(core.findDuplicateImageHashOwner(sampleHash, 'dish-152', manifestData, {}, items)?.dishId, 'dish-151');

    const sampleOverrides = {
      'dish-10': { imageUrl: 'https://firebasestorage.googleapis.com/v0/b/vansh-cuisine-360.firebasestorage.app/o/d10.webp?alt=media', imageSha256: 'deadbeef' }
    };
    assert.equal(core.findDuplicateImageUrlOwner(sampleOverrides['dish-10'].imageUrl, 'dish-10', sampleOverrides, items), null);
    assert.equal(core.findDuplicateImageUrlOwner(sampleOverrides['dish-10'].imageUrl, 'dish-11', sampleOverrides, items)?.dishId, 'dish-10');

    core.setUniqueDishImageManifest({
      dishes: {
        'dish-151': {
          ready: false,
          localPath: './assets/images/dishes/indian_food_paneer_butter_masala_unique.webp',
          localPathSm: './assets/images/dishes/indian_food_paneer_butter_masala_unique-sm.webp'
        },
        'dish-152': {
          ready: true,
          localPath: './assets/images/dishes/indian_food_kadai_paneer_unique.webp',
          localPathSm: './assets/images/dishes/indian_food_kadai_paneer_unique-sm.webp'
        },
        'dish-153': {
          ready: true,
          localPath: './assets/images/dishes/indian_food_palak_paneer_unique.webp',
          localPathSm: './assets/images/dishes/indian_food_palak_paneer_unique-sm.webp',
          storageUrl: 'https://firebasestorage.googleapis.com/v0/b/vansh-cuisine-360.firebasestorage.app/o/palak.webp?alt=media'
        }
      }
    });

    const notReadyVis = core.getDishVisual({ id: 'dish-151', name: 'Paneer Butter Masala', category: 'Indian Food' });
    assert.equal(notReadyVis.src, './assets/images/cat-main-course.webp');
    assert.notEqual(notReadyVis.isUnique, true);

    const localUniqueVis = core.getDishVisual({ id: 'dish-152', name: 'Kadai Paneer', category: 'Indian Food' });
    assert.equal(localUniqueVis.src, './assets/images/dishes/indian_food_kadai_paneer_unique.webp');
    assert.equal(localUniqueVis.srcSm, './assets/images/dishes/indian_food_kadai_paneer_unique-sm.webp');
    assert.equal(localUniqueVis.isUnique, true);

    const cloudUniqueVis = core.getDishVisual({ id: 'dish-153', name: 'Palak Paneer', category: 'Indian Food' });
    assert.match(cloudUniqueVis.src, /^https:\/\/firebasestorage\.googleapis\.com\//);
    assert.equal(cloudUniqueVis.isUnique, true);

    const ownerOverrideVis = core.getDishVisual({
      id: 'dish-152',
      name: 'Kadai Paneer',
      category: 'Indian Food',
      imageUrl: 'https://firebasestorage.googleapis.com/v0/b/vansh-cuisine-360.firebasestorage.app/o/custom-owner.webp?alt=media'
    });
    assert.match(ownerOverrideVis.src, /custom-owner\.webp/);
    assert.equal(ownerOverrideVis.isCustom, true);
  } finally {
    core.setUniqueDishImageManifest(null);
  }
});

test('Owner live-tracking console, actionable permission banner, mobile header wrapping, and RBAC rules coverage', () => {
  const storageRules = fs.readFileSync(path.join(process.cwd(), 'storage.rules'), 'utf8');
  const v4Css = fs.readFileSync(path.join(V4_DIR, 'style.css'), 'utf8');

  // Actionable permission banner & CLI recovery guidance in Owner console
  for (const id of [
    'ownerRulesBanner',
    'ownerRulesBannerTitle',
    'ownerRulesBannerText',
    'ownerRulesCheckCmd',
    'ownerBannerRefreshClaimsBtn',
    'ownerBannerDismissBtn'
  ]) {
    assert.ok(v4Html.includes(`id="${id}"`), `Missing #${id} in index.html`);
  }

  // Focused live-tracking top control bar & 4 KPI cards
  for (const id of [
    'ownerLiveBar',
    'ownerLiveSyncText',
    'ownerSoundToggle',
    'ownerAutoFlowToggle',
    'ownerLiveRefreshBtn',
    'ownerKpiOrdersVal',
    'ownerKpiTablesVal',
    'ownerKpiBillsVal',
    'ownerKpiRevVal',
    'ownerTableMap',
    'ownerClearTableFilterBtn'
  ]) {
    assert.ok(v4Html.includes(`id="${id}"`), `Missing #${id} in Owner dashboard`);
  }

  // All 7 Owner KOT stage filter tabs
  for (const stage of ['all', 'received', 'confirmed', 'preparing', 'ready', 'served', 'completed']) {
    assert.ok(
      v4Html.includes(`data-owner-kds-filter="${stage}"`),
      `Missing data-owner-kds-filter="${stage}" tab`
    );
  }

  // Real-time listeners wired cleanly (onTables + explicit Owner refreshes + non-silent menu admin onError)
  assert.match(v4AppJs, /onTables:\s*cloudTables\s*=>/);
  assert.match(v4AppJs, /showOwnerRulesBanner\(err,\s*'menuBackups \/ menuAuditLogs'\)/);
  assert.match(v4AppJs, /function\s+showOwnerRulesBanner\(/);
  assert.match(v4AppJs, /function\s+clearOwnerRulesBanner\(/);

  // Mobile header clean two-row wrapping without clipping #themeSelect
  assert.match(v4Css, /\.headtools\s*\{\s*display:\s*contents;/);
  assert.match(v4Css, /\.owner-rules-banner\s*\{/);
  assert.match(v4Css, /\.owner-live-bar\s*\{/);

  // Firestore & Storage rules cover every Owner/live-tracking collection with strict custom-claim RBAC
  for (const col of [
    '/menuCatalog/{dishId}',
    '/dailyOffers/{offerId}',
    '/menuBackups/{backupId}',
    '/menuAuditLogs/{logId}',
    '/tables/{tableId}',
    '/kitchenOrders/{ticketId}',
    '/bills/{billId}'
  ]) {
    assert.ok(firestoreRules.includes(`match ${col}`), `firestore.rules missing match ${col}`);
  }
  assert.equal(/vanshcuisine360@gmail\.com|vanshcuisine@gmail\.com/.test(storageRules), false, 'storage.rules must use custom claims only');
  assert.match(storageRules, /request\.auth\.token\.role\s*==\s*'owner'/);
  const swSource = fs.readFileSync(path.join(V4_DIR, 'service-worker.js'), 'utf8');
  assert.match(swSource, /const PREFIX = 'vansh-cuisine-360-v4-';/);
  assert.match(swSource, /2026-12-19-v4-prod-31/);
  assert.match(swSource, /vansh-cuisine-360-v3-/);
  assert.match(v4AppJs, /function\s+generateOrderIdSuffix\(/);
  assert.match(v4AppJs, /idSuffix:\s*generateOrderIdSuffix\(/);
  assert.match(v4FirebaseJs, /reason:\s*'requires_cloud_function'/);
  const menuItems = core.normalizeMenuData(JSON.parse(v4MenuBuf.toString('utf8'))).items;
  const suffixedOrder = core.createOrderRecord({
    cartObj: { [menuItems[0].id]: 1 },
    items: menuItems,
    customer: {
      name: 'Collision Safe Guest',
      phone: '9876543210',
      orderType: 'Home Delivery',
      address: 'Malpura Agra'
    },
    now: 1700000000000,
    seq: 1005,
    idSuffix: 'A7K2'
  });
  assert.equal(suffixedOrder.id, 'VC-1005-A7K2');
  assert.equal(suffixedOrder.clientRequestId, 'REQ-VC-1005-A7K2-1700000000000');
});


