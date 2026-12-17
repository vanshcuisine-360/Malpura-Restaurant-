import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test, { after, before, beforeEach } from 'node:test';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where
} from 'firebase/firestore';

const PROJECT_ID = 'vansh-cuisine-360';
const RULES_PATH = path.resolve(process.cwd(), 'firestore.rules');

let testEnv: RulesTestEnvironment;

function makeOrderPayload(overrides: Record<string, unknown> = {}) {
  const id = String(overrides.id || 'VC-1001');
  return {
    id,
    clientRequestId: `REQ-${id}-1`,
    customerUid: null,
    isGuest: true,
    orderType: 'Home Delivery',
    tableNumber: null,
    tableLabel: 'Home Delivery',
    guest: 'Aarav Sharma',
    phone: '9876543210',
    address: 'Near Badi Nahar, Malpura, Agra',
    landmark: 'Katara Market',
    notes: 'Less spicy',
    items: [
      {
        id: 'dish-127',
        name: 'Paneer Butter Masala',
        category: 'Main Course',
        qty: 2,
        price: 200,
        priceType: 'fixed',
        lineTotal: 400
      },
      {
        id: 'dish-180',
        name: 'Cold Drink (MRP)',
        category: 'Beverages',
        qty: 1,
        price: null,
        priceType: 'MRP',
        lineTotal: null
      }
    ],
    units: 3,
    subtotal: 400,
    mrpUnits: 1,
    estimatedMinutes: 20,
    status: 'received',
    paymentStatus: 'Pending',
    paymentMethod: 'Pending',
    source: 'v4-web',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides
  };
}

function makeBillPayload(orderId: string, overrides: Record<string, unknown> = {}) {
  return {
    billNumber: `BILL-${orderId}`,
    id: orderId,
    orderId,
    clientRequestId: `REQ-${orderId}-1`,
    customerUid: null,
    isGuest: true,
    orderType: 'Home Delivery',
    tableNumber: null,
    tableLabel: 'Home Delivery',
    guest: 'Aarav Sharma',
    phone: '9876543210',
    address: 'Near Badi Nahar, Malpura, Agra',
    landmark: 'Katara Market',
    notes: 'Less spicy',
    items: [
      {
        id: 'dish-127',
        name: 'Paneer Butter Masala',
        category: 'Main Course',
        qty: 2,
        price: 200,
        priceType: 'fixed',
        lineTotal: 400
      },
      {
        id: 'dish-180',
        name: 'Cold Drink (MRP)',
        category: 'Beverages',
        qty: 1,
        price: null,
        priceType: 'MRP',
        lineTotal: null
      }
    ],
    units: 3,
    subtotal: 400,
    discount: 0,
    taxPercent: 0,
    taxAmount: 0,
    grandTotal: 400,
    mrpUnits: 1,
    estimatedMinutes: 20,
    status: 'completed',
    paymentMethod: 'Pending',
    paymentStatus: 'Pending',
    source: 'v4-web',
    tableReleased: true,
    completedAt: 1760000045000,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides
  };
}

function anonCtx(uid = 'anon-guest-1') {
  return testEnv.authenticatedContext(uid, {
    firebase: { sign_in_provider: 'anonymous' }
  });
}

function permanentCustomerCtx(uid = 'cust-1', email = 'cust1@example.com') {
  return testEnv.authenticatedContext(uid, {
    email,
    email_verified: true,
    firebase: { sign_in_provider: 'password' }
  });
}

function staffCtx(uid: string, role: 'owner' | 'manager' | 'kitchen' | 'waiter' | 'delivery') {
  return testEnv.authenticatedContext(uid, {
    role,
    email: `${role}@vansh.local`,
    email_verified: true,
    firebase: { sign_in_provider: 'google.com' }
  });
}

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: fs.readFileSync(RULES_PATH, 'utf8')
    }
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

after(async () => {
  await testEnv.cleanup();
});

test('1. Anonymous & unauthenticated guest order creation and isolation', async () => {
  const unauthDb = testEnv.unauthenticatedContext().firestore();
  const anonDb = anonCtx('anon-1').firestore();
  const otherAnonDb = anonCtx('anon-2').firestore();

  // Unauthenticated guest creates valid guest order
  await assertSucceeds(setDoc(doc(unauthDb, 'orderRequests', 'VC-1001'), makeOrderPayload({ id: 'VC-1001' })));
  // Unauthenticated guest cannot read any order
  await assertFails(getDoc(doc(unauthDb, 'orderRequests', 'VC-1001')));

  // Firebase Anonymous Auth creates guest order with isGuest=true and own uid
  await assertSucceeds(
    setDoc(
      doc(anonDb, 'orderRequests', 'VC-1002'),
      makeOrderPayload({ id: 'VC-1002', isGuest: true, customerUid: 'anon-1' })
    )
  );
  // Anonymous guest can read only its own anonymous order
  await assertSucceeds(getDoc(doc(anonDb, 'orderRequests', 'VC-1002')));
  // Another anonymous guest cannot read VC-1002 or unauthenticated VC-1001
  await assertFails(getDoc(doc(otherAnonDb, 'orderRequests', 'VC-1002')));
  await assertFails(getDoc(doc(anonDb, 'orderRequests', 'VC-1001')));

  // Anonymous Auth MUST NOT impersonate permanent customer (isGuest=false) or hold staff privileges
  await assertFails(
    setDoc(
      doc(anonDb, 'orderRequests', 'VC-1003'),
      makeOrderPayload({ id: 'VC-1003', isGuest: false, customerUid: 'anon-1' })
    )
  );
  await assertFails(
    setDoc(doc(anonDb, 'users', 'anon-1'), {
      uid: 'anon-1',
      name: 'Anon Guest',
      phone: '9876543210',
      email: 'anon@vansh.local',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
  );
  const forgedAnonStaffDb = testEnv
    .authenticatedContext('anon-spoof', {
      role: 'owner',
      firebase: { sign_in_provider: 'anonymous' }
    })
    .firestore();
  await assertFails(getDocs(collection(forgedAnonStaffDb, 'orderRequests')));
});

test('2. Registered customer order creation & full cart item validation (items[0..3])', async () => {
  const custDb = permanentCustomerCtx('cust-1').firestore();

  // Own profile creation works, role injection blocked
  await assertSucceeds(
    setDoc(doc(custDb, 'users', 'cust-1'), {
      uid: 'cust-1',
      name: 'Priya Verma',
      phone: '9876543210',
      email: 'priya@example.com',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
  );
  await assertFails(
    setDoc(doc(custDb, 'users', 'cust-1-priv'), {
      uid: 'cust-1-priv',
      name: 'Priya',
      email: 'priya@example.com',
      role: 'owner',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    })
  );

  // Valid customer order with dine-in table
  await assertSucceeds(
    setDoc(
      doc(custDb, 'orderRequests', 'VC-2001'),
      makeOrderPayload({
        id: 'VC-2001',
        customerUid: 'cust-1',
        isGuest: false,
        orderType: 'Dine-in / Table Service',
        tableNumber: 4,
        tableLabel: 'Table 4',
        phone: '',
        address: ''
      })
    )
  );

  // Valid 4-item cart passes full index validation (items[0..3])
  const fourItems = Array.from({ length: 4 }, (_, i) => ({
    id: `dish-${i + 1}`,
    name: `Dish ${i + 1}`,
    category: 'Starters',
    qty: 1,
    price: 100,
    priceType: 'fixed',
    lineTotal: 100
  }));
  await assertSucceeds(
    setDoc(
      doc(custDb, 'orderRequests', 'VC-2002'),
      makeOrderPayload({
        id: 'VC-2002',
        customerUid: 'cust-1',
        isGuest: false,
        items: fourItems,
        units: 4,
        subtotal: 400,
        mrpUnits: 0
      })
    )
  );

  // Poisoned trailing item (items[3] tampered with mismatched lineTotal) MUST fail
  const poisonedTrailing = fourItems.map((item, idx) =>
    idx === 3 ? { ...item, qty: 2, price: 200, lineTotal: 1 } : item
  );
  await assertFails(
    setDoc(
      doc(custDb, 'orderRequests', 'VC-2003'),
      makeOrderPayload({
        id: 'VC-2003',
        customerUid: 'cust-1',
        isGuest: false,
        items: poisonedTrailing,
        units: 5,
        subtotal: 301,
        mrpUnits: 0
      })
    )
  );

  // >4 items rejected cleanly (must route via trusted Cloud Function)
  await assertFails(
    setDoc(
      doc(custDb, 'orderRequests', 'VC-2004'),
      makeOrderPayload({
        id: 'VC-2004',
        customerUid: 'cust-1',
        isGuest: false,
        items: [...fourItems, fourItems[0]],
        units: 5,
        subtotal: 500,
        mrpUnits: 0
      })
    )
  );

  // Customer cannot self-confirm or spoof paymentStatus
  await assertFails(
    setDoc(
      doc(custDb, 'orderRequests', 'VC-2005'),
      makeOrderPayload({ id: 'VC-2005', customerUid: 'cust-1', isGuest: false, status: 'preparing' })
    )
  );
  await assertFails(
    setDoc(
      doc(custDb, 'orderRequests', 'VC-2006'),
      makeOrderPayload({ id: 'VC-2006', customerUid: 'cust-1', isGuest: false, paymentStatus: 'Cash Received' })
    )
  );
});

test('3. Cross-customer read denial and customer mutation lock', async () => {
  const cust1Db = permanentCustomerCtx('cust-1').firestore();
  const cust2Db = permanentCustomerCtx('cust-2').firestore();
  const anonDb = anonCtx('anon-99').firestore();

  await assertSucceeds(
    setDoc(
      doc(cust1Db, 'orderRequests', 'VC-3001'),
      makeOrderPayload({ id: 'VC-3001', customerUid: 'cust-1', isGuest: false })
    )
  );

  // Own scoped query succeeds
  const ownSnap = await assertSucceeds(
    getDocs(
      query(
        collection(cust1Db, 'orderRequests'),
        where('customerUid', '==', 'cust-1'),
        where('isGuest', '==', false)
      )
    )
  );
  assert.equal(ownSnap.size, 1);

  // Cross-customer & anonymous reads fail
  await assertFails(getDoc(doc(cust2Db, 'orderRequests', 'VC-3001')));
  await assertFails(getDocs(collection(cust2Db, 'orderRequests')));
  await assertFails(getDoc(doc(anonDb, 'orderRequests', 'VC-3001')));
  await assertFails(getDoc(doc(cust2Db, 'users', 'cust-1')));

  // Customer cannot update or delete own order
  await assertFails(updateDoc(doc(cust1Db, 'orderRequests', 'VC-3001'), { status: 'preparing' }));
  await assertFails(deleteDoc(doc(cust1Db, 'orderRequests', 'VC-3001')));
});

test('4. Kitchen role permissions & affectedKeys allowlist enforcement', async () => {
  const custDb = permanentCustomerCtx('cust-1').firestore();
  const kitchenDb = staffCtx('chef-1', 'kitchen').firestore();

  await assertSucceeds(
    setDoc(
      doc(custDb, 'orderRequests', 'VC-4001'),
      makeOrderPayload({
        id: 'VC-4001',
        customerUid: 'cust-1',
        isGuest: false,
        orderType: 'Dine-in / Table Service',
        tableNumber: 3,
        tableLabel: 'Table 3',
        phone: '',
        address: ''
      })
    )
  );

  // Kitchen creates KOT mirroring orderRequests/VC-4001 -> preparing
  await assertSucceeds(
    setDoc(
      doc(kitchenDb, 'kitchenOrders', 'VC-4001'),
      makeOrderPayload({
        id: 'VC-4001',
        customerUid: 'cust-1',
        isGuest: false,
        orderType: 'Dine-in / Table Service',
        tableNumber: 3,
        tableLabel: 'Table 3',
        phone: '',
        address: '',
        status: 'preparing',
        assignedStaffUid: 'chef-1'
      })
    )
  );

  // Kitchen cannot alter customer identity, phone, subtotal, or payment details on kitchenOrders
  await assertFails(
    updateDoc(doc(kitchenDb, 'kitchenOrders', 'VC-4001'), {
      status: 'ready',
      assignedStaffUid: 'chef-1',
      subtotal: 1,
      updatedAt: serverTimestamp()
    })
  );
  await assertFails(
    updateDoc(doc(kitchenDb, 'kitchenOrders', 'VC-4001'), {
      status: 'ready',
      assignedStaffUid: 'chef-1',
      phone: '9999999999',
      updatedAt: serverTimestamp()
    })
  );
  await assertFails(
    updateDoc(doc(kitchenDb, 'kitchenOrders', 'VC-4001'), {
      status: 'ready',
      assignedStaffUid: 'chef-1',
      paymentStatus: 'Cash Received',
      updatedAt: serverTimestamp()
    })
  );

  // Valid transition preparing -> ready using strict allowlist succeeds
  await assertSucceeds(
    updateDoc(doc(kitchenDb, 'kitchenOrders', 'VC-4001'), {
      status: 'ready',
      assignedStaffUid: 'chef-1',
      updatedAt: serverTimestamp()
    })
  );

  // Kitchen cannot skip to served/completed or touch bills/dailyLedger
  await assertFails(
    updateDoc(doc(kitchenDb, 'kitchenOrders', 'VC-4001'), {
      status: 'served',
      assignedStaffUid: 'chef-1',
      updatedAt: serverTimestamp()
    })
  );
  await assertFails(setDoc(doc(kitchenDb, 'bills', 'BILL-VC-4001'), makeBillPayload('VC-4001', { orderType: 'Dine-in / Table Service', tableNumber: 3 })));
  await assertFails(getDocs(collection(kitchenDb, 'bills')));
  await assertFails(getDocs(collection(kitchenDb, 'dailyLedger')));
});

test('5. Delivery role permissions & prohibition on arbitrary discounts/totals', async () => {
  const custDb = permanentCustomerCtx('cust-1').firestore();
  const kitchenDb = staffCtx('chef-1', 'kitchen').firestore();
  const deliveryDb = staffCtx('rider-1', 'delivery').firestore();

  // Seed a Home Delivery order and a Dine-in order
  await assertSucceeds(
    setDoc(
      doc(custDb, 'orderRequests', 'VC-5001'),
      makeOrderPayload({ id: 'VC-5001', customerUid: 'cust-1', isGuest: false, orderType: 'Home Delivery' })
    )
  );
  await assertSucceeds(
    setDoc(
      doc(custDb, 'orderRequests', 'VC-5002'),
      makeOrderPayload({
        id: 'VC-5002',
        customerUid: 'cust-1',
        isGuest: false,
        orderType: 'Dine-in / Table Service',
        tableNumber: 2,
        tableLabel: 'Table 2',
        phone: '',
        address: ''
      })
    )
  );

  // Advance VC-5001 to ready via Kitchen
  await assertSucceeds(
    setDoc(
      doc(kitchenDb, 'kitchenOrders', 'VC-5001'),
      makeOrderPayload({
        id: 'VC-5001',
        customerUid: 'cust-1',
        isGuest: false,
        orderType: 'Home Delivery',
        status: 'ready',
        assignedStaffUid: 'chef-1'
      })
    )
  );
  await assertSucceeds(
    updateDoc(doc(kitchenDb, 'orderRequests', 'VC-5001'), {
      status: 'preparing',
      assignedStaffUid: 'chef-1',
      updatedAt: serverTimestamp()
    })
  );
  await assertSucceeds(
    updateDoc(doc(kitchenDb, 'orderRequests', 'VC-5001'), {
      status: 'ready',
      assignedStaffUid: 'chef-1',
      updatedAt: serverTimestamp()
    })
  );

  // Delivery scoped list on Home Delivery succeeds; unscoped list or dine-in read fails
  const delivSnap = await assertSucceeds(
    getDocs(query(collection(deliveryDb, 'orderRequests'), where('orderType', '==', 'Home Delivery')))
  );
  assert.equal(delivSnap.size, 1);
  await assertFails(getDoc(doc(deliveryDb, 'orderRequests', 'VC-5002')));
  await assertFails(getDocs(collection(deliveryDb, 'tables')));

  // Delivery transitions Home Delivery order ready -> served
  await assertSucceeds(
    updateDoc(doc(deliveryDb, 'kitchenOrders', 'VC-5001'), {
      status: 'served',
      assignedStaffUid: 'rider-1',
      updatedAt: serverTimestamp()
    })
  );

  // Delivery CANNOT create a bill with arbitrary discount, forged subtotal, or forged grandTotal
  await assertFails(
    setDoc(doc(deliveryDb, 'bills', 'BILL-VC-5001'), makeBillPayload('VC-5001', { discount: 100, grandTotal: 300 }))
  );
  await assertFails(
    setDoc(doc(deliveryDb, 'bills', 'BILL-VC-5001'), makeBillPayload('VC-5001', { subtotal: 100, grandTotal: 100 }))
  );
  await assertFails(
    setDoc(doc(deliveryDb, 'bills', 'BILL-VC-5001'), makeBillPayload('VC-5001', { grandTotal: 1 }))
  );
  await assertFails(
    setDoc(doc(deliveryDb, 'bills', 'BILL-VC-5001'), makeBillPayload('VC-5001', { taxPercent: 18, taxAmount: 72, grandTotal: 472 }))
  );

  // Valid Home Delivery bill creation (discount: 0, matching subtotal & taxPercent=0) succeeds
  await assertSucceeds(
    setDoc(
      doc(deliveryDb, 'bills', 'BILL-VC-5001'),
      makeBillPayload('VC-5001', { customerUid: 'cust-1', isGuest: false })
    )
  );

  // Delivery settles payment without touching financial totals -> ALLOWED
  await assertSucceeds(
    updateDoc(doc(deliveryDb, 'bills', 'BILL-VC-5001'), {
      paymentStatus: 'Cash Received',
      paymentMethod: 'Cash',
      paidAt: 1760000090000,
      updatedAt: serverTimestamp()
    })
  );

  // Delivery CANNOT update discount, taxAmount, or grandTotal on existing bill -> DENIED
  await assertFails(
    updateDoc(doc(deliveryDb, 'bills', 'BILL-VC-5001'), {
      discount: 50,
      grandTotal: 350,
      updatedAt: serverTimestamp()
    })
  );
});

test('6. Unauthorized financial updates, Owner/Manager permissions, and Default Deny', async () => {
  const ownerDb = staffCtx('owner-1', 'owner').firestore();
  const managerDb = staffCtx('mgr-1', 'manager').firestore();
  const waiterDb = staffCtx('waiter-1', 'waiter').firestore();
  const custDb = permanentCustomerCtx('cust-1').firestore();

  // Only Owner can write settings/publicConfig
  await assertFails(
    setDoc(doc(managerDb, 'settings', 'publicConfig'), {
      taxPercent: 5,
      autoFlowDefault: false,
      soundDefault: true,
      updatedAt: serverTimestamp()
    })
  );
  await assertSucceeds(
    setDoc(doc(ownerDb, 'settings', 'publicConfig'), {
      taxPercent: 5,
      autoFlowDefault: false,
      soundDefault: true,
      promoActive: true,
      promoHeadline: 'Weekend Pure-Veg Thali & Eggless Cake Pre-Orders Open',
      updatedAt: serverTimestamp()
    })
  );

  // Create order & advance to ready
  await assertSucceeds(
    setDoc(
      doc(custDb, 'orderRequests', 'VC-6001'),
      makeOrderPayload({
        id: 'VC-6001',
        customerUid: 'cust-1',
        isGuest: false,
        orderType: 'Dine-in / Table Service',
        tableNumber: 7,
        tableLabel: 'Table 7',
        phone: '',
        address: ''
      })
    )
  );

  // Waiter creates bill matching configured 5% tax & zero discount
  await assertSucceeds(
    setDoc(
      doc(waiterDb, 'bills', 'BILL-VC-6001'),
      makeBillPayload('VC-6001', {
        customerUid: 'cust-1',
        isGuest: false,
        orderType: 'Dine-in / Table Service',
        tableNumber: 7,
        tableLabel: 'Table 7',
        phone: '',
        address: '',
        taxPercent: 5,
        taxAmount: 20,
        grandTotal: 420,
        tableReleased: false
      })
    )
  );

  // Waiter & Customer CANNOT modify discount/grandTotal
  await assertFails(
    updateDoc(doc(waiterDb, 'bills', 'BILL-VC-6001'), {
      discount: 20,
      taxAmount: 19,
      grandTotal: 399,
      updatedAt: serverTimestamp()
    })
  );
  await assertFails(
    updateDoc(doc(custDb, 'bills', 'BILL-VC-6001'), {
      paymentStatus: 'Cash Received',
      updatedAt: serverTimestamp()
    })
  );

  // Manager CAN apply valid discount + recalculated tax & grandTotal, and update dailyLedger
  await assertSucceeds(
    updateDoc(doc(managerDb, 'bills', 'BILL-VC-6001'), {
      discount: 20,
      taxAmount: 19,
      grandTotal: 399,
      paymentStatus: 'UPI Recorded (Manual)',
      paymentMethod: 'UPI',
      paidAt: 1760000100000,
      tableReleased: true,
      updatedAt: serverTimestamp()
    })
  );
  await assertSucceeds(
    setDoc(doc(managerDb, 'dailyLedger', '2026-12-16'), {
      dateKey: '2026-12-16',
      completedCount: 1,
      settledCount: 1,
      pendingCount: 0,
      revenue: 399,
      pendingAmount: 0,
      updatedAt: serverTimestamp()
    })
  );

  // Owner CAN create a full 4-item kitchenOrder & bill directly (every item 0..3 validated)
  const fourOwnerItems = Array.from({ length: 4 }, (_, i) => ({
    id: `dish-${i + 1}`,
    name: `Dish ${i + 1}`,
    category: 'Main Course',
    qty: 1,
    price: 100,
    priceType: 'fixed',
    lineTotal: 100
  }));
  await assertSucceeds(
    setDoc(
      doc(ownerDb, 'kitchenOrders', 'VC-6002'),
      makeOrderPayload({
        id: 'VC-6002',
        customerUid: 'cust-1',
        isGuest: false,
        items: fourOwnerItems,
        units: 4,
        subtotal: 400,
        mrpUnits: 0,
        status: 'preparing',
        assignedStaffUid: 'owner-1'
      })
    )
  );
  await assertSucceeds(
    setDoc(
      doc(ownerDb, 'bills', 'BILL-VC-6002'),
      makeBillPayload('VC-6002', {
        customerUid: 'cust-1',
        isGuest: false,
        items: fourOwnerItems,
        units: 4,
        subtotal: 400,
        discount: 40,
        taxPercent: 5,
        taxAmount: 18,
        grandTotal: 378,
        mrpUnits: 0
      })
    )
  );

  // Manager CANNOT alter bill subtotal or break grandTotal math
  await assertFails(
    updateDoc(doc(managerDb, 'bills', 'BILL-VC-6001'), {
      discount: 20,
      taxAmount: 19,
      grandTotal: 10,
      updatedAt: serverTimestamp()
    })
  );

  // Unspecified path default-denied even for Owner
  await assertFails(setDoc(doc(ownerDb, 'arbitrarySecrets', 'doc1'), { x: 1 }));
  await assertFails(getDoc(doc(custDb, 'arbitrarySecrets', 'doc1')));
});

test('7. Multi-item (>4) Cloud Function orders transition cleanly to kitchenOrders and bills with anti-tamper guards', async () => {
  const kitchenDb = staffCtx('chef-1', 'kitchen').firestore();
  const waiterDb = staffCtx('waiter-1', 'waiter').firestore();
  const ownerDb = staffCtx('owner-1', 'owner').firestore();

  const sixItems = Array.from({ length: 6 }, (_, i) => ({
    id: `dish-${i + 1}`,
    name: `Signature Dish ${i + 1}`,
    category: 'Starters',
    qty: 1,
    price: 100,
    priceType: 'fixed',
    lineTotal: 100
  }));

  // Simulate trusted Cloud Function (Admin SDK) creating a 6-item Dine-in orderRequest
  await testEnv.withSecurityRulesDisabled(async adminCtx => {
    const adminDb = adminCtx.firestore();
    await setDoc(
      doc(adminDb, 'orderRequests', 'VC-7001'),
      makeOrderPayload({
        id: 'VC-7001',
        customerUid: 'cust-7',
        isGuest: false,
        orderType: 'Dine-in / Table Service',
        tableNumber: 8,
        tableLabel: 'Table 8',
        phone: '',
        address: '',
        items: sixItems,
        units: 6,
        subtotal: 600,
        mrpUnits: 0
      })
    );
  });

  // Kitchen promotes 6-item order to kitchenOrders when items/subtotal match orderRequests
  await assertSucceeds(
    setDoc(
      doc(kitchenDb, 'kitchenOrders', 'VC-7001'),
      makeOrderPayload({
        id: 'VC-7001',
        customerUid: 'cust-7',
        isGuest: false,
        orderType: 'Dine-in / Table Service',
        tableNumber: 8,
        tableLabel: 'Table 8',
        phone: '',
        address: '',
        items: sixItems,
        units: 6,
        subtotal: 600,
        mrpUnits: 0,
        status: 'preparing',
        assignedStaffUid: 'chef-1'
      })
    )
  );

  // Forging items even on a 6-item bill MUST fail
  await assertFails(
    setDoc(
      doc(waiterDb, 'bills', 'BILL-VC-7001'),
      makeBillPayload('VC-7001', {
        customerUid: 'cust-7',
        isGuest: false,
        orderType: 'Dine-in / Table Service',
        tableNumber: 8,
        tableLabel: 'Table 8',
        phone: '',
        address: '',
        items: sixItems.slice(0, 5),
        units: 5,
        subtotal: 500,
        grandTotal: 500,
        mrpUnits: 0
      })
    )
  );

  // Owner settles legitimate 6-item bill with ₹50 discount
  await assertSucceeds(
    setDoc(
      doc(ownerDb, 'bills', 'BILL-VC-7001'),
      makeBillPayload('VC-7001', {
        customerUid: 'cust-7',
        isGuest: false,
        orderType: 'Dine-in / Table Service',
        tableNumber: 8,
        tableLabel: 'Table 8',
        phone: '',
        address: '',
        items: sixItems,
        units: 6,
        subtotal: 600,
        discount: 50,
        taxPercent: 0,
        taxAmount: 0,
        grandTotal: 550,
        mrpUnits: 0,
        tableReleased: false
      })
    )
  );
});
