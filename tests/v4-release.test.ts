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
  assert.deepEqual(kitchenState.permissions.canAdvanceTo, ['preparing', 'ready']);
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
  assert.ok(waUrl.startsWith('https://wa.me/918104689152?text='));

  const waLinks = [...v4Html.matchAll(/https:\/\/wa\.me\/(\d+)/g)].map(m => m[1]);
  assert.ok(waLinks.length >= 4);
  for (const num of waLinks) {
    assert.equal(num, '918104689152');
  }

  assert.match(v4Html, /href="tel:9368576489"/);
  assert.match(v4Html, /href="tel:8104689152"/);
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
  assert.match(storageRules, /request\.auth\.token\.role in \['owner', 'manager'\]/);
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
    './assets/images/cat-starters.webp'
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
    core.getDishVisual({ id: 'dish-77', name: 'Soupy Noodles', category: 'Main Course' }).src,
    './assets/images/cat-soup-noodles.webp'
  );
  assert.equal(
    core.getDishVisual({ id: 'dish-87', name: 'Hot Coffee', category: 'Coffee' }).src,
    './assets/images/cat-coffee-chai.webp'
  );
  assert.equal(
    core.getDishVisual({ id: 'dish-109', name: 'Orange Juice', category: 'Juice' }).src,
    './assets/images/cat-juice.webp'
  );
  assert.equal(
    core.getDishVisual({ id: 'dish-143', name: 'Chole Bhature', category: 'Indian Food' }).src,
    './assets/images/cat-chole-feast.webp'
  );
  assert.equal(
    core.getDishVisual({ id: 'dish-176', name: 'Masala Chai', category: 'Beverages' }).src,
    './assets/images/cat-coffee-chai.webp'
  );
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



