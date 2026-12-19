'use strict';

const CALL_NUMBER = '918104689152';
const CALL_NUMBER_DISPLAY = '+91 81046 89152';
const WA_NUMBER = '919368576483';
const WA_NUMBER_DISPLAY = '+91 93685 76483';
const WA_BASE_URL = `https://wa.me/${WA_NUMBER}`;
const ALLOWED_THEMES = ['royal-gold', 'obsidian-ember', 'emerald-darbar', 'burgundy-velvet', 'ivory-palace'];

// Featured dishes mapped strictly to real menu-data.json IDs (never invent prices)
const FEATURED_SPECIALS = [
  { id: 'dish-151', image: './assets/images/cat-main-course.webp', imageSm: './assets/images/cat-main-course-sm.webp' },
  { id: 'dish-18', image: './assets/images/cat-pizza.webp', imageSm: './assets/images/cat-pizza-sm.webp' },
  { id: 'dish-127', image: './assets/images/cat-thali.webp', imageSm: './assets/images/cat-thali-sm.webp' },
  { id: 'dish-175', image: './assets/images/cat-rice-biryani.webp', imageSm: './assets/images/cat-rice-biryani-sm.webp' }
];

// Menu category and gallery image descriptors for lightweight preloading & caching
const PRELOAD_IMAGE_GROUPS = {
  menu: [
    { src: './assets/images/cat-burger.webp', srcSm: './assets/images/cat-burger-sm.webp', srcset: './assets/images/cat-burger-sm.webp 480w, ./assets/images/cat-burger.webp 800w', sizes: '(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw' },
    { src: './assets/images/cat-pizza.webp', srcSm: './assets/images/cat-pizza-sm.webp', srcset: './assets/images/cat-pizza-sm.webp 480w, ./assets/images/cat-pizza.webp 800w', sizes: '(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw' },
    { src: './assets/images/cat-pasta.webp', srcSm: './assets/images/cat-pasta-sm.webp', srcset: './assets/images/cat-pasta-sm.webp 480w, ./assets/images/cat-pasta.webp 800w', sizes: '(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw' },
    { src: './assets/images/cat-sandwich.webp', srcSm: './assets/images/cat-sandwich-sm.webp', srcset: './assets/images/cat-sandwich-sm.webp 480w, ./assets/images/cat-sandwich.webp 800w', sizes: '(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw' },
    { src: './assets/images/cat-momos.webp', srcSm: './assets/images/cat-momos-sm.webp', srcset: './assets/images/cat-momos-sm.webp 480w, ./assets/images/cat-momos.webp 800w', sizes: '(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw' },
    { src: './assets/images/cat-milkshakes.webp', srcSm: './assets/images/cat-milkshakes-sm.webp', srcset: './assets/images/cat-milkshakes-sm.webp 480w, ./assets/images/cat-milkshakes.webp 800w', sizes: '(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw' },
    { src: './assets/images/cat-dosa.webp', srcSm: './assets/images/cat-dosa-sm.webp', srcset: './assets/images/cat-dosa-sm.webp 480w, ./assets/images/cat-dosa.webp 800w', sizes: '(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw' },
    { src: './assets/images/cat-main-course.webp', srcSm: './assets/images/cat-main-course-sm.webp', srcset: './assets/images/cat-main-course-sm.webp 480w, ./assets/images/cat-main-course.webp 800w', sizes: '(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw' },
    { src: './assets/images/cat-thali.webp', srcSm: './assets/images/cat-thali-sm.webp', srcset: './assets/images/cat-thali-sm.webp 480w, ./assets/images/cat-thali.webp 800w', sizes: '(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw' },
    { src: './assets/images/cat-rice-biryani.webp', srcSm: './assets/images/cat-rice-biryani-sm.webp', srcset: './assets/images/cat-rice-biryani-sm.webp 480w, ./assets/images/cat-rice-biryani.webp 800w', sizes: '(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw' },
    { src: './assets/images/cat-eggless-cakes.webp', srcSm: './assets/images/cat-eggless-cakes-sm.webp', srcset: './assets/images/cat-eggless-cakes-sm.webp 480w, ./assets/images/cat-eggless-cakes.webp 800w', sizes: '(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw' },
    { src: './assets/images/cat-mocktails.webp', srcSm: './assets/images/cat-mocktails-sm.webp', srcset: './assets/images/cat-mocktails-sm.webp 480w, ./assets/images/cat-mocktails.webp 800w', sizes: '(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw' }
  ],
  gallery: [
    { src: './assets/images/dining-ambience.webp', srcSm: './assets/images/dining-ambience-sm.webp', srcset: './assets/images/dining-ambience-sm.webp 640w, ./assets/images/dining-ambience.webp 1200w', sizes: '(max-width:768px) 100vw, 50vw' },
    { src: './assets/images/cat-thali.webp', srcSm: './assets/images/cat-thali-sm.webp', srcset: './assets/images/cat-thali-sm.webp 480w, ./assets/images/cat-thali.webp 800w', sizes: '(max-width:768px) 50vw, 25vw' },
    { src: './assets/images/cat-eggless-cakes.webp', srcSm: './assets/images/cat-eggless-cakes-sm.webp', srcset: './assets/images/cat-eggless-cakes-sm.webp 480w, ./assets/images/cat-eggless-cakes.webp 800w', sizes: '(max-width:768px) 50vw, 25vw' }
  ]
};

// ==================== PURE CORE LOGIC (Exported for Unit Testing) ====================

function formatMoney(n) {
  return '₹' + Number(n || 0).toLocaleString('en-IN');
}

function normalizeMenuData(raw) {
  if (!raw || !Array.isArray(raw.categories) || !Array.isArray(raw.items)) {
    throw new Error('Invalid menu data');
  }
  const items = raw.items.map(entry => {
    if (Array.isArray(entry)) {
      const [id, category, name, price, priceType, sourcePage, verify] = entry;
      return { id, category, name, price, priceType, sourcePage, verify: Boolean(verify) };
    }
    return {
      id: entry.id,
      category: entry.category,
      name: entry.name,
      price: entry.price,
      priceType: entry.priceType,
      sourcePage: entry.sourcePage,
      verify: Boolean(entry.verify)
    };
  });
  return {
    restaurant: raw.restaurant || 'VANSH CUISINE 360',
    currency: raw.currency || 'INR',
    categories: raw.categories.slice(),
    items
  };
}

function filterAndSortMenu(items, { category = 'All', query = '', sort = 'default', includeInactive = false } = {}) {
  const q = String(query || '').trim().toLowerCase();
  const list = items
    .map((item, idx) => ({ ...item, _idx: idx }))
    .filter(item => {
      if (!includeInactive && item.isActive === false) return false;
      const catOk = category === 'All' || item.category === category;
      const tagsText = Array.isArray(item.specialTags) ? item.specialTags.join(' ') : '';
      const haystack = `${item.name || ''} ${item.nameHi || ''} ${item.category || ''} ${item.description || ''} ${tagsText} ${item.id || ''}`.toLowerCase();
      const queryOk = !q || haystack.includes(q);
      return catOk && queryOk;
    });

  if (sort === 'low') {
    list.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
  } else if (sort === 'high') {
    list.sort((a, b) => (b.price ?? -Infinity) - (a.price ?? -Infinity));
  } else if (sort === 'az') {
    list.sort((a, b) => a.name.localeCompare(b.name));
  }
  return list;
}

function cleanCartEntries(cartObj, items) {
  const activeIds = new Set(
    (Array.isArray(items) ? items : [])
      .filter(item => item && item.id && item.isActive !== false)
      .map(item => item.id)
  );
  const cleaned = {};
  let changed = false;
  for (const [id, qty] of Object.entries(cartObj || {})) {
    if (activeIds.has(id) && Number.isInteger(qty) && qty > 0) {
      cleaned[id] = qty;
    } else {
      changed = true;
    }
  }
  return { cart: cleaned, changed };
}

function computeCartTotals(cartObj, items) {
  const itemMap = new Map(items.map(item => [item.id, item]));
  let units = 0;
  let fixedTotal = 0;
  let mrpUnits = 0;
  const lines = [];

  for (const [id, qty] of Object.entries(cartObj || {})) {
    const item = itemMap.get(id);
    if (!item || !Number.isInteger(qty) || qty <= 0) continue;
    units += qty;
    if (item.priceType === 'MRP') {
      mrpUnits += qty;
      lines.push({ item, qty, lineTotal: null });
    } else {
      const lineTotal = Number(item.price) * qty;
      fixedTotal += lineTotal;
      lines.push({ item, qty, lineTotal });
    }
  }

  return { units, fixedTotal, mrpUnits, lines };
}

function isValidIndianPhone(phone) {
  return /^[6-9]\d{9}$/.test(String(phone || '').trim());
}

function getTodayISODate(now = new Date()) {
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function sanitizeText(val, maxLen = 500) {
  return String(val ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function formatWhatsAppPhone(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (/^[6-9]\d{9}$/.test(digits)) return `91${digits}`;
  if (/^91[6-9]\d{9}$/.test(digits)) return digits;
  if (/^0[6-9]\d{9}$/.test(digits)) return `91${digits.slice(1)}`;
  return '';
}

function buildOrderMessage({ cartObj, items, customer = {}, orderId = '' }) {
  const totals = computeCartTotals(cartObj, items);
  const itemLines = totals.lines.map(({ item, qty, lineTotal }) =>
    `${item.name} × ${qty} = ${item.priceType === 'MRP' ? 'MRP to confirm' : formatMoney(lineTotal)}`
  );
  const rawOrderType = sanitizeText(customer.orderType, 40);
  const orderType =
    rawOrderType === 'Takeaway / Pickup'
      ? 'Takeaway / Pickup'
      : rawOrderType === 'Dine-in / Table Service'
        ? 'Dine-in / Table Service'
        : 'Home Delivery';
  const tableNo = orderType === 'Dine-in / Table Service' ? parseTableParam(`?table=${customer.tableNumber || ''}`) : null;
  const address =
    orderType === 'Home Delivery'
      ? sanitizeText(customer.address, 300)
      : orderType === 'Dine-in / Table Service'
        ? `Restaurant — Table ${tableNo || 'to be assigned'}`
        : 'Takeaway';
  const landmark = sanitizeText(customer.landmark, 120) || '—';
  const instructions = sanitizeText(customer.instructions, 300) || '—';
  const cleanOrderId = sanitizeText(orderId || customer.orderId || '', 40);
  const waPhone = sanitizeText(customer.whatsappPhone || customer.phone, 20) || '—';
  const waOptInLabel = customer.whatsappOptIn === false ? 'No' : 'Yes (Digital PDF Bill)';

  return [
    'VANSH CUISINE 360 — ORDER REQUEST',
    cleanOrderId ? `Order ID: ${cleanOrderId}` : '',
    `Customer: ${sanitizeText(customer.name, 80) || 'Guest'}`,
    `Mobile: ${sanitizeText(customer.phone, 20) || '—'}`,
    `WhatsApp Number: ${waPhone}`,
    `WhatsApp Bill Opt-in: ${waOptInLabel}`,
    `Order type: ${orderType}`,
    `Address: ${address}`,
    `Landmark: ${landmark}`,
    '',
    'ITEMS',
    itemLines.join('\n'),
    '',
    `Priced items subtotal: ${formatMoney(totals.fixedTotal)}`,
    `MRP items: ${totals.mrpUnits ? `${totals.mrpUnits} unit(s) — actual MRP to be confirmed` : 'None'}`,
    `Special instructions: ${instructions}`,
    '',
    'Order request prepared — waiting for restaurant confirmation. Delivery charges/taxes, availability and final bill to be confirmed by restaurant.'
  ]
    .filter(line => line !== '')
    .join('\n');
}

function buildPartyMessage(enquiry) {
  return [
    'VANSH CUISINE 360 — PARTY / FUNCTION ENQUIRY',
    `Name: ${sanitizeText(enquiry.name, 80)}`,
    `Mobile: ${sanitizeText(enquiry.phone, 20)}`,
    `Function: ${sanitizeText(enquiry.type, 60)}`,
    `Date: ${sanitizeText(enquiry.date, 20)}`,
    `Guests: ${sanitizeText(enquiry.guests, 10)}`,
    `Requirements: ${sanitizeText(enquiry.needs, 500) || '—'}`,
    '',
    'Enquiry only. Date availability and package details require restaurant confirmation.'
  ].join('\n');
}

function buildWhatsAppUrl(message) {
  return `${WA_BASE_URL}?text=${encodeURIComponent(message)}`;
}

function buildWhatsAppCustomerUrl(phone, message) {
  const e164 = formatWhatsAppPhone(phone);
  const base = e164 ? `https://wa.me/${e164}` : WA_BASE_URL;
  return `${base}?text=${encodeURIComponent(message)}`;
}

function getCategorySummary(items, categoryName) {
  const matches = (Array.isArray(items) ? items : []).filter(item => item && item.category === categoryName && item.isActive !== false);
  const priced = matches.filter(item => item.priceType !== 'MRP' && typeof item.price === 'number');
  const minPrice = priced.length ? Math.min(...priced.map(item => item.price)) : null;
  return { count: matches.length, minPrice };
}

function getPwaShareUrl(href) {
  const raw = href || (typeof window !== 'undefined' && window.location ? window.location.href : '');
  if (!raw) return 'https://wonderworldindia.github.io/WONDER-WORLD-BUSINESS-HUB/businesses/vansh-cuisine-360-v4/';
  try {
    return new URL('./', raw).href;
  } catch {
    return raw;
  }
}

// ==================== FULL-AUTOMATIC ORDER, KDS & BILLING CORE (Pure & Tested) ====================

const TABLE_COUNT = 12;
const ALLOWED_ORDER_STATUSES = ['received', 'confirmed', 'preparing', 'ready', 'served', 'completed'];
const ALLOWED_PAYMENT_METHODS = ['Pending', 'Cash', 'UPI', 'Other'];
const ALLOWED_PAYMENT_STATUSES = ['Pending', 'Cash Received', 'UPI Recorded (Manual)', 'Other Settled'];
const ALLOWED_PARTY_STATUSES = ['new', 'contacted', 'confirmed', 'completed', 'cancelled'];
const ALLOWED_TABLE_STATES = ['available', 'occupied', 'received', 'confirmed', 'preparing', 'ready', 'bill_pending', 'completed'];
const STAFF_ROLES = ['owner', 'manager', 'kitchen', 'waiter', 'delivery'];

const ROLE_PERMISSIONS = {
  owner: {
    label: 'Owner',
    canViewKitchen: true,
    canViewFloor: true,
    canAdvanceTo: ['confirmed', 'preparing', 'ready', 'served', 'completed'],
    canViewBills: true,
    canEditDiscounts: true,
    canExportLedger: true,
    canViewParties: true,
    canManageParties: true,
    canManageInvoices: true,
    canManageMenu: true,
    canManageSettings: true,
    canViewRoles: true,
    canViewQr: true,
    canViewAllOrderTypes: true
  },
  manager: {
    label: 'Manager',
    canViewKitchen: true,
    canViewFloor: true,
    canAdvanceTo: ['confirmed', 'preparing', 'ready', 'served', 'completed'],
    canViewBills: true,
    canEditDiscounts: true,
    canExportLedger: true,
    canViewParties: true,
    canManageParties: true,
    canManageInvoices: true,
    canManageMenu: false,
    canManageSettings: false,
    canViewRoles: false,
    canViewQr: true,
    canViewAllOrderTypes: true
  },
  kitchen: {
    label: 'Kitchen',
    canViewKitchen: true,
    canViewFloor: true,
    canAdvanceTo: ['confirmed', 'preparing', 'ready'],
    canViewBills: false,
    canEditDiscounts: false,
    canExportLedger: false,
    canViewParties: false,
    canManageParties: false,
    canManageInvoices: false,
    canManageMenu: false,
    canManageSettings: false,
    canViewRoles: false,
    canViewQr: false,
    canViewAllOrderTypes: true
  },
  waiter: {
    label: 'Waiter',
    canViewKitchen: true,
    canViewFloor: true,
    canAdvanceTo: ['served', 'completed'],
    canViewBills: true,
    canEditDiscounts: false,
    canExportLedger: false,
    canViewParties: false,
    canManageParties: false,
    canManageInvoices: false,
    canManageMenu: false,
    canManageSettings: false,
    canViewRoles: false,
    canViewQr: true,
    canViewAllOrderTypes: true
  },
  delivery: {
    label: 'Delivery',
    canViewKitchen: true,
    canViewFloor: false,
    canAdvanceTo: ['served', 'completed'],
    canViewBills: true,
    canEditDiscounts: false,
    canExportLedger: false,
    canViewParties: false,
    canManageParties: false,
    canManageInvoices: false,
    canManageMenu: false,
    canManageSettings: false,
    canViewRoles: false,
    canViewQr: false,
    canViewAllOrderTypes: false
  },
  customer: {
    label: 'Customer',
    canViewKitchen: false,
    canViewFloor: false,
    canAdvanceTo: [],
    canViewBills: false,
    canEditDiscounts: false,
    canExportLedger: false,
    canViewParties: false,
    canManageParties: false,
    canManageInvoices: false,
    canManageMenu: false,
    canManageSettings: false,
    canViewRoles: false,
    canViewQr: false,
    canViewAllOrderTypes: false
  },
  guest: {
    label: 'Guest',
    canViewKitchen: false,
    canViewFloor: false,
    canAdvanceTo: [],
    canViewBills: false,
    canEditDiscounts: false,
    canExportLedger: false,
    canViewParties: false,
    canManageParties: false,
    canManageInvoices: false,
    canManageMenu: false,
    canManageSettings: false,
    canViewRoles: false,
    canViewQr: false,
    canViewAllOrderTypes: false
  }
};

function getRolePermissions(role) {
  const key = typeof role === 'string' ? role.trim().toLowerCase() : 'guest';
  return ROLE_PERMISSIONS[key] || ROLE_PERMISSIONS.guest;
}

function evaluateStaffRole(user, claims = {}) {
  if (!user) {
    return {
      status: 'signed_out',
      role: 'guest',
      rawRole: '',
      claimStatus: 'signed_out',
      isAnonymous: false,
      isStaff: false,
      isOwner: false,
      isCustomer: false,
      permissions: ROLE_PERMISSIONS.guest,
      user: null
    };
  }
  if (user.isAnonymous) {
    return {
      status: 'anonymous_guest',
      role: 'guest',
      rawRole: '',
      claimStatus: 'anonymous_guest',
      isAnonymous: true,
      isStaff: false,
      isOwner: false,
      isCustomer: false,
      permissions: ROLE_PERMISSIONS.guest,
      user: {
        uid: user.uid || '',
        email: '',
        displayName: 'Guest',
        emailVerified: false,
        isAnonymous: true
      }
    };
  }
  const rawRole = claims && typeof claims.role === 'string' ? claims.role.trim().toLowerCase() : '';
  const isStaff = STAFF_ROLES.includes(rawRole);
  const role = isStaff ? rawRole : 'customer';
  const claimStatus = isStaff ? 'verified_staff' : rawRole ? 'unauthorized_claim' : 'missing_claim';
  return {
    status: isStaff ? 'staff_verified' : 'customer_signed_in',
    role,
    rawRole,
    claimStatus,
    isAnonymous: false,
    isStaff,
    isOwner: role === 'owner',
    isCustomer: !isStaff,
    permissions: getRolePermissions(role),
    user: {
      uid: user.uid || '',
      email: user.email || '',
      displayName: user.displayName || '',
      emailVerified: Boolean(user.emailVerified),
      isAnonymous: false
    }
  };
}

function evaluateOwnerAccount(user, claims = {}) {
  return evaluateStaffRole(user, claims);
}

function resolveOrderingPanelMode(orderType, tableNumber) {
  const raw = String(orderType || '').trim();
  if (raw === 'Dine-in / Table Service') {
    const parsed = parseTableParam(`?table=${tableNumber || ''}`);
    return {
      mode: 'table',
      orderType: 'Dine-in / Table Service',
      fulfillment: 'table',
      tableNumber: parsed
    };
  }
  const isTakeaway = raw === 'Takeaway / Pickup';
  return {
    mode: 'online',
    orderType: isTakeaway ? 'Takeaway / Pickup' : 'Home Delivery',
    fulfillment: isTakeaway ? 'takeaway' : 'delivery',
    tableNumber: null
  };
}

function normalizeOrderStatus(raw) {
  const s = String(raw || '').toLowerCase();
  if (s === 'new' || s === 'received') return 'received';
  if (ALLOWED_ORDER_STATUSES.includes(s)) return s;
  return 'received';
}

function normalizePaymentStatus(raw) {
  if (raw === 'Paid (Cash)') return 'Cash Received';
  if (raw === 'Paid (UPI)') return 'UPI Recorded (Manual)';
  if (ALLOWED_PAYMENT_STATUSES.includes(raw)) return raw;
  return 'Pending';
}

function derivePaymentMethod(paymentStatus, explicitMethod) {
  if (ALLOWED_PAYMENT_METHODS.includes(explicitMethod)) return explicitMethod;
  const norm = normalizePaymentStatus(paymentStatus);
  if (norm === 'Cash Received') return 'Cash';
  if (norm === 'UPI Recorded (Manual)') return 'UPI';
  if (norm === 'Other Settled') return 'Other';
  return 'Pending';
}

function parseTableParam(searchOrHref) {
  if (!searchOrHref) return null;
  let queryStr = String(searchOrHref);
  const qIdx = queryStr.indexOf('?');
  if (qIdx >= 0) queryStr = queryStr.slice(qIdx);
  try {
    const params = new URLSearchParams(queryStr);
    const val = params.get('table');
    if (val && /^(?:[1-9]|1[0-2])$/.test(val.trim())) {
      return Number(val.trim());
    }
  } catch {
    return null;
  }
  return null;
}

function buildTableQrUrl(baseHref, tableNo) {
  const num = Number(tableNo);
  if (!Number.isInteger(num) || num < 1 || num > TABLE_COUNT) {
    throw new Error('Table number must be between 1 and 12');
  }
  const base = getPwaShareUrl(baseHref);
  const url = new URL(base);
  url.searchParams.set('table', String(num));
  return url.href;
}

function estimatePrepMinutes(lines) {
  const list = Array.isArray(lines) ? lines : [];
  if (!list.length) return 10;
  let totalUnits = 0;
  let hasSlowCook = false;
  let hasOvenOrThali = false;
  for (const entry of list) {
    const qty = Number(entry.qty || 1);
    totalUnits += qty;
    const cat = String(entry.item ? entry.item.category : entry.category || '').toLowerCase();
    if (cat.includes('thali') || cat.includes('biryani') || cat.includes('main course') || cat.includes('indian')) {
      hasSlowCook = true;
    }
    if (cat.includes('pizza') || cat.includes('cake') || cat.includes('dosa')) {
      hasOvenOrThali = true;
    }
  }
  let mins = 10 + Math.min(14, Math.max(0, totalUnits - 1) * 2);
  if (hasSlowCook) mins += 6;
  else if (hasOvenOrThali) mins += 4;
  return Math.min(35, Math.max(10, mins));
}

function getSmartPairings(cartObj, items, maxCount = 3) {
  if (!Array.isArray(items) || !items.length) return [];
  const inCartIds = new Set(Object.keys(cartObj || {}).filter(id => Number(cartObj[id]) > 0));
  if (!inCartIds.size) return [];

  const inCartCats = new Set();
  for (const item of items) {
    if (inCartIds.has(item.id)) {
      inCartCats.add(String(item.category || '').toLowerCase());
    }
  }

  const hasDrink = Array.from(inCartCats).some(c =>
    c.includes('shake') || c.includes('mocktail') || c.includes('beverage') || c.includes('coffee') || c.includes('tea') || c.includes('lassi') || c.includes('drink')
  );
  const hasBread = Array.from(inCartCats).some(c => c.includes('roti') || c.includes('naan') || c.includes('bread'));
  const hasCurry = Array.from(inCartCats).some(c => c.includes('indian') || c.includes('main course') || c.includes('paneer') || c.includes('dal'));
  const hasSweet = Array.from(inCartCats).some(c => c.includes('cake') || c.includes('sweet') || c.includes('ice cream') || c.includes('dessert'));

  const desiredBuckets = [];
  if (hasCurry && !hasBread) desiredBuckets.push(c => c.includes('roti') || c.includes('naan') || c.includes('bread'));
  if (!hasDrink) desiredBuckets.push(c => c.includes('mocktail') || c.includes('milk shake') || c.includes('cold coffee') || c.includes('lassi'));
  if (!hasSweet) desiredBuckets.push(c => c.includes('cake') || c.includes('ice cream') || c.includes('sweet'));
  desiredBuckets.push(c => c.includes('fries') || c.includes('momos') || c.includes('sandwich') || c.includes('starter'));

  const picks = [];
  const usedIds = new Set(inCartIds);
  for (const matcher of desiredBuckets) {
    if (picks.length >= maxCount) break;
    const match = items.find(
      item =>
        !usedIds.has(item.id) &&
        item.priceType === 'fixed' &&
        typeof item.price === 'number' &&
        matcher(String(item.category || '').toLowerCase())
    );
    if (match) {
      usedIds.add(match.id);
      picks.push(match);
    }
  }
  return picks;
}

function computeBillBreakdown({ items = [], subtotalOverride = null, discount = 0, taxPercent = 0 } = {}) {
  let subtotal = 0;
  if (Array.isArray(items) && items.length) {
    for (const it of items) {
      if (it.priceType === 'MRP' || it.price === null || it.price === undefined) continue;
      const qty = Math.max(0, Number(it.qty || 0));
      const unit = Math.max(0, Number(it.price || 0));
      subtotal += qty * unit;
    }
  } else if (typeof subtotalOverride === 'number' && Number.isFinite(subtotalOverride)) {
    subtotal = Math.max(0, subtotalOverride);
  }
  const safeDiscount = Math.min(subtotal, Math.max(0, Math.round(Number(discount || 0))));
  const taxableAmount = Math.max(0, subtotal - safeDiscount);
  const safeTaxPercent = Math.min(28, Math.max(0, Number(taxPercent || 0)));
  const taxAmount = safeTaxPercent > 0 ? Math.round((taxableAmount * safeTaxPercent) / 100) : 0;
  const grandTotal = taxableAmount + taxAmount;
  return {
    subtotal,
    discount: safeDiscount,
    taxableAmount,
    taxPercent: safeTaxPercent,
    taxAmount,
    grandTotal
  };
}

function generateOrderIdSuffix(now = Date.now()) {
  const timePart = Math.abs(Math.floor(Number(now) || Date.now())).toString(36).slice(-2).toUpperCase().padStart(2, '0');
  let randPart = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(2);
    crypto.getRandomValues(bytes);
    randPart = Array.from(bytes, b => (b % 36).toString(36).toUpperCase()).join('');
  } else {
    randPart = Math.random().toString(36).slice(2, 4).toUpperCase().padEnd(2, '0');
  }
  return `${timePart}${randPart}`.replace(/[^A-Z0-9]/g, '0').slice(0, 4);
}

function createOrderRecord({ cartObj, items, customer = {}, now = Date.now(), seq = 1001, taxPercent = 0, idSuffix = '' }) {
  const totals = computeCartTotals(cartObj, items);
  if (!totals.units) {
    throw new Error('Cannot create order from an empty cart');
  }
  const rawOrderType = sanitizeText(customer.orderType, 40);
  const orderType =
    rawOrderType === 'Takeaway / Pickup'
      ? 'Takeaway / Pickup'
      : rawOrderType === 'Dine-in / Table Service'
        ? 'Dine-in / Table Service'
        : 'Home Delivery';
  const tableNumber = orderType === 'Dine-in / Table Service' ? parseTableParam(`?table=${customer.tableNumber || ''}`) : null;
  if (orderType === 'Dine-in / Table Service' && !tableNumber) {
    throw new Error('Valid table number (1–12) is required for dine-in orders');
  }

  const cleanSuffix = String(idSuffix || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 8);
  const orderId = cleanSuffix ? `VC-${seq}-${cleanSuffix}` : `VC-${seq}`;
  const clientRequestId = `REQ-${orderId}-${now}`;
  const orderItems = totals.lines.map(({ item, qty, lineTotal }) => ({
    id: item.id,
    name: item.name,
    category: item.category,
    qty,
    price: item.priceType === 'MRP' ? null : Number(item.price),
    priceType: item.priceType,
    lineTotal
  }));

  const breakdown = computeBillBreakdown({ items: orderItems, discount: 0, taxPercent });

  const normalizedWhatsapp = sanitizeText(customer.whatsappPhone || customer.phone, 20);
  const whatsappOptIn = customer.whatsappOptIn !== false;

  const normalizedCustomer = {
    name: sanitizeText(customer.name, 80) || (tableNumber ? `Table ${tableNumber} Guest` : 'Guest'),
    phone: sanitizeText(customer.phone, 20),
    whatsappPhone: normalizedWhatsapp,
    whatsappOptIn,
    orderType,
    tableNumber: tableNumber ? String(tableNumber) : '',
    address: sanitizeText(customer.address, 300),
    landmark: sanitizeText(customer.landmark, 120),
    instructions: sanitizeText(customer.instructions, 300)
  };

  return {
    id: orderId,
    clientRequestId,
    orderType,
    tableNumber,
    tableLabel: tableNumber ? `Table ${tableNumber}` : orderType,
    guest: normalizedCustomer.name,
    phone: normalizedCustomer.phone,
    whatsappPhone: normalizedCustomer.whatsappPhone,
    whatsappOptIn: normalizedCustomer.whatsappOptIn,
    address: orderType === 'Home Delivery' ? normalizedCustomer.address : '',
    landmark: orderType === 'Home Delivery' ? normalizedCustomer.landmark : '',
    notes: normalizedCustomer.instructions,
    items: orderItems,
    units: totals.units,
    subtotal: breakdown.subtotal,
    discount: 0,
    taxPercent: breakdown.taxPercent,
    taxAmount: breakdown.taxAmount,
    grandTotal: breakdown.grandTotal,
    mrpUnits: totals.mrpUnits,
    estimatedMinutes: estimatePrepMinutes(totals.lines),
    status: 'received',
    paymentMethod: 'Pending',
    paymentStatus: 'Pending',
    createdAt: now,
    updatedAt: now,
    whatsappText: buildOrderMessage({ cartObj, items, customer: normalizedCustomer, orderId })
  };
}

function advanceOrderStatus(activeOrders, id, nextStatus, now = Date.now()) {
  if (!['confirmed', 'preparing', 'ready', 'served'].includes(nextStatus)) {
    return { orders: (activeOrders || []).slice(), updated: null };
  }
  let updated = null;
  const orders = (activeOrders || []).map(order => {
    if (order.id !== id) return order;
    updated = { ...order, status: nextStatus, updatedAt: now };
    return updated;
  });
  return { orders, updated };
}

function completeOrderToBill(activeOrders, completedBills, id, now = Date.now(), { discount = 0, taxPercent = 0, gstNumber = '' } = {}) {
  const list = Array.isArray(activeOrders) ? activeOrders.slice() : [];
  const existingBills = Array.isArray(completedBills) ? completedBills.slice() : [];
  const billNumber = `BILL-${id}`;

  // Prevent duplicate bill creation for the same order ID
  const duplicate = existingBills.find(b => b.id === id || b.billNumber === billNumber);
  if (duplicate) {
    const filteredActive = list.filter(o => o.id !== id);
    return { activeOrders: filteredActive, completedBills: existingBills, bill: duplicate, duplicatePrevented: true };
  }

  const idx = list.findIndex(o => o.id === id);
  if (idx < 0) {
    return { activeOrders: list, completedBills: existingBills, bill: null, duplicatePrevented: false };
  }
  const [target] = list.splice(idx, 1);
  const effectiveTax = typeof target.taxPercent === 'number' && target.taxPercent > 0 ? target.taxPercent : taxPercent;
  const breakdown = computeBillBreakdown({
    items: target.items,
    subtotalOverride: target.subtotal,
    discount: discount || target.discount || 0,
    taxPercent: effectiveTax
  });
  const paymentStatus = normalizePaymentStatus(target.paymentStatus);
  const paymentMethod = derivePaymentMethod(paymentStatus, target.paymentMethod);

  const bill = {
    ...target,
    billNumber,
    orderId: target.id,
    subtotal: breakdown.subtotal,
    discount: breakdown.discount,
    taxPercent: breakdown.taxPercent,
    taxAmount: breakdown.taxAmount,
    grandTotal: breakdown.grandTotal,
    gstNumber: sanitizeText(gstNumber || target.gstNumber || '', 20).toUpperCase(),
    whatsappPhone: target.whatsappPhone || target.phone || '',
    whatsappOptIn: target.whatsappOptIn !== false,
    invoiceId: target.invoiceId || `INV-${target.id}`,
    invoiceNumber: target.invoiceNumber || `INV-${target.id}`,
    status: 'completed',
    completedAt: now,
    updatedAt: now,
    paymentMethod,
    paymentStatus,
    tableReleased: !(target.tableNumber >= 1 && target.tableNumber <= TABLE_COUNT)
  };
  const nextBills = [bill, ...existingBills].slice(0, 150);
  return { activeOrders: list, completedBills: nextBills, bill, duplicatePrevented: false };
}

function updateBillPaymentStatus(completedBills, id, paymentStatus, { paymentMethod = null, discount = null, releaseTable = false, now = Date.now() } = {}) {
  const normStatus = normalizePaymentStatus(paymentStatus);
  if (!ALLOWED_PAYMENT_STATUSES.includes(normStatus)) {
    return { bills: (completedBills || []).slice(), updated: null };
  }
  const method = derivePaymentMethod(normStatus, paymentMethod);
  let updated = null;
  const bills = (completedBills || []).map(bill => {
    if (bill.id !== id && bill.billNumber !== id) return bill;
    const nextDiscount = discount !== null && discount !== undefined ? Number(discount) : Number(bill.discount || 0);
    const breakdown = computeBillBreakdown({
      items: bill.items,
      subtotalOverride: bill.subtotal,
      discount: nextDiscount,
      taxPercent: Number(bill.taxPercent || 0)
    });
    const isSettled = normStatus !== 'Pending';
    updated = {
      ...bill,
      subtotal: breakdown.subtotal,
      discount: breakdown.discount,
      taxPercent: breakdown.taxPercent,
      taxAmount: breakdown.taxAmount,
      grandTotal: breakdown.grandTotal,
      paymentMethod: method,
      paymentStatus: normStatus,
      paidAt: isSettled ? bill.paidAt || now : null,
      tableReleased: releaseTable ? true : Boolean(bill.tableReleased),
      updatedAt: now
    };
    return updated;
  });
  return { bills, updated };
}

function filterBillsByDate(bills, isoDate) {
  const list = Array.isArray(bills) ? bills : [];
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(String(isoDate))) return list;
  return list.filter(b => {
    const ts = Number(b.completedAt || b.createdAt || 0);
    if (!ts) return false;
    const d = new Date(ts);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}` === isoDate;
  });
}

function createPartyEnquiryRecord({
  customerName,
  phone,
  partyType,
  eventDate,
  guestCount,
  foodPreferences = '',
  specialRequirements = '',
  now = Date.now(),
  seq = 1
}) {
  const cleanName = sanitizeText(customerName, 80);
  const cleanPhone = sanitizeText(phone, 15);
  const guests = Math.round(Number(guestCount || 0));
  if (cleanName.length < 2) throw new Error('Customer name is required');
  if (!isValidIndianPhone(cleanPhone)) throw new Error('Valid 10-digit Indian mobile number is required');
  if (!eventDate) throw new Error('Event date is required');
  if (guests < 5 || guests > 1000) throw new Error('Guest count must be between 5 and 1000');

  const id = `PTY-${String(now).slice(-5)}-${seq}`;
  const cleanFood = sanitizeText(foodPreferences, 300);
  const cleanNeeds = sanitizeText(specialRequirements, 500);
  const combinedNeeds = [cleanFood ? `Food Preferences: ${cleanFood}` : '', cleanNeeds].filter(Boolean).join('\n');
  const message = buildPartyMessage({
    name: cleanName,
    phone: cleanPhone,
    type: sanitizeText(partyType, 60) || 'Birthday Party',
    date: sanitizeText(eventDate, 20),
    guests,
    needs: combinedNeeds
  });

  return {
    id,
    clientRequestId: `PREQ-${now}-${seq}`,
    customerName: cleanName,
    phone: cleanPhone,
    partyType: sanitizeText(partyType, 60) || 'Birthday Party',
    eventDate: sanitizeText(eventDate, 20),
    guestCount: guests,
    foodPreferences: cleanFood,
    specialRequirements: cleanNeeds,
    message,
    status: 'new',
    createdAt: now,
    updatedAt: now
  };
}

function updatePartyEnquiryStatusList(enquiries, id, nextStatus, now = Date.now()) {
  if (!ALLOWED_PARTY_STATUSES.includes(nextStatus)) {
    return { enquiries: (enquiries || []).slice(), updated: null };
  }
  let updated = null;
  const next = (enquiries || []).map(item => {
    if (item.id !== id) return item;
    updated = { ...item, status: nextStatus, updatedAt: now };
    return updated;
  });
  return { enquiries: next, updated };
}

function computeTableStatusMap(activeOrders, completedBills) {
  const active = Array.isArray(activeOrders) ? activeOrders : [];
  const bills = Array.isArray(completedBills) ? completedBills : [];
  const map = {};

  for (let n = 1; n <= TABLE_COUNT; n++) {
    const activeOrder = active.find(o => o.tableNumber === n);
    if (activeOrder) {
      const st = normalizeOrderStatus(activeOrder.status);
      map[n] = {
        tableNumber: n,
        state: st === 'served' ? 'bill_pending' : st,
        order: activeOrder,
        bill: null,
        occupied: true
      };
      continue;
    }

    const pendingBill = bills.find(b => b.tableNumber === n && !b.tableReleased && normalizePaymentStatus(b.paymentStatus) === 'Pending');
    if (pendingBill) {
      map[n] = {
        tableNumber: n,
        state: 'bill_pending',
        order: null,
        bill: pendingBill,
        occupied: true
      };
      continue;
    }

    const settledUnreleased = bills.find(b => b.tableNumber === n && !b.tableReleased && normalizePaymentStatus(b.paymentStatus) !== 'Pending');
    if (settledUnreleased) {
      map[n] = {
        tableNumber: n,
        state: 'completed',
        order: null,
        bill: settledUnreleased,
        occupied: false
      };
      continue;
    }

    map[n] = {
      tableNumber: n,
      state: 'available',
      order: null,
      bill: null,
      occupied: false
    };
  }
  return map;
}

function computeDailySalesStats(activeOrders, completedBills, isoDate = '') {
  const active = Array.isArray(activeOrders) ? activeOrders : [];
  const bills = isoDate ? filterBillsByDate(completedBills, isoDate) : (Array.isArray(completedBills) ? completedBills : []);
  const counts = { received: 0, confirmed: 0, preparing: 0, ready: 0, served: 0 };

  for (const o of active) {
    const st = normalizeOrderStatus(o.status);
    if (counts[st] !== undefined) counts[st]++;
  }

  const tableMap = computeTableStatusMap(active, completedBills);
  const occupiedTablesCount = Object.values(tableMap).filter(t => t.occupied).length;

  let revenue = 0;
  let pendingAmount = 0;
  let settledCount = 0;
  let pendingCount = 0;
  for (const b of bills) {
    const total = Number(b.grandTotal !== undefined ? b.grandTotal : b.subtotal || 0);
    revenue += total;
    const payStatus = normalizePaymentStatus(b.paymentStatus);
    if (payStatus !== 'Pending') {
      settledCount++;
    } else {
      pendingCount++;
      pendingAmount += total;
    }
  }

  return {
    activeTotal: active.length,
    newCount: counts.received,
    receivedCount: counts.received,
    confirmedCount: counts.confirmed,
    preparingCount: counts.preparing,
    readyCount: counts.ready,
    servedCount: counts.served,
    occupiedTablesCount,
    completedCount: bills.length,
    settledCount,
    pendingCount,
    pendingAmount,
    revenue
  };
}

function buildBillText(order) {
  if (!order) return '';
  const billNo = order.billNumber || `BILL-${order.id}`;
  const invoiceNo = order.invoiceNumber || `INV-${order.orderId || order.id}`;
  const breakdown = computeBillBreakdown({
    items: order.items,
    subtotalOverride: order.subtotal,
    discount: order.discount || 0,
    taxPercent: order.taxPercent || 0
  });
  const itemLines = (order.items || []).map(
    it => `${it.name} × ${it.qty} (${it.price === null ? 'MRP' : formatMoney(it.price)}) = ${it.lineTotal === null ? 'MRP' : formatMoney(it.lineTotal)}`
  );
  const ts = order.completedAt || order.createdAt;
  const dateStr = ts ? new Date(ts).toLocaleString('en-IN') : '';
  return [
    'VANSH CUISINE 360 — DIGITAL INVOICE & BILL RECEIPT',
    'Near Badi Nahar, Katara Market, Malpura, Agra 283102',
    'Call: +91 81046 89152 | WhatsApp Ordering & Support: +91 93685 76483',
    order.gstNumber ? `GSTIN: ${order.gstNumber}` : '',
    '--------------------------------',
    `Invoice No: ${invoiceNo}`,
    `Bill No: ${billNo}`,
    `Order ID: ${order.orderId || order.id}`,
    dateStr ? `Date/Time: ${dateStr}` : '',
    `Mode: ${order.tableLabel || order.orderType}`,
    `Guest: ${order.guest}${order.phone ? ` (${order.phone})` : ''}`,
    `Payment: ${normalizePaymentStatus(order.paymentStatus)} (${derivePaymentMethod(order.paymentStatus, order.paymentMethod)})`,
    '',
    'ITEMS',
    itemLines.join('\n'),
    '',
    `Subtotal: ${formatMoney(breakdown.subtotal)}`,
    breakdown.discount > 0 ? `Discount: -${formatMoney(breakdown.discount)}` : '',
    breakdown.taxPercent > 0 ? `Tax (${breakdown.taxPercent}%): ${formatMoney(breakdown.taxAmount)}` : '',
    `Grand Total: ${formatMoney(breakdown.grandTotal)}`,
    `MRP Items: ${order.mrpUnits ? `${order.mrpUnits} unit(s) — actual MRP at counter` : 'None'}`,
    order.invoiceUrl ? `Download PDF: ${order.invoiceUrl}` : '',
    order.notes ? `Notes: ${order.notes}` : '',
    '--------------------------------',
    'Thank you for dining with VANSH CUISINE 360!'
  ]
    .filter(Boolean)
    .join('\n');
}

function buildClientInvoiceRecord(bill, settings = {}, prevInvoice = null, now = Date.now()) {
  if (!bill || !bill.id) return null;
  const orderId = String(bill.orderId || bill.id);
  const invoiceId = String((prevInvoice && prevInvoice.id) || bill.invoiceId || `INV-${orderId}`);
  const invoiceNumber = String((prevInvoice && prevInvoice.invoiceNumber) || bill.invoiceNumber || invoiceId);
  const billNumber = String(bill.billNumber || `BILL-${orderId}`);
  const breakdown = computeBillBreakdown({
    items: bill.items,
    subtotalOverride: bill.subtotal,
    discount: bill.discount || 0,
    taxPercent: bill.taxPercent || 0
  });
  const waPhone = sanitizeText(bill.whatsappPhone || bill.phone || '', 20);
  const recipientE164 = formatWhatsAppPhone(waPhone || bill.phone || '');
  const payStatus = normalizePaymentStatus(bill.paymentStatus);
  const payMethod = derivePaymentMethod(payStatus, bill.paymentMethod);

  return {
    id: invoiceId,
    invoiceNumber,
    billNumber,
    orderId,
    customerUid: bill.customerUid || null,
    isGuest: bill.isGuest !== false,
    orderType: bill.orderType || 'Home Delivery',
    tableNumber: Number.isInteger(bill.tableNumber) ? bill.tableNumber : null,
    tableLabel: bill.tableLabel || bill.orderType || 'Home Delivery',
    guest: sanitizeText(bill.guest || 'Guest', 80),
    phone: sanitizeText(bill.phone || '', 20),
    whatsappPhone: waPhone,
    whatsappOptIn: bill.whatsappOptIn !== false,
    recipientE164,
    gstNumber: sanitizeText(bill.gstNumber || settings.gstNumber || '', 20).toUpperCase(),
    restaurantLegalName: sanitizeText(settings.restaurantLegalName || 'VANSH CUISINE 360', 100),
    items: Array.isArray(bill.items) ? bill.items : [],
    units: Math.max(1, Number(bill.units || 1)),
    subtotal: breakdown.subtotal,
    discount: breakdown.discount,
    taxPercent: breakdown.taxPercent,
    taxAmount: breakdown.taxAmount,
    grandTotal: breakdown.grandTotal,
    mrpUnits: Math.max(0, Number(bill.mrpUnits || 0)),
    paymentStatus: payStatus,
    paymentMethod: payMethod,
    invoiceUrl: (prevInvoice && prevInvoice.invoiceUrl) || bill.invoiceUrl || null,
    pdfFileName: `${invoiceNumber}.pdf`,
    deliveryStatus: (prevInvoice && prevInvoice.deliveryStatus) || bill.whatsappStatus || 'generated',
    whatsappStatus: (prevInvoice && prevInvoice.whatsappStatus) || bill.whatsappStatus || 'generated',
    whatsappMessageId: (prevInvoice && prevInvoice.whatsappMessageId) || null,
    whatsappError: (prevInvoice && prevInvoice.whatsappError) || null,
    whatsappSentAt: (prevInvoice && prevInvoice.whatsappSentAt) || null,
    whatsappDeliveredAt: (prevInvoice && prevInvoice.whatsappDeliveredAt) || null,
    whatsappUpdatedAt: (prevInvoice && prevInvoice.whatsappUpdatedAt) || now,
    manualSendCount: Number((prevInvoice && prevInvoice.manualSendCount) || 0),
    completedAt: Number(bill.completedAt || now),
    createdAt: Number((prevInvoice && prevInvoice.createdAt) || now),
    updatedAt: now
  };
}

function pdfAsciiSafe(str) {
  return String(str ?? '')
    .replace(/₹/g, 'Rs.')
    .replace(/×/g, 'x')
    .replace(/—/g, '-')
    .replace(/–/g, '-')
    .replace(/·/g, '|')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildInvoicePdfBytes(invoice) {
  const rec = invoice || {};
  const breakdown = computeBillBreakdown({
    items: rec.items,
    subtotalOverride: rec.subtotal,
    discount: rec.discount || 0,
    taxPercent: rec.taxPercent || 0
  });
  const invoiceNo = pdfAsciiSafe(rec.invoiceNumber || rec.billNumber || `INV-${rec.orderId || rec.id || '0000'}`);
  const billNo = pdfAsciiSafe(rec.billNumber || `BILL-${rec.orderId || rec.id || '0000'}`);
  const orderId = pdfAsciiSafe(rec.orderId || rec.id || 'N/A');
  const dateLabel = pdfAsciiSafe(
    new Date(rec.completedAt || rec.createdAt || Date.now()).toLocaleString('en-IN')
  );
  const payStatus = normalizePaymentStatus(rec.paymentStatus);
  const payMethod = derivePaymentMethod(payStatus, rec.paymentMethod);

  const ops = [];
  const pushText = (x, y, size, font, text, rgb = '0.96 0.94 0.90') => {
    ops.push(`BT /${font} ${size} Tf ${rgb} rg 1 0 0 1 ${x} ${y} Tm (${pdfAsciiSafe(text)}) Tj ET`);
  };
  const drawRect = (x, y, w, h, fillRgb, strokeRgb = null) => {
    ops.push(`${fillRgb} rg ${x} ${y} ${w} ${h} re ${strokeRgb ? `${strokeRgb} RG B` : 'f'}`);
  };
  const drawLine = (x1, y1, x2, y2, strokeRgb = '0.83 0.69 0.22') => {
    ops.push(`0.8 w ${strokeRgb} RG ${x1} ${y1} m ${x2} ${y2} l S`);
  };

  // Royal Black & Gold Header Banner (A4 595 x 842 pt)
  drawRect(36, 720, 523, 86, '0.04 0.035 0.03');
  drawRect(50, 744, 42, 42, '0.83 0.69 0.22');
  pushText(56, 761, 11, 'F2', 'VC360', '0.04 0.035 0.03');
  pushText(104, 774, 18, 'F2', rec.restaurantLegalName || 'VANSH CUISINE 360', '0.93 0.80 0.42');
  pushText(104, 757, 9, 'F1', '100% Pure Vegetarian Family Restaurant | Royal Taste. Timeless Experience.', '0.85 0.82 0.76');
  pushText(104, 743, 8.5, 'F1', 'Near Badi Nahar, Katara Market, Malpura, Agra 283102 | Call: +91 81046 89152', '0.85 0.82 0.76');
  if (rec.gstNumber) {
    pushText(104, 729, 8.5, 'F2', `WhatsApp: +91 93685 76483 | GSTIN: ${rec.gstNumber}`, '0.93 0.80 0.42');
  } else {
    pushText(104, 729, 8.5, 'F1', 'WhatsApp: +91 93685 76483 | Official Digital Invoice', '0.80 0.77 0.70');
  }

  // Invoice Summary Metadata Box
  drawRect(36, 618, 523, 92, '0.98 0.97 0.94', '0.82 0.75 0.58');
  pushText(50, 690, 12, 'F2', 'TAX INVOICE / BILL RECEIPT', '0.10 0.09 0.07');
  pushText(395, 690, 10, 'F2', `Invoice: ${invoiceNo}`, '0.52 0.39 0.05');

  pushText(50, 670, 9.5, 'F1', `Order ID: ${orderId}  |  Bill No: ${billNo}`, '0.18 0.16 0.14');
  pushText(50, 654, 9.5, 'F1', `Date/Time: ${dateLabel}`, '0.18 0.16 0.14');
  pushText(50, 638, 9.5, 'F1', `Guest: ${rec.guest || 'Guest'}${rec.whatsappPhone || rec.phone ? ` (${rec.whatsappPhone || rec.phone})` : ''}`, '0.18 0.16 0.14');
  pushText(50, 624, 9.5, 'F1', `Order Type: ${rec.tableLabel || rec.orderType || 'Dine-in'}  |  Payment: ${payStatus} (${payMethod})`, '0.18 0.16 0.14');

  // Table Header
  drawRect(36, 588, 523, 22, '0.12 0.10 0.08');
  pushText(46, 595, 9.5, 'F2', 'ITEM', '0.95 0.85 0.52');
  pushText(340, 595, 9.5, 'F2', 'QTY', '0.95 0.85 0.52');
  pushText(400, 595, 9.5, 'F2', 'RATE', '0.95 0.85 0.52');
  pushText(482, 595, 9.5, 'F2', 'AMOUNT', '0.95 0.85 0.52');

  let y = 570;
  const items = Array.isArray(rec.items) ? rec.items.slice(0, 26) : [];
  items.forEach((it, idx) => {
    if (idx % 2 === 1) drawRect(36, y - 5, 523, 18, '0.97 0.96 0.93');
    const name = String(it.name || 'Dish').slice(0, 46);
    const rate = it.price === null || it.price === undefined ? 'MRP' : `Rs. ${Number(it.price).toLocaleString('en-IN')}`;
    const amt = it.lineTotal === null || it.lineTotal === undefined ? 'MRP' : `Rs. ${Number(it.lineTotal).toLocaleString('en-IN')}`;
    pushText(46, y, 9.5, 'F1', name, '0.12 0.11 0.10');
    pushText(345, y, 9.5, 'F1', String(it.qty || 1), '0.12 0.11 0.10');
    pushText(400, y, 9.5, 'F1', rate, '0.12 0.11 0.10');
    pushText(482, y, 9.5, 'F2', amt, '0.12 0.11 0.10');
    y -= 19;
  });

  if (Array.isArray(rec.items) && rec.items.length > items.length) {
    pushText(46, y, 8.5, 'F1', `+ ${rec.items.length - items.length} additional item(s)`, '0.35 0.33 0.30');
    y -= 18;
  }

  y -= 6;
  drawLine(36, y, 559, y);
  y -= 18;
  pushText(360, y, 10, 'F1', 'Items Subtotal:', '0.18 0.16 0.14');
  pushText(482, y, 10, 'F2', `Rs. ${breakdown.subtotal.toLocaleString('en-IN')}`, '0.12 0.11 0.10');
  if (breakdown.discount > 0) {
    y -= 16;
    pushText(360, y, 10, 'F1', 'Discount:', '0.18 0.16 0.14');
    pushText(482, y, 10, 'F2', `-Rs. ${breakdown.discount.toLocaleString('en-IN')}`, '0.65 0.15 0.15');
  }
  if (breakdown.taxPercent > 0) {
    y -= 16;
    pushText(360, y, 10, 'F1', `Tax (${breakdown.taxPercent}%):`, '0.18 0.16 0.14');
    pushText(482, y, 10, 'F2', `Rs. ${breakdown.taxAmount.toLocaleString('en-IN')}`, '0.12 0.11 0.10');
  }
  y -= 24;
  drawRect(340, y - 6, 219, 24, '0.04 0.035 0.03');
  pushText(350, y + 2, 11, 'F2', 'GRAND TOTAL:', '0.93 0.80 0.42');
  pushText(476, y + 2, 11, 'F2', `Rs. ${breakdown.grandTotal.toLocaleString('en-IN')}`, '0.98 0.96 0.90');

  if (Number(rec.mrpUnits || 0) > 0) {
    y -= 18;
    pushText(46, y, 8.5, 'F1', `Note: ${rec.mrpUnits} MRP item(s) billed at actual printed pack MRP at counter.`, '0.40 0.35 0.25');
  }

  // Footer
  drawLine(36, 78, 559, 78, '0.80 0.72 0.50');
  pushText(46, 62, 8.5, 'F2', 'Thank you for dining with VANSH CUISINE 360!', '0.18 0.16 0.14');
  pushText(46, 48, 8, 'F1', 'Order Policy: Orders cannot be cancelled once placed. WhatsApp: +91 93685 76483 | Call: +91 81046 89152', '0.40 0.38 0.34');

  const stream = ops.join('\n');
  const encoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
  const byteLen = s => (encoder ? encoder.encode(s).length : Buffer.byteLength(s, 'utf8'));

  const objs = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${byteLen(stream)} >>\nstream\n${stream}\nendstream\nendobj\n`
  ];

  let out = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objs) {
    offsets.push(byteLen(out));
    out += obj;
  }
  const xrefOffset = byteLen(out);
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    out += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return encoder ? encoder.encode(out) : Uint8Array.from(Buffer.from(out, 'utf8'));
}

function computeInvoiceDeliveryStats(invoices) {
  const list = Array.isArray(invoices) ? invoices : [];
  let deliveredCount = 0;
  let sentCount = 0;
  let fallbackCount = 0;
  let failedCount = 0;
  let pendingCount = 0;

  for (const inv of list) {
    const st = String((inv && (inv.deliveryStatus || inv.whatsappStatus)) || 'generated').toLowerCase();
    if (st === 'delivered' || st === 'read') deliveredCount++;
    else if (st === 'sent') sentCount++;
    else if (st === 'fallback_manual') fallbackCount++;
    else if (st === 'failed' || st === 'error') failedCount++;
    else pendingCount++;
  }

  return {
    totalCount: list.length,
    deliveredCount,
    sentCount,
    deliveredOrSentCount: deliveredCount + sentCount,
    fallbackCount,
    failedCount,
    pendingCount,
    pendingOrFallbackCount: pendingCount + fallbackCount
  };
}

function summarizeCoexistenceState(integrationStatus = null, coexDoc = null) {
  const coexFromStatus = integrationStatus && typeof integrationStatus.coexistence === 'object'
    ? integrationStatus.coexistence
    : {};
  const docObj = coexDoc && typeof coexDoc === 'object' ? coexDoc : {};
  const merged = { ...coexFromStatus, ...docObj };

  const connected = Boolean(merged.connected && merged.wabaId && merged.phoneNumberId);
  const isOnBizApp = Boolean(merged.isOnBizApp);
  const metaAppId = String(merged.metaAppId || coexFromStatus.metaAppId || '').trim();
  const embeddedSignupReady = Boolean(coexFromStatus.embeddedSignupReady);
  const missingMetaSetup = Array.isArray(coexFromStatus.missingMetaSetup)
    ? coexFromStatus.missingMetaSetup.slice()
    : [];

  let badgeLabel = 'Not Connected';
  let modeLabel = 'Unverified (Meta Setup Required)';
  if (connected && isOnBizApp) {
    badgeLabel = 'Coexistence Active';
    modeLabel = 'Coexistence Active (Mobile App + Cloud API)';
  } else if (connected) {
    badgeLabel = 'Cloud API Only';
    modeLabel = 'Cloud API Connected (is_on_biz_app = false)';
  } else if (embeddedSignupReady) {
    badgeLabel = 'Ready to Connect';
    modeLabel = 'Ready for Embedded Signup QR';
  }

  const wabaId = String(merged.wabaId || '').trim();
  const phoneId = String(merged.phoneNumberId || '').trim();
  const displayPhone = String(merged.displayPhoneNumber || '').trim();

  return {
    connected,
    isOnBizApp,
    embeddedSignupReady,
    missingMetaSetup,
    metaAppId,
    metaAppIdLabel: metaAppId || 'Not Configured (META_APP_ID missing)',
    wabaId,
    phoneNumberId: phoneId,
    displayPhoneNumber: displayPhone || WA_NUMBER_DISPLAY,
    wabaPhoneLabel: wabaId || phoneId ? `${wabaId || '—'} / ${phoneId || '—'}` : 'Not Linked',
    badgeLabel,
    modeLabel,
    syncLine: `Coexistence messages: ${Number(merged.incomingMessagesCount || 0)} inbound · ${Number(merged.echoesCount || 0)} mobile app echoes · History sync: ${String(merged.historySyncStatus || 'pending')}`,
    oauthCallbackUrl:
      String(coexFromStatus.oauthCallbackUrl || '').trim() ||
      'https://us-central1-vansh-cuisine-360.cloudfunctions.net/whatsappOAuthCallback',
    webhookUrl:
      String(coexFromStatus.webhookUrl || '').trim() ||
      'https://us-central1-vansh-cuisine-360.cloudfunctions.net/whatsappWebhook'
  };
}

function csvEscapeCell(val) {
  const s = String(val ?? '');
  if (/[",\r\n]/.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

function buildBillsCsv(bills) {
  const header = [
    'Bill Number',
    'Order ID',
    'Order Type',
    'Table',
    'Customer',
    'Phone',
    'Items',
    'Subtotal (INR)',
    'Discount (INR)',
    'Tax (INR)',
    'Grand Total (INR)',
    'MRP Units',
    'Payment Method',
    'Payment Status',
    'Completed At'
  ];
  const rows = [header.map(csvEscapeCell).join(',')];
  for (const b of Array.isArray(bills) ? bills : []) {
    const summary = (b.items || []).map(it => `${it.qty}x ${it.name}`).join('; ');
    const breakdown = computeBillBreakdown({
      items: b.items,
      subtotalOverride: b.subtotal,
      discount: b.discount || 0,
      taxPercent: b.taxPercent || 0
    });
    const payStatus = normalizePaymentStatus(b.paymentStatus);
    const payMethod = derivePaymentMethod(payStatus, b.paymentMethod);
    rows.push(
      [
        b.billNumber || `BILL-${b.id}`,
        b.orderId || b.id,
        b.orderType || 'Dine-in / Table Service',
        b.tableNumber ? `Table ${b.tableNumber}` : '—',
        b.guest || 'Guest',
        b.phone || '',
        summary,
        breakdown.subtotal,
        breakdown.discount,
        breakdown.taxAmount,
        breakdown.grandTotal,
        Number(b.mrpUnits || 0),
        payMethod,
        payStatus,
        b.completedAt ? new Date(b.completedAt).toISOString() : ''
      ]
        .map(csvEscapeCell)
        .join(',')
    );
  }
  return rows.join('\n');
}

function getPreloadTargets(section = 'all', { isCompactViewport = false, saveData = false, force = false } = {}) {
  if (saveData && !force) return [];
  const key = String(section || 'all').toLowerCase();
  let rawEntries = [];
  if (key === 'menu') {
    rawEntries = PRELOAD_IMAGE_GROUPS.menu;
  } else if (key === 'gallery') {
    rawEntries = PRELOAD_IMAGE_GROUPS.gallery;
  } else {
    rawEntries = [...PRELOAD_IMAGE_GROUPS.menu, ...PRELOAD_IMAGE_GROUPS.gallery];
  }

  const seen = new Set();
  const targets = [];
  for (const entry of rawEntries) {
    if (!entry || !entry.src || seen.has(entry.src)) continue;
    seen.add(entry.src);
    targets.push({
      key: entry.src,
      url: isCompactViewport && entry.srcSm ? entry.srcSm : entry.src,
      src: entry.src,
      srcSm: entry.srcSm || entry.src,
      srcset: entry.srcset || '',
      sizes: entry.sizes || ''
    });
  }
  return targets;
}

function createImagePreloader(loadImage, { concurrency = 4 } = {}) {
  const limit = Math.max(1, Number.isInteger(concurrency) ? concurrency : 4);
  const loaded = new Set();
  const inFlight = new Map();
  const cache = new Map();
  const queue = [];
  let activeCount = 0;

  function drain() {
    while (activeCount < limit && queue.length > 0) {
      const task = queue.shift();
      activeCount++;
      let req;
      try {
        req = Promise.resolve(loadImage(task.target));
      } catch (err) {
        req = Promise.reject(err);
      }
      req
        .then(result => {
          loaded.add(task.target.key);
          if (result !== undefined) cache.set(task.target.key, result);
          task.resolve(true);
        })
        .catch(() => {
          task.resolve(false);
        })
        .finally(() => {
          inFlight.delete(task.target.key);
          activeCount--;
          drain();
        });
    }
  }

  async function preload(targets) {
    const list = Array.isArray(targets) ? targets : [];
    const uniqueTargets = [];
    const seen = new Set();
    for (const item of list) {
      if (!item || !item.key || seen.has(item.key)) continue;
      seen.add(item.key);
      uniqueTargets.push(item);
    }

    const waitPromises = [];
    for (const target of uniqueTargets) {
      if (loaded.has(target.key)) continue;
      if (inFlight.has(target.key)) {
        waitPromises.push(inFlight.get(target.key));
        continue;
      }
      let resolveTask;
      const promise = new Promise(resolve => {
        resolveTask = resolve;
      });
      inFlight.set(target.key, promise);
      queue.push({ target, resolve: resolveTask });
      waitPromises.push(promise);
    }

    drain();
    await Promise.all(waitPromises);
    return {
      requested: uniqueTargets.length,
      loadedCount: uniqueTargets.filter(t => loaded.has(t.key)).length,
      cachedTotal: loaded.size
    };
  }

  return {
    preload,
    isLoaded: key => loaded.has(key),
    getStats: () => ({
      loaded: loaded.size,
      inFlight: inFlight.size,
      keys: Array.from(loaded)
    })
  };
}

// Pure ISO/IEC 18004 QR Code Matrix Generator (Byte mode, Error Correction Level M, Versions 1-10)
const QR_VERSIONS_M = [
  null,
  { data: 16, ec: 10, g1: 1, d1: 16, g2: 0, d2: 0, align: [] },
  { data: 28, ec: 16, g1: 1, d1: 28, g2: 0, d2: 0, align: [6, 18] },
  { data: 44, ec: 26, g1: 1, d1: 44, g2: 0, d2: 0, align: [6, 22] },
  { data: 64, ec: 18, g1: 2, d1: 32, g2: 0, d2: 0, align: [6, 26] },
  { data: 86, ec: 24, g1: 2, d1: 43, g2: 0, d2: 0, align: [6, 30] },
  { data: 108, ec: 16, g1: 4, d1: 27, g2: 0, d2: 0, align: [6, 34] },
  { data: 124, ec: 18, g1: 4, d1: 31, g2: 0, d2: 0, align: [6, 22, 38] },
  { data: 154, ec: 22, g1: 2, d1: 38, g2: 2, d2: 39, align: [6, 24, 42] },
  { data: 182, ec: 22, g1: 3, d1: 36, g2: 2, d2: 37, align: [6, 26, 46] },
  { data: 216, ec: 26, g1: 4, d1: 43, g2: 1, d2: 44, align: [6, 28, 50] }
];

const QR_GF_EXP = new Uint8Array(512);
const QR_GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    QR_GF_EXP[i] = x;
    QR_GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11D;
  }
  for (let i = 255; i < 512; i++) {
    QR_GF_EXP[i] = QR_GF_EXP[i - 255];
  }
})();

function qrGfMul(a, b) {
  return a === 0 || b === 0 ? 0 : QR_GF_EXP[QR_GF_LOG[a] + QR_GF_LOG[b]];
}

function qrRsComputeRemainder(data, ecLen) {
  let gen = [1];
  for (let i = 0; i < ecLen; i++) {
    const next = new Array(gen.length + 1).fill(0);
    const factor = QR_GF_EXP[i];
    for (let j = 0; j < gen.length; j++) {
      next[j] ^= gen[j];
      next[j + 1] ^= qrGfMul(gen[j], factor);
    }
    gen = next;
  }
  const rem = new Array(ecLen).fill(0);
  for (let i = 0; i < data.length; i++) {
    const lead = data[i] ^ rem.shift();
    rem.push(0);
    if (lead !== 0) {
      for (let j = 0; j < ecLen; j++) {
        rem[j] ^= qrGfMul(gen[j + 1], lead);
      }
    }
  }
  return rem;
}

function qrMaskCondition(mask, r, c) {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return false;
  }
}

function qrPenaltyScore(modules) {
  const n = modules.length;
  let score = 0;

  // N1: 5+ consecutive same-colored modules in row/col
  for (let r = 0; r < n; r++) {
    let runColor = modules[r][0];
    let runLen = 1;
    for (let c = 1; c < n; c++) {
      if (modules[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runColor = modules[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
  }
  for (let c = 0; c < n; c++) {
    let runColor = modules[0][c];
    let runLen = 1;
    for (let r = 1; r < n; r++) {
      if (modules[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runColor = modules[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
  }

  // N2: 2x2 same-color blocks
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const col = modules[r][c];
      if (col === modules[r][c + 1] && col === modules[r + 1][c] && col === modules[r + 1][c + 1]) {
        score += 3;
      }
    }
  }

  // N3: Finder-like 1:1:3:1:1 patterns preceded/followed by 4 light modules
  const isPat = (arr, i) => {
    const a = arr[i] && !arr[i + 1] && arr[i + 2] && arr[i + 3] && arr[i + 4] && !arr[i + 5] && arr[i + 6] && !arr[i + 7] && !arr[i + 8] && !arr[i + 9] && !arr[i + 10];
    const b = !arr[i] && !arr[i + 1] && !arr[i + 2] && !arr[i + 3] && arr[i + 4] && !arr[i + 5] && arr[i + 6] && arr[i + 7] && arr[i + 8] && !arr[i + 9] && arr[i + 10];
    return a || b;
  };
  for (let r = 0; r < n; r++) {
    for (let c = 0; c <= n - 11; c++) {
      if (isPat(modules[r], c)) score += 40;
    }
  }
  for (let c = 0; c < n; c++) {
    const colArr = modules.map(row => row[c]);
    for (let r = 0; r <= n - 11; r++) {
      if (isPat(colArr, r)) score += 40;
    }
  }

  // N4: Dark module ratio balance
  let dark = 0;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (modules[r][c]) dark++;
    }
  }
  const pct = (dark * 100) / (n * n);
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return score;
}

function generateQrMatrix(text) {
  const bytes = typeof TextEncoder !== 'undefined'
    ? Array.from(new TextEncoder().encode(String(text || '')))
    : Array.from(Buffer.from(String(text || ''), 'utf8'));

  let version = 0;
  for (let v = 1; v < QR_VERSIONS_M.length; v++) {
    const countBits = v <= 9 ? 8 : 16;
    if (4 + countBits + bytes.length * 8 <= QR_VERSIONS_M[v].data * 8) {
      version = v;
      break;
    }
  }
  if (!version) {
    throw new Error('QR payload exceeds supported version 10 capacity');
  }

  const spec = QR_VERSIONS_M[version];
  const size = version * 4 + 17;
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, version <= 9 ? 8 : 16);
  for (const b of bytes) pushBits(b, 8);

  const capBits = spec.data * 8;
  pushBits(0, Math.min(4, capBits - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const dataCodewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    dataCodewords.push(byte);
  }
  for (let padIdx = 0; dataCodewords.length < spec.data; padIdx++) {
    dataCodewords.push(padIdx % 2 === 0 ? 0xEC : 0x11);
  }

  // Split into RS blocks and interleave data + EC codewords
  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (let i = 0; i < spec.g1; i++) {
    const blk = dataCodewords.slice(offset, offset + spec.d1);
    offset += spec.d1;
    dataBlocks.push(blk);
    ecBlocks.push(qrRsComputeRemainder(blk, spec.ec));
  }
  for (let i = 0; i < spec.g2; i++) {
    const blk = dataCodewords.slice(offset, offset + spec.d2);
    offset += spec.d2;
    dataBlocks.push(blk);
    ecBlocks.push(qrRsComputeRemainder(blk, spec.ec));
  }

  const interleaved = [];
  const maxDataLen = Math.max(spec.d1, spec.d2);
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of dataBlocks) {
      if (i < blk.length) interleaved.push(blk[i]);
    }
  }
  for (let i = 0; i < spec.ec; i++) {
    for (const ec of ecBlocks) {
      interleaved.push(ec[i]);
    }
  }

  // Build function-pattern skeleton
  const baseModules = Array.from({ length: size }, () => new Array(size).fill(false));
  const isFunction = Array.from({ length: size }, () => new Array(size).fill(false));
  const setFn = (r, c, dark) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    baseModules[r][c] = Boolean(dark);
    isFunction[r][c] = true;
  };

  // Finder patterns + separators
  const drawFinder = (top, left) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const dark =
          dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFn(top + dr, left + dc, dark);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFn(6, i, i % 2 === 0);
    setFn(i, 6, i % 2 === 0);
  }

  // Alignment patterns
  for (const rCenter of spec.align) {
    for (const cCenter of spec.align) {
      if (
        (rCenter <= 8 && cCenter <= 8) ||
        (rCenter <= 8 && cCenter >= size - 9) ||
        (rCenter >= size - 9 && cCenter <= 8)
      ) {
        continue;
      }
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setFn(rCenter + dr, cCenter + dc, dist !== 1);
        }
      }
    }
  }

  // Reserve format info areas & set fixed dark module
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      setFn(8, i, false);
      setFn(i, 8, false);
    }
  }
  for (let i = size - 8; i < size; i++) {
    setFn(8, i, false);
    setFn(i, 8, false);
  }
  setFn(size - 8, 8, true);

  // Version info (18-bit Golay code) for Version 7+
  if (version >= 7) {
    let rem = version;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
    const verBits = (version << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const bit = Boolean((verBits >>> i) & 1);
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setFn(a, b, bit);
      setFn(b, a, bit);
    }
  }

  // Place interleaved codewords into data modules
  let bitIdx = 0;
  const totalBits = interleaved.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const col = right - j;
        const upward = ((right + 1) & 2) === 0;
        const row = upward ? size - 1 - vert : vert;
        if (!isFunction[row][col]) {
          let dark = false;
          if (bitIdx < totalBits) {
            dark = Boolean((interleaved[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1);
            bitIdx++;
          }
          baseModules[row][col] = dark;
        }
      }
    }
  }

  // Helper to write 15-bit BCH(15,5) format bits for EC Level M (0b00) + mask
  const applyFormat = (modules, mask) => {
    const data = mask & 7; // EC level M = 00
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const fmt = ((data << 10) | rem) ^ 0x5412;
    const bit = pos => Boolean((fmt >>> pos) & 1);

    // Copy 1 around top-left finder
    for (let i = 0; i <= 5; i++) modules[8][i] = bit(14 - i);
    modules[8][7] = bit(8);
    modules[8][8] = bit(7);
    modules[7][8] = bit(6);
    for (let i = 0; i <= 5; i++) modules[5 - i][8] = bit(5 - i);

    // Copy 2 along bottom-left & top-right
    for (let i = 0; i <= 6; i++) modules[size - 1 - i][8] = bit(14 - i);
    for (let i = 0; i <= 7; i++) modules[8][size - 8 + i] = bit(7 - i);
  };

  // Pick optimal mask pattern (0..7)
  let bestModules = null;
  let bestScore = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const cand = baseModules.map((row, r) =>
      row.map((val, c) => (!isFunction[r][c] && qrMaskCondition(mask, r, c) ? !val : val))
    );
    applyFormat(cand, mask);
    const score = qrPenaltyScore(cand);
    if (score < bestScore) {
      bestScore = score;
      bestModules = cand;
    }
  }

  return bestModules;
}

const FEATURED_HOME_CATEGORIES = [
  'Burger',
  'Pizza',
  'Pasta',
  'Sandwich',
  'Momos',
  'Milk Shakes',
  'Dosa',
  'Main Course',
  'Thali',
  'Rice & Biryani',
  'Cakes Without Egg',
  'Mocktails'
];

const DISH_CATEGORY_VISUALS = {
  Burger: { src: './assets/images/cat-burger.webp', srcSm: './assets/images/cat-burger-sm.webp' },
  Pizza: { src: './assets/images/cat-pizza.webp', srcSm: './assets/images/cat-pizza-sm.webp' },
  Pasta: { src: './assets/images/cat-pasta.webp', srcSm: './assets/images/cat-pasta-sm.webp' },
  Sides: { src: './assets/images/cat-garlic-sides.webp', srcSm: './assets/images/cat-garlic-sides-sm.webp' },
  'Veg. Hot Dog': { src: './assets/images/cat-hotdog.webp', srcSm: './assets/images/cat-hotdog-sm.webp' },
  'Between the Breads': { src: './assets/images/cat-garlic-sides.webp', srcSm: './assets/images/cat-garlic-sides-sm.webp' },
  Sandwich: { src: './assets/images/cat-sandwich.webp', srcSm: './assets/images/cat-sandwich-sm.webp' },
  Soup: { src: './assets/images/cat-soup.webp', srcSm: './assets/images/cat-soup-sm.webp' },
  Starters: { src: './assets/images/cat-starters.webp', srcSm: './assets/images/cat-starters-sm.webp' },
  'Pav Bhaji': { src: './assets/images/cat-pav-bhaji.webp', srcSm: './assets/images/cat-pav-bhaji-sm.webp' },
  Dosa: { src: './assets/images/cat-dosa.webp', srcSm: './assets/images/cat-dosa-sm.webp' },
  'Main Course': { src: './assets/images/dish-manchurian-sizzler.webp', srcSm: './assets/images/dish-manchurian-sizzler-sm.webp' },
  'Wholesome Meals': { src: './assets/images/dish-manchurian-sizzler.webp', srcSm: './assets/images/dish-manchurian-sizzler-sm.webp' },
  Coffee: { src: './assets/images/cat-coffee-chai.webp', srcSm: './assets/images/cat-coffee-chai-sm.webp' },
  'Milk Shakes': { src: './assets/images/cat-milkshakes.webp', srcSm: './assets/images/cat-milkshakes-sm.webp' },
  Mocktails: { src: './assets/images/cat-mocktails.webp', srcSm: './assets/images/cat-mocktails-sm.webp' },
  'Special Kulhad Lassi': { src: './assets/images/cat-kulhad-lassi.webp', srcSm: './assets/images/cat-kulhad-lassi-sm.webp' },
  Juice: { src: './assets/images/cat-juice.webp', srcSm: './assets/images/cat-juice-sm.webp' },
  'Cakes Without Egg': { src: './assets/images/dish-fruit-cake.webp', srcSm: './assets/images/dish-fruit-cake-sm.webp' },
  'Naan Plate': { src: './assets/images/cat-indian-feast.webp', srcSm: './assets/images/cat-indian-feast-sm.webp' },
  Thali: { src: './assets/images/cat-thali.webp', srcSm: './assets/images/cat-thali-sm.webp' },
  'Papad & Sides': { src: './assets/images/dish-papad-raita.webp', srcSm: './assets/images/dish-papad-raita-sm.webp' },
  Momos: { src: './assets/images/cat-momos.webp', srcSm: './assets/images/cat-momos-sm.webp' },
  'Indian Food': { src: './assets/images/cat-indian-feast.webp', srcSm: './assets/images/cat-indian-feast-sm.webp' },
  Breads: { src: './assets/images/cat-breads.webp', srcSm: './assets/images/cat-breads-sm.webp' },
  'Rice & Biryani': { src: './assets/images/cat-rice-biryani.webp', srcSm: './assets/images/cat-rice-biryani-sm.webp' },
  Beverages: { src: './assets/images/cat-coffee-chai.webp', srcSm: './assets/images/cat-coffee-chai-sm.webp' }
};

function isSafeImageUrl(url) {
  const clean = String(url || '').trim();
  if (!clean) return false;
  return (
    clean.startsWith('https://') ||
    clean.startsWith('./') ||
    clean.startsWith('/') ||
    clean.startsWith('data:image/')
  );
}

let uniqueDishImageManifest = null;

function setUniqueDishImageManifest(manifest) {
  uniqueDishImageManifest = manifest && typeof manifest === 'object' ? manifest : null;
}

function computeUniqueImageCoverage(items, manifest = uniqueDishImageManifest, overrides = menuCatalogOverrides) {
  const list = Array.isArray(items) ? items : [];
  const manifestDishes = manifest && typeof manifest === 'object' && manifest.dishes ? manifest.dishes : {};
  const ovMap = overrides && typeof overrides === 'object' ? overrides : {};
  let uniqueReadyCount = 0;
  let customUploadedCount = 0;
  let aiBatchCount = 0;

  for (const item of list) {
    const id = String(item?.id || '').trim();
    const ov = id ? ovMap[id] : null;
    const customUrl = String(item?.imageUrl || ov?.imageUrl || '').trim();
    const hasCustom = isSafeImageUrl(customUrl);
    const hasManifest = Boolean(id && manifestDishes[id]?.ready);
    if (hasCustom) {
      customUploadedCount++;
      uniqueReadyCount++;
    } else if (hasManifest) {
      aiBatchCount++;
      uniqueReadyCount++;
    }
  }
  const total = list.length;
  const pendingCount = Math.max(0, total - uniqueReadyCount);
  return {
    total,
    uniqueReadyCount,
    customUploadedCount,
    aiBatchCount,
    pendingCount,
    percent: total > 0 ? Math.round((uniqueReadyCount / total) * 100) : 0
  };
}

function findDuplicateImageHashOwner(shaHex, targetDishId, manifest = uniqueDishImageManifest, overrides = menuCatalogOverrides, items = []) {
  const cleanHash = String(shaHex || '').trim().toLowerCase();
  if (!cleanHash) return null;
  const targetId = String(targetDishId || '').trim();
  const manifestDishes = manifest && typeof manifest === 'object' && manifest.dishes ? manifest.dishes : {};
  const ovMap = overrides && typeof overrides === 'object' ? overrides : {};
  const itemNameById = new Map((Array.isArray(items) ? items : []).map(d => [d.id, d.name]));

  for (const [id, entry] of Object.entries(manifestDishes)) {
    if (id === targetId || !entry || !entry.ready) continue;
    if (String(entry.sha256 || '').trim().toLowerCase() === cleanHash) {
      return { dishId: id, dishName: entry.name || itemNameById.get(id) || id };
    }
  }
  for (const [id, ov] of Object.entries(ovMap)) {
    if (id === targetId || !ov) continue;
    if (String(ov.imageSha256 || '').trim().toLowerCase() === cleanHash && isSafeImageUrl(ov.imageUrl)) {
      return { dishId: id, dishName: ov.name || itemNameById.get(id) || id };
    }
  }
  return null;
}

function findDuplicateImageUrlOwner(url, targetDishId, overrides = menuCatalogOverrides, items = []) {
  const cleanUrl = String(url || '').trim();
  if (!cleanUrl) return null;
  const targetId = String(targetDishId || '').trim();
  const ovMap = overrides && typeof overrides === 'object' ? overrides : {};
  const itemNameById = new Map((Array.isArray(items) ? items : []).map(d => [d.id, d.name]));
  for (const [id, ov] of Object.entries(ovMap)) {
    if (id === targetId || !ov) continue;
    if (String(ov.imageUrl || '').trim() === cleanUrl) {
      return { dishId: id, dishName: ov.name || itemNameById.get(id) || id };
    }
  }
  return null;
}

async function computeBlobSha256(blob) {
  if (!blob || typeof crypto === 'undefined' || !crypto.subtle) return '';
  const buf = await blob.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

function getDishVisual(item) {
  const customUrl = String(item?.imageUrl || item?.customImageUrl || '').trim();
  if (isSafeImageUrl(customUrl)) {
    return { src: customUrl, srcSm: customUrl, isCustom: true, isUnique: true };
  }

  const dishId = String(item?.id || '').trim();
  const manifestEntry = dishId && uniqueDishImageManifest?.dishes?.[dishId];
  if (manifestEntry && manifestEntry.ready) {
    const uSrc = isSafeImageUrl(manifestEntry.storageUrl)
      ? manifestEntry.storageUrl
      : isSafeImageUrl(manifestEntry.localPath)
        ? manifestEntry.localPath
        : '';
    if (uSrc) {
      const uSm = isSafeImageUrl(manifestEntry.localPathSm) ? manifestEntry.localPathSm : uSrc;
      return { src: uSrc, srcSm: uSm, isUnique: true, isCustom: Boolean(manifestEntry.storageUrl) };
    }
  }

  const name = String(item?.name || '').toLowerCase();
  const cat = String(item?.category || '');

  if (/\bhot dog\b/.test(name) || cat === 'Veg. Hot Dog') {
    return { src: './assets/images/cat-hotdog.webp', srcSm: './assets/images/cat-hotdog-sm.webp' };
  }
  if (/\bburger\b/.test(name)) {
    return { src: './assets/images/cat-burger.webp', srcSm: './assets/images/cat-burger-sm.webp' };
  }
  if (/\bpizza\b/.test(name) && !/\bpizza sandwich\b/.test(name)) {
    return { src: './assets/images/cat-pizza.webp', srcSm: './assets/images/cat-pizza-sm.webp' };
  }
  if (/\bpasta\b/.test(name)) {
    return { src: './assets/images/cat-pasta.webp', srcSm: './assets/images/cat-pasta-sm.webp' };
  }
  if (/\b(french fries|fries|potato wedges|wedges|nachos|corn balls|vegetable logs)\b/.test(name)) {
    return { src: './assets/images/dish-fries-nachos.webp', srcSm: './assets/images/dish-fries-nachos-sm.webp' };
  }
  if (/\b(garlic bread|bruschetta|cheese toast|chilly toast|nutella toast|paneer toast|mera toast)\b/.test(name) || cat === 'Sides') {
    return { src: './assets/images/cat-garlic-sides.webp', srcSm: './assets/images/cat-garlic-sides-sm.webp' };
  }
  if (/\bsandwich\b/.test(name)) {
    return { src: './assets/images/cat-sandwich.webp', srcSm: './assets/images/cat-sandwich-sm.webp' };
  }
  if (cat === 'Soup' || /\b(cream of tomato|tomato soup|clear soup|lemon coriander|manchow|sweet corn)\b/.test(name)) {
    return { src: './assets/images/cat-soup.webp', srcSm: './assets/images/cat-soup-sm.webp' };
  }
  if (/\b(noodle|chowmein|hakka|soupy)\b/.test(name)) {
    return { src: './assets/images/cat-soup-noodles.webp', srcSm: './assets/images/cat-soup-noodles-sm.webp' };
  }
  if (/\b(manchurian|chilli baby corn|crispy corn honey|chinese sizzler|hot mess|honey chilly potatoes|chilly potatoes)\b/.test(name)) {
    return { src: './assets/images/dish-manchurian-sizzler.webp', srcSm: './assets/images/dish-manchurian-sizzler-sm.webp' };
  }
  if (/\b(paneer tikka|spring roll|paneer satay|paneer chilly|paneer chilli)\b/.test(name)) {
    return { src: './assets/images/cat-starters.webp', srcSm: './assets/images/cat-starters-sm.webp' };
  }
  if (/\b(papad|raita|salad|chutney|pickle)\b/.test(name) && !/thali|plate/i.test(cat)) {
    return { src: './assets/images/dish-papad-raita.webp', srcSm: './assets/images/dish-papad-raita-sm.webp' };
  }
  if (/\b(coffee|chai|tea)\b/.test(name) && !/\bice tea\b/.test(name)) {
    return { src: './assets/images/cat-coffee-chai.webp', srcSm: './assets/images/cat-coffee-chai-sm.webp' };
  }
  if (/\b(juice)\b/.test(name) || cat === 'Juice') {
    return { src: './assets/images/cat-juice.webp', srcSm: './assets/images/cat-juice-sm.webp' };
  }
  if (/\b(orio|oreo|kit kat|kitkat|chocolate milk shake)\b/.test(name)) {
    return { src: './assets/images/cat-milkshakes.webp', srcSm: './assets/images/cat-milkshakes-sm.webp' };
  }
  if (/\b(milk shake|milkshake)\b/.test(name) || cat === 'Milk Shakes') {
    return { src: './assets/images/dish-fruit-shakes.webp', srcSm: './assets/images/dish-fruit-shakes-sm.webp' };
  }
  if (/\b(lassi|kulhad)\b/.test(name)) {
    return { src: './assets/images/cat-kulhad-lassi.webp', srcSm: './assets/images/cat-kulhad-lassi-sm.webp' };
  }
  if (/\b(soft drinks|mineral water|mojito|cracko|water melon|ice tea|lime soda)\b/.test(name)) {
    return { src: './assets/images/cat-mocktails.webp', srcSm: './assets/images/cat-mocktails-sm.webp' };
  }
  if (/\b(chole|rajma|kadhi|chana masala)\b/.test(name)) {
    return { src: './assets/images/cat-chole-feast.webp', srcSm: './assets/images/cat-chole-feast-sm.webp' };
  }
  if (/\b(pav bhaji|extra pav)\b/.test(name)) {
    return { src: './assets/images/cat-pav-bhaji.webp', srcSm: './assets/images/cat-pav-bhaji-sm.webp' };
  }
  if (/\b(dosa)\b/.test(name)) {
    return { src: './assets/images/cat-dosa.webp', srcSm: './assets/images/cat-dosa-sm.webp' };
  }
  if (/\b(momos)\b/.test(name)) {
    return { src: './assets/images/cat-momos.webp', srcSm: './assets/images/cat-momos-sm.webp' };
  }
  if (/\b(naan|roti|paratha|kulcha|missi|lachha)\b/.test(name) && !/thali|plate/i.test(cat)) {
    return { src: './assets/images/cat-breads.webp', srcSm: './assets/images/cat-breads-sm.webp' };
  }
  if (/\b(biryani|pulao|jeera rice|fried rice|steamed rice)\b/.test(name)) {
    return { src: './assets/images/cat-rice-biryani.webp', srcSm: './assets/images/cat-rice-biryani-sm.webp' };
  }
  if (/\b(palak paneer|aloo jeera|mix veg|aloo gobi|bhindi masala)\b/.test(name)) {
    return { src: './assets/images/dish-palak-sabzi.webp', srcSm: './assets/images/dish-palak-sabzi-sm.webp' };
  }
  if (/\b(paneer butter|kadai paneer|paneer bhurji|malai kofta)\b/.test(name)) {
    return { src: './assets/images/cat-main-course.webp', srcSm: './assets/images/cat-main-course-sm.webp' };
  }
  if (/\b(dal makhani|dal tadka|shahi paneer|matar paneer)\b/.test(name)) {
    return { src: './assets/images/cat-indian-feast.webp', srcSm: './assets/images/cat-indian-feast-sm.webp' };
  }
  if (/\b(black forest|chocolate cake)\b/.test(name)) {
    return { src: './assets/images/cat-eggless-cakes.webp', srcSm: './assets/images/cat-eggless-cakes-sm.webp' };
  }
  if (/\b(cake|pastry|brownie)\b/.test(name)) {
    return { src: './assets/images/dish-fruit-cake.webp', srcSm: './assets/images/dish-fruit-cake-sm.webp' };
  }

  return DISH_CATEGORY_VISUALS[cat] || {
    src: './assets/images/cat-indian-feast.webp',
    srcSm: './assets/images/cat-indian-feast-sm.webp'
  };
}

function getDishDisplayName(item, lang = 'en') {
  if (!item) return '';
  if (lang === 'hi' && item.nameHi && String(item.nameHi).trim()) {
    return String(item.nameHi).trim();
  }
  return String(item.name || '');
}

function getDishDescription(item, lang = 'en') {
  if (lang === 'hi' && item?.descriptionHi && String(item.descriptionHi).trim()) {
    return String(item.descriptionHi).trim();
  }
  if (item?.description && String(item.description).trim()) {
    return String(item.description).trim();
  }

  const name = getDishDisplayName(item, lang) || 'Pure veg specialty';
  const cat = String(item?.category || '');
  const map = {
    Burger: 'Crispy vegetarian patty toasted inside soft buns with signature sauces.',
    Pizza: 'Freshly baked crust topped with melting mozzarella and garden vegetables.',
    Pasta: 'Al dente penne tossed in rich velvety sauce, herbs, and parmesan-style cheese.',
    Sides: 'Golden crunchy accompaniments served piping hot from our snack counter.',
    'Veg. Hot Dog': 'Toasted soft roll filled with spiced veggie filling and tangy drizzle.',
    'Between the Breads': 'Toasted breads layered with spiced vegetable filling and house chutney.',
    Sandwich: 'Crisp grilled bread layers packed with fresh vegetables and melted cheese.',
    Soup: 'Warm aromatic vegetable broth simmered with spices and fresh aromatics.',
    Starters: 'Bold Indo-Chinese and tandoor vegetarian bites finished fresh to order.',
    'Pav Bhaji': 'Slow-mashed spiced vegetable bhaji paired with butter-toasted pav buns.',
    Dosa: 'Golden crisp South Indian crepe served with hot sambar and coconut chutney.',
    'Main Course': 'Homestyle rich vegetarian gravy cooked gently with aromatic Indian spices.',
    'Wholesome Meals': 'Complete balanced platter prepared fresh in our pure-veg kitchen.',
    Coffee: 'Freshly brewed aromatic hot or chilled coffee crafted to refresh.',
    'Milk Shakes': 'Thick blended chilled cream shake with rich decadent toppings.',
    Mocktails: 'Sparkling chilled fruit and mint cooler poured fresh over crushed ice.',
    'Special Kulhad Lassi': 'Creamy traditional churned curd served chilled in an earthen kulhad.',
    Juice: 'Refreshing chilled fruit blend prepared fresh without artificial heavy syrup.',
    'Cakes Without Egg': '100% eggless freshly frosted celebration sponge crafted in-house.',
    'Naan Plate': 'Soft tandoor-baked naan platter paired with signature gravy and sides.',
    Thali: 'Traditional royal vegetarian meal platter curated with curries, dal, breads, and rice.',
    'Papad & Sides': 'Crisp roasted accompaniments and cool raita to complete your dining table.',
    Momos: 'Hand-folded vegetarian dumplings served with fiery red garlic chutney.',
    'Indian Food': 'Slow-simmered pure vegetarian North Indian curries and festive specialties.',
    Breads: 'Hand-rolled rotis, lachha parathas, and butter naan crisp from the tandoor.',
    'Rice & Biryani': 'Long-grain basmati rice layered with whole spices, herbs, and vegetables.',
    Beverages: 'Chilled refreshment served sealed or fresh alongside your meal.'
  };
  const base = map[cat] || 'Prepared fresh to order in our 100% pure vegetarian kitchen.';
  if (item?.priceType === 'MRP') {
    return lang === 'hi'
      ? `${name} — प्रिंटेड पैक के वास्तविक MRP पर बिल किया जाता है।`
      : `${name} — billed strictly at the printed-pack MRP.`;
  }
  return base;
}

const DAILY_OFFER_TYPES = [
  "Today's Special Offer",
  'Daily Discount Deals',
  'Dish of the Day',
  'Combo Offers',
  'Family Meal Offers',
  'Limited Time Offers',
  'Weekend Specials',
  'Festival Offers'
];

const DAILY_OFFER_TYPE_HI = {
  "Today's Special Offer": 'आज का विशेष ऑफर',
  'Daily Discount Deals': 'दैनिक छूट डील्स',
  'Dish of the Day': 'दिन का ख़ास व्यंजन',
  'Combo Offers': 'कॉम्बो ऑफर्स',
  'Family Meal Offers': 'फ़ैमिली मील ऑफर्स',
  'Limited Time Offers': 'सीमित समय ऑफर',
  'Weekend Specials': 'वीकेंड स्पेशल',
  'Festival Offers': 'फेस्टिवल ऑफर्स'
};

const DISH_SPECIAL_TAGS = ['Popular', 'New Arrival', 'Family Combo', 'Chef Special', 'Bestseller', 'Featured'];

function getOfferLifecycleStatus(offer, nowMs = Date.now(), dish = null) {
  if (!offer || typeof offer !== 'object') return 'disabled';
  if (!offer.active) return 'disabled';
  const startAt = Number(offer.startAt || 0);
  const expiresAt = Number(offer.expiresAt || 0);
  if (!Number.isFinite(expiresAt) || expiresAt <= nowMs) return 'expired';
  if (Number.isFinite(startAt) && startAt > nowMs) return 'scheduled';
  const remaining = offer.remainingQty !== undefined && offer.remainingQty !== null
    ? Number(offer.remainingQty)
    : Number(offer.maxQty ?? 1);
  if (!Number.isFinite(remaining) || remaining <= 0) return 'sold_out';
  const orig = Number(offer.originalPrice);
  const sale = Number(offer.offerPrice);
  if (!Number.isFinite(orig) || !Number.isFinite(sale) || sale <= 0 || sale >= orig) return 'disabled';
  if (dish && (dish.isActive === false || dish.inStock === false || dish.priceType === 'MRP')) {
    return 'dish_unavailable';
  }
  return 'active';
}

function isOfferActiveAt(offer, nowMs = Date.now(), dish = null) {
  return getOfferLifecycleStatus(offer, nowMs, dish) === 'active';
}

function calculateOfferPricing(originalPrice, discountType = 'percent', discountValue = 10) {
  const orig = Math.round(Number(originalPrice));
  if (!Number.isFinite(orig) || orig < 2) {
    return { valid: false, originalPrice: 0, offerPrice: 0, discountPercent: 0, savingsAmount: 0 };
  }
  const rawVal = Math.round(Number(discountValue || 0));
  if (!Number.isFinite(rawVal) || rawVal <= 0) {
    return { valid: false, originalPrice: orig, offerPrice: orig, discountPercent: 0, savingsAmount: 0 };
  }
  let offerPrice = orig;
  if (discountType === 'fixed') {
    const clampedDisc = Math.max(1, Math.min(orig - 1, rawVal));
    offerPrice = orig - clampedDisc;
  } else {
    const clampedPct = Math.max(1, Math.min(95, rawVal));
    offerPrice = Math.max(1, Math.round(orig * (1 - clampedPct / 100)));
  }
  if (offerPrice >= orig) offerPrice = orig - 1;
  const savingsAmount = orig - offerPrice;
  const discountPercent = Math.max(1, Math.min(95, Math.round((savingsAmount / orig) * 100)));
  return { valid: true, originalPrice: orig, offerPrice, discountPercent, savingsAmount };
}

function mergeMenuWithOverrides(baseMenu, overridesMap = {}, dailyOffers = [], nowMs = Date.now()) {
  const baseCats = Array.isArray(baseMenu?.categories) ? baseMenu.categories.slice() : [];
  const baseItems = Array.isArray(baseMenu?.items) ? baseMenu.items : [];
  const overrides = overridesMap && typeof overridesMap === 'object' ? overridesMap : {};
  const offerList = Array.isArray(dailyOffers) ? dailyOffers : [];

  const mergedItems = baseItems.map(base => {
    const ov = overrides[base.id] && typeof overrides[base.id] === 'object' ? overrides[base.id] : null;
    const priceType = ov?.priceType === 'MRP' ? 'MRP' : base.priceType === 'MRP' && ov?.priceType !== 'fixed' ? 'MRP' : 'fixed';
    const baseNumPrice = typeof base.price === 'number' && base.price > 0 ? base.price : null;
    const manualPrice =
      priceType === 'MRP'
        ? null
        : ov && typeof ov.price === 'number' && ov.price > 0
          ? Math.round(ov.price)
          : baseNumPrice;
    const regularPrice =
      priceType === 'MRP'
        ? null
        : ov && typeof ov.regularPrice === 'number' && ov.regularPrice > (manualPrice || 0)
          ? Math.round(ov.regularPrice)
          : manualPrice;

    const directOfferPrice =
      priceType !== 'MRP' && ov && typeof ov.offerPrice === 'number' && ov.offerPrice > 0 && regularPrice && ov.offerPrice < regularPrice
        ? Math.round(ov.offerPrice)
        : null;

    const isActive = ov ? ov.isActive !== false : true;
    const inStock = ov ? ov.inStock !== false : true;
    const category = ov && ov.category ? String(ov.category).trim() : base.category;
    const name = ov && ov.name ? String(ov.name).trim() : base.name;
    const nameHi = ov && ov.nameHi ? String(ov.nameHi).trim() : '';
    const description = ov && ov.description ? String(ov.description).trim() : '';
    const descriptionHi = ov && ov.descriptionHi ? String(ov.descriptionHi).trim() : '';
    const vegLabel = ov && ov.vegLabel ? String(ov.vegLabel).trim() : 'Pure Veg';
    const portionSize = ov && ov.portionSize ? String(ov.portionSize).trim() : '';
    const prepMinutes = ov && Number.isFinite(Number(ov.prepMinutes)) ? Math.max(1, Math.min(240, Math.round(Number(ov.prepMinutes)))) : 15;
    const isBestseller = Boolean(ov?.isBestseller);
    const isFeatured = Boolean(ov?.isFeatured);
    const specialTags = Array.isArray(ov?.specialTags) ? ov.specialTags.filter(Boolean).slice(0, 10) : [];
    const imageUrl = ov && ov.imageUrl ? String(ov.imageUrl).trim() : '';
    const galleryImages = Array.isArray(ov?.galleryImages) ? ov.galleryImages.filter(Boolean).slice(0, 6) : [];

    // Find lowest currently active Daily Offer for this dish
    let bestDailyOffer = null;
    if (priceType !== 'MRP' && isActive && inStock) {
      for (const offer of offerList) {
        if (!offer || offer.dishId !== base.id) continue;
        if (!isOfferActiveAt(offer, nowMs, { isActive, inStock, priceType })) continue;
        if (!bestDailyOffer || Number(offer.offerPrice) < Number(bestDailyOffer.offerPrice)) {
          bestDailyOffer = offer;
        }
      }
    }

    let effectivePrice = manualPrice;
    let strikePrice = regularPrice;

    if (bestDailyOffer) {
      const offerAmt = Math.round(Number(bestDailyOffer.offerPrice));
      const offerOrig = Math.max(manualPrice || 0, strikePrice || 0, Math.round(Number(bestDailyOffer.originalPrice || 0)));
      if (offerAmt > 0 && offerAmt < (effectivePrice || Infinity)) {
        effectivePrice = offerAmt;
        strikePrice = offerOrig;
      }
    } else if (directOfferPrice && directOfferPrice < (effectivePrice || Infinity)) {
      strikePrice = Math.max(manualPrice || 0, strikePrice || 0);
      effectivePrice = directOfferPrice;
    }

    const hasDiscount = Boolean(
      priceType !== 'MRP' &&
      effectivePrice &&
      strikePrice &&
      strikePrice > effectivePrice
    );
    const discountPercent = hasDiscount
      ? Math.max(1, Math.min(95, Math.round(((strikePrice - effectivePrice) / strikePrice) * 100)))
      : 0;

    return {
      ...base,
      name,
      nameHi,
      category,
      description,
      descriptionHi,
      priceType,
      basePrice: manualPrice,
      regularPrice: strikePrice,
      offerPrice: directOfferPrice,
      price: effectivePrice,
      activeOffer: bestDailyOffer,
      hasDiscount,
      discountPercent,
      isActive,
      inStock,
      vegLabel,
      portionSize,
      prepMinutes,
      isBestseller,
      isFeatured,
      specialTags,
      imageUrl,
      galleryImages,
      hasOverride: Boolean(ov)
    };
  });

  const catSet = new Set(baseCats);
  mergedItems.forEach(item => {
    if (item.category) catSet.add(item.category);
  });

  return {
    restaurant: baseMenu?.restaurant || 'VANSH CUISINE 360',
    currency: baseMenu?.currency || 'INR',
    categories: Array.from(catSet),
    items: mergedItems
  };
}

function applyBulkPriceChange(items, selectedIds, { mode = 'percent_dec', value = 10 } = {}) {
  const idSet = new Set(Array.isArray(selectedIds) ? selectedIds : Array.from(selectedIds || []));
  const numVal = Number(value || 0);
  const updatedOverrides = [];
  const previewRows = [];

  for (const item of Array.isArray(items) ? items : []) {
    if (!item || !idSet.has(item.id) || item.priceType === 'MRP') continue;
    const currentSelling = Number(item.basePrice ?? item.price);
    const currentRegular = Number(item.regularPrice ?? currentSelling);
    if (!Number.isFinite(currentSelling) || currentSelling <= 0) continue;

    let nextSelling = currentSelling;
    let nextRegular = currentRegular;
    let nextOffer = item.offerPrice || null;

    if (mode === 'percent_inc') {
      const pct = Math.max(1, Math.min(200, numVal));
      nextSelling = Math.max(1, Math.round(currentSelling * (1 + pct / 100)));
      nextRegular = nextSelling;
      nextOffer = null;
    } else if (mode === 'percent_dec') {
      const pct = Math.max(1, Math.min(90, numVal));
      nextSelling = Math.max(1, Math.round(currentSelling * (1 - pct / 100)));
      nextRegular = nextSelling;
      nextOffer = null;
    } else if (mode === 'fixed_inc') {
      const inc = Math.max(1, Math.min(5000, Math.round(numVal)));
      nextSelling = currentSelling + inc;
      nextRegular = nextSelling;
      nextOffer = null;
    } else if (mode === 'fixed_dec') {
      const dec = Math.max(1, Math.min(currentSelling - 1, Math.round(numVal)));
      nextSelling = Math.max(1, currentSelling - dec);
      nextRegular = nextSelling;
      nextOffer = null;
    } else if (mode === 'set_offer_percent') {
      const pct = Math.max(1, Math.min(90, numVal));
      nextRegular = Math.max(currentRegular, currentSelling);
      nextOffer = Math.max(1, Math.round(nextRegular * (1 - pct / 100)));
      if (nextOffer >= nextRegular) nextOffer = Math.max(1, nextRegular - 1);
    } else if (mode === 'clear_offer') {
      nextSelling = currentRegular;
      nextRegular = currentRegular;
      nextOffer = null;
    }

    updatedOverrides.push({
      id: item.id,
      name: item.name,
      nameHi: item.nameHi || '',
      category: item.category,
      description: item.description || '',
      descriptionHi: item.descriptionHi || '',
      regularPrice: nextRegular,
      price: nextSelling,
      offerPrice: nextOffer,
      priceType: 'fixed',
      isActive: item.isActive !== false,
      inStock: item.inStock !== false,
      vegLabel: item.vegLabel || 'Pure Veg',
      portionSize: item.portionSize || '',
      prepMinutes: item.prepMinutes || 15,
      isBestseller: Boolean(item.isBestseller),
      isFeatured: Boolean(item.isFeatured),
      specialTags: Array.isArray(item.specialTags) ? item.specialTags : [],
      imageUrl: item.imageUrl || '',
      galleryImages: Array.isArray(item.galleryImages) ? item.galleryImages : []
    });

    previewRows.push({
      id: item.id,
      name: item.name,
      oldPrice: item.price,
      newPrice: nextOffer && nextOffer < nextSelling ? nextOffer : nextSelling,
      newRegular: nextRegular,
      newOffer: nextOffer
    });
  }

  return { updatedOverrides, previewRows };
}

function createMenuBackupPayload(overridesMap = {}, label = 'Manual Snapshot') {
  const cleanOverrides = overridesMap && typeof overridesMap === 'object' ? overridesMap : {};
  const id = `MBAK-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  return {
    id,
    label: sanitizeText(label, 120) || 'Menu Backup Snapshot',
    dishCount: 181,
    overrideCount: Object.keys(cleanOverrides).length,
    overridesJson: JSON.stringify(cleanOverrides),
    createdAt: Date.now()
  };
}

function validateMenuImportPayload(rawInput, baseItems = []) {
  try {
    const parsed = typeof rawInput === 'string' ? JSON.parse(rawInput) : rawInput;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'JSON root must be an object or dish array.' };
    }
    const baseById = new Map((Array.isArray(baseItems) ? baseItems : []).map(d => [d.id, d]));
    const overridesMap = {};
    const list = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed.items)
        ? parsed.items
        : null;

    if (list) {
      if (baseById.size > 0 && list.length < baseById.size) {
        return { ok: false, error: `Import must preserve all ${baseById.size} base dishes (received ${list.length}).` };
      }
      for (const entry of list) {
        if (!entry || !entry.id || (baseById.size > 0 && !baseById.has(entry.id))) {
          return { ok: false, error: `Unknown or invalid dish ID "${entry?.id || ''}" in import.` };
        }
        const isMrp = entry.priceType === 'MRP';
        const priceVal = isMrp ? null : Number(entry.basePrice ?? entry.price);
        if (!isMrp && (!Number.isFinite(priceVal) || priceVal < 1 || priceVal > 100000)) {
          return { ok: false, error: `Invalid price on dish "${entry.id}".` };
        }
        overridesMap[entry.id] = {
          id: entry.id,
          name: sanitizeText(entry.name || baseById.get(entry.id)?.name, 120),
          nameHi: sanitizeText(entry.nameHi || '', 120),
          category: sanitizeText(entry.category || baseById.get(entry.id)?.category, 80),
          description: sanitizeText(entry.description || '', 320),
          descriptionHi: sanitizeText(entry.descriptionHi || '', 320),
          priceType: isMrp ? 'MRP' : 'fixed',
          regularPrice: isMrp ? null : Math.round(Number(entry.regularPrice || priceVal)),
          price: priceVal === null ? null : Math.round(priceVal),
          offerPrice: !isMrp && entry.offerPrice > 0 ? Math.round(Number(entry.offerPrice)) : null,
          isActive: entry.isActive !== false,
          inStock: entry.inStock !== false,
          vegLabel: sanitizeText(entry.vegLabel || 'Pure Veg', 40),
          portionSize: sanitizeText(entry.portionSize || '', 60),
          prepMinutes: Number.isFinite(Number(entry.prepMinutes)) ? Math.max(1, Math.min(240, Math.round(Number(entry.prepMinutes)))) : 15,
          isBestseller: Boolean(entry.isBestseller),
          isFeatured: Boolean(entry.isFeatured),
          specialTags: Array.isArray(entry.specialTags) ? entry.specialTags.map(t => sanitizeText(t, 40)).filter(Boolean).slice(0, 10) : [],
          imageUrl: isSafeImageUrl(entry.imageUrl) ? String(entry.imageUrl).trim().slice(0, 500) : '',
          galleryImages: Array.isArray(entry.galleryImages) ? entry.galleryImages.filter(isSafeImageUrl).slice(0, 6) : []
        };
      }
      return { ok: true, overridesMap, count: Object.keys(overridesMap).length };
    }

    if (parsed.overrides && typeof parsed.overrides === 'object') {
      for (const [id, entry] of Object.entries(parsed.overrides)) {
        if ((baseById.size > 0 && !baseById.has(id)) || !entry || typeof entry !== 'object') {
          return { ok: false, error: `Invalid override key "${id}" in import.` };
        }
        overridesMap[id] = { ...entry, id };
      }
      return { ok: true, overridesMap, count: Object.keys(overridesMap).length };
    }

    return { ok: false, error: 'Unsupported JSON format. Export JSON from Owner Master Menu first.' };
  } catch {
    return { ok: false, error: 'Invalid JSON file syntax.' };
  }
}

function getExtraHomepageCategories(items, featuredCategories = FEATURED_HOME_CATEGORIES) {
  const featured = new Set(featuredCategories);
  const counts = new Map();
  for (const item of Array.isArray(items) ? items : []) {
    if (!item || !item.category || item.isActive === false || featured.has(item.category)) continue;
    counts.set(item.category, (counts.get(item.category) || 0) + 1);
  }
  return Array.from(counts.entries()).map(([category, count]) => ({ category, count }));
}

// ==================== BILINGUAL DICTIONARY (EN / HI) ====================

const I18N = {
  en: {
    refreshApp: 'Refresh app',
    topLocation: 'Pure Veg · Malpura, Agra',
    installApp: 'Install App',
    heroKicker: 'Pure Vegetarian Family Restaurant · Malpura, Agra',
    tagline: 'Royal Taste. Timeless Experience.',
    heroLead: 'Handcrafted pure-vegetarian cuisine, warm family hospitality, eggless celebration cakes, and memorable gatherings near Badi Nahar, Malpura.',
    exploreMenu: 'Explore Menu & Order →',
    bookParty: 'Book Party / Function',
    waRestaurant: 'WhatsApp Restaurant',
    proofVeg: '100% Pure Vegetarian',
    proofMenu: '27 Categories & 181 Dishes',
    proofEvents: 'Family Dining & Functions',
    illustrativeShort: '100% Pure Vegetarian Kitchen',
    illustrativeDining: 'Warm Family Dining Space',
    srvDeliveryTitle: 'Home Delivery',
    srvDeliveryDesc: 'Availability & timing confirmed by restaurant',
    srvDineTitle: 'Family Dining',
    srvDineDesc: 'Pure vegetarian comfort for every occasion',
    srvPartyTitle: 'Party & Functions',
    srvPartyDesc: 'Birthday · Kitty Party · Ring Ceremony',
    srvCakeTitle: 'Eggless Cakes',
    srvCakeDesc: 'Fresh celebration cakes crafted without egg',
    catKicker: 'Signature Kitchen Selections',
    catHeading: 'Explore Our 12 Culinary Categories',
    catSub: 'Tap any category card to open its complete dish list and live menu pricing.',
    viewFullMenu: 'View Complete Menu (27 Categories · 181 Dishes) →',
    dailyOffersKicker: 'Limited-Time Royal Privileges',
    dailyOffersHeading: 'Daily Offers & Chef Specials',
    dailyOffersSub: 'Live restaurant deals synced directly with our kitchen. Only currently valid, in-stock offers are shown.',
    popularKicker: 'Guest Favorites',
    popularHeading: 'Popular Dishes',
    popularSub: 'Most ordered pure-vegetarian plates across family dining and home delivery.',
    newArrivalsKicker: 'Fresh from Our Kitchen',
    newArrivalsHeading: 'New Arrivals & Bakery Highlights',
    newArrivalsSub: 'Newly highlighted chef creations and freshly frosted eggless cakes.',
    familyCombosKicker: 'Complete Wholesome Platters',
    familyCombosHeading: 'Family Combos & Royal Thalis',
    familyCombosSub: 'Generous pure-vegetarian thalis, biryani feasts, and group platters made for sharing.',
    specKicker: "Chef's Curated Highlights",
    specHeading: "Today's Special Recommendations",
    specSub: 'Direct picks from our official menu — prices match our live menu catalog with zero markup.',
    galKicker: 'The Vansh Experience',
    galHeading: 'Culinary & Dining Showcase',
    galSub: 'Handcrafted vegetarian specialties, steaming bowls, freshly frosted eggless cakes, and serene family hospitality.',
    galCap1: 'Warm Family Hospitality',
    galCap2: 'Chole Bhature & Punjabi Comfort',
    galCap3: 'Eggless Celebration Cakes',
    offersKicker: 'Curated Dining Privileges',
    offersHeading: 'Signature Experiences & Family Highlights',
    offersSub: 'Handcrafted North Indian platters, buttery street classics, fresh eggless celebration cakes, and 12-table live QR ordering.',
    offerTag1: 'NORTH INDIAN CRAFT',
    offerTitle1: 'Slow-Simmered Paneer & Dal Classics',
    offerDesc1: 'Rich Dal Makhani, Shahi Paneer, and hand-stretched Garlic Naan prepared fresh to order.',
    offerTag2: 'TAWA SPECIALS',
    offerTitle2: 'Buttered Pav Bhaji & Hot Snacks',
    offerDesc2: 'Amul butter-toasted pav buns with spiced vegetable bhaji, golden starters, and crispy chaat.',
    offerTag3: 'LIVE TANDOOR',
    offerTitle3: 'Tandoori Breads & Stuffed Parathas',
    offerDesc3: 'Flaky Lachha Parathas, stuffed Aloo & Paneer parathas, butter rotis, and garlic naan.',
    offerTag4: 'ARTISAN BEVERAGES',
    offerTitle4: 'Special Kulhad Lassi & Mocktails',
    offerDesc4: 'Earthen kulhad lassi, cold coffees, thick Oreo milkshakes, and refreshing seasonal mocktails.',
    storyKicker: '100% Pure Vegetarian Kitchen',
    storyHeading: "Malpura's Family Table — Crafted with Warmth & Purity",
    storyBody1: 'Located near Badi Nahar at Katara Market, VANSH CUISINE 360 brings together North Indian shahi gravies, sizzling tandoor breads, South Indian dosas, wood-fired style pizzas, Indo-Chinese starters, and custom eggless bakery cakes under one welcoming roof.',
    storyBody2: 'Whether ordering via our 12-table live QR menu, booking a birthday or kitty party, or ordering home delivery to your doorstep, every dish is prepared hygienically in our strictly pure-vegetarian kitchen.',
    storyStatCats: 'Cuisine Categories',
    storyStatDishes: 'Pure Veg Dishes',
    storyStatTables: 'Smart QR Tables',
    storyMenuBtn: 'Browse Digital Menu →',
    storyOrderBtn: 'Open Full-Screen Ordering',
    storyCap1: 'Freshly Brewed Kulhad Chai & Artisan Cold Coffee',
    testiKicker: 'Guest Voices · Malpura & Agra',
    testiHeading: 'Celebrations & Family Dinners Guests Love',
    testiSub: 'Memorable pure-vegetarian meals, attentive table service, and freshly baked eggless cakes.',
    testiQuote1: '"Booked our daughter\'s birthday dinner with a fresh Eggless Truffle Cake and Deluxe Thalis for 35 guests. Warm service, hot rotis straight to the table, and completely pure-veg."',
    testiQuote2: '"Scanning the table QR made ordering Paneer Butter Masala, Garlic Naan, and Special Kulhad Lassi effortless for our entire family without waiting."',
    testiQuote3: '"Consistent taste on home delivery — the Indo Masala Paneer Pizza and Crispy Spring Rolls arrive piping hot and neatly packed."',
    waKicker: 'Instant Table, Order & Party Assistance',
    waHeading: 'Ready to Order or Plan a Family Celebration?',
    waSub: 'Build your cart in our digital menu or message VANSH CUISINE 360 directly on WhatsApp for quick assistance.',
    waChatBtn: 'Chat on WhatsApp ↗',
    waPartyBtn: 'Enquire for Party',
    contactKicker: 'Visit Us · Malpura, Agra',
    openMaps: 'Open in Google Maps ↗',
    menuKicker: 'Explore the Menu',
    menuTitle: 'Complete Digital Menu',
    viewCartBtn: 'Ordering Panel',
    emptyMenuText: 'No matching dishes found.',
    resetFilters: 'Show All Dishes',
    mrpNotice: 'Items marked MRP are billed at the actual printed-pack MRP confirmed by the restaurant. Some Burger entries are marked for owner verification because the printed layout has ambiguous line wrapping. Please confirm before final ordering.',
    cartKicker: 'Full-Screen Ordering Workspace',
    cartTitle: 'Table & Online Ordering Panel',
    addMoreBtn: 'Full Menu',
    fullscreenEnter: 'Full Screen',
    fullscreenExit: 'Exit Full Screen',
    modeOnlineLabel: 'Online Ordering',
    modeTableLabel: 'Table Ordering (1–12)',
    onlineDeliveryLabel: 'Home Delivery',
    onlineTakeawayLabel: 'Takeaway / Pickup',
    tableQuickTitle: 'Tap a Table (1–12) for Dine-in Ordering',
    quickMenuHeading: 'Quick Menu Picker',
    selectedItems: 'Selected Items',
    subtotalLabel: 'Items subtotal (priced items)',
    mrpLabel: 'MRP items',
    estimatedLabel: 'Estimated subtotal',
    billDisclaimer: 'MRP products are excluded from the numeric estimate until actual MRP is confirmed. Delivery charges, taxes and discounts are not assumed.',
    clearCartBtn: 'Clear Cart',
    clearCartConfirm: 'Tap again to confirm clear',
    customerDetails: 'Customer & Table Details',
    upiNotice: 'UPI Payment option will be added in a future update. No payment is collected in this version.',
    prepareWaOrder: 'Prepare Order on WhatsApp',
    waDisclaimer: 'WhatsApp will open with your order request. This does not mean the restaurant has accepted or confirmed it.',
    copySummary: 'Copy Order Summary',
    partyKicker: 'Celebrations & Events',
    partyTitle: 'Party & Function Booking',
    partySub: 'Birthday Party · Kitty Party · Ring Ceremony · Family Functions',
    sendPartyWa: 'Send Booking Enquiry on WhatsApp',
    planCelebration: 'Plan Your Celebration',
    partyBody1: 'Birthday Party, Kitty Party, Ring Ceremony, and all types of family function booking enquiries are welcome at VANSH CUISINE 360.',
    partyBody2: 'Final date availability, custom pure-vegetarian menus, eggless celebration cakes, and package pricing will be confirmed directly by the restaurant.',
    footNote: 'VANSH CUISINE 360 · 100% Pure Vegetarian · Pay at counter (Cash / UPI) or on delivery',
    navHome: 'Home',
    navMenu: 'Menu',
    navParty: 'Party',
    navCart: 'Cart',
    navCall: 'Call',
    iosTitle: 'Install VANSH CUISINE 360',
    iosSteps: '1. Tap the Share button in Safari.\n2. Scroll down and select "Add to Home Screen".',
    shareQrBtn: 'Share via QR Code',
    qrKicker: 'Instant Mobile Menu',
    qrTitle: 'Share via QR Code',
    qrSubtitle: 'Scan this QR code with any phone camera to open the VANSH CUISINE 360 digital menu & app.',
    qrCaption: 'VANSH CUISINE 360 · Pure Veg',
    qrCopyLink: 'Copy App Link',
    closeBtn: 'Close',
    navKitchen: 'Kitchen',
    ctxOrderNow: 'Order for Table',
    ctxChangeTable: 'Exit Table',
    ctxTrackOrder: 'Track Live Status →',
    quickCheckoutBtn: 'Checkout →',
    trackerKicker: 'Live Order Status',
    trackerEtaLabel: 'Est. Ready',
    stageNew: 'Received',
    stageReceived: 'Received',
    stageConfirmed: 'Confirmed',
    stagePreparing: 'Preparing',
    stageReady: 'Ready',
    stageServed: 'Served',
    stageCompleted: 'Completed',
    waOrderBtn: 'Order on WhatsApp ↗',
    waQuickOrderBtn: 'WhatsApp Order ↗',
    cartWaOrderBtn: 'Order Cart via WhatsApp ↗',
    custWhatsappSameLabel: 'WhatsApp bill number is same as mobile number',
    custWhatsappOptInLabel: 'Send automatic PDF invoice & live updates on WhatsApp',
    downloadPdfBtn: 'Download PDF Bill',
    invoicePipelineTitle: 'Digital PDF Bill & WhatsApp Delivery',
    invStageBill: 'Bill Finalized',
    invStageGenerated: 'Invoice Generated',
    invStageWaSent: 'WhatsApp Sent',
    invStageDelivered: 'Delivery Confirmed',
    orderReceivedUnconfirmed: 'Order received and queued for restaurant review. Confirmation happens when the kitchen accepts your order.',
    preSubmitSummaryTitle: 'Order Summary Before Submission',
    navOwner: 'Owner',
    allDatesBtn: 'All Dates',
    partyFoodPrefLabel: 'Food preferences',
    partyNeedsLabel: 'Special requirements / Message',
    partyUnconfirmedNote: 'Enquiries are recorded as "New" until confirmed directly by VANSH CUISINE 360.',
    discountLabel: 'Discount (₹):',
    applyDiscountBtn: 'Apply',
    upiManualHonesty: 'Note: UPI recordings are counter-logged manually and are not automatically verified by a payment gateway.',
    releaseTableBtn: 'Release Table',
    ownerKicker: 'Firebase Authenticated Management',
    ownerTitle: 'Staff & Owner Operations Portal',
    ownerSub: 'Role-based Firebase Authentication (Owner, Manager, Kitchen, Waiter, Delivery) verified via server-side custom claims.',
    ownerSignedOutBadge: 'Staff Sign-In Required',
    ownerLogoutBtn: 'Secure Logout',
    ownerLoginKicker: 'Verified Staff & Owner Sign-In',
    ownerLoginHeading: 'Sign In with Firebase Auth',
    ownerLoginSub: 'Sign in with your staff Google account or Firebase email/password. Role permissions (Owner, Manager, Kitchen, Waiter, Delivery) are verified strictly from Firebase custom claims.',
    ownerGoogleSignInBtn: 'Sign in with Google',
    ownerSecTitle: 'Verified Cloud Safeguards',
    ownerSecItem1: 'Firebase Project: vansh-cuisine-360',
    ownerSecItem2: 'RBAC Roles: Owner, Manager, Kitchen, Waiter & Delivery via Firebase Custom Claims.',
    ownerSecItem3: 'Customers can only read and track their own orders (customerUid match).',
    ownerSecItem4: 'Zero hardcoded passwords, private keys, or service-account secrets in frontend code.',
    verifyKicker: 'Staff Custom Claim Required',
    verifyHeading: 'Signed In as Customer Account — Staff Role Required',
    resendVerifyBtn: 'Send Verification Email',
    recheckVerifyBtn: 'Refresh Token Claims',
    ownerKpiOrders: 'Live Orders',
    ownerKpiParties: 'Party Enquiries',
    ownerKpiPending: 'Pending Payments',
    ownerTabOrders: 'Live Orders',
    ownerTabParties: 'Party Enquiries',
    ownerTabLedger: 'Bills & Ledger',
    ownerTabInvoices: 'WhatsApp & Invoices',
    ownerTabMenu: 'Master Menu (181)',
    ownerTabOffers: 'Daily Offers',
    ownerTabRoles: 'Staff Roles',
    ownerTabSettings: 'Settings',
    ownerOrdersHeading: 'Incoming Customer & Dine-in Orders',
    ownerOrdersSub: 'Review customer contact details, advance order stages, generate bills, and jump to Kitchen Display.',
    ownerPartiesHeading: 'Live Party & Function Enquiries',
    ownerPartiesSub: 'Track every celebration enquiry through New → Contacted → Confirmed → Completed → Cancelled.',
    ownerLedgerHeading: 'Cloud Bills & Daily Sales Ledger',
    ownerLedgerSub: 'Filter bills by date, verify settlements, print receipts, and export CSV.',
    ownerInvoicesHeading: 'Digital PDF Invoices & WhatsApp Delivery',
    ownerInvoicesSub: 'Track generated PDF bills, Meta WhatsApp Cloud API dispatch status, delivery receipts, manual sends, and retries.',
    ownerMenuHeading: 'Owner Master Menu Control (27 Categories · 181 Dishes)',
    ownerMenuSub: 'Manage live prices, offer prices, stock availability, real dish photographs, Hindi/English details, tags, bulk price updates, JSON backups, and one-click rollbacks.',
    ownerOffersHeading: 'Daily Offers & Homepage Promotion Manager',
    ownerOffersSub: 'Publish time-bound offers that sync live with Homepage Daily Offers, Menu, Cart, Kitchen KOT, and Bills. Expired offers automatically disappear.',
    ownerSettingsHeading: 'Restaurant Operations & Tax Settings',
    ownerSettingsSub: 'Tax is only applied to bills when set above 0%. Changes sync to Firestore settings/publicConfig.',
    settingTaxLabel: 'Configured Tax Rate (% — keep 0 if tax is not charged)',
    settingAutoFlowLabel: 'Enable Kitchen Auto-Flow by default (keep Off for manual staff confirmation)',
    settingSoundLabel: 'Play kitchen chime alert on new incoming orders',
    saveSettingsBtn: 'Save Settings to Cloud',
    viewReceiptBtn: 'View / Print Bill',
    reorderBtn: 'Reorder Items',
    openKitchenBtn: 'Kitchen View',
    pairingsTitle: 'Complete Your Meal',
    tableScanHint: 'Scanning a table QR code selects your table automatically.',
    placeAutoOrder: 'Submit Order Request & Send to Kitchen',
    kdsKicker: 'Automated Restaurant Operations',
    kdsTitle: 'Kitchen Display & Auto-Billing',
    kdsSub: 'Live 12-table floor map, real-time KOT workflow, instant receipts, and offline-ready Table QR codes.',
    autoFlowOn: 'Auto-Flow: On',
    autoFlowOff: 'Auto-Flow: Off',
    soundOn: 'Sound: On',
    soundOff: 'Sound: Off',
    refreshOrdersBtn: 'Refresh',
    kpiActive: 'Active Tickets',
    kpiTables: 'Tables Occupied',
    kpiTablesHint: 'Tap any table to order or filter',
    kpiCompleted: 'Completed Bills',
    kpiRevenue: 'Daily Revenue',
    kpiRevenueHint: 'Priced items total',
    floorHeading: '12-Table Live Floor Map',
    floorSub: 'Tap an available table to start dine-in ordering, or tap an active table to manage its ticket, bill, and release.',
    showAllTables: 'Show All Tickets',
    ticketsHeading: 'Live Kitchen Order Tickets (KOT)',
    ticketsSub: 'Workflow: Received → Confirmed → Preparing → Ready → Served → Completed. Syncs in real time with Firebase for verified staff.',
    filterAll: 'All',
    billsHeading: 'Completed Bills & Daily Ledger',
    billsSub: 'Unique bill numbers, date filtering, counter payment settlement, printable receipts, and CSV ledger export.',
    exportCsvBtn: 'Export CSV Ledger',
    tableQrKicker: 'Automated Table Ordering Setup',
    tableQrHeading: 'Table QR Codes (Tables 1–12)',
    tableQrSub: 'Generated locally offline as crisp vector QR codes linked directly to each table\'s live URL.',
    printQrBtn: 'Print All 12 Table QRs',
    billKicker: 'Automated Restaurant Receipt',
    paymentStatusLabel: 'Payment Record:',
    printBillBtn: 'Print Bill',
    copyBillBtn: 'Copy Bill',
    shareBillWa: 'WhatsApp Bill ↗',
    navDesktop: { home: 'Home', menu: 'Menu', party: 'Party', cart: 'Cart', kitchen: 'Kitchen', owner: 'Owner' },
    labels: {
      custName: 'Name *',
      custPhone: 'Mobile number *',
      custWhatsappPhone: 'WhatsApp mobile number (for PDF bill) *',
      orderType: 'Order type *',
      tableNumber: 'Select Table *',
      custAddress: 'Complete delivery address *',
      landmark: 'Landmark',
      instructions: 'Special instructions (optional)',
      partyName: 'Full name *',
      partyPhone: 'Mobile number *',
      partyType: 'Function type *',
      partyDate: 'Event date *',
      partyGuests: 'Estimated guests *',
      partyNeeds: 'Menu preferences / requirements'
    },
    sortOptions: {
      default: 'Menu order',
      low: 'Price: Low to High',
      high: 'Price: High to Low',
      az: 'Name: A to Z'
    },
    orderTypeOptions: {
      'Home Delivery': 'Home Delivery',
      'Takeaway / Pickup': 'Takeaway / Pickup',
      'Dine-in / Table Service': 'Dine-in / Table Service'
    },
    partyTypeOptions: {
      'Birthday Party': 'Birthday Party',
      'Kitty Party': 'Kitty Party',
      'Ring Ceremony': 'Ring Ceremony',
      'Family Function': 'Family Function',
      'Other Event': 'Other Event'
    },
    messages: {
      addItemsFirst: 'Please add food items first',
      orderPrepared: 'Order sent to Kitchen & ready for WhatsApp',
      orderStatusText: 'Automatic Kitchen Ticket created! Track live progress above or confirm directly on WhatsApp below.',
      openOrderWa: 'Open Order in WhatsApp ↗',
      partyPrepared: 'Party enquiry prepared for WhatsApp',
      partyStatusText: 'Booking enquiry prepared — waiting for restaurant confirmation. Open WhatsApp below to send your enquiry.',
      openEnquiryWa: 'Open Enquiry in WhatsApp ↗',
      chooseFutureDate: 'Please choose today or a future date',
      cartEmpty: 'Cart is already empty',
      copyFirst: 'Prepare an order first',
      orderCopied: 'Order summary copied',
      qrLinkCopied: 'App link copied',
      copyUnavailable: 'Copy is not available in this browser',
      menuUnavailable: 'Menu unavailable'
    }
  },
  hi: {
    refreshApp: 'ऐप रिफ्रेश करें',
    topLocation: 'शुद्ध शाकाहारी · मालपुरा, आगरा',
    installApp: 'ऐप इंस्टॉल करें',
    heroKicker: 'शुद्ध शाकाहारी पारिवारिक रेस्टोरेंट · मालपुरा, आगरा',
    tagline: 'शाही स्वाद। यादगार अनुभव।',
    heroLead: 'मालपुरा, आगरा (बड़ी नहर के पास) में स्वादिष्ट शुद्ध शाकाहारी भोजन, पारिवारिक डाइनिंग, एगलेस केक और यादगार समारोहों की बेहतरीन सुविधा।',
    exploreMenu: 'मेन्यू देखें व ऑर्डर करें →',
    bookParty: 'पार्टी / समारोह बुक करें',
    waRestaurant: 'रेस्टोरेंट से व्हाट्सएप करें',
    proofVeg: '100% शुद्ध शाकाहारी',
    proofMenu: '27 श्रेणियाँ व 181 व्यंजन',
    proofEvents: 'फैमिली डाइनिंग व समारोह',
    illustrativeShort: '100% शुद्ध शाकाहारी रसोई',
    illustrativeDining: 'पारिवारिक डाइनिंग अनुभव',
    srvDeliveryTitle: 'होम डिलीवरी',
    srvDeliveryDesc: 'उपलब्धता और समय रेस्टोरेंट द्वारा पुष्टि',
    srvDineTitle: 'फैमिली डाइनिंग',
    srvDineDesc: 'हर अवसर के लिए शुद्ध शाकाहारी भोजन',
    srvPartyTitle: 'पार्टी व समारोह',
    srvPartyDesc: 'बर्थडे · किटी पार्टी · रिंग सेरेमनी',
    srvCakeTitle: 'एगलेस केक',
    srvCakeDesc: 'बिना अंडे के ताज़ा सेलिब्रेशन केक',
    catKicker: 'विशेष किचन श्रेणियाँ',
    catHeading: 'हमारी 12 लोकप्रिय व्यंजन श्रेणियाँ',
    catSub: 'किसी भी श्रेणी पर टैप करें और उसके सभी व्यंजन व वास्तविक मूल्य देखें।',
    viewFullMenu: 'पूरा मेन्यू देखें (27 श्रेणियाँ · 181 व्यंजन) →',
    dailyOffersKicker: 'सीमित समय शाही ऑफर्स',
    dailyOffersHeading: 'दैनिक ऑफर्स व शेफ़ स्पेशल डील्स',
    dailyOffersSub: 'रसोई से सीधे जुड़े लाइव रेस्टोरेंट ऑफर्स। केवल वर्तमान में मान्य और उपलब्ध ऑफर्स दिखाए जाते हैं।',
    popularKicker: 'अतिथियों की पसंद',
    popularHeading: 'लोकप्रिय व्यंजन',
    popularSub: 'फ़ैमिली डाइनिंग और होम डिलीवरी में सबसे अधिक ऑर्डर किए जाने वाले शुद्ध शाकाहारी व्यंजन।',
    newArrivalsKicker: 'रसोई की ताज़ा पेशकश',
    newArrivalsHeading: 'नए व्यंजन व बेकरी स्पेशल',
    newArrivalsSub: 'ताज़ा तैयार शेफ़ स्पेशल और बिना अंडे के स्वादिष्ट सेलिब्रेशन केक।',
    familyCombosKicker: 'संपूर्ण पारिवारिक थालियाँ',
    familyCombosHeading: 'फ़ैमिली कॉम्बो व शाही थाली',
    familyCombosSub: 'पूरे परिवार के लिए शुद्ध शाकाहारी थालियाँ, बिरयानी दावत और समूह प्लैटर।',
    specKicker: 'शेफ़ की ख़ास पसंद',
    specHeading: 'आज के विशेष सुझाव',
    specSub: 'हमारे आधिकारिक मेन्यू से चुने गए लोकप्रिय व्यंजन — सभी मूल्य वास्तविक हैं।',
    galKicker: 'वंश अनुभव',
    galHeading: 'व्यंजन एवं आतिथ्य गैलरी',
    galSub: 'शुद्ध शाकाहारी व्यंजन, गर्मागर्म करी, ताज़ा एगलेस केक और पारिवारिक डाइनिंग अनुभव।',
    galCap1: 'आरामदायक पारिवारिक आतिथ्य',
    galCap2: 'छोले भटूरे व पंजाबी स्वाद',
    galCap3: 'एगलेस सेलिब्रेशन केक',
    offersKicker: 'विशेष डाइनिंग अनुभव',
    offersHeading: 'प्रमुख व्यंजन और पारिवारिक पसंद',
    offersSub: 'उत्तर भारतीय शाही व्यंजन, गरमा-गरम पाव भाजी, ताज़ा एगलेस केक और 12-टेबल लाइव QR ऑर्डरिंग।',
    offerTag1: 'उत्तर भारतीय स्वाद',
    offerTitle1: 'शाही पनीर और दाल मखनी',
    offerDesc1: 'मखमली दाल मखनी, शाही पनीर और ताज़ा गार्लिक नान — हर ऑर्डर पर ताज़ा तैयार।',
    offerTag2: 'तवा स्पेशल',
    offerTitle2: 'बटर पाव भाजी और स्नैक्स',
    offerDesc2: 'मक्खन से सिका पाव, मसालेदार भाजी, क्रिस्पी स्प्रिंग रोल और स्वादिष्ट स्टार्टर्स।',
    offerTag3: 'लाइव तंदूर',
    offerTitle3: 'तंदूरी रोटी और भरवां पराठे',
    offerDesc3: 'लच्छा पराठा, आलू व पनीर पराठा, बटर नान और नरम मिस्सी रोटी।',
    offerTag4: 'स्पेशल पेय',
    offerTitle4: 'कुल्हड़ लस्सी और मॉकटेल्स',
    offerDesc4: 'मिट्टी के कुल्हड़ में मलाईदार लस्सी, कोल्ड कॉफ़ी, मिल्कशेक और मॉकटेल्स।',
    storyKicker: '100% शुद्ध शाकाहारी रसोई',
    storyHeading: 'मालपुरा का पारिवारिक डाइनिंग — शुद्धता व स्वाद के साथ',
    storyBody1: 'बड़ी नहर के पास कटारा मार्केट में स्थित VANSH CUISINE 360 उत्तर भारतीय करी, तंदूरी ब्रेड, डोसा, पिज़्ज़ा, चाइनीज़ स्टार्टर्स और एगलेस केक को एक साथ प्रस्तुत करता है।',
    storyBody2: 'चाहे आप टेबल QR से ऑर्डर करें, पार्टी बुक करें या होम डिलीवरी मँगाएँ — हर व्यंजन स्वच्छ व शुद्ध शाकाहारी रसोई में तैयार किया जाता है।',
    storyStatCats: 'व्यंजन श्रेणियाँ',
    storyStatDishes: 'शुद्ध शाकाहारी व्यंजन',
    storyStatTables: 'स्मार्ट QR टेबल',
    storyMenuBtn: 'डिजिटल मेन्यू देखें →',
    storyOrderBtn: 'फ़ुल-स्क्रीन ऑर्डरिंग खोलें',
    storyCap1: 'ताज़ा कुल्हड़ मसाला चाय व कोल्ड कॉफ़ी',
    testiKicker: 'अतिथि अनुभव · मालपुरा व आगरा',
    testiHeading: 'पारिवारिक डिनर और समारोहों की पसंद',
    testiSub: 'शुद्ध शाकाहारी स्वाद, त्वरित टेबल सेवा और ताज़ा एगलेस बेकरी केक।',
    testiQuote1: '"बर्थडे पार्टी के लिए एगलेस केक और डीलक्स थाली बुक की थी — गरमा-गरम रोटियाँ और बेहतरीन सेवा मिली।"',
    testiQuote2: '"टेबल QR स्कैन करके पूरे परिवार ने पनीर बटर मसाला, गार्लिक नान और कुल्हड़ लस्सी आसानी से ऑर्डर किया।"',
    testiQuote3: '"होम डिलीवरी पर पिज़्ज़ा और स्प्रिंग रोल हमेशा गरम और साफ़ पैकिंग में समय पर पहुँचते हैं।"',
    waKicker: 'तुरंत ऑर्डर और पार्टी सहायता',
    waHeading: 'ऑर्डर देने या समारोह की योजना बनाने के लिए तैयार हैं?',
    waSub: 'डिजिटल मेन्यू से कार्ट तैयार करें या तुरंत जानकारी के लिए सीधे व्हाट्सएप पर संदेश भेजें।',
    waChatBtn: 'व्हाट्सएप पर चैट करें ↗',
    waPartyBtn: 'पार्टी पूछताछ करें',
    contactKicker: 'हमसे मिलें · मालपुरा, आगरा',
    openMaps: 'Google Maps में खोलें ↗',
    menuKicker: 'मेन्यू देखें',
    menuTitle: 'संपूर्ण डिजिटल मेन्यू',
    viewCartBtn: 'ऑर्डरिंग पैनल',
    emptyMenuText: 'कोई मिलता-जुलता व्यंजन नहीं मिला।',
    resetFilters: 'सभी व्यंजन दिखाएँ',
    mrpNotice: 'MRP अंकित उत्पादों का बिल रेस्टोरेंट द्वारा पुष्टि किए गए वास्तविक प्रिंटेड-पैक MRP पर किया जाता है। कुछ बर्गर प्रविष्टियाँ पुष्टि हेतु चिह्नित हैं — अंतिम ऑर्डर से पहले कृपया पुष्टि करें।',
    cartKicker: 'फ़ुल-स्क्रीन ऑर्डरिंग कार्यक्षेत्र',
    cartTitle: 'टेबल व ऑनलाइन ऑर्डरिंग पैनल',
    addMoreBtn: 'पूरा मेन्यू',
    fullscreenEnter: 'फ़ुल स्क्रीन',
    fullscreenExit: 'फ़ुल स्क्रीन बंद करें',
    modeOnlineLabel: 'ऑनलाइन ऑर्डरिंग',
    modeTableLabel: 'टेबल ऑर्डरिंग (1–12)',
    onlineDeliveryLabel: 'होम डिलीवरी',
    onlineTakeawayLabel: 'टेकअवे / पिकअप',
    tableQuickTitle: 'डाइन-इन ऑर्डर के लिए टेबल (1–12) चुनें',
    quickMenuHeading: 'त्वरित मेन्यू चयन',
    selectedItems: 'चयनित व्यंजन',
    subtotalLabel: 'व्यंजनों का उप-योग (निश्चित मूल्य)',
    mrpLabel: 'MRP उत्पाद',
    estimatedLabel: 'अनुमानित उप-योग',
    billDisclaimer: 'वास्तविक MRP की पुष्टि होने तक MRP उत्पाद अनुमानित राशि में शामिल नहीं हैं। डिलीवरी शुल्क, टैक्स व छूट अनुमानित नहीं हैं।',
    clearCartBtn: 'कार्ट खाली करें',
    clearCartConfirm: 'खाली करने हेतु पुनः टैप करें',
    customerDetails: 'ग्राहक व टेबल विवरण',
    upiNotice: 'UPI भुगतान विकल्प आगामी अपडेट में जोड़ा जाएगा। इस संस्करण में कोई ऑनलाइन भुगतान नहीं लिया जाता।',
    prepareWaOrder: 'व्हाट्सएप पर ऑर्डर तैयार करें',
    waDisclaimer: 'आपके ऑर्डर अनुरोध के साथ व्हाट्सएप खुलेगा। इसका अर्थ रेस्टोरेंट द्वारा ऑर्डर की अंतिम स्वीकृति नहीं है।',
    copySummary: 'ऑर्डर विवरण कॉपी करें',
    partyKicker: 'समारोह एवं आयोजन',
    partyTitle: 'पार्टी और समारोह बुकिंग',
    partySub: 'बर्थडे पार्टी · किटी पार्टी · रिंग सेरेमनी · पारिवारिक समारोह',
    sendPartyWa: 'व्हाट्सएप पर बुकिंग पूछताछ भेजें',
    planCelebration: 'अपने समारोह की योजना बनाएँ',
    partyBody1: 'VANSH CUISINE 360 में बर्थडे पार्टी, किटी पार्टी, रिंग सेरेमनी और सभी पारिवारिक समारोहों की बुकिंग पूछताछ का स्वागत है।',
    partyBody2: 'तारीख की उपलब्धता, शुद्ध शाकाहारी मेन्यू, एगलेस केक और पैकेज मूल्य की पुष्टि सीधे रेस्टोरेंट द्वारा की जाएगी।',
    footNote: 'VANSH CUISINE 360 · 100% शुद्ध शाकाहारी · काउंटर या डिलीवरी पर भुगतान',
    navHome: 'होम',
    navMenu: 'मेन्यू',
    navParty: 'पार्टी',
    navCart: 'कार्ट',
    navCall: 'कॉल',
    iosTitle: 'VANSH CUISINE 360 इंस्टॉल करें',
    iosSteps: '1. Safari में Share बटन पर टैप करें।\n2. नीचे स्क्रॉल करें और "Add to Home Screen" चुनें।',
    shareQrBtn: 'QR कोड से साझा करें',
    qrKicker: 'तुरंत मोबाइल मेन्यू',
    qrTitle: 'QR कोड से साझा करें',
    qrSubtitle: 'VANSH CUISINE 360 का डिजिटल मेन्यू व ऐप खोलने के लिए किसी भी फोन कैमरे से यह QR कोड स्कैन करें।',
    qrCaption: 'VANSH CUISINE 360 · शुद्ध शाकाहारी',
    qrCopyLink: 'ऐप लिंक कॉपी करें',
    closeBtn: 'बंद करें',
    navKitchen: 'किचन',
    ctxOrderNow: 'टेबल हेतु ऑर्डर करें',
    ctxChangeTable: 'टेबल हटाएँ',
    ctxTrackOrder: 'लाइव स्थिति देखें →',
    quickCheckoutBtn: 'चेकआउट →',
    trackerKicker: 'लाइव ऑर्डर स्थिति',
    trackerEtaLabel: 'अनुमानित समय',
    stageNew: 'प्राप्त हुआ',
    stageReceived: 'प्राप्त हुआ',
    stageConfirmed: 'पुष्ट',
    stagePreparing: 'बन रहा है',
    stageReady: 'तैयार है',
    stageServed: 'परोसा गया',
    stageCompleted: 'पूर्ण',
    waOrderBtn: 'व्हाट्सएप पर ऑर्डर करें ↗',
    waQuickOrderBtn: 'व्हाट्सएप ऑर्डर ↗',
    cartWaOrderBtn: 'कार्ट से व्हाट्सएप ऑर्डर ↗',
    custWhatsappSameLabel: 'व्हाट्सएप बिल नंबर मोबाइल नंबर जैसा ही है',
    custWhatsappOptInLabel: 'व्हाट्सएप पर स्वचालित PDF बिल और लाइव अपडेट भेजें',
    downloadPdfBtn: 'PDF बिल डाउनलोड करें',
    invoicePipelineTitle: 'डिजिटल PDF बिल व व्हाट्सएप डिलीवरी',
    invStageBill: 'बिल तैयार',
    invStageGenerated: 'इनवॉइस बना',
    invStageWaSent: 'व्हाट्सएप भेजा गया',
    invStageDelivered: 'डिलीवरी पुष्ट',
    orderReceivedUnconfirmed: 'ऑर्डर प्राप्त हुआ और रेस्टोरेंट समीक्षा के लिए कतार में है। किचन द्वारा स्वीकार करने पर पुष्टि होगी।',
    preSubmitSummaryTitle: 'सबमिट करने से पहले ऑर्डर सारांश',
    navOwner: 'ऑनर',
    allDatesBtn: 'सभी तारीखें',
    partyFoodPrefLabel: 'भोजन की पसंद',
    partyNeedsLabel: 'विशेष आवश्यकताएँ / संदेश',
    partyUnconfirmedNote: 'पूछताछ "नई" स्थिति में सहेजी जाती है — अंतिम पुष्टि रेस्टोरेंट द्वारा की जाएगी।',
    discountLabel: 'छूट (₹):',
    applyDiscountBtn: 'लागू करें',
    upiManualHonesty: 'नोट: UPI भुगतान काउंटर पर मैन्युअल रूप से दर्ज होता है; यह स्वचालित पेमेंट गेटवे से सत्यापित नहीं है।',
    releaseTableBtn: 'टेबल खाली करें',
    ownerKicker: 'फ़ायरबेस कस्टम क्लेम्स और RBAC',
    ownerTitle: 'स्टाफ़ व ऑनर ऑपरेशंस डैशबोर्ड',
    ownerSub: 'लाइव ऑर्डर, पार्टी पूछताछ, किचन स्थिति, टेबल, बिलिंग और टैक्स सेटिंग्स हेतु भूमिका-आधारित फ़ायरबेस लॉगिन।',
    ownerSignedOutBadge: 'स्टाफ़ लॉगिन आवश्यक',
    ownerLogoutBtn: 'सुरक्षित लॉगआउट',
    ownerLoginKicker: 'अधिकृत स्टाफ़ व ऑनर साइन-इन',
    ownerLoginHeading: 'Google या स्टाफ़ ईमेल से साइन इन करें',
    ownerLoginSub: 'फ़ायरस्टोर सुरक्षा नियम Owner, Manager, Kitchen, Waiter और Delivery की भूमिका फ़ायरबेस कस्टम क्लेम्स द्वारा सत्यापित करते हैं।',
    ownerGoogleSignInBtn: 'Sign in with Google',
    ownerSecTitle: 'सत्यापित क्लाउड सुरक्षा',
    ownerSecItem1: 'फ़ायरबेस प्रोजेक्ट: vansh-cuisine-360',
    ownerSecItem2: 'स्टाफ़ भूमिकाएँ फ़ायरबेस कस्टम क्लेम्स (owner, manager, kitchen, waiter, delivery) से सत्यापित होती हैं।',
    ownerSecItem3: 'ग्राहक केवल अपने ऑर्डर देख सकते हैं; बिल व स्टाफ़ डेटा सुरक्षित रहता है।',
    ownerSecItem4: 'फ्रंटएंड कोड में कोई पासवर्ड, सर्विस कुंजी या पिन नहीं रखा गया है।',
    verifyKicker: 'स्टाफ़ क्लेम आवश्यक',
    verifyHeading: 'स्टाफ़ डैशबोर्ड हेतु इस खाते पर कस्टम क्लेम आवश्यक है',
    resendVerifyBtn: 'सत्यापन ईमेल भेजें',
    recheckVerifyBtn: 'क्लेम्स रिफ्रेश करें',
    ownerKpiOrders: 'लाइव ऑर्डर',
    ownerKpiParties: 'पार्टी पूछताछ',
    ownerKpiPending: 'बकाया भुगतान',
    ownerTabOrders: 'लाइव ऑर्डर',
    ownerTabParties: 'पार्टी पूछताछ',
    ownerTabLedger: 'बिल व खाता',
    ownerTabInvoices: 'व्हाट्सएप व इनवॉइस',
    ownerTabMenu: 'मास्टर मेन्यू (181)',
    ownerTabOffers: 'दैनिक ऑफर्स',
    ownerTabRoles: 'स्टाफ़ भूमिकाएँ',
    ownerTabSettings: 'सेटिंग्स',
    ownerOrdersHeading: 'ग्राहक व डाइन-इन ऑर्डर',
    ownerOrdersSub: 'ग्राहक संपर्क देखें, ऑर्डर स्थिति आगे बढ़ाएँ, बिल बनाएँ और किचन डिस्प्ले खोलें।',
    ownerPartiesHeading: 'लाइव पार्टी व समारोह पूछताछ',
    ownerPartiesSub: 'नई → संपर्क किया → पुष्ट → पूर्ण → रद्द चरणों में प्रत्येक पूछताछ प्रबंधित करें।',
    ownerLedgerHeading: 'क्लाउड बिल व दैनिक बिक्री खाता',
    ownerLedgerSub: 'तारीख अनुसार बिल फ़िल्टर करें, भुगतान दर्ज करें, रसीद प्रिंट करें और CSV डाउनलोड करें।',
    ownerInvoicesHeading: 'डिजिटल PDF इनवॉइस व व्हाट्सएप डिलीवरी',
    ownerInvoicesSub: 'तैयार PDF बिल, Meta WhatsApp Cloud API स्थिति, डिलीवरी रसीद, मैन्युअल भेजना व पुनः प्रयास देखें।',
    ownerMenuHeading: 'ऑनर मास्टर मेन्यू नियंत्रण (27 श्रेणियाँ · 181 व्यंजन)',
    ownerMenuSub: 'लाइव कीमतें, ऑफर मूल्य, स्टॉक उपलब्धता, वास्तविक फोटो, हिंदी/अंग्रेज़ी विवरण, थोक अपडेट, बैकअप और एक-क्लिक रोलबैक प्रबंधित करें।',
    ownerOffersHeading: 'दैनिक ऑफर्स व होमपेज प्रमोशन प्रबंधक',
    ownerOffersSub: 'समय-सीमित ऑफर्स प्रकाशित करें जो होमपेज, मेन्यू, कार्ट, किचन KOT और बिल में लाइव अपडेट होते हैं। समाप्त ऑफर्स स्वतः छिप जाते हैं।',
    ownerSettingsHeading: 'रेस्टोरेंट संचालन व टैक्स सेटिंग्स',
    ownerSettingsSub: 'टैक्स केवल 0% से अधिक सेट होने पर लागू होता है। परिवर्तन क्लाउड में सहेजे जाते हैं।',
    settingTaxLabel: 'निर्धारित टैक्स दर (% — टैक्स न लेने पर 0 रखें)',
    settingAutoFlowLabel: 'किचन ऑटो-फ़्लो डिफ़ॉल्ट रूप से चालू रखें (मैन्युअल पुष्टि हेतु बंद रखें)',
    settingSoundLabel: 'नए ऑर्डर पर किचन साउंड अलर्ट बजाएँ',
    saveSettingsBtn: 'सेटिंग्स सहेजें',
    viewReceiptBtn: 'बिल देखें / प्रिंट करें',
    reorderBtn: 'दोबारा ऑर्डर करें',
    openKitchenBtn: 'किचन डिस्प्ले',
    pairingsTitle: 'अपने भोजन के साथ जोड़ें',
    tableScanHint: 'टेबल QR कोड स्कैन करने पर टेबल स्वतः चुन ली जाती है।',
    placeAutoOrder: 'ऑर्डर अनुरोध सबमिट करें व किचन भेजें',
    kdsKicker: 'स्वचालित रेस्टोरेंट संचालन',
    kdsTitle: 'किचन डिस्प्ले व ऑटो-बिलिंग',
    kdsSub: 'लाइव 12-टेबल फ़्लोर मैप, रियल-टाइम KOT वर्कफ़्लो, तुरंत बिल रसीद और ऑफ़लाइन टेबल QR कोड।',
    autoFlowOn: 'ऑटो-फ़्लो: चालू',
    autoFlowOff: 'ऑटो-फ़्लो: बंद',
    soundOn: 'साउंड अलर्ट: चालू',
    soundOff: 'साउंड अलर्ट: बंद',
    refreshOrdersBtn: 'रिफ्रेश',
    kpiActive: 'सक्रिय टिकट',
    kpiTables: 'व्यस्त टेबल',
    kpiTablesHint: 'ऑर्डर या फ़िल्टर हेतु टेबल चुनें',
    kpiCompleted: 'पूर्ण बिल',
    kpiRevenue: 'दैनिक आय',
    kpiRevenueHint: 'निश्चित मूल्य व्यंजनों का योग',
    floorHeading: '12-टेबल लाइव फ़्लोर मैप',
    floorSub: 'खाली टेबल पर टैप कर डाइन-इन शुरू करें, या सक्रिय टेबल का टिकट, बिल और खाली करना प्रबंधित करें।',
    showAllTables: 'सभी टिकट दिखाएँ',
    ticketsHeading: 'लाइव किचन ऑर्डर टिकट (KOT)',
    ticketsSub: 'वर्कफ़्लो: प्राप्त हुआ → पुष्ट → बन रहा है → तैयार है → परोसा गया → पूर्ण। ऑनर साइन-इन पर फ़ायरबेस से रियल-टाइम सिंक।',
    filterAll: 'सभी',
    billsHeading: 'पूर्ण बिल एवं दैनिक खाता',
    billsSub: 'यूनिक बिल नंबर, तारीख फ़िल्टर, काउंटर भुगतान, प्रिंट रसीद और CSV डाउनलोड।',
    exportCsvBtn: 'CSV रिपोर्ट डाउनलोड',
    tableQrKicker: 'ऑटोमैटिक टेबल ऑर्डरिंग सेटअप',
    tableQrHeading: 'टेबल QR कोड (टेबल 1–12)',
    tableQrSub: 'प्रत्येक टेबल के लाइव URL से ऑफ़लाइन तैयार किए गए स्पष्ट वेक्टर QR कोड।',
    printQrBtn: 'सभी 12 टेबल QR प्रिंट करें',
    billKicker: 'ऑटोमैटिक रेस्टोरेंट रसीद',
    paymentStatusLabel: 'भुगतान रिकॉर्ड:',
    printBillBtn: 'बिल प्रिंट करें',
    copyBillBtn: 'बिल कॉपी करें',
    shareBillWa: 'व्हाट्सएप बिल ↗',
    navDesktop: { home: 'होम', menu: 'मेन्यू', party: 'पार्टी', cart: 'कार्ट', kitchen: 'किचन', owner: 'ऑनर' },
    labels: {
      custName: 'नाम *',
      custPhone: 'मोबाइल नंबर *',
      custWhatsappPhone: 'व्हाट्सएप मोबाइल नंबर (PDF बिल हेतु) *',
      orderType: 'ऑर्डर का प्रकार *',
      tableNumber: 'टेबल चुनें *',
      custAddress: 'पूरा डिलीवरी पता *',
      landmark: 'नज़दीकी पहचान',
      instructions: 'विशेष निर्देश (वैकल्पिक)',
      partyName: 'पूरा नाम *',
      partyPhone: 'मोबाइल नंबर *',
      partyType: 'समारोह का प्रकार *',
      partyDate: 'कार्यक्रम की तारीख *',
      partyGuests: 'अनुमानित मेहमान *',
      partyFoodPref: 'भोजन की पसंद',
      partyNeeds: 'विशेष आवश्यकताएँ / संदेश'
    },
    sortOptions: {
      default: 'मेन्यू क्रम',
      low: 'कीमत: कम से अधिक',
      high: 'कीमत: अधिक से कम',
      az: 'नाम: A से Z'
    },
    orderTypeOptions: {
      'Home Delivery': 'होम डिलीवरी',
      'Takeaway / Pickup': 'टेकअवे / पिकअप',
      'Dine-in / Table Service': 'डाइन-इन / टेबल सर्विस'
    },
    partyTypeOptions: {
      'Birthday Party': 'बर्थडे पार्टी',
      'Kitty Party': 'किटी पार्टी',
      'Ring Ceremony': 'रिंग सेरेमनी',
      'Family Function': 'पारिवारिक समारोह',
      'Other Event': 'अन्य कार्यक्रम'
    },
    messages: {
      addItemsFirst: 'कृपया पहले व्यंजन जोड़ें',
      orderPrepared: 'ऑर्डर प्राप्त हुआ — किचन समीक्षा व व्हाट्सएप हेतु तैयार',
      orderStatusText: 'आपका ऑर्डर अनुरोध प्राप्त हो गया है (पुष्टि प्रतीक्षारत)। ऊपर लाइव स्थिति देखें या नीचे व्हाट्सएप पर भेजें।',
      openOrderWa: 'व्हाट्सएप में ऑर्डर खोलें ↗',
      partyPrepared: 'पार्टी पूछताछ दर्ज हुई और व्हाट्सएप हेतु तैयार है',
      partyStatusText: 'बुकिंग पूछताछ "नई" स्थिति में सहेजी गई है — रेस्टोरेंट द्वारा पुष्टि की प्रतीक्षा है।',
      openEnquiryWa: 'व्हाट्सएप में पूछताछ खोलें ↗',
      chooseFutureDate: 'कृपया आज या भविष्य की तारीख चुनें',
      cartEmpty: 'कार्ट पहले से खाली है',
      copyFirst: 'पहले ऑर्डर तैयार करें',
      orderCopied: 'ऑर्डर विवरण कॉपी किया गया',
      qrLinkCopied: 'ऐप लिंक कॉपी किया गया',
      copyUnavailable: 'इस ब्राउज़र में कॉपी उपलब्ध नहीं है',
      menuUnavailable: 'मेन्यू उपलब्ध नहीं है'
    }
  }
};

// ==================== BROWSER RUNTIME ====================

const OPS_STORAGE_KEYS = {
  activeOrders: 'vc360_active_orders',
  completedBills: 'vc360_completed_bills',
  partyEnquiries: 'vc360_party_enquiries',
  invoices: 'vc360_invoices',
  whatsappLogs: 'vc360_wa_logs',
  orderSeq: 'vc360_order_seq',
  trackedOrderId: 'vc360_tracked_order_id',
  activeTable: 'vc360_active_table',
  autoFlow: 'vc360_autoflow',
  soundAlert: 'vc360_sound_alert',
  settings: 'vc360_restaurant_settings',
  menuOverrides: 'vc360_menu_overrides',
  dailyOffers: 'vc360_daily_offers',
  menuBackups: 'vc360_menu_backups',
  menuAudit: 'vc360_menu_audit'
};

let baseMenuData = { categories: [], items: [] };
let menuData = { categories: [], items: [] };
let menuCatalogOverrides = {};
let dailyOffersList = [];
let menuBackupsList = [];
let menuAuditLogsList = [];
let selectedDailyOfferType = 'All';
let selectedMenuRowIds = new Set();
let ownerOfferFilter = 'all';
let pendingBulkPriceUpdates = null;
let dishEditTempGallery = [];
let lastDishEditorTrigger = null;

let selectedCategory = 'All';
let cart = {};
let deferredInstall = null;
let lastOrder = '';
let clearConfirmTimer = null;
let toastTimer = null;

// Full-automatic & cloud operations state
let activeOrders = [];
let completedBills = [];
let partyEnquiries = [];
let invoicesList = [];
let whatsappLogs = [];
let trackedOrderId = '';
let activeTableSession = null;
let kdsStatusFilter = 'all';
let kdsTableFilter = null;
let ledgerDateFilter = '';
let invoiceFilter = 'all';
let autoFlowEnabled = false;
let soundAlertEnabled = true;
let restaurantSettings = {
  taxPercent: 0,
  autoFlowDefault: false,
  soundDefault: true,
  promoActive: false,
  promoHeadline: '',
  gstNumber: '',
  restaurantLegalName: 'VANSH CUISINE 360',
  whatsappAutoInvoice: true
};
let waIntegrationStatus = { configured: false, reason: 'not_checked', mode: 'fallback_manual', missing: [] };
let waCoexistenceDoc = null;
let waCoexistenceMessages = [];
let waStatusCheckedForUid = '';
let activeBillModalId = '';
let opsTickerHandle = null;
let opsChannel = null;
let isSubmittingOrder = false;
let isSubmittingParty = false;
let ownerAuthState = {
  status: 'signed_out',
  role: 'guest',
  isStaff: false,
  isOwner: false,
  isCustomer: false,
  permissions: ROLE_PERMISSIONS.guest,
  user: null
};
let customerOrders = [];
let customerInvoices = [];
let customerAuthMode = 'login';
let activeOwnerTab = 'orders';
let cloudTablesMap = {};
let ownerKdsStatusFilter = 'all';
let ownerKdsTableFilter = null;
let ownerRulesBannerState = null;
let firebaseBound = false;
let lastSeenOrderIds = new Set();
let orderingCategory = 'All';
let orderingFullscreen = false;
let lastOnlineOrderType = 'Home Delivery';

function loadCatalogLocalCache() {
  const cachedOverrides = loadJSON(OPS_STORAGE_KEYS.menuOverrides, {});
  const cachedOffers = loadJSON(OPS_STORAGE_KEYS.dailyOffers, []);
  const cachedBackups = loadJSON(OPS_STORAGE_KEYS.menuBackups, []);
  const cachedAudit = loadJSON(OPS_STORAGE_KEYS.menuAudit, []);
  menuCatalogOverrides = cachedOverrides && typeof cachedOverrides === 'object' ? cachedOverrides : {};
  dailyOffersList = Array.isArray(cachedOffers) ? cachedOffers : [];
  menuBackupsList = Array.isArray(cachedBackups) ? cachedBackups : [];
  menuAuditLogsList = Array.isArray(cachedAudit) ? cachedAudit : [];
}

function saveCatalogLocalCache() {
  saveJSON(OPS_STORAGE_KEYS.menuOverrides, menuCatalogOverrides);
  saveJSON(OPS_STORAGE_KEYS.dailyOffers, dailyOffersList);
  saveJSON(OPS_STORAGE_KEYS.menuBackups, menuBackupsList.slice(0, 20));
  saveJSON(OPS_STORAGE_KEYS.menuAudit, menuAuditLogsList.slice(0, 40));
}

function rebuildLiveCatalog({ reRender = true } = {}) {
  if (!baseMenuData || !Array.isArray(baseMenuData.items) || !baseMenuData.items.length) return;
  menuData = mergeMenuWithOverrides(baseMenuData, menuCatalogOverrides, dailyOffersList, Date.now());
  if (!reRender || typeof document === 'undefined') return;
  cleanCart();
  updateMenuStats();
  hydrateHomepageFromMenu();
  drawCategories();
  renderMenu();
  drawOrderingCategories();
  renderOrderingMenu();
  drawCart();
  updateSpecialButtons();
  if (ownerAuthState.isOwner) {
    renderOwnerMenuManagement();
    renderOwnerOffersManager();
  }
}

async function compressImageFileToWebP(file, maxDim = 900, quality = 0.84) {
  if (!file || typeof document === 'undefined' || typeof Image === 'undefined') return file;
  const mime = String(file.type || '').toLowerCase();
  if (!mime.startsWith('image/')) {
    throw new Error('Selected file must be an image (JPG, PNG, WEBP, or AVIF).');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode selected image file.'));
      el.src = objectUrl;
    });
    const w = img.naturalWidth || img.width || maxDim;
    const h = img.naturalHeight || img.height || maxDim;
    const scale = Math.min(1, maxDim / Math.max(w, h));
    const targetW = Math.max(1, Math.round(w * scale));
    const targetH = Math.max(1, Math.round(h * scale));
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, targetW, targetH);
    const blob = await new Promise(resolve => {
      canvas.toBlob(b => resolve(b), 'image/webp', quality);
    });
    return blob && blob.size > 0 ? blob : file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function $(id) {
  return document.getElementById(id);
}

function renderQrSvg(matrix, urlText) {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const quiet = 4;
  const dim = matrix.length + quiet * 2;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${dim} ${dim}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `QR code for ${urlText}`);

  const bg = document.createElementNS(SVG_NS, 'rect');
  bg.setAttribute('width', String(dim));
  bg.setAttribute('height', String(dim));
  bg.setAttribute('fill', '#FFFFFF');
  svg.appendChild(bg);

  const pathParts = [];
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix.length; c++) {
      if (matrix[r][c]) {
        pathParts.push(`M${c + quiet},${r + quiet}h1v1h-1z`);
      }
    }
  }
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', pathParts.join(''));
  path.setAttribute('fill', '#0A0908');
  svg.appendChild(path);
  return svg;
}

function playKitchenChime(kind = 'new') {
  if (!soundAlertEnabled || typeof window === 'undefined') return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    const notes = kind === 'ready' ? [660, 880, 1046] : [587, 880];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.11;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.07, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.2);
    });
    setTimeout(() => ctx.close().catch(() => {}), 700);
  } catch {
    // Audio playback may be blocked until user gesture; ignore gracefully
  }
}

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw !== null ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    toast('Device storage is unavailable');
  }
}

function toast(msg) {
  const el = $('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2300);
}

function attachImageFallbacks() {
  document.querySelectorAll('img').forEach(img => {
    img.addEventListener('error', () => {
      if (img.parentElement) img.parentElement.classList.add('img-fallback');
      img.style.opacity = '0';
    }, { once: true });
  });
}

function loadBrowserImage(target) {
  return new Promise((resolve, reject) => {
    if (typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.decoding = 'async';
    if (target.sizes) img.sizes = target.sizes;
    if (target.srcset) img.srcset = target.srcset;

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {}).finally(() => resolve(img));
      } else {
        resolve(img);
      }
    };
    const fail = () => {
      if (settled) return;
      settled = true;
      reject(new Error(`Failed to preload ${target.url}`));
    };

    img.addEventListener('load', finish, { once: true });
    img.addEventListener('error', fail, { once: true });
    img.src = target.url;

    if (img.complete && img.naturalWidth > 0) {
      finish();
    }
  });
}

const imagePreloader = createImagePreloader(loadBrowserImage, { concurrency: 4 });

function collectDomImageTargets(section) {
  if (typeof document === 'undefined') return [];
  const selectors = [];
  if (section === 'menu' || section === 'all') {
    selectors.push('#homeCategoryGrid img', '#specialsGrid img');
  }
  if (section === 'gallery' || section === 'all') {
    selectors.push('.gallery-grid img');
  }
  const found = [];
  const seen = new Set();
  document.querySelectorAll(selectors.join(', ')).forEach(img => {
    const rawSrc = img.getAttribute('src');
    if (!rawSrc || seen.has(rawSrc)) return;
    seen.add(rawSrc);
    found.push({
      key: rawSrc,
      url: rawSrc,
      src: rawSrc,
      srcSm: rawSrc,
      srcset: img.getAttribute('srcset') || '',
      sizes: img.getAttribute('sizes') || ''
    });
  });
  return found;
}

function preloadSectionImages(section = 'all', { force = false } = {}) {
  const conn = typeof navigator !== 'undefined' ? navigator.connection : null;
  const saveData = Boolean(
    conn && (conn.saveData || conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g')
  );
  const isCompactViewport = typeof window !== 'undefined' && window.innerWidth <= 720;

  const catalogTargets = getPreloadTargets(section, { isCompactViewport, saveData, force });
  if (saveData && !force) return Promise.resolve({ requested: 0, loadedCount: 0, cachedTotal: imagePreloader.getStats().loaded });

  const domTargets = collectDomImageTargets(section);
  const merged = [];
  const seen = new Set();
  for (const target of [...catalogTargets, ...domTargets]) {
    if (!target || !target.key || seen.has(target.key)) continue;
    seen.add(target.key);
    merged.push(target);
  }
  return imagePreloader.preload(merged);
}

function setupImagePreloading() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  // Observe Menu Categories & Gallery sections so images warm well before entering the viewport
  if (typeof IntersectionObserver !== 'undefined') {
    const catGrid = $('homeCategoryGrid');
    const gallerySection = document.querySelector('section[aria-labelledby="gallery-heading"]') || document.querySelector('.gallery-grid');
    const observed = new Map();
    if (catGrid) observed.set(catGrid, 'menu');
    if (gallerySection) observed.set(gallerySection, 'gallery');

    if (observed.size > 0) {
      const observer = new IntersectionObserver(
        entries => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const section = observed.get(entry.target);
            if (section) {
              preloadSectionImages(section, { force: true });
              observer.unobserve(entry.target);
              observed.delete(entry.target);
            }
          }
          if (observed.size === 0) observer.disconnect();
        },
        { rootMargin: '400px 0px' }
      );
      observed.forEach((_section, el) => observer.observe(el));
    }
  }

  // Trigger Gallery preloading if user navigates via #gallery / #gallery-heading hash
  const checkGalleryHash = () => {
    const hash = (window.location.hash || '').toLowerCase();
    if (hash === '#gallery' || hash === '#gallery-heading') {
      preloadSectionImages('gallery', { force: true });
    }
  };
  checkGalleryHash();
  window.addEventListener('hashchange', checkGalleryHash);

  // Polite idle warm-up after hero load so Menu & Gallery images are cached ahead of browsing
  const scheduleIdleWarmup = () => {
    const runWarmup = () => {
      preloadSectionImages('all', { force: false });
    };
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(runWarmup, { timeout: 2500 });
    } else {
      setTimeout(runWarmup, 1200);
    }
  };

  if (document.readyState === 'complete') {
    scheduleIdleWarmup();
  } else {
    window.addEventListener('load', scheduleIdleWarmup, { once: true });
  }
}

function setActiveNav(viewId) {
  document.querySelectorAll('[data-nav]').forEach(btn => {
    const isCurrent = btn.dataset.nav === viewId;
    btn.classList.toggle('active', isCurrent);
    if (isCurrent) {
      btn.setAttribute('aria-current', 'page');
    } else {
      btn.removeAttribute('aria-current');
    }
  });
}

function renderMultilineText(el, text) {
  const lines = String(text || '').split('\n');
  const nodes = [];
  lines.forEach((line, idx) => {
    nodes.push(document.createTextNode(line));
    if (idx < lines.length - 1) nodes.push(document.createElement('br'));
  });
  el.replaceChildren(...nodes);
}

function getLangDict() {
  return I18N[document.documentElement.lang === 'hi' ? 'hi' : 'en'];
}

function updateMenuStats() {
  const el = $('menuStats');
  if (!el) return;
  const hi = document.documentElement.lang === 'hi';
  if (menuData.items.length) {
    el.textContent = hi
      ? `${menuData.categories.length} श्रेणियाँ · ${menuData.items.length} मेन्यू व्यंजन`
      : `${menuData.categories.length} categories · ${menuData.items.length} menu entries`;
  } else {
    el.textContent = getLangDict().messages.menuUnavailable;
  }
}

function go(viewId, category) {
  if (viewId === 'gallery') {
    preloadSectionImages('gallery', { force: true });
    document.querySelectorAll('.view').forEach(v => {
      v.classList.toggle('active', v.id === 'view-home');
    });
    setActiveNav('home');
    const galleryEl = $('gallery-heading') || document.querySelector('.gallery-grid');
    if (galleryEl && typeof galleryEl.scrollIntoView === 'function') {
      galleryEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    return;
  }

  const fromHome = $('view-home') && $('view-home').classList.contains('active');
  if (category) {
    selectedCategory = category;
    drawCategories();
    renderMenu();
  } else if (viewId === 'menu' && fromHome && selectedCategory !== 'All') {
    selectedCategory = 'All';
    drawCategories();
    renderMenu();
  }
  document.querySelectorAll('.view').forEach(v => {
    v.classList.toggle('active', v.id === 'view-' + viewId);
  });
  setActiveNav(viewId);
  if (orderingFullscreen && viewId !== 'cart' && viewId !== 'menu') {
    toggleOrderingFullscreen(false);
  }
  if (viewId === 'menu') {
    preloadSectionImages('menu', { force: true });
    preloadSectionImages('gallery', { force: false });
  } else if (viewId === 'home') {
    renderDailyOffersSection();
    hydrateHomepageFromMenu();
    preloadSectionImages('all', { force: false });
  } else if (viewId === 'cart') {
    renderOrderingModeBar();
    drawOrderingCategories();
    renderOrderingMenu();
    drawCart();
    renderLiveOrderTracker();
  } else if (viewId === 'kitchen') {
    renderKitchenView();
    renderTableQrs();
  } else if (viewId === 'owner') {
    renderOwnerDashboard();
  }
  if (typeof window !== 'undefined') {
    window.scrollTo(0, 0);
  }
}

function formatOfferValidityLabel(offer, isHi = false) {
  const exp = Number(offer?.expiresAt || 0);
  if (!Number.isFinite(exp) || exp <= 0) return '';
  try {
    const dt = new Date(exp).toLocaleString(isHi ? 'hi-IN' : 'en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
    return isHi ? `मान्य: ${dt} तक` : `Valid till ${dt}`;
  } catch {
    return '';
  }
}

function buildDailyOfferCardElement(offer, dish, { isPreview = false } = {}) {
  const isHi = document.documentElement.lang === 'hi';
  const card = document.createElement('article');
  card.className = 'daily-offer-card';

  const media = document.createElement('div');
  media.className = 'daily-offer-media';

  const visual = getDishVisual({
    ...(dish || {}),
    imageUrl: offer.imageUrl || dish?.imageUrl || '',
    name: offer.dishName || dish?.name || '',
    category: offer.category || dish?.category || ''
  });
  const img = document.createElement('img');
  img.src = visual.src;
  if (!visual.isCustom && visual.srcSm) {
    img.srcset = `${visual.srcSm} 480w, ${visual.src} 800w`;
    img.sizes = '(max-width:720px) 100vw, 33vw';
  }
  img.width = 800;
  img.height = 500;
  img.loading = 'lazy';
  img.decoding = 'async';
  img.alt = `${dish ? getDishDisplayName(dish, isHi ? 'hi' : 'en') : offer.dishName} — offer at VANSH CUISINE 360`;
  img.addEventListener('error', () => {
    media.classList.add('img-fallback');
    img.style.opacity = '0';
  }, { once: true });

  const discBadge = document.createElement('span');
  discBadge.className = 'daily-offer-discount-badge';
  discBadge.textContent = isHi ? `${offer.discountPercent}% छूट` : `${offer.discountPercent}% OFF`;

  const typeBadge = document.createElement('span');
  typeBadge.className = 'daily-offer-type-badge';
  typeBadge.textContent = isHi
    ? (DAILY_OFFER_TYPE_HI[offer.offerType] || offer.offerType)
    : offer.offerType;

  media.append(img, discBadge, typeBadge);

  const body = document.createElement('div');
  body.className = 'daily-offer-body';

  const catEl = document.createElement('span');
  catEl.className = 'daily-offer-cat';
  catEl.textContent = dish?.category || offer.category || 'Special Offer';

  const titleEl = document.createElement('h3');
  const displayName = dish
    ? getDishDisplayName(dish, isHi ? 'hi' : 'en')
    : (isHi && offer.dishNameHi ? offer.dishNameHi : offer.dishName);
  titleEl.textContent = displayName || 'Chef Special Dish';

  body.append(catEl, titleEl);

  const promoNoteText = isHi
    ? (offer.promoNoteHi || offer.promoNote || (dish ? getDishDescription(dish, 'hi') : ''))
    : (offer.promoNote || (dish ? getDishDescription(dish, 'en') : ''));
  if (promoNoteText) {
    const noteEl = document.createElement('p');
    noteEl.className = 'daily-offer-note';
    noteEl.textContent = promoNoteText;
    body.append(noteEl);
  }

  const metaEl = document.createElement('div');
  metaEl.className = 'daily-offer-meta';
  const validEl = document.createElement('span');
  validEl.textContent = formatOfferValidityLabel(offer, isHi);
  const stockEl = document.createElement('span');
  stockEl.className = 'daily-offer-stock';
  const rem = Number(offer.remainingQty ?? offer.maxQty ?? 1);
  stockEl.textContent = isHi ? `उपलब्ध · ${rem} शेष` : `Available · ${rem} left`;
  metaEl.append(validEl, stockEl);
  body.append(metaEl);

  const foot = document.createElement('div');
  foot.className = 'daily-offer-foot';

  const priceStack = document.createElement('div');
  priceStack.className = 'price-stack';
  const origEl = document.createElement('span');
  origEl.className = 'price-original';
  origEl.textContent = formatMoney(offer.originalPrice);
  const saleEl = document.createElement('strong');
  saleEl.className = 'price-offer';
  saleEl.textContent = formatMoney(offer.offerPrice);
  priceStack.append(origEl, saleEl);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'gold sm-btn';
  const dishId = offer.dishId || dish?.id || '';
  if (isPreview) {
    btn.textContent = isHi ? 'अभी ऑर्डर करें' : 'Order Now';
    btn.disabled = true;
  } else {
    const qty = dishId ? (cart[dishId] || 0) : 0;
    btn.dataset.addDish = dishId;
    btn.textContent = qty
      ? (isHi ? `जोड़ा (${qty}) · कार्ट देखें` : `Added (${qty}) +`)
      : (isHi ? 'अभी ऑर्डर करें →' : 'Order Now →');
    btn.addEventListener('click', () => {
      if (!dishId) return;
      addToCart(dishId);
      renderDailyOffersSection();
    });
  }

  foot.append(priceStack, btn);
  body.append(foot);
  card.append(media, body);
  return card;
}

function renderDailyOffersSection() {
  const section = $('dailyOffersSection');
  const grid = $('dailyOffersGrid');
  const chipsHost = $('dailyOffersTypeChips');
  if (!section || !grid) return;

  const isHi = document.documentElement.lang === 'hi';
  const nowMs = Date.now();
  const dishMap = new Map((menuData.items || []).map(item => [item.id, item]));

  const activeOffers = (Array.isArray(dailyOffersList) ? dailyOffersList : [])
    .filter(offer => isOfferActiveAt(offer, nowMs, dishMap.get(offer.dishId)))
    .sort((a, b) => Number(a.expiresAt || 0) - Number(b.expiresAt || 0));

  section.classList.toggle('hidden', activeOffers.length === 0);
  if (!activeOffers.length) {
    grid.replaceChildren();
    if (chipsHost) chipsHost.replaceChildren();
    return;
  }

  const availableTypes = Array.from(new Set(activeOffers.map(o => o.offerType).filter(Boolean)));
  if (selectedDailyOfferType !== 'All' && !availableTypes.includes(selectedDailyOfferType)) {
    selectedDailyOfferType = 'All';
  }

  if (chipsHost) {
    const chipKeys = ['All', ...availableTypes];
    const chipEls = chipKeys.map(t => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'tab';
      const active = selectedDailyOfferType === t;
      btn.className = 'catbtn' + (active ? ' active' : '');
      btn.setAttribute('aria-selected', String(active));
      btn.textContent = t === 'All'
        ? (isHi ? `सभी ऑफर्स (${activeOffers.length})` : `All (${activeOffers.length})`)
        : (isHi ? (DAILY_OFFER_TYPE_HI[t] || t) : t);
      btn.addEventListener('click', () => {
        selectedDailyOfferType = t;
        renderDailyOffersSection();
      });
      return btn;
    });
    chipsHost.replaceChildren(...chipEls);
  }

  const visibleOffers = selectedDailyOfferType === 'All'
    ? activeOffers
    : activeOffers.filter(o => o.offerType === selectedDailyOfferType);

  const cards = visibleOffers.map(offer => buildDailyOfferCardElement(offer, dishMap.get(offer.dishId)));
  grid.replaceChildren(...cards);
}

function buildFeaturedDishCard(dish, fallbackSpec = null) {
  const isHi = document.documentElement.lang === 'hi';
  const lang = isHi ? 'hi' : 'en';
  const card = document.createElement('article');
  card.className = 'special-card';
  card.dataset.dishId = dish.id;

  const visual = getDishVisual(dish);
  const media = document.createElement('div');
  media.className = 'special-media';
  const img = document.createElement('img');
  img.src = visual.isCustom || visual.isUnique ? visual.src : (fallbackSpec?.image || visual.src);
  if (!visual.isCustom) {
    const smSrc = visual.isUnique ? (visual.srcSm || visual.src) : (fallbackSpec?.imageSm || visual.srcSm);
    img.srcset = `${smSrc} 480w, ${img.src} 800w`;
    img.sizes = '(max-width:720px) 100vw, 25vw';
  }
  img.width = 800;
  img.height = 600;
  img.loading = 'lazy';
  img.decoding = 'async';
  img.alt = `${getDishDisplayName(dish, lang)} — pure vegetarian dish at VANSH CUISINE 360`;
  media.append(img);

  if (dish.hasDiscount && dish.discountPercent > 0) {
    const badge = document.createElement('span');
    badge.className = 'daily-offer-discount-badge';
    badge.textContent = isHi ? `${dish.discountPercent}% छूट` : `${dish.discountPercent}% OFF`;
    media.append(badge);
  }

  const body = document.createElement('div');
  body.className = 'special-body';

  const cat = document.createElement('span');
  cat.className = 'special-cat';
  cat.textContent = dish.category;

  const title = document.createElement('h3');
  title.textContent = getDishDisplayName(dish, lang);

  const foot = document.createElement('div');
  foot.className = 'special-foot';

  if (dish.priceType === 'MRP') {
    const price = document.createElement('strong');
    price.className = 'price-tag';
    price.textContent = 'MRP';
    foot.append(price);
  } else if (dish.hasDiscount && dish.regularPrice > dish.price) {
    const priceWrap = document.createElement('div');
    priceWrap.className = 'price-stack';
    const orig = document.createElement('span');
    orig.className = 'price-original';
    orig.textContent = formatMoney(dish.regularPrice);
    const sale = document.createElement('strong');
    sale.className = 'price-tag';
    sale.textContent = formatMoney(dish.price);
    priceWrap.append(orig, sale);
    foot.append(priceWrap);
  } else {
    const price = document.createElement('strong');
    price.className = 'price-tag';
    price.textContent = formatMoney(dish.price);
    foot.append(price);
  }

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'gold sm-btn';
  btn.dataset.addDish = dish.id;
  if (dish.inStock === false) {
    btn.disabled = true;
    btn.textContent = isHi ? 'स्टॉक समाप्त' : 'Out of Stock';
  } else {
    const qtyInCart = cart[dish.id] || 0;
    btn.textContent = qtyInCart ? `Added (${qtyInCart}) +` : 'Add +';
    btn.setAttribute('aria-label', `Add ${dish.name} to cart`);
    btn.addEventListener('click', () => addToCart(dish.id));
  }

  foot.append(btn);
  body.append(cat, title, foot);
  card.append(media, body);
  return card;
}

function renderFeaturedDishSections() {
  const activeItems = (menuData.items || []).filter(d => d && d.isActive !== false);
  const itemMap = new Map(activeItems.map(item => [item.id, item]));

  const populateGrid = (sectionId, gridId, picks) => {
    const sec = $(sectionId);
    const host = $(gridId);
    if (!host) return;
    const valid = picks.filter(Boolean).slice(0, 4);
    if (sec) sec.classList.toggle('hidden', valid.length === 0);
    if (!valid.length) {
      host.replaceChildren();
      return;
    }
    host.replaceChildren(...valid.map(d => buildFeaturedDishCard(d)));
  };

  // Popular Dishes (owner tagged 'Popular' or 'Bestseller' first, then signature dishes)
  const popularTagged = activeItems.filter(d =>
    d.isBestseller || (Array.isArray(d.specialTags) && (d.specialTags.includes('Popular') || d.specialTags.includes('Bestseller')))
  );
  const popularFallbackIds = ['dish-152', 'dish-149', 'dish-1', 'dish-82'];
  const popularList = [...popularTagged];
  for (const id of popularFallbackIds) {
    if (popularList.length >= 4) break;
    const candidate = itemMap.get(id);
    if (candidate && !popularList.some(x => x.id === candidate.id)) popularList.push(candidate);
  }
  populateGrid('popularDishesSection', 'popularDishesGrid', popularList);

  // New Arrivals (owner tagged 'New Arrival' or 'Featured' first, then bakery/cake & seasonal picks)
  const arrivalTagged = activeItems.filter(d =>
    d.isFeatured || (Array.isArray(d.specialTags) && (d.specialTags.includes('New Arrival') || d.specialTags.includes('Featured')))
  );
  const arrivalFallbackIds = ['dish-113', 'dish-116', 'dish-40', 'dish-99'];
  const arrivalList = [...arrivalTagged];
  for (const id of arrivalFallbackIds) {
    if (arrivalList.length >= 4) break;
    const candidate = itemMap.get(id);
    if (candidate && !arrivalList.some(x => x.id === candidate.id)) arrivalList.push(candidate);
  }
  populateGrid('newArrivalsSection', 'newArrivalsGrid', arrivalList);

  // Family Combos (owner tagged 'Family Combo' first, then Thali & Biryani feasts)
  const comboTagged = activeItems.filter(d =>
    Array.isArray(d.specialTags) && d.specialTags.includes('Family Combo')
  );
  const comboFallbackIds = ['dish-126', 'dish-127', 'dish-128', 'dish-174'];
  const comboList = [...comboTagged];
  for (const id of comboFallbackIds) {
    if (comboList.length >= 4) break;
    const candidate = itemMap.get(id);
    if (candidate && !comboList.some(x => x.id === candidate.id)) comboList.push(candidate);
  }
  populateGrid('familyCombosSection', 'familyCombosGrid', comboList);
}

function hydrateHomepageFromMenu() {
  renderDailyOffersSection();

  // 1. Update live category dish counts & starting prices on the 12 photographic cards
  const isHi = document.documentElement.lang === 'hi';
  document.querySelectorAll('[data-cat-count]').forEach(el => {
    const catName = el.dataset.catCount;
    const summary = getCategorySummary(menuData.items, catName);
    if (summary.count > 0) {
      const fromText = summary.minPrice !== null ? ` · ${isHi ? 'शुरू' : 'From'} ${formatMoney(summary.minPrice)}` : '';
      el.textContent = isHi
        ? `${summary.count} व्यंजन${fromText}`
        : `${summary.count} dishes${fromText}`;
    } else {
      el.textContent = isHi ? 'अस्थायी रूप से अनुपलब्ध' : 'Temporarily hidden';
    }
  });

  // 2. Hydrate Today's Special Recommendations strictly from live merged menuData
  const host = $('specialsGrid');
  if (!host || !menuData.items.length) return;

  const itemMap = new Map(menuData.items.filter(d => d.isActive !== false).map(item => [item.id, item]));
  const cards = [];

  for (const spec of FEATURED_SPECIALS) {
    const dish = itemMap.get(spec.id);
    if (!dish) continue;
    cards.push(buildFeaturedDishCard(dish, spec));
  }

  if (cards.length) {
    host.replaceChildren(...cards);
    attachImageFallbacks();
  }

  // 3. Hydrate Popular Dishes, New Arrivals, Family Combos
  renderFeaturedDishSections();

  // 4. Hydrate additional category quick-links strip for all remaining categories beyond the 12 photo cards
  const extraStrip = $('extraCategoriesStrip');
  if (extraStrip && menuData.items.length) {
    const extras = getExtraHomepageCategories(menuData.items);
    const extraBtns = extras.map(({ category, count }) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'catbtn';
      btn.textContent = `${category} (${count})`;
      btn.addEventListener('click', () => go('menu', category));
      return btn;
    });
    extraStrip.replaceChildren(...extraBtns);
  }
}

function drawCategories() {
  const host = $('categoryChips');
  if (!host) return;
  host.replaceChildren();
  ['All', ...menuData.categories].forEach(cat => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.role = 'tab';
    btn.setAttribute('aria-selected', String(selectedCategory === cat));
    btn.className = 'catbtn' + (selectedCategory === cat ? ' active' : '');
    btn.textContent = cat;
    btn.addEventListener('click', () => {
      selectedCategory = cat;
      drawCategories();
      renderMenu();
    });
    host.append(btn);
  });
}

function renderDishPriceElement(item) {
  if (item.priceType === 'MRP') {
    const price = document.createElement('span');
    price.className = 'price';
    price.textContent = 'MRP';
    return price;
  }
  if (item.hasDiscount && item.regularPrice > item.price) {
    const wrap = document.createElement('div');
    wrap.className = 'price-stack';
    const orig = document.createElement('span');
    orig.className = 'price-original';
    orig.textContent = formatMoney(item.regularPrice);
    const sale = document.createElement('span');
    sale.className = 'price';
    sale.textContent = formatMoney(item.price);
    const badge = document.createElement('span');
    badge.className = 'discount-chip-inline';
    badge.textContent = `${item.discountPercent}% OFF`;
    wrap.append(orig, sale, badge);
    return wrap;
  }
  const price = document.createElement('span');
  price.className = 'price';
  price.textContent = formatMoney(item.price);
  return price;
}

function renderMenu() {
  const host = $('menuGrid');
  if (!host) return;

  const isHi = document.documentElement.lang === 'hi';
  const lang = isHi ? 'hi' : 'en';
  const query = $('searchInput') ? $('searchInput').value : '';
  const sort = $('sortSelect') ? $('sortSelect').value : 'default';
  let list = filterAndSortMenu(menuData.items, { category: selectedCategory, query, sort, includeInactive: false });

  // Prevent sticky-category trap: when searching with a query yields 0 matches in a single
  // category but matches exist across the full menu, automatically widen the filter to 'All'.
  if (query.trim() && selectedCategory !== 'All' && list.length === 0) {
    const allMatches = filterAndSortMenu(menuData.items, { category: 'All', query, sort, includeInactive: false });
    if (allMatches.length > 0) {
      selectedCategory = 'All';
      drawCategories();
      list = allMatches;
    }
  }

  host.replaceChildren();
  if ($('emptyMenu')) {
    $('emptyMenu').classList.toggle('hidden', list.length !== 0);
  }

  const frag = document.createDocumentFragment();
  list.forEach(item => {
    const card = document.createElement('article');
    card.className = 'foodcard';

    const visual = getDishVisual(item);
    const media = document.createElement('div');
    media.className = 'foodcard-media';

    const img = document.createElement('img');
    img.src = visual.src;
    if (!visual.isCustom && visual.srcSm) {
      img.srcset = `${visual.srcSm} 480w, ${visual.src} 800w`;
      img.sizes = '(max-width:640px) 100vw, (max-width:1024px) 50vw, 33vw';
    }
    img.width = 800;
    img.height = 500;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.alt = `${getDishDisplayName(item, lang)} (${item.category}) — pure vegetarian specialty`;
    img.addEventListener('error', () => {
      media.classList.add('img-fallback');
      img.style.opacity = '0';
    }, { once: true });

    const vegMark = document.createElement('span');
    vegMark.className = 'veg-mark';
    vegMark.title = item.vegLabel || '100% Pure Vegetarian';
    vegMark.setAttribute('aria-hidden', 'true');
    media.append(img, vegMark);

    if (item.hasDiscount && item.discountPercent > 0) {
      const offerChip = document.createElement('span');
      offerChip.className = 'daily-offer-discount-badge';
      offerChip.textContent = isHi ? `${item.discountPercent}% छूट` : `${item.discountPercent}% OFF`;
      media.append(offerChip);
    }

    const body = document.createElement('div');
    body.className = 'foodcard-body';

    const cat = document.createElement('div');
    cat.className = 'category';
    cat.textContent = item.category;

    const h = document.createElement('h3');
    h.textContent = getDishDisplayName(item, lang);

    const desc = document.createElement('p');
    desc.className = 'foodcard-desc';
    desc.textContent = getDishDescription(item, lang);

    body.append(cat, h, desc);

    if (item.portionSize || item.prepMinutes) {
      const metaLine = document.createElement('div');
      metaLine.className = 'dish-meta-line';
      const parts = [];
      if (item.portionSize) parts.push(item.portionSize);
      if (item.prepMinutes && item.prepMinutes !== 15) parts.push(`${item.prepMinutes} mins`);
      if (Array.isArray(item.specialTags) && item.specialTags.length) parts.push(item.specialTags.slice(0, 2).join(' · '));
      if (parts.length) {
        metaLine.textContent = parts.join(' · ');
        body.append(metaLine);
      }
    }

    if (item.verify) {
      const flag = document.createElement('small');
      flag.className = 'tiny';
      flag.textContent = 'Owner verification recommended';
      body.append(flag);
    }

    const foot = document.createElement('div');
    foot.className = 'foodfoot';
    const priceEl = renderDishPriceElement(item);

    if (item.inStock === false) {
      const outBadge = document.createElement('span');
      outBadge.className = 'unavailable-badge';
      outBadge.textContent = isHi ? 'स्टॉक समाप्त' : 'Out of Stock';
      foot.append(priceEl, outBadge);
    } else {
      const qty = cart[item.id] || 0;
      if (qty > 0) {
        const stepper = document.createElement('div');
        stepper.className = 'inline-qty';

        const dec = document.createElement('button');
        dec.type = 'button';
        dec.textContent = '−';
        dec.setAttribute('aria-label', `Decrease ${item.name}`);
        dec.addEventListener('click', () => changeQty(item.id, -1));

        const num = document.createElement('span');
        num.textContent = String(qty);

        const inc = document.createElement('button');
        inc.type = 'button';
        inc.textContent = '+';
        inc.setAttribute('aria-label', `Increase ${item.name}`);
        inc.addEventListener('click', () => changeQty(item.id, 1));

        stepper.append(dec, num, inc);
        foot.append(priceEl, stepper);
      } else {
        const add = document.createElement('button');
        add.className = 'gold sm-btn';
        add.type = 'button';
        add.textContent = 'Add +';
        add.setAttribute('aria-label', `Add ${item.name} to cart`);
        add.addEventListener('click', () => addToCart(item.id));
        foot.append(priceEl, add);
      }
    }

    body.append(foot);
    card.append(media, body);
    frag.append(card);
  });

  host.append(frag);
}

function drawOrderingCategories() {
  const host = $('orderingCategoryChips');
  if (!host) return;
  host.replaceChildren();
  ['All', ...menuData.categories].forEach(cat => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.role = 'tab';
    btn.setAttribute('aria-selected', String(orderingCategory === cat));
    btn.className = 'catbtn' + (orderingCategory === cat ? ' active' : '');
    btn.textContent = cat;
    btn.addEventListener('click', () => {
      orderingCategory = cat;
      drawOrderingCategories();
      renderOrderingMenu();
    });
    host.append(btn);
  });
}

function renderOrderingMenu() {
  const host = $('orderingMenuGrid');
  if (!host) return;
  const isHi = document.documentElement.lang === 'hi';
  const lang = isHi ? 'hi' : 'en';
  const query = $('orderingSearchInput') ? $('orderingSearchInput').value : '';
  let list = filterAndSortMenu(menuData.items, { category: orderingCategory, query, sort: 'default', includeInactive: false });
  if (query.trim() && orderingCategory !== 'All' && list.length === 0) {
    const allMatches = filterAndSortMenu(menuData.items, { category: 'All', query, sort: 'default', includeInactive: false });
    if (allMatches.length > 0) {
      orderingCategory = 'All';
      drawOrderingCategories();
      list = allMatches;
    }
  }

  host.replaceChildren();
  if ($('orderingCatalogEmpty')) {
    $('orderingCatalogEmpty').classList.toggle('hidden', list.length !== 0);
  }
  if ($('orderingCatalogCount')) {
    $('orderingCatalogCount').textContent = isHi
      ? `${list.length} व्यंजन उपलब्ध`
      : `${list.length} ${list.length === 1 ? 'dish' : 'dishes'} shown`;
  }

  const frag = document.createDocumentFragment();
  list.forEach(item => {
    const card = document.createElement('article');
    card.className = 'ordering-dish-card';

    const visual = getDishVisual(item);
    const top = document.createElement('div');
    top.className = 'ordering-dish-top';

    const thumb = document.createElement('div');
    thumb.className = 'ordering-dish-thumb';
    const img = document.createElement('img');
    img.src = visual.srcSm || visual.src;
    img.width = 52;
    img.height = 52;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.alt = '';
    img.addEventListener('error', () => {
      thumb.classList.add('img-fallback');
      img.style.opacity = '0';
    }, { once: true });
    thumb.append(img);

    const topCopy = document.createElement('div');
    topCopy.className = 'ordering-dish-top-copy';

    const cat = document.createElement('span');
    cat.className = 'ordering-dish-cat';
    cat.textContent = item.category;

    const h = document.createElement('h3');
    h.textContent = getDishDisplayName(item, lang);
    topCopy.append(cat, h);
    top.append(thumb, topCopy);

    const desc = document.createElement('p');
    desc.className = 'ordering-dish-desc';
    desc.textContent = getDishDescription(item, lang);

    const foot = document.createElement('div');
    foot.className = 'ordering-dish-foot';
    const priceEl = renderDishPriceElement(item);

    if (item.inStock === false) {
      const outBadge = document.createElement('span');
      outBadge.className = 'unavailable-badge';
      outBadge.textContent = isHi ? 'स्टॉक समाप्त' : 'Out of Stock';
      foot.append(priceEl, outBadge);
    } else {
      const qty = cart[item.id] || 0;
      if (qty > 0) {
        const stepper = document.createElement('div');
        stepper.className = 'inline-qty';

        const dec = document.createElement('button');
        dec.type = 'button';
        dec.textContent = '−';
        dec.setAttribute('aria-label', `Decrease ${item.name}`);
        dec.addEventListener('click', () => changeQty(item.id, -1));

        const num = document.createElement('span');
        num.textContent = String(qty);

        const inc = document.createElement('button');
        inc.type = 'button';
        inc.textContent = '+';
        inc.setAttribute('aria-label', `Increase ${item.name}`);
        inc.addEventListener('click', () => changeQty(item.id, 1));

        stepper.append(dec, num, inc);
        foot.append(priceEl, stepper);
      } else {
        const add = document.createElement('button');
        add.className = 'gold sm-btn';
        add.type = 'button';
        add.textContent = 'Add +';
        add.setAttribute('aria-label', `Add ${item.name} to order`);
        add.addEventListener('click', () => addToCart(item.id));
        foot.append(priceEl, add);
      }
    }

    card.append(top, desc, foot);
    frag.append(card);
  });

  host.append(frag);
}

function updateFullscreenButtons() {
  const dict = getLangDict();
  const label = orderingFullscreen ? dict.fullscreenExit : dict.fullscreenEnter;
  [$('orderingFullscreenBtn'), $('menuFullscreenBtn')].forEach(btn => {
    if (!btn) return;
    btn.textContent = label;
    btn.setAttribute('aria-pressed', String(orderingFullscreen));
  });
}

function toggleOrderingFullscreen(forceState, { useNative = false } = {}) {
  const next = typeof forceState === 'boolean' ? forceState : !orderingFullscreen;
  orderingFullscreen = next;
  if (typeof document !== 'undefined' && document.body) {
    document.body.classList.toggle('ordering-fullscreen', next);
    if (useNative) {
      if (next && document.documentElement && typeof document.documentElement.requestFullscreen === 'function' && !document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else if (!next && document.fullscreenElement && typeof document.exitFullscreen === 'function') {
        document.exitFullscreen().catch(() => {});
      }
    }
  }
  updateFullscreenButtons();
}

function renderOrderingModeBar() {
  const modeOnlineBtn = $('modeOnlineBtn');
  const modeTableBtn = $('modeTableBtn');
  const onlineSub = $('onlineSubModeStrip');
  const tableStripWrap = $('tableQuickStripWrap');
  const tableStrip = $('orderingTableStrip');
  const badge = $('orderingActiveTableBadge');
  if (!modeOnlineBtn || !modeTableBtn) return;

  const orderTypeVal = $('orderType') ? $('orderType').value : 'Home Delivery';
  const tableVal = $('tableNumber') ? $('tableNumber').value : activeTableSession || '';
  const state = resolveOrderingPanelMode(orderTypeVal, tableVal);
  const isTable = state.mode === 'table';
  const isHi = document.documentElement.lang === 'hi';

  modeOnlineBtn.classList.toggle('active', !isTable);
  modeOnlineBtn.setAttribute('aria-selected', String(!isTable));
  modeTableBtn.classList.toggle('active', isTable);
  modeTableBtn.setAttribute('aria-selected', String(isTable));

  if (onlineSub) onlineSub.classList.toggle('hidden', isTable);
  if ($('onlineDeliveryBtn')) {
    const isDelivery = state.fulfillment === 'delivery';
    $('onlineDeliveryBtn').classList.toggle('active', isDelivery);
    $('onlineDeliveryBtn').setAttribute('aria-pressed', String(isDelivery));
  }
  if ($('onlineTakeawayBtn')) {
    const isTakeaway = state.fulfillment === 'takeaway';
    $('onlineTakeawayBtn').classList.toggle('active', isTakeaway);
    $('onlineTakeawayBtn').setAttribute('aria-pressed', String(isTakeaway));
  }

  if (tableStripWrap) tableStripWrap.classList.toggle('hidden', !isTable);
  if (badge) {
    badge.textContent = state.tableNumber
      ? (isHi ? `चयनित: टेबल ${state.tableNumber}` : `Selected: Table ${state.tableNumber}`)
      : (isHi ? 'कृपया टेबल 1–12 चुनें' : 'Select Table 1–12 below');
  }

  if (tableStrip && isTable) {
    tableStrip.replaceChildren();
    const tableMap = computeTableStatusMap(activeOrders, completedBills);
    for (let n = 1; n <= TABLE_COUNT; n++) {
      const info = tableMap[n];
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.dataset.quickTable = String(n);
      const isSelected = state.tableNumber === n;
      pill.className = 'ordering-table-pill' + (info.occupied ? ' occupied' : '') + (isSelected ? ' selected' : '');
      pill.setAttribute('aria-pressed', String(isSelected));
      pill.setAttribute('aria-label', `Table ${n}, ${getLocalizedTableStateLabel(info.state)}`);

      const title = document.createElement('strong');
      title.textContent = isHi ? `T${n}` : `Table ${n}`;

      const sub = document.createElement('span');
      sub.textContent = info.occupied
        ? getLocalizedStatusLabel(info.order ? info.order.status : 'completed')
        : (isHi ? 'खाली' : 'Free');

      pill.append(title, sub);
      pill.addEventListener('click', () => {
        setActiveTableSession(n);
        renderOrderingModeBar();
        toast(isHi ? `टेबल ${n} चुनी गई` : `Table ${n} selected for ordering`);
      });
      tableStrip.append(pill);
    }
  }
}

function addToCart(id) {
  const dish = (menuData.items || []).find(item => item.id === id);
  const isHi = document.documentElement.lang === 'hi';
  if (dish && (dish.isActive === false || dish.inStock === false)) {
    toast(isHi ? 'यह व्यंजन अभी उपलब्ध नहीं है' : 'This dish is currently unavailable / out of stock');
    return;
  }
  cart[id] = (cart[id] || 0) + 1;
  saveJSON('vc360_cart', cart);
  drawCart();
  renderMenu();
  renderOrderingMenu();
  updateSpecialButtons();
  toast(isHi ? 'कार्ट में जोड़ा गया' : 'Added to cart');
}

function changeQty(id, delta) {
  cart[id] = (cart[id] || 0) + delta;
  if (cart[id] <= 0) delete cart[id];
  saveJSON('vc360_cart', cart);
  drawCart();
  renderMenu();
  renderOrderingMenu();
  updateSpecialButtons();
}

function updateSpecialButtons() {
  document.querySelectorAll('[data-add-dish]').forEach(btn => {
    const id = btn.dataset.addDish;
    const qty = cart[id] || 0;
    btn.textContent = qty ? `Added (${qty}) +` : 'Add +';
  });
}

function cleanCart() {
  const { cart: cleaned, changed } = cleanCartEntries(cart, menuData.items);
  cart = cleaned;
  if (changed) saveJSON('vc360_cart', cart);
}

function drawCart() {
  const host = $('cartItems');
  if (!host) return;
  host.replaceChildren();

  const totals = computeCartTotals(cart, menuData.items);
  const lang = document.documentElement.lang === 'hi' ? 'hi' : 'en';

  if (!totals.units) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent =
      lang === 'hi'
        ? 'आपका कार्ट खाली है। व्यंजन जोड़ने के लिए मेन्यू देखें।'
        : 'Your cart is empty. Browse the menu to add dishes.';
    host.append(empty);
  } else {
    totals.lines.forEach(({ item, qty }) => {
      const row = document.createElement('div');
      row.className = 'cartline';

      const mainWrap = document.createElement('div');
      mainWrap.className = 'cartline-main';

      const visual = getDishVisual(item);
      const thumb = document.createElement('img');
      thumb.className = 'cartline-thumb';
      thumb.src = visual.srcSm || visual.src;
      thumb.width = 44;
      thumb.height = 44;
      thumb.loading = 'lazy';
      thumb.decoding = 'async';
      thumb.alt = '';

      const info = document.createElement('div');
      info.className = 'cartline-info';

      const name = document.createElement('strong');
      name.textContent = getDishDisplayName(item, lang);

      const sub = document.createElement('small');
      if (item.priceType === 'MRP') {
        sub.textContent = `MRP × ${qty}`;
      } else if (item.hasDiscount && item.regularPrice > item.price) {
        sub.textContent = `${formatMoney(item.price)} (${item.discountPercent}% OFF, was ${formatMoney(item.regularPrice)}) × ${qty}`;
      } else {
        sub.textContent = `${formatMoney(item.price)} × ${qty}`;
      }

      info.append(name, sub);
      mainWrap.append(thumb, info);

      const ctr = document.createElement('div');
      ctr.className = 'qty';

      const dec = document.createElement('button');
      dec.type = 'button';
      dec.textContent = '−';
      dec.setAttribute('aria-label', `Decrease ${item.name}`);
      dec.addEventListener('click', () => changeQty(item.id, -1));

      const inc = document.createElement('button');
      inc.type = 'button';
      inc.textContent = '+';
      inc.setAttribute('aria-label', `Increase ${item.name}`);
      inc.addEventListener('click', () => changeQty(item.id, 1));

      ctr.append(dec, inc);
      row.append(mainWrap, ctr);
      host.append(row);
    });
  }

  const taxPercent = Number(restaurantSettings.taxPercent || 0);
  const breakdown = computeBillBreakdown({ subtotalOverride: totals.fixedTotal, discount: 0, taxPercent });

  if ($('cartCount')) $('cartCount').textContent = String(totals.units);
  if ($('mobileCount')) $('mobileCount').textContent = String(totals.units);
  if ($('cartUnits')) $('cartUnits').textContent = `(${totals.units} units)`;
  if ($('subtotal')) $('subtotal').textContent = formatMoney(breakdown.subtotal);
  if ($('cartTaxRow')) {
    $('cartTaxRow').classList.toggle('hidden', !(breakdown.taxPercent > 0 && breakdown.taxAmount > 0));
    if ($('cartTaxLabel')) $('cartTaxLabel').textContent = `Tax (${breakdown.taxPercent}%)`;
    if ($('cartTaxAmt')) $('cartTaxAmt').textContent = formatMoney(breakdown.taxAmount);
  }
  if ($('estimatedTotal')) {
    $('estimatedTotal').textContent =
      formatMoney(breakdown.grandTotal) + (totals.mrpUnits ? ' + MRP to be confirmed' : '');
  }
  if ($('mrpCount')) {
    $('mrpCount').textContent = totals.mrpUnits
      ? `${totals.mrpUnits} unit(s) — actual MRP pending`
      : 'None';
  }

  // Update Pre-Submission Order Summary Box inside checkoutForm
  const summaryBox = $('checkoutOrderSummary');
  const summaryText = $('checkoutSummaryText');
  if (summaryBox && summaryText) {
    summaryBox.classList.toggle('hidden', totals.units === 0);
    if (totals.units > 0) {
      const modeVal = $('orderType') ? $('orderType').value : 'Home Delivery';
      const tblVal = $('tableNumber') ? $('tableNumber').value : '';
      const modeLabel = modeVal === 'Dine-in / Table Service' && tblVal ? `Table ${tblVal} (Dine-in)` : modeVal;
      const hi = document.documentElement.lang === 'hi';
      summaryText.textContent = hi
        ? `${totals.units} व्यंजन · ${modeLabel} · अनुमानित योग ${formatMoney(breakdown.grandTotal)}${totals.mrpUnits ? ` (+${totals.mrpUnits} MRP)` : ''}`
        : `${totals.units} ${totals.units === 1 ? 'item' : 'items'} · ${modeLabel} · Estimated total ${formatMoney(breakdown.grandTotal)}${totals.mrpUnits ? ` (+${totals.mrpUnits} MRP)` : ''}`;
    }
  }

  // Update floating Quick Cart Bar on Menu view
  const bar = $('menuCartBar');
  if (bar) {
    bar.classList.toggle('hidden', totals.units === 0);
    if ($('menuCartBarCount')) {
      const hi = document.documentElement.lang === 'hi';
      $('menuCartBarCount').textContent = hi
        ? `${totals.units} व्यंजन`
        : `${totals.units} ${totals.units === 1 ? 'item' : 'items'}`;
    }
    if ($('menuCartBarTotal')) {
      $('menuCartBarTotal').textContent =
        formatMoney(breakdown.grandTotal) + (totals.mrpUnits ? ' + MRP' : '');
    }
  }

  renderSmartPairings();
  updateWhatsAppOrderLinks();
}

function buildCurrentCartWhatsAppUrl() {
  const modeVal = $('orderType') ? $('orderType').value : 'Home Delivery';
  const tblVal = $('tableNumber') ? $('tableNumber').value : activeTableSession ? String(activeTableSession) : '';
  const sameAsPhone = $('custWhatsappSame') ? $('custWhatsappSame').checked : true;
  const custPhoneVal = $('custPhone') ? $('custPhone').value.trim() : '';
  const customWaVal = $('custWhatsappPhone') ? $('custWhatsappPhone').value.trim() : '';
  const waPhoneVal = sameAsPhone ? custPhoneVal : customWaVal || custPhoneVal;

  if (!Object.keys(cart).length) {
    return buildWhatsAppUrl('Namaste VANSH CUISINE 360, I would like to place an order.');
  }
  const msg = buildOrderMessage({
    cartObj: cart,
    items: menuData.items,
    customer: {
      name: $('custName') ? $('custName').value : 'Guest',
      phone: custPhoneVal,
      whatsappPhone: waPhoneVal,
      whatsappOptIn: $('custWhatsappOptIn') ? $('custWhatsappOptIn').checked : true,
      orderType: modeVal,
      tableNumber: tblVal,
      address: $('custAddress') ? $('custAddress').value : '',
      landmark: $('landmark') ? $('landmark').value : '',
      instructions: $('instructions') ? $('instructions').value : ''
    }
  });
  return buildWhatsAppUrl(msg);
}

function updateWhatsAppOrderLinks() {
  const url = buildCurrentCartWhatsAppUrl();
  ['menuWaOrderBtn', 'menuBarWaBtn', 'cartWaOrderBtn'].forEach(id => {
    const el = $(id);
    if (el) el.href = url;
  });
}

function renderSmartPairings() {
  const box = $('smartPairingsBox');
  const list = $('smartPairingsList');
  if (!box || !list) return;
  const picks = getSmartPairings(cart, menuData.items, 3);
  if (!picks.length) {
    box.classList.add('hidden');
    list.replaceChildren();
    return;
  }
  box.classList.remove('hidden');
  list.replaceChildren();
  picks.forEach(item => {
    const row = document.createElement('div');
    row.className = 'pairing-row';

    const info = document.createElement('div');
    info.className = 'pairing-info';
    const name = document.createElement('strong');
    name.textContent = item.name;
    const sub = document.createElement('small');
    sub.textContent = `${item.category} · ${formatMoney(item.price)}`;
    info.append(name, sub);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'outline sm-btn';
    btn.textContent = 'Add +';
    btn.setAttribute('aria-label', `Add recommended ${item.name} to cart`);
    btn.addEventListener('click', () => addToCart(item.id));

    row.append(info, btn);
    list.append(row);
  });
}

function toggleAddress() {
  const orderType = $('orderType');
  const addressFields = $('addressFields');
  const custAddress = $('custAddress');
  const tableFields = $('tableFields');
  const tableNumber = $('tableNumber');
  const custPhone = $('custPhone');
  if (!orderType || !addressFields || !custAddress) return;
  const delivery = orderType.value === 'Home Delivery';
  const dineIn = orderType.value === 'Dine-in / Table Service';
  addressFields.classList.toggle('hidden', !delivery);
  custAddress.required = delivery;
  if (tableFields) tableFields.classList.toggle('hidden', !dineIn);
  if (tableNumber) tableNumber.required = dineIn;
  if (custPhone) custPhone.required = !dineIn;
}

function saveDraft() {
  const ids = ['custName', 'custPhone', 'custWhatsappPhone', 'orderType', 'tableNumber', 'custAddress', 'landmark', 'instructions'];
  const draft = {};
  ids.forEach(id => {
    const el = $(id);
    if (el) draft[id] = el.value;
  });
  if ($('custWhatsappSame')) draft.custWhatsappSame = $('custWhatsappSame').checked;
  if ($('custWhatsappOptIn')) draft.custWhatsappOptIn = $('custWhatsappOptIn').checked;
  saveJSON('vc360_customer_draft', draft);
}

function syncWhatsappPhoneToggle() {
  const sameEl = $('custWhatsappSame');
  const wrap = $('custWhatsappPhoneWrap');
  const waInput = $('custWhatsappPhone');
  if (!sameEl || !wrap || !waInput) return;
  const same = Boolean(sameEl.checked);
  wrap.classList.toggle('hidden', same);
  waInput.required = !same;
  if (same) waInput.setCustomValidity('');
}

function restoreDraft() {
  const draft = loadJSON('vc360_customer_draft', {});
  Object.entries(draft).forEach(([id, val]) => {
    const el = $(id);
    if (!el) return;
    if (typeof val === 'string') {
      el.value = val;
    } else if (typeof val === 'boolean' && el.type === 'checkbox') {
      el.checked = val;
    }
  });
  syncWhatsappPhoneToggle();
  toggleAddress();

  const savedTheme = loadJSON('vc360_theme', 'royal-gold');
  const theme = ALLOWED_THEMES.includes(savedTheme) ? savedTheme : 'royal-gold';
  if ($('themeSelect')) $('themeSelect').value = theme;
  document.documentElement.dataset.theme = theme;
  syncThemeColorMeta(theme);

  const savedLang = loadJSON('vc360_lang', 'en');
  document.documentElement.lang = savedLang === 'hi' ? 'hi' : 'en';
}

function syncThemeColorMeta(theme) {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  meta.setAttribute('content', theme === 'ivory-palace' ? '#F8F4EC' : '#0A0908');
}

function renderStatusWithWhatsApp(statusEl, text, waUrl, linkLabel) {
  if (!statusEl) return;
  statusEl.replaceChildren();

  const p = document.createElement('p');
  p.style.margin = '0';
  p.textContent = text;

  const link = document.createElement('a');
  link.className = 'green sm-btn wa-direct';
  link.href = waUrl;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = linkLabel;

  statusEl.append(p, link);
  statusEl.classList.remove('hidden');
}

function loadOpsState() {
  const rawActive = loadJSON(OPS_STORAGE_KEYS.activeOrders, []);
  const rawBills = loadJSON(OPS_STORAGE_KEYS.completedBills, []);
  const rawParties = loadJSON(OPS_STORAGE_KEYS.partyEnquiries, []);
  const rawInvoices = loadJSON(OPS_STORAGE_KEYS.invoices, []);
  const rawLogs = loadJSON(OPS_STORAGE_KEYS.whatsappLogs, []);
  activeOrders = (Array.isArray(rawActive) ? rawActive : []).map(o => ({
    ...o,
    status: normalizeOrderStatus(o.status),
    paymentStatus: normalizePaymentStatus(o.paymentStatus),
    paymentMethod: derivePaymentMethod(o.paymentStatus, o.paymentMethod)
  }));
  completedBills = (Array.isArray(rawBills) ? rawBills : []).map(b => ({
    ...b,
    billNumber: b.billNumber || `BILL-${b.id}`,
    orderId: b.orderId || b.id,
    paymentStatus: normalizePaymentStatus(b.paymentStatus),
    paymentMethod: derivePaymentMethod(b.paymentStatus, b.paymentMethod)
  }));
  partyEnquiries = Array.isArray(rawParties) ? rawParties : [];
  invoicesList = Array.isArray(rawInvoices) ? rawInvoices : [];
  whatsappLogs = Array.isArray(rawLogs) ? rawLogs : [];
  const savedTracked = loadJSON(OPS_STORAGE_KEYS.trackedOrderId, '');
  trackedOrderId = typeof savedTracked === 'string' ? savedTracked : '';
  const savedSettings = loadJSON(OPS_STORAGE_KEYS.settings, null);
  if (savedSettings && typeof savedSettings === 'object') {
    restaurantSettings = {
      taxPercent: Math.min(28, Math.max(0, Number(savedSettings.taxPercent || 0))),
      autoFlowDefault: Boolean(savedSettings.autoFlowDefault),
      soundDefault: savedSettings.soundDefault !== false,
      promoActive: Boolean(savedSettings.promoActive),
      promoHeadline: String(savedSettings.promoHeadline || '').trim().slice(0, 140),
      gstNumber: String(savedSettings.gstNumber || '').trim().toUpperCase().slice(0, 20),
      restaurantLegalName: String(savedSettings.restaurantLegalName || 'VANSH CUISINE 360').trim().slice(0, 100),
      whatsappAutoInvoice: savedSettings.whatsappAutoInvoice !== false
    };
  }
  const savedAuto = loadJSON(OPS_STORAGE_KEYS.autoFlow, restaurantSettings.autoFlowDefault);
  autoFlowEnabled = Boolean(savedAuto);
  const savedSound = loadJSON(OPS_STORAGE_KEYS.soundAlert, restaurantSettings.soundDefault);
  soundAlertEnabled = savedSound !== false;
  lastSeenOrderIds = new Set(activeOrders.map(o => o.id));
  syncPromoBanner();
}

function syncPromoBanner() {
  const banner = $('livePromoBanner');
  const txt = $('livePromoText');
  if (!banner || !txt) return;
  const headline = String(restaurantSettings.promoHeadline || '').trim();
  const active = Boolean(restaurantSettings.promoActive && headline);
  banner.classList.toggle('hidden', !active);
  if (active) txt.textContent = headline;
}

function persistOpsState(broadcast = true) {
  saveJSON(OPS_STORAGE_KEYS.activeOrders, activeOrders);
  saveJSON(OPS_STORAGE_KEYS.completedBills, completedBills);
  saveJSON(OPS_STORAGE_KEYS.partyEnquiries, partyEnquiries);
  saveJSON(OPS_STORAGE_KEYS.invoices, invoicesList);
  saveJSON(OPS_STORAGE_KEYS.whatsappLogs, whatsappLogs);
  saveJSON(OPS_STORAGE_KEYS.trackedOrderId, trackedOrderId);
  saveJSON(OPS_STORAGE_KEYS.settings, restaurantSettings);
  if (broadcast && opsChannel) {
    try {
      opsChannel.postMessage({ type: 'ops-sync', ts: Date.now() });
    } catch {
      // Ignore closed channel
    }
  }
}

function nextOrderSeq() {
  const current = Number(loadJSON(OPS_STORAGE_KEYS.orderSeq, 1000));
  const next = Number.isInteger(current) && current >= 1000 ? current + 1 : 1001;
  saveJSON(OPS_STORAGE_KEYS.orderSeq, next);
  return next;
}

function setActiveTableSession(tableNo, { navigateToMenu = false, navigateToOrder = false } = {}) {
  const num = Number(tableNo);
  if (Number.isInteger(num) && num >= 1 && num <= TABLE_COUNT) {
    activeTableSession = num;
    saveJSON(OPS_STORAGE_KEYS.activeTable, num);
    if ($('orderType')) $('orderType').value = 'Dine-in / Table Service';
    if ($('tableNumber')) $('tableNumber').value = String(num);
    toggleAddress();
    saveDraft();
    drawCart();
  } else {
    activeTableSession = null;
    try {
      localStorage.removeItem(OPS_STORAGE_KEYS.activeTable);
    } catch {
      // Ignore storage error
    }
  }
  renderActiveTableBar();
  renderOrderingModeBar();
  if (navigateToOrder) {
    go('cart');
  } else if (navigateToMenu) {
    go('menu');
  }
}

function renderActiveTableBar() {
  const bar = $('activeTableBar');
  const txt = $('activeTableText');
  if (!bar || !txt) return;
  if (!activeTableSession) {
    bar.classList.add('hidden');
    return;
  }
  const hi = document.documentElement.lang === 'hi';
  txt.textContent = hi
    ? `डाइन-इन ऑटो-ऑर्डरिंग सक्रिय · टेबल ${activeTableSession}`
    : `Dine-in Auto-Ordering Active · Table ${activeTableSession}`;
  bar.classList.remove('hidden');
}

function getTrackedOrder() {
  if (trackedOrderId) {
    const cloudCustMatch = customerOrders.find(o => o.id === trackedOrderId);
    if (cloudCustMatch) return cloudCustMatch;
    const activeMatch = activeOrders.find(o => o.id === trackedOrderId);
    if (activeMatch) return activeMatch;
    const billMatch = completedBills.find(b => b.id === trackedOrderId || b.billNumber === trackedOrderId);
    if (billMatch) return billMatch;
  }
  return customerOrders[0] || activeOrders[0] || null;
}

function formatElapsedTime(createdAt, now = Date.now()) {
  const diffSec = Math.max(0, Math.floor((now - Number(createdAt || now)) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

function getLocalizedStatusLabel(status) {
  const dict = getLangDict();
  const s = normalizeOrderStatus(status);
  if (s === 'confirmed') return dict.stageConfirmed;
  if (s === 'preparing') return dict.stagePreparing;
  if (s === 'ready') return dict.stageReady;
  if (s === 'served') return dict.stageServed;
  if (s === 'completed') return dict.stageCompleted;
  return dict.stageReceived;
}

function findInvoiceForOrder(orderId) {
  if (!orderId) return null;
  const key = String(orderId).trim();
  const fromCustomer = customerInvoices.find(i => i.orderId === key || i.id === key || i.id === `INV-${key}`);
  if (fromCustomer) return fromCustomer;
  return invoicesList.find(i => i.orderId === key || i.id === key || i.id === `INV-${key}`) || null;
}

function getLocalizedTableStateLabel(state) {
  const hi = document.documentElement.lang === 'hi';
  switch (state) {
    case 'occupied':
      return hi ? 'व्यस्त' : 'Occupied';
    case 'received':
      return hi ? 'ऑर्डर प्राप्त' : 'Order Received';
    case 'preparing':
      return hi ? 'बन रहा है' : 'Preparing';
    case 'ready':
      return hi ? 'तैयार है' : 'Ready';
    case 'bill_pending':
      return hi ? 'बिल शेष' : 'Bill Pending';
    case 'completed':
      return hi ? 'पूर्ण · खाली करें' : 'Completed';
    default:
      return hi ? 'उपलब्ध · ऑर्डर करें' : 'Available · Tap to order';
  }
}

function getLocalizedPartyStatusLabel(status) {
  const hi = document.documentElement.lang === 'hi';
  switch (status) {
    case 'contacted':
      return hi ? 'संपर्क किया' : 'Contacted';
    case 'confirmed':
      return hi ? 'पुष्ट' : 'Confirmed';
    case 'completed':
      return hi ? 'पूर्ण' : 'Completed';
    case 'cancelled':
      return hi ? 'रद्द' : 'Cancelled';
    default:
      return hi ? 'नई पूछताछ' : 'New Enquiry';
  }
}

function renderLiveOrderBar() {
  const bar = $('liveOrderBar');
  const txt = $('liveOrderBarText');
  const tracked = getTrackedOrder();
  if (!bar || !txt) return;
  if (!tracked || normalizeOrderStatus(tracked.status) === 'completed') {
    bar.classList.add('hidden');
    return;
  }
  const statusLabel = getLocalizedStatusLabel(tracked.status);
  txt.textContent = `${tracked.id} · ${tracked.tableLabel} · ${statusLabel} (${formatElapsedTime(tracked.createdAt)})`;
  bar.classList.remove('hidden');
}

function renderLiveOrderTracker() {
  const section = $('liveOrderTracker');
  if (!section) return;
  const order = getTrackedOrder();
  if (!order) {
    section.classList.add('hidden');
    return;
  }
  section.classList.remove('hidden');
  const status = normalizeOrderStatus(order.status);
  const titleEl = $('trackerTitle');
  const metaEl = $('trackerMeta');
  const etaEl = $('trackerEtaValue');
  const noteEl = $('trackerConfirmationNote');
  const itemsEl = $('trackerItemsList');
  const waLink = $('trackerWaLink');
  const pdfBtn = $('trackerDownloadPdfBtn');

  if (titleEl) titleEl.textContent = `${order.id} · ${order.tableLabel}`;
  if (metaEl) {
    metaEl.textContent = `${order.guest} · ${getLocalizedStatusLabel(status)} · ${formatElapsedTime(order.createdAt)}`;
  }
  if (noteEl) {
    noteEl.classList.toggle('hidden', status !== 'received');
  }
  if (etaEl) {
    if (status === 'ready' || status === 'served' || status === 'completed') {
      etaEl.textContent = getLocalizedStatusLabel(status);
    } else {
      const elapsedMin = Math.floor((Date.now() - order.createdAt) / 60000);
      const remaining = Math.max(2, Number(order.estimatedMinutes || 15) - elapsedMin);
      etaEl.textContent = `${remaining} min`;
    }
  }

  const stageOrder = ['received', 'confirmed', 'preparing', 'ready', 'served', 'completed'];
  const currentIdx = Math.max(0, stageOrder.indexOf(status));
  document.querySelectorAll('#trackerSteps li').forEach(li => {
    const idx = stageOrder.indexOf(li.dataset.stage);
    li.classList.toggle('done', idx < currentIdx || (status === 'completed' && idx <= currentIdx));
    li.classList.toggle('current', idx === currentIdx && status !== 'completed');
  });

  // Post-bill 4-step Digital PDF & WhatsApp delivery pipeline
  const invStrip = $('trackerInvoiceStage');
  const invBadge = $('trackerInvoiceStatusBadge');
  const invNote = $('trackerInvoiceNote');
  const matchingBill = completedBills.find(b => b.id === order.id || b.orderId === order.id) || (status === 'completed' ? order : null);
  const matchingInv = findInvoiceForOrder(order.id);
  const showInvoiceStrip = Boolean(matchingBill || matchingInv || status === 'completed');

  if (invStrip) {
    invStrip.classList.toggle('hidden', !showInvoiceStrip);
    if (showInvoiceStrip) {
      const waSt = String((matchingInv && (matchingInv.whatsappStatus || matchingInv.deliveryStatus)) || order.whatsappStatus || 'generated').toLowerCase();
      const invStageOrder = ['bill_finalized', 'invoice_generated', 'whatsapp_sent', 'delivery_confirmed'];
      let invIdx = 1; // Bill Finalized + Invoice Generated ready
      if (['sent', 'manual_sent'].includes(waSt)) invIdx = 2;
      if (['delivered', 'read'].includes(waSt)) invIdx = 3;

      document.querySelectorAll('#trackerInvoiceSteps li').forEach(li => {
        const idx = invStageOrder.indexOf(li.dataset.invStage);
        li.classList.toggle('done', idx < invIdx || (invIdx === 3 && idx <= 3));
        li.classList.toggle('current', idx === invIdx && invIdx < 3);
      });

      const badgeMap = {
        delivered: 'Delivered on WhatsApp',
        read: 'Read on WhatsApp',
        sent: 'Sent via WhatsApp API',
        manual_sent: 'Shared via WhatsApp',
        fallback_manual: 'PDF Ready (Manual WA Share)',
        failed: 'WhatsApp Retry Needed',
        opted_out: 'PDF Ready (WhatsApp Opt-Out)',
        generated: 'PDF Invoice Ready'
      };
      if (invBadge) invBadge.textContent = badgeMap[waSt] || 'PDF Invoice Ready';
      if (invNote) {
        const invNo = (matchingInv && matchingInv.invoiceNumber) || `INV-${order.id}`;
        const recipient = (matchingInv && (matchingInv.whatsappPhone || matchingInv.recipientE164)) || order.whatsappPhone || order.phone || '';
        if (waSt === 'fallback_manual') {
          invNote.textContent = `${invNo} is ready to download as PDF. Automated WhatsApp Cloud API requires Meta Business credentials on the server; staff can also share via WhatsApp directly.`;
        } else if (waSt === 'delivered' || waSt === 'read') {
          invNote.textContent = `${invNo} delivered to ${recipient} via WhatsApp Business Cloud API.`;
        } else if (waSt === 'sent') {
          invNote.textContent = `${invNo} dispatched to ${recipient}; awaiting WhatsApp delivery receipt.`;
        } else if (waSt === 'failed') {
          invNote.textContent = `${invNo} generated. Automatic WhatsApp send reported: ${matchingInv?.whatsappError || 'network/API error'}. You can still download PDF directly.`;
        } else {
          invNote.textContent = `${invNo} generated for ${order.guest}${recipient ? ` (${recipient})` : ''}.`;
        }
      }
    }
  }

  if (pdfBtn) {
    pdfBtn.classList.toggle('hidden', !showInvoiceStrip);
  }

  if (itemsEl) {
    itemsEl.replaceChildren();
    const dishById = new Map((menuData.items || []).map(d => [d.id, d]));
    (order.items || []).forEach(it => {
      const row = document.createElement('div');
      row.className = 'tracker-item-row';
      const dish = dishById.get(it.id) || (menuData.items || []).find(d => d.name === it.name) || { id: it.id, name: it.name };
      const vis = getDishVisual(dish);
      const wrap = document.createElement('span');
      wrap.className = 'item-mini-wrap';
      const img = document.createElement('img');
      img.className = 'item-mini-thumb';
      img.src = vis.srcSm || vis.src;
      img.width = 28;
      img.height = 28;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.alt = '';
      const left = document.createElement('span');
      left.textContent = `${it.qty} × ${it.name}`;
      wrap.append(img, left);
      const right = document.createElement('strong');
      right.className = 'num';
      right.textContent = it.lineTotal === null ? 'MRP' : formatMoney(it.lineTotal);
      row.append(wrap, right);
      itemsEl.append(row);
    });
  }

  if (waLink) {
    waLink.href = buildWhatsAppUrl(order.whatsappText || buildBillText(order));
  }
}

function updateKitchenBadges() {
  const count = activeOrders.length;
  if ($('kitchenCount')) $('kitchenCount').textContent = String(count);
  const mobBadge = $('mobileKitchenCount');
  if (mobBadge) {
    mobBadge.textContent = String(count);
    mobBadge.classList.toggle('hidden', count === 0);
  }
}

function buildTicketCardElement(o, { showCustomerContact = false } = {}) {
  const isHi = document.documentElement.lang === 'hi';
  const status = normalizeOrderStatus(o.status);
  const card = document.createElement('article');
  card.className = `kds-card status-${status}`;
  card.dataset.orderId = o.id;

  const top = document.createElement('div');
  top.className = 'kds-top';

  const left = document.createElement('div');
  const title = document.createElement('strong');
  title.className = 'kds-title';
  title.textContent = `${o.tableLabel || o.orderType} · ${o.id}`;
  const meta = document.createElement('div');
  meta.className = 'kds-meta';
  const timeStr = o.createdAt ? new Date(o.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '';
  const contactPart = showCustomerContact && o.phone ? ` · ${o.phone}` : '';
  const waExtraPart = showCustomerContact && o.whatsappPhone && o.whatsappPhone !== o.phone ? ` · WA: ${o.whatsappPhone}` : '';
  meta.textContent = `${o.guest}${contactPart}${waExtraPart} · ${timeStr || formatElapsedTime(o.createdAt)} · ~${o.estimatedMinutes || 15} min`;
  left.append(title, meta);

  const stateLbl = document.createElement('span');
  stateLbl.className = 'kds-status-label';
  stateLbl.textContent = getLocalizedStatusLabel(status).toUpperCase();

  top.append(left, stateLbl);
  card.append(top);

  if (showCustomerContact && o.address) {
    const addrEl = document.createElement('p');
    addrEl.className = 'muted small-note';
    addrEl.style.margin = '0';
    addrEl.textContent = `${o.address}${o.landmark ? ` (${o.landmark})` : ''}`;
    card.append(addrEl);
  }

  const ul = document.createElement('ul');
  ul.className = 'kds-items';
  const kdsDishById = new Map((menuData.items || []).map(d => [d.id, d]));
  (o.items || []).forEach(it => {
    const li = document.createElement('li');
    const dish = kdsDishById.get(it.id) || (menuData.items || []).find(d => d.name === it.name) || { id: it.id, name: it.name };
    const vis = getDishVisual(dish);
    const wrap = document.createElement('span');
    wrap.className = 'item-mini-wrap';
    const img = document.createElement('img');
    img.className = 'item-mini-thumb';
    img.src = vis.srcSm || vis.src;
    img.width = 28;
    img.height = 28;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.alt = '';
    const nameSpan = document.createElement('span');
    nameSpan.textContent = `${Number(it.qty || 0)}× ${it.name}`;
    wrap.append(img, nameSpan);
    const amt = document.createElement('strong');
    amt.className = 'num';
    amt.textContent = it.lineTotal === null ? 'MRP' : formatMoney(it.lineTotal);
    li.append(wrap, amt);
    ul.append(li);
  });
  card.append(ul);

  if (o.notes) {
    const noteEl = document.createElement('p');
    noteEl.className = 'muted small-note';
    noteEl.style.margin = '0';
    noteEl.textContent = `Note: ${o.notes}`;
    card.append(noteEl);
  }

  const breakdown = computeBillBreakdown({
    items: o.items,
    subtotalOverride: o.subtotal,
    discount: o.discount || 0,
    taxPercent: o.taxPercent || 0
  });

  const foot = document.createElement('div');
  foot.className = 'kds-card-foot';
  const footLabel = document.createElement('span');
  footLabel.textContent = o.mrpUnits ? `Total (+${o.mrpUnits} MRP)` : 'Order Total';
  const footVal = document.createElement('strong');
  footVal.className = 'num';
  footVal.textContent = formatMoney(breakdown.grandTotal);
  foot.append(footLabel, footVal);
  card.append(foot);

  const actions = document.createElement('div');
  actions.className = 'kds-actions';
  const perms = getRolePermissions(ownerAuthState && ownerAuthState.role);
  const canMove = target => !ownerAuthState || !ownerAuthState.isStaff || perms.canAdvanceTo.includes(target);

  if (status === 'received') {
    if (canMove('confirmed')) {
      const confBtn = document.createElement('button');
      confBtn.type = 'button';
      confBtn.className = 'outline sm-btn';
      confBtn.textContent = isHi ? 'ऑर्डर पुष्ट करें' : 'Confirm Order';
      confBtn.addEventListener('click', () => handleAdvanceOrder(o.id, 'confirmed'));
      actions.append(confBtn);
    }
    if (canMove('preparing')) {
      const prepBtn = document.createElement('button');
      prepBtn.type = 'button';
      prepBtn.className = 'gold sm-btn';
      prepBtn.textContent = isHi ? 'तैयारी शुरू करें' : 'Start Preparing';
      prepBtn.addEventListener('click', () => handleAdvanceOrder(o.id, 'preparing'));
      actions.append(prepBtn);
    }
  } else if (status === 'confirmed' && canMove('preparing')) {
    const prepBtn = document.createElement('button');
    prepBtn.type = 'button';
    prepBtn.className = 'gold sm-btn';
    prepBtn.textContent = isHi ? 'तैयारी शुरू करें' : 'Start Preparing';
    prepBtn.addEventListener('click', () => handleAdvanceOrder(o.id, 'preparing'));
    actions.append(prepBtn);
  } else if (status === 'preparing' && canMove('ready')) {
    const readyBtn = document.createElement('button');
    readyBtn.type = 'button';
    readyBtn.className = 'gold sm-btn';
    readyBtn.textContent = isHi ? 'तैयार चिह्नित करें' : 'Mark Ready';
    readyBtn.addEventListener('click', () => handleAdvanceOrder(o.id, 'ready'));
    actions.append(readyBtn);
  } else if (status === 'ready' && canMove('served')) {
    const servedBtn = document.createElement('button');
    servedBtn.type = 'button';
    servedBtn.className = 'gold sm-btn';
    servedBtn.textContent = isHi ? 'परोसा गया' : 'Mark Served';
    servedBtn.addEventListener('click', () => handleAdvanceOrder(o.id, 'served'));
    actions.append(servedBtn);
  }

  if (status !== 'completed' && canMove('completed') && perms.canViewBills) {
    const billBtn = document.createElement('button');
    billBtn.type = 'button';
    billBtn.className = 'green sm-btn';
    billBtn.textContent = isHi ? 'पूर्ण व बिल बनाएं' : 'Complete & Bill';
    billBtn.addEventListener('click', () => handleCompleteOrder(o.id));
    actions.append(billBtn);
  } else if (status === 'completed' && perms.canViewBills) {
    const receiptBtn = document.createElement('button');
    receiptBtn.type = 'button';
    receiptBtn.className = 'outline sm-btn';
    receiptBtn.textContent = isHi ? 'बिल / प्रिंट' : 'Receipt / Print';
    receiptBtn.addEventListener('click', () => openBillModal(o.id));
    actions.append(receiptBtn);
  }

  if (actions.children.length) {
    card.append(actions);
  }
  return card;
}

function renderCustomerAuthUI() {
  const badge = $('customerAuthBadge');
  const sub = $('customerAuthSub');
  const toggleBtn = $('toggleCustomerAuthBtn');
  const googleBtn = $('custGoogleSignInBtn');
  const signOutBtn = $('custSignOutBtn');
  const authPanel = $('customerAuthPanel');
  const ordersPanel = $('customerOrdersPanel');
  const state = ownerAuthState || { status: 'signed_out', role: 'guest', isStaff: false, user: null };
  const isSignedIn = Boolean(state.user && !state.isAnonymous && state.status !== 'anonymous_guest');

  if (badge) {
    if (isSignedIn) {
      const roleLabel = getRolePermissions(state.role).label;
      badge.textContent = `Signed in: ${state.user.displayName || state.user.email} (${roleLabel})`;
    } else {
      badge.textContent = 'Ordering as Guest';
    }
  }
  if (sub) {
    sub.textContent = isSignedIn
      ? 'Your live orders are securely synced to your account.'
      : 'Checkout without an account, or sign in to track your live cloud orders.';
  }
  if (toggleBtn) toggleBtn.classList.toggle('hidden', isSignedIn);
  if (googleBtn) googleBtn.classList.toggle('hidden', isSignedIn);
  if (signOutBtn) signOutBtn.classList.toggle('hidden', !isSignedIn);
  if ($('custAuthSubmitBtn')) $('custAuthSubmitBtn').disabled = false;
  if (isSignedIn && authPanel) authPanel.classList.add('hidden');
  if (ordersPanel) ordersPanel.classList.toggle('hidden', !isSignedIn);
  renderCustomerCloudOrders();
}

function renderCustomerCloudOrders() {
  const host = $('customerOrdersList');
  if (!host) return;
  host.replaceChildren();
  const state = ownerAuthState || {};
  if (!state.user || state.isAnonymous || state.status === 'anonymous_guest') return;

  if (!customerOrders.length) {
    const empty = document.createElement('p');
    empty.className = 'muted small-note';
    empty.textContent = 'No cloud orders placed under this account yet.';
    host.append(empty);
    return;
  }

  customerOrders.forEach(o => {
    const card = document.createElement('article');
    card.className = 'customer-order-card';

    const head = document.createElement('div');
    head.className = 'customer-order-head';
    const title = document.createElement('strong');
    title.textContent = o.id;
    const statusChip = document.createElement('span');
    statusChip.className = 'kds-status-label';
    statusChip.textContent = getLocalizedStatusLabel(o.status).toUpperCase();
    head.append(title, statusChip);

    const meta = document.createElement('div');
    meta.className = 'muted small-note';
    meta.textContent = `${o.tableLabel || o.orderType} · ${formatMoney(o.subtotal || 0)} · ${new Date(o.createdAt || Date.now()).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`;

    const summary = document.createElement('div');
    summary.className = 'small-note';
    summary.textContent = (Array.isArray(o.items) ? o.items : []).map(it => `${it.qty}× ${it.name}`).join(', ');

    const trackBtn = document.createElement('button');
    trackBtn.type = 'button';
    trackBtn.className = 'outline sm-btn';
    trackBtn.textContent = 'View Live Progress';
    trackBtn.addEventListener('click', () => {
      trackedOrderId = o.id;
      const idx = activeOrders.findIndex(a => a.id === o.id);
      if (idx === -1 && normalizeOrderStatus(o.status) !== 'completed') {
        activeOrders.unshift(o);
      }
      renderLiveOrderTracker();
      if ($('liveOrderTracker')) $('liveOrderTracker').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    card.append(head, meta, summary, trackBtn);
    host.append(card);
  });
}

function renderKitchenView() {
  updateKitchenBadges();
  renderLiveOrderBar();
  renderLiveOrderTracker();
  renderCustomerAuthUI();

  const state = ownerAuthState || { status: 'signed_out', role: 'guest', isStaff: false, user: null };
  const isStaff = Boolean(state.isStaff);
  const perms = getRolePermissions(state.role);
  const isHi = document.documentElement.lang === 'hi';

  const gate = $('kitchenAuthGate');
  const shell = $('kitchenAppShell');
  const badge = $('kitchenRoleBadge');
  const gateTitle = $('kitchenGateTitle');
  const gateDesc = $('kitchenGateDesc');
  const gateAlert = $('kitchenGateAlert');
  const gateRefreshBtn = $('kitchenRefreshClaimsBtn');
  const gateSignOutBtn = $('kitchenGateSignOutBtn');
  const isPermanentCustomer = Boolean(state.user && !state.isAnonymous && state.status !== 'anonymous_guest' && !isStaff);

  if ($('autoFlowToggle')) $('autoFlowToggle').classList.toggle('hidden', !isStaff || !perms.canAdvanceTo.length);
  if ($('soundAlertToggle')) $('soundAlertToggle').classList.toggle('hidden', !isStaff);
  if ($('kitchenRefreshBtn')) $('kitchenRefreshBtn').classList.toggle('hidden', !isStaff);

  if (!isStaff) {
    if (gate) gate.classList.remove('hidden');
    if (shell) shell.classList.add('hidden');
    if (badge) {
      badge.textContent = isPermanentCustomer
        ? state.claimStatus === 'unauthorized_claim'
          ? `Unauthorized Role Claim (${state.rawRole || 'unknown'})`
          : 'Customer Account — Missing Staff Claim'
        : isHi ? 'स्टाफ़ लॉगिन आवश्यक' : 'Staff Sign-In Required';
    }
    if (gateTitle) {
      gateTitle.textContent = isPermanentCustomer
        ? state.claimStatus === 'unauthorized_claim'
          ? 'Unauthorized Role Claim — Kitchen Access Denied'
          : 'Missing Staff Custom Claim — Signed In as Customer'
        : 'Staff Sign-In Required for Cloud Kitchen Dashboard';
    }
    if (gateDesc) {
      gateDesc.textContent = isPermanentCustomer
        ? `Authenticated as ${state.user.email}, which currently resolves as "${getRolePermissions(state.role).label}". Kitchen Dashboard requires a Firebase Admin custom claim (role: owner, manager, kitchen, waiter, or delivery).`
        : 'Real-time Kitchen Order Tickets (KOT), table controls, and customer details are protected by Firestore Security Rules and restricted to verified staff roles: Owner, Manager, Kitchen, Waiter, or Delivery.';
    }
    if (gateAlert) {
      if (isPermanentCustomer) {
        gateAlert.textContent = state.claimStatus === 'unauthorized_claim'
          ? `Access denied: Firebase Auth custom claim role="${state.rawRole}" on ${state.user.email} is not a recognized restaurant staff role.`
          : `Missing Firebase custom claim for ${state.user.email}. If an administrator just assigned your role via Admin SDK / Cloud Functions, tap "Refresh Staff Claims" below to force getIdToken(true).`;
        gateAlert.classList.remove('hidden');
      } else {
        gateAlert.classList.add('hidden');
      }
    }
    if (gateRefreshBtn) gateRefreshBtn.classList.toggle('hidden', !isPermanentCustomer);
    if (gateSignOutBtn) gateSignOutBtn.classList.toggle('hidden', !isPermanentCustomer);
    renderOwnerDashboard();
    return;
  }

  if (gate) gate.classList.add('hidden');
  if (gateAlert) gateAlert.classList.add('hidden');
  if (shell) shell.classList.remove('hidden');
  if (badge) badge.textContent = `Verified ${perms.label} · ${state.user?.email || ''}`;

  if ($('kitchenFloorSection')) $('kitchenFloorSection').classList.toggle('hidden', !perms.canViewFloor);
  if ($('kpiBillsCard')) $('kpiBillsCard').classList.toggle('hidden', !perms.canViewBills);
  if ($('kpiRevenueCard')) $('kpiRevenueCard').classList.toggle('hidden', !perms.canViewBills);
  if ($('kitchenBillsSection')) $('kitchenBillsSection').classList.toggle('hidden', !perms.canViewBills);
  if ($('exportBillsCsvBtn')) $('exportBillsCsvBtn').classList.toggle('hidden', !perms.canExportLedger);
  if ($('kitchenQrSection')) $('kitchenQrSection').classList.toggle('hidden', !perms.canViewQr);

  const visibleOrders = perms.canViewAllOrderTypes
    ? activeOrders
    : activeOrders.filter(o => o.orderType === 'Home Delivery');

  const stats = computeDailySalesStats(visibleOrders, completedBills, ledgerDateFilter);
  if ($('kpiActiveCount')) $('kpiActiveCount').textContent = String(stats.activeTotal);
  if ($('kpiStatusBreakdown')) {
    $('kpiStatusBreakdown').textContent = isHi
      ? `${stats.receivedCount} प्राप्त · ${stats.confirmedCount} पुष्ट · ${stats.preparingCount} बन रहे · ${stats.readyCount} तैयार · ${stats.servedCount} सर्व`
      : `${stats.receivedCount} Rec · ${stats.confirmedCount} Conf · ${stats.preparingCount} Prep · ${stats.readyCount} Ready · ${stats.servedCount} Served`;
  }
  if ($('kpiTablesVal')) $('kpiTablesVal').textContent = `${stats.occupiedTablesCount} / ${TABLE_COUNT}`;
  if ($('kpiBillsCount')) $('kpiBillsCount').textContent = String(stats.completedCount);
  if ($('kpiPaidCount')) {
    $('kpiPaidCount').textContent = isHi
      ? `${stats.settledCount} पूर्ण · ${stats.pendingCount} बकाया`
      : `${stats.settledCount} Settled · ${stats.pendingCount} Pending`;
  }
  if ($('kpiRevenueVal')) $('kpiRevenueVal').textContent = formatMoney(stats.revenue);
  if ($('kpiPendingAmt')) {
    $('kpiPendingAmt').textContent = isHi
      ? `बकाया: ${formatMoney(stats.pendingAmount)}`
      : `Pending: ${formatMoney(stats.pendingAmount)}`;
  }

  // Update Auto-Flow & Sound toggle button labels
  const dict = getLangDict();
  if ($('autoFlowToggle')) {
    $('autoFlowToggle').setAttribute('aria-pressed', String(autoFlowEnabled));
    $('autoFlowToggle').textContent = autoFlowEnabled ? dict.autoFlowOn : dict.autoFlowOff;
  }
  if ($('soundAlertToggle')) {
    $('soundAlertToggle').setAttribute('aria-pressed', String(soundAlertEnabled));
    $('soundAlertToggle').textContent = soundAlertEnabled ? dict.soundOn : dict.soundOff;
  }

  // 12-Table Interactive Floor Map (7 real operational states)
  const mapHost = $('vcTableMap');
  if (mapHost && perms.canViewFloor) {
    mapHost.replaceChildren();
    const tableMap = computeTableStatusMap(activeOrders, completedBills);
    for (let n = 1; n <= TABLE_COUNT; n++) {
      const info = { ...tableMap[n] };
      const cloudTable = cloudTablesMap[n];
      if (!info.order && !info.bill && cloudTable && cloudTable.status && cloudTable.status !== 'available') {
        info.state = cloudTable.status;
        info.occupied = cloudTable.status !== 'completed';
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      const cssState =
        info.state === 'bill_pending'
          ? ' occupied bill-pending'
          : info.state === 'ready'
            ? ' occupied ready'
            : info.state === 'completed'
              ? ' completed'
              : info.occupied
                ? ' occupied'
                : '';
      btn.className = 't-box' + cssState + (kdsTableFilter === n ? ' selected-table' : '');
      btn.dataset.tableTile = String(n);
      btn.dataset.tableState = info.state;
      btn.setAttribute(
        'aria-label',
        `Table ${n}, ${getLocalizedTableStateLabel(info.state)}`
      );

      const title = document.createElement('strong');
      title.textContent = isHi ? `टेबल ${n}` : `Table ${n}`;

      const sub = document.createElement('span');
      if (info.order) {
        sub.textContent = `${info.order.id} · ${getLocalizedTableStateLabel(info.state)}`;
      } else if (info.bill) {
        sub.textContent = `${info.bill.billNumber || info.bill.id} · ${getLocalizedTableStateLabel(info.state)}`;
      } else {
        sub.textContent = getLocalizedTableStateLabel('available');
      }

      btn.append(title, sub);
      btn.addEventListener('click', () => {
        if (info.order) {
          kdsTableFilter = kdsTableFilter === n ? null : n;
          renderKitchenView();
        } else if (info.bill && perms.canViewBills) {
          openBillModal(info.bill.id);
        } else {
          setActiveTableSession(n, { navigateToOrder: true });
          toast(isHi ? `टेबल ${n} ऑर्डर के लिए तैयार है` : `Table ${n} selected for dine-in ordering`);
        }
      });
      mapHost.append(btn);
    }
  }

  if ($('clearTableFilterBtn')) {
    $('clearTableFilterBtn').classList.toggle('hidden', kdsTableFilter === null);
  }

  // Kitchen Order Tickets (KOT) Grid — supports All / Received / Preparing / Ready / Served / Completed
  const grid = $('vcKdsGrid');
  if (grid) {
    grid.replaceChildren();
    const sourceList = kdsStatusFilter === 'completed' ? completedBills : visibleOrders;
    const filtered = sourceList.filter(o => {
      const status = normalizeOrderStatus(o.status);
      const statusOk = kdsStatusFilter === 'all' || status === kdsStatusFilter;
      const tableOk = kdsTableFilter === null || o.tableNumber === kdsTableFilter;
      return statusOk && tableOk;
    });

    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'panel kitchen-empty';
      empty.textContent = isHi
        ? 'इस फ़िल्टर में कोई किचन टिकट नहीं है। नया ऑर्डर देने पर यहाँ स्वतः दिखाई देगा।'
        : 'No kitchen tickets in this filter right now. New Dine-in, Delivery, and Takeaway orders appear here automatically.';
      grid.append(empty);
    } else {
      filtered.forEach(o => {
        grid.append(buildTicketCardElement(o, { showCustomerContact: isStaff }));
      });
    }
  }

  if (perms.canViewBills) renderCompletedBills();
  renderOwnerDashboard();
}

function renderBillsListInto(host, billsList) {
  if (!host) return;
  host.replaceChildren();
  const isHi = document.documentElement.lang === 'hi';
  if (!billsList.length) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.style.margin = '0';
    empty.textContent = isHi
      ? 'चुनी गई अवधि में कोई पूर्ण बिल नहीं है। किचन टिकट पूर्ण करते ही बिल यहाँ जुड़ जाएगा।'
      : 'No completed bills for this selection yet. Completing any kitchen ticket generates a bill here automatically.';
    host.append(empty);
    return;
  }

  const list = document.createElement('div');
  list.className = 'vc-bill-list';
  billsList.slice(0, 60).forEach(b => {
    const row = document.createElement('div');
    row.className = 'vc-bill-row';

    const breakdown = computeBillBreakdown({
      items: b.items,
      subtotalOverride: b.subtotal,
      discount: b.discount || 0,
      taxPercent: b.taxPercent || 0
    });
    const payStatus = normalizePaymentStatus(b.paymentStatus);
    const payMethod = derivePaymentMethod(payStatus, b.paymentMethod);

    const info = document.createElement('div');
    info.className = 'vc-bill-info';
    const title = document.createElement('strong');
    title.textContent = `${b.billNumber || `BILL-${b.id}`} · ${b.tableLabel || b.orderType}`;
    const sub = document.createElement('small');
    const when = b.completedAt ? new Date(b.completedAt).toLocaleString('en-IN') : '';
    sub.textContent = `${b.guest} · ${payStatus} (${payMethod})${when ? ` · ${when}` : ''}`;
    info.append(title, sub);

    const right = document.createElement('div');
    right.className = 'vc-bill-right';
    const amt = document.createElement('span');
    amt.className = 'vc-bill-total num';
    amt.textContent = formatMoney(breakdown.grandTotal);

    const viewBtn = document.createElement('button');
    viewBtn.type = 'button';
    viewBtn.className = 'outline sm-btn';
    viewBtn.textContent = isHi ? 'बिल / प्रिंट' : 'Receipt / Print';
    viewBtn.addEventListener('click', () => openBillModal(b.id));

    right.append(amt, viewBtn);
    row.append(info, right);
    list.append(row);
  });
  host.append(list);
}

function renderCompletedBills() {
  const filtered = filterBillsByDate(completedBills, ledgerDateFilter);
  if ($('clearLedgerDateBtn')) {
    $('clearLedgerDateBtn').classList.toggle('hidden', !ledgerDateFilter);
  }
  renderBillsListInto($('vcCompletedBills'), filtered);
}

function downloadTableQrSvg(tableNo, svgEl) {
  if (!svgEl) return;
  const serialized = new XMLSerializer().serializeToString(svgEl);
  const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `vansh-cuisine-360-table-${tableNo}-qr.svg`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast(`Table ${tableNo} QR SVG downloaded`);
}

function printSingleTableQr(cardEl) {
  if (!cardEl) return;
  document.querySelectorAll('#vcTableQrGrid .qr-card').forEach(c => c.classList.remove('print-focus'));
  cardEl.classList.add('print-focus');
  document.body.classList.add('printing-qrs', 'printing-single-qr');
  window.print();
  setTimeout(() => {
    document.body.classList.remove('printing-qrs', 'printing-single-qr');
    cardEl.classList.remove('print-focus');
  }, 600);
}

function renderTableQrs() {
  const host = $('vcTableQrGrid');
  if (!host || host.dataset.ready === '1') return;
  host.replaceChildren();
  const baseHref = getPwaShareUrl();
  for (let n = 1; n <= TABLE_COUNT; n++) {
    const tableUrl = buildTableQrUrl(baseHref, n);
    const matrix = generateQrMatrix(tableUrl);

    const card = document.createElement('div');
    card.className = 'qr-card';

    const title = document.createElement('strong');
    title.textContent = `Table ${n}`;

    const svgWrap = document.createElement('div');
    svgWrap.className = 'qr-card-svg';
    const svgEl = renderQrSvg(matrix, `Table ${n} ordering URL ${tableUrl}`);
    svgWrap.append(svgEl);

    const actions = document.createElement('div');
    actions.className = 'qr-card-actions';

    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.className = 'linkbtn';
    openBtn.textContent = `Open Table ${n}`;
    openBtn.addEventListener('click', () => setActiveTableSession(n, { navigateToMenu: true }));

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'linkbtn';
    copyBtn.textContent = 'Copy Link';
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(tableUrl);
        toast(`Table ${n} QR link copied`);
      } catch {
        toast(getLangDict().messages.copyUnavailable);
      }
    });

    const dlBtn = document.createElement('button');
    dlBtn.type = 'button';
    dlBtn.className = 'linkbtn';
    dlBtn.textContent = 'Download SVG';
    dlBtn.addEventListener('click', () => downloadTableQrSvg(n, svgEl));

    const printOneBtn = document.createElement('button');
    printOneBtn.type = 'button';
    printOneBtn.className = 'linkbtn';
    printOneBtn.textContent = 'Print';
    printOneBtn.addEventListener('click', () => printSingleTableQr(card));

    actions.append(openBtn, copyBtn, dlBtn, printOneBtn);
    card.append(title, svgWrap, actions);
    host.append(card);
  }
  host.dataset.ready = '1';
}

function handleAdvanceOrder(id, nextStatus) {
  const perms = getRolePermissions(ownerAuthState && ownerAuthState.role);
  if (!ownerAuthState || !ownerAuthState.isStaff || !perms.canAdvanceTo.includes(nextStatus)) {
    toast('Your staff role cannot perform this transition');
    return;
  }
  const res = advanceOrderStatus(activeOrders, id, nextStatus);
  if (!res.updated) return;
  activeOrders = res.orders;
  persistOpsState(true);
  if (nextStatus === 'ready') playKitchenChime('ready');
  if (window.VC360Firebase && ownerAuthState.isStaff) {
    window.VC360Firebase.syncKitchenOrder(res.updated).catch(() => {});
  }
  renderKitchenView();
  toast(`${id} → ${getLocalizedStatusLabel(nextStatus)}`);
}

function upsertInvoiceRecord(inv) {
  if (!inv || !inv.id) return inv;
  const idx = invoicesList.findIndex(x => x.id === inv.id);
  if (idx >= 0) {
    invoicesList[idx] = { ...invoicesList[idx], ...inv };
  } else {
    invoicesList.unshift(inv);
  }
  persistOpsState(true);
  return findInvoiceForOrder(inv.orderId) || inv;
}

function appendWhatsappLog(entry) {
  if (!entry) return;
  const row = {
    id: entry.id || `WLOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    invoiceId: entry.invoiceId || '',
    invoiceNumber: entry.invoiceNumber || entry.invoiceId || '',
    orderId: entry.orderId || '',
    recipientE164: entry.recipientE164 || '',
    channel: entry.channel || 'manual_wa_me',
    status: entry.status || 'fallback_manual',
    messageId: entry.messageId || null,
    error: entry.error || null,
    createdAt: Date.now()
  };
  whatsappLogs.unshift(row);
  if (whatsappLogs.length > 100) whatsappLogs.length = 100;
  persistOpsState(true);
  if (window.VC360Firebase && ownerAuthState.isStaff && typeof window.VC360Firebase.logWhatsAppDelivery === 'function') {
    window.VC360Firebase.logWhatsAppDelivery(row).catch(() => {});
  }
}

function downloadInvoicePdfFile(orderOrInvoice) {
  if (!orderOrInvoice) return;
  const matchingInv = findInvoiceForOrder(orderOrInvoice.orderId || orderOrInvoice.id);
  const target = matchingInv
    ? { ...orderOrInvoice, ...matchingInv }
    : buildClientInvoiceRecord(orderOrInvoice, {
        gstNumber: restaurantSettings.gstNumber,
        restaurantLegalName: restaurantSettings.restaurantLegalName
      });

  const bytes = buildInvoicePdfBytes(target, {
    gstNumber: target.gstNumber || restaurantSettings.gstNumber,
    restaurantLegalName: target.restaurantLegalName || restaurantSettings.restaurantLegalName
  });
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${target.invoiceNumber || `INV-${target.orderId || target.id}`}.pdf`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  toast(`PDF invoice ${target.invoiceNumber || ''} downloaded`);
}

async function triggerAutoInvoiceForBill(bill, { forceRetry = false } = {}) {
  if (!bill || !bill.id) return null;
  let inv = buildClientInvoiceRecord(bill, {
    gstNumber: restaurantSettings.gstNumber,
    restaurantLegalName: restaurantSettings.restaurantLegalName,
    deliveryStatus: bill.whatsappOptIn === false ? 'opted_out' : 'generated',
    source: 'v4-client-fallback'
  });
  inv = upsertInvoiceRecord(inv);

  if (window.VC360Firebase && ownerAuthState.isStaff && typeof window.VC360Firebase.syncInvoiceRecord === 'function') {
    window.VC360Firebase.syncInvoiceRecord(inv).catch(() => {});
  }

  const autoEnabled = restaurantSettings.whatsappAutoInvoice !== false;
  if (bill.whatsappOptIn === false) {
    appendWhatsappLog({
      invoiceId: inv.id,
      invoiceNumber: inv.invoiceNumber,
      orderId: bill.orderId || bill.id,
      recipientE164: inv.recipientE164,
      channel: 'opt_out',
      status: 'opted_out'
    });
    renderOwnerDashboard();
    renderLiveOrderTracker();
    return inv;
  }

  if (!autoEnabled && !forceRetry) {
    inv = upsertInvoiceRecord({
      ...inv,
      deliveryStatus: 'fallback_manual',
      whatsappStatus: 'fallback_manual',
      whatsappError: 'Auto WhatsApp invoice dispatch is disabled in Settings.'
    });
    renderOwnerDashboard();
    renderLiveOrderTracker();
    return inv;
  }

  const canCallFn =
    typeof navigator !== 'undefined' &&
    navigator.onLine &&
    window.VC360Firebase &&
    ownerAuthState.isStaff &&
    typeof window.VC360Firebase.generateAndSendInvoice === 'function';

  if (!canCallFn) {
    const updated = upsertInvoiceRecord({
      ...inv,
      deliveryStatus: 'fallback_manual',
      whatsappStatus: 'fallback_manual',
      whatsappError: 'Offline or Firebase Cloud session inactive — PDF generated locally for manual WhatsApp sharing.'
    });
    appendWhatsappLog({
      invoiceId: updated.id,
      invoiceNumber: updated.invoiceNumber,
      orderId: bill.orderId || bill.id,
      recipientE164: updated.recipientE164,
      channel: 'client_local_fallback',
      status: 'fallback_manual',
      error: updated.whatsappError
    });
    renderOwnerDashboard();
    renderLiveOrderTracker();
    return updated;
  }

  try {
    const res = await window.VC360Firebase.generateAndSendInvoice(bill.orderId || bill.id, { forceRetry });
    const nextStatus = (res && res.deliveryStatus) || (res && res.invoice && res.invoice.whatsappStatus) || 'fallback_manual';
    const nextErr = (res && res.error) || (nextStatus === 'fallback_manual' ? 'Meta WhatsApp Cloud API credentials not configured on server.' : '');
    const merged = upsertInvoiceRecord({
      ...inv,
      ...(res && res.invoice ? res.invoice : {}),
      deliveryStatus: nextStatus,
      whatsappStatus: nextStatus,
      whatsappError: nextErr,
      whatsappUpdatedAt: Date.now()
    });
    if (nextStatus === 'sent' || nextStatus === 'delivered' || nextStatus === 'read') {
      toast(`WhatsApp PDF bill sent to ${merged.recipientE164 || merged.whatsappPhone}`);
    } else if (forceRetry && nextStatus === 'fallback_manual') {
      toast('PDF ready — Meta WhatsApp Cloud API not configured yet; use Manual WhatsApp button.');
    }
    renderOwnerDashboard();
    renderLiveOrderTracker();
    return merged;
  } catch (err) {
    const errMsg = err && err.message ? String(err.message) : 'Cloud Function unavailable — use PDF Download or Manual WhatsApp send.';
    const updated = upsertInvoiceRecord({
      ...inv,
      deliveryStatus: 'fallback_manual',
      whatsappStatus: 'fallback_manual',
      whatsappError: errMsg,
      whatsappUpdatedAt: Date.now()
    });
    if (window.VC360Firebase && ownerAuthState.isStaff && typeof window.VC360Firebase.syncInvoiceRecord === 'function') {
      window.VC360Firebase.syncInvoiceRecord(updated).catch(() => {});
    }
    appendWhatsappLog({
      invoiceId: updated.id,
      invoiceNumber: updated.invoiceNumber,
      orderId: bill.orderId || bill.id,
      recipientE164: updated.recipientE164,
      channel: 'cloud_fn_fallback',
      status: 'fallback_manual',
      error: errMsg
    });
    renderOwnerDashboard();
    renderLiveOrderTracker();
    return updated;
  }
}

function handleCompleteOrder(id) {
  const perms = getRolePermissions(ownerAuthState && ownerAuthState.role);
  if (!ownerAuthState || !ownerAuthState.isStaff || !perms.canAdvanceTo.includes('completed') || !perms.canViewBills) {
    toast('Only Owner, Manager, Waiter, or Delivery roles can complete & bill orders');
    return;
  }
  const res = completeOrderToBill(activeOrders, completedBills, id, Date.now(), {
    taxPercent: Number(restaurantSettings.taxPercent || 0),
    gstNumber: restaurantSettings.gstNumber || ''
  });
  if (!res.bill) return;
  activeOrders = res.activeOrders;
  completedBills = res.completedBills;
  persistOpsState(true);

  if (window.VC360Firebase && ownerAuthState.isStaff) {
    const today = getTodayISODate();
    const stats = computeDailySalesStats(activeOrders, completedBills, today);
    window.VC360Firebase.syncKitchenOrder({ ...res.bill, status: 'completed' }).catch(() => {});
    window.VC360Firebase.syncBillAndLedger(res.bill, {
      dateKey: today,
      completedCount: stats.completedCount,
      settledCount: stats.settledCount,
      pendingCount: stats.pendingCount,
      revenue: stats.revenue,
      pendingAmount: stats.pendingAmount
    }).catch(() => {});
    if (res.bill.tableNumber) {
      window.VC360Firebase.syncTableState(res.bill.tableNumber, 'bill_pending', res.bill.id).catch(() => {});
    }
  }

  if (!res.duplicatePrevented) {
    triggerAutoInvoiceForBill(res.bill).catch(() => {});
  }

  renderKitchenView();
  openBillModal(res.bill.id);
  toast(res.duplicatePrevented ? `Existing bill ${res.bill.billNumber} opened` : `Bill ${res.bill.billNumber} & invoice generated`);
}

function findOrderOrBillById(id) {
  return completedBills.find(b => b.id === id || b.billNumber === id) || activeOrders.find(o => o.id === id) || null;
}

function openBillModal(id) {
  const order = findOrderOrBillById(id);
  const modal = $('billReceiptModal');
  const body = $('billReceiptBody');
  if (!order || !modal || !body) return;
  activeBillModalId = order.id;
  body.replaceChildren();

  const billNo = order.billNumber || `BILL-${order.id}`;
  const invRecord = findInvoiceForOrder(order.orderId || order.id);
  const payStatus = normalizePaymentStatus(order.paymentStatus);
  const payMethod = derivePaymentMethod(payStatus, order.paymentMethod);
  const breakdown = computeBillBreakdown({
    items: order.items,
    subtotalOverride: order.subtotal,
    discount: order.discount || 0,
    taxPercent: order.taxPercent || 0
  });

  const meta = document.createElement('div');
  meta.className = 'receipt-meta';
  const addMeta = (k, v) => {
    const cell = document.createElement('div');
    const lbl = document.createTextNode(`${k}: `);
    const strong = document.createElement('strong');
    strong.textContent = v;
    cell.append(lbl, strong);
    meta.append(cell);
  };
  addMeta('Bill No', billNo);
  addMeta('Invoice No', (invRecord && invRecord.invoiceNumber) || `INV-${order.orderId || order.id}`);
  addMeta('Order ID', order.orderId || order.id);
  addMeta('Mode', order.tableLabel || order.orderType);
  addMeta('Guest', order.guest);
  if (order.whatsappPhone || order.phone) addMeta('WhatsApp', order.whatsappPhone || order.phone);
  addMeta('Payment', `${payStatus} (${payMethod})`);
  addMeta('Date', new Date(order.completedAt || order.createdAt || Date.now()).toLocaleString('en-IN'));
  const gstNo = order.gstNumber || restaurantSettings.gstNumber;
  if (gstNo) addMeta('GSTIN', gstNo);
  body.append(meta);

  const lines = document.createElement('div');
  lines.className = 'receipt-lines';
  (order.items || []).forEach(it => {
    const row = document.createElement('div');
    row.className = 'receipt-line';
    const name = document.createElement('span');
    name.textContent = `${it.qty} × ${it.name}${it.price !== null ? ` (${formatMoney(it.price)})` : ''}`;
    const price = document.createElement('strong');
    price.className = 'num';
    price.textContent = it.lineTotal === null ? 'MRP' : formatMoney(it.lineTotal);
    row.append(name, price);
    lines.append(row);
  });
  body.append(lines);

  const addSummaryRow = (label, value, isGrand = false) => {
    const r = document.createElement('div');
    r.className = isGrand ? 'receipt-total-row' : 'receipt-line';
    const l = document.createElement('span');
    l.textContent = label;
    const v = document.createElement('span');
    v.className = 'num';
    v.textContent = value;
    r.append(l, v);
    body.append(r);
  };

  addSummaryRow('Subtotal', formatMoney(breakdown.subtotal));
  if (breakdown.discount > 0) addSummaryRow('Discount', `-${formatMoney(breakdown.discount)}`);
  if (breakdown.taxPercent > 0) addSummaryRow(`Tax (${breakdown.taxPercent}%)`, formatMoney(breakdown.taxAmount));
  addSummaryRow(
    order.mrpUnits ? `Grand Total (+${order.mrpUnits} MRP)` : 'Grand Total',
    formatMoney(breakdown.grandTotal),
    true
  );

  const isCompleted = completedBills.some(b => b.id === order.id);
  const perms = getRolePermissions(ownerAuthState && ownerAuthState.role);
  if ($('billDiscountInput')) {
    $('billDiscountInput').value = String(breakdown.discount || 0);
    const discountRow = $('billDiscountInput').closest('.receipt-discount-row');
    if (discountRow) discountRow.classList.toggle('hidden', !isCompleted || !perms.canEditDiscounts);
  }

  // Sync payment status buttons
  const payRow = $('receiptPaymentRow');
  if (payRow) {
    payRow.classList.toggle('hidden', !isCompleted || !perms.canViewBills);
    payRow.querySelectorAll('[data-set-payment]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.setPayment === payStatus);
    });
  }

  // Show Release Table button when dine-in bill exists & table not yet released
  const releaseBtn = $('billReleaseTableBtn');
  if (releaseBtn) {
    const canRelease = isCompleted && perms.canViewFloor && order.tableNumber >= 1 && order.tableNumber <= TABLE_COUNT && !order.tableReleased;
    releaseBtn.classList.toggle('hidden', !canRelease);
  }

  if ($('billWaBtn')) {
    const custPhone = order.whatsappPhone || order.phone || '';
    const billMsg = buildBillText({ ...order, gstNumber: gstNo }, invRecord);
    const custWaUrl = custPhone ? buildWhatsAppCustomerUrl(custPhone, billMsg) : '';
    $('billWaBtn').href = custWaUrl || buildWhatsAppUrl(billMsg);
    $('billWaBtn').textContent = custWaUrl ? 'Send Bill via WhatsApp ↗' : getLangDict().shareBillWa;
  }

  modal.classList.remove('hidden');
  if ($('billModalClose')) $('billModalClose').focus();
}

function closeBillModal() {
  const modal = $('billReceiptModal');
  if (modal && !modal.classList.contains('hidden')) {
    modal.classList.add('hidden');
    activeBillModalId = '';
  }
}

function exportBillsCsv(dateOverride = null) {
  const targetDate = dateOverride !== null ? dateOverride : ledgerDateFilter;
  const rowsToExport = filterBillsByDate(completedBills, targetDate);
  if (!rowsToExport.length) {
    toast('No completed bills to export for this selection');
    return;
  }
  const csv = buildBillsCsv(rowsToExport);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `vansh-cuisine-360-ledger-${targetDate || getTodayISODate()}.csv`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('CSV daily ledger downloaded');
}

function tickAutoOperations() {
  if (!activeOrders.length) return;
  const now = Date.now();
  let mutated = false;

  if (autoFlowEnabled) {
    const nextList = activeOrders.map(order => {
      const st = normalizeOrderStatus(order.status);
      const elapsedSinceUpdate = now - Number(order.updatedAt || order.createdAt || now);
      if (st === 'received' && elapsedSinceUpdate >= 12000) {
        mutated = true;
        return { ...order, status: 'preparing', updatedAt: now };
      }
      if (st === 'preparing' && elapsedSinceUpdate >= 18000) {
        mutated = true;
        playKitchenChime('ready');
        return { ...order, status: 'ready', updatedAt: now };
      }
      return order;
    });
    if (mutated) {
      activeOrders = nextList;
      persistOpsState(true);
    }
  }

  renderLiveOrderBar();
  if ($('view-cart') && $('view-cart').classList.contains('active')) {
    renderLiveOrderTracker();
  }
  if ($('view-kitchen') && $('view-kitchen').classList.contains('active')) {
    renderKitchenView();
  } else if (mutated) {
    updateKitchenBadges();
  }
}

function startOpsAutomationEngine() {
  if (typeof window === 'undefined') return;
  if (typeof BroadcastChannel !== 'undefined' && !opsChannel) {
    try {
      opsChannel = new BroadcastChannel('vc360_ops_v4');
      opsChannel.addEventListener('message', () => {
        loadOpsState();
        renderKitchenView();
      });
    } catch {
      opsChannel = null;
    }
  }
  window.addEventListener('storage', e => {
    if (
      e.key === OPS_STORAGE_KEYS.activeOrders ||
      e.key === OPS_STORAGE_KEYS.completedBills ||
      e.key === OPS_STORAGE_KEYS.partyEnquiries ||
      e.key === OPS_STORAGE_KEYS.trackedOrderId
    ) {
      loadOpsState();
      renderKitchenView();
    }
  });
  if (!opsTickerHandle) {
    opsTickerHandle = setInterval(tickAutoOperations, 1000);
  }
}

async function submitOrder(e) {
  e.preventDefault();
  if (isSubmittingOrder) return;
  const msgs = getLangDict().messages;
  if (!Object.keys(cart).length) {
    toast(msgs.addItemsFirst);
    return;
  }

  const form = $('checkoutForm');
  const orderTypeVal = $('orderType') ? $('orderType').value : 'Home Delivery';
  const dineIn = orderTypeVal === 'Dine-in / Table Service';
  const phoneVal = $('custPhone') ? $('custPhone').value.trim() : '';
  const sameWhatsapp = $('custWhatsappSame') ? $('custWhatsappSame').checked : true;
  const customWaVal = $('custWhatsappPhone') ? $('custWhatsappPhone').value.trim() : '';
  const whatsappOptIn = $('custWhatsappOptIn') ? $('custWhatsappOptIn').checked : true;
  const whatsappPhoneVal = sameWhatsapp ? phoneVal : customWaVal;

  if ($('custPhone')) {
    if ((!dineIn || phoneVal.length > 0) && !isValidIndianPhone(phoneVal)) {
      $('custPhone').setCustomValidity('Enter a valid 10-digit Indian mobile number starting with 6-9');
    } else {
      $('custPhone').setCustomValidity('');
    }
  }

  if ($('custWhatsappPhone')) {
    if (!sameWhatsapp && !isValidIndianPhone(customWaVal)) {
      $('custWhatsappPhone').setCustomValidity('Enter a valid 10-digit Indian WhatsApp number starting with 6-9');
    } else {
      $('custWhatsappPhone').setCustomValidity('');
    }
  }

  if (dineIn && $('tableNumber') && !$('tableNumber').value) {
    $('tableNumber').setCustomValidity('Please select your table number (1–12)');
  } else if ($('tableNumber')) {
    $('tableNumber').setCustomValidity('');
  }

  if (!form.reportValidity()) return;

  isSubmittingOrder = true;
  const submitBtn = $('autoPlaceOrderBtn');
  if (submitBtn) submitBtn.disabled = true;

  try {
    const customer = {
      name: $('custName').value,
      phone: phoneVal,
      whatsappPhone: whatsappPhoneVal || phoneVal,
      whatsappOptIn,
      orderType: orderTypeVal,
      tableNumber: $('tableNumber') ? $('tableNumber').value : '',
      address: $('custAddress').value,
      landmark: $('landmark').value,
      instructions: $('instructions').value
    };

    const nowTs = Date.now();
    const order = createOrderRecord({
      cartObj: cart,
      items: menuData.items,
      customer,
      now: nowTs,
      seq: nextOrderSeq(),
      taxPercent: Number(restaurantSettings.taxPercent || 0),
      idSuffix: generateOrderIdSuffix(nowTs)
    });

    lastOrder = order.whatsappText;
    activeOrders.unshift(order);
    trackedOrderId = order.id;
    lastSeenOrderIds.add(order.id);
    persistOpsState(true);
    playKitchenChime('new');

    // Sync to Firebase Firestore orderRequests (graceful fallback if offline or rules not yet published)
    let cloudNote = '';
    if (window.VC360Firebase && window.VC360Firebase.isReady()) {
      try {
        const syncRes = await window.VC360Firebase.submitOrderRequest(order);
        if (syncRes && syncRes.synced) {
          cloudNote = ' · Synced to cloud';
        } else if (syncRes && syncRes.reason === 'requires_cloud_function') {
          cloudNote = ' · Saved locally (>4 items — share via WhatsApp or deploy submitOrder Cloud Function)';
        } else {
          cloudNote = ' · Saved locally (awaiting cloud sync)';
        }
      } catch (syncErr) {
        const errCode = syncErr && syncErr.code ? String(syncErr.code) : '';
        cloudNote =
          errCode === 'permission-denied'
            ? ' · Saved locally (cloud sync blocked — check Firestore rules deployment)'
            : ' · Saved locally (awaiting cloud sync)';
        if (errCode === 'permission-denied' && ownerAuthState && ownerAuthState.isStaff) {
          showOwnerRulesBanner(syncErr, `orderRequests/${order.id}`);
        }
      }
    }

    // Clear cart cleanly after routing order to Kitchen & Live Tracker
    cart = {};
    saveJSON('vc360_cart', cart);
    drawCart();
    renderMenu();
    renderOrderingMenu();
    renderOrderingModeBar();
    updateSpecialButtons();
    renderKitchenView();

    const waUrl = buildWhatsAppUrl(lastOrder);
    renderStatusWithWhatsApp(
      $('orderStatus'),
      `${order.id} (Status: Received — awaiting restaurant confirmation${cloudNote}). ${msgs.orderStatusText}`,
      waUrl,
      msgs.openOrderWa
    );
    toast(`${order.id} — ${msgs.orderPrepared}`);
    if ($('liveOrderTracker')) {
      $('liveOrderTracker').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  } finally {
    setTimeout(() => {
      isSubmittingOrder = false;
      if (submitBtn) submitBtn.disabled = false;
    }, 600);
  }
}

function setPartyDateMinimum() {
  const input = $('partyDate');
  if (!input) return;
  input.min = getTodayISODate();
}

async function submitParty(e) {
  e.preventDefault();
  if (isSubmittingParty) return;
  setPartyDateMinimum();
  const msgs = getLangDict().messages;

  const form = $('partyForm');
  const phoneVal = $('partyPhone').value.trim();
  if (!isValidIndianPhone(phoneVal)) {
    $('partyPhone').setCustomValidity('Enter a valid 10-digit Indian mobile number starting with 6-9');
  } else {
    $('partyPhone').setCustomValidity('');
  }

  if (!form.reportValidity()) return;

  const minDate = $('partyDate').min;
  if ($('partyDate').value < minDate) {
    toast(msgs.chooseFutureDate);
    return;
  }

  isSubmittingParty = true;
  const submitBtn = $('partySubmitBtn');
  if (submitBtn) submitBtn.disabled = true;

  try {
    const enquiry = createPartyEnquiryRecord({
      customerName: $('partyName').value,
      phone: phoneVal,
      partyType: $('partyType').value,
      eventDate: $('partyDate').value,
      guestCount: $('partyGuests').value,
      foodPreferences: $('partyFoodPref') ? $('partyFoodPref').value : '',
      specialRequirements: $('partyNeeds').value,
      now: Date.now(),
      seq: partyEnquiries.length + 1
    });

    partyEnquiries.unshift(enquiry);
    persistOpsState(true);

    let cloudNote = '';
    if (window.VC360Firebase && window.VC360Firebase.isReady()) {
      try {
        await window.VC360Firebase.submitPartyEnquiry(enquiry);
        cloudNote = ' · Saved to Firestore';
      } catch {
        cloudNote = ' · Saved locally';
      }
    }

    renderOwnerDashboard();
    const waUrl = buildWhatsAppUrl(enquiry.message);
    renderStatusWithWhatsApp(
      $('partyStatus'),
      `${enquiry.id} (Status: New — awaiting confirmation${cloudNote}). ${msgs.partyStatusText}`,
      waUrl,
      msgs.openEnquiryWa
    );
    toast(msgs.partyPrepared);
  } finally {
    setTimeout(() => {
      isSubmittingParty = false;
      if (submitBtn) submitBtn.disabled = false;
    }, 600);
  }
}

// ==================== OWNER DASHBOARD & FIREBASE CLOUD SYNC ====================

function formatOwnerAuthError(code, msg, attemptedEmail) {
  const cleanCode = code ? String(code) : '';
  const cleanMsg = msg ? String(msg) : '';
  const emailNote = attemptedEmail ? ` (signed in as ${attemptedEmail})` : '';
  if (cleanMsg === 'Unauthorized Owner Account') {
    return `Staff custom claim required${emailNote}. Only verified staff custom claims (owner, manager, kitchen, waiter, delivery) can access operations.`;
  }
  if (cleanCode === 'auth/popup-closed-by-user' || cleanCode === 'auth/cancelled-popup-request') {
    return 'Google sign-in popup was closed before completing.';
  }
  if (cleanCode === 'auth/iframe-popup-blocked') {
    return 'Popup was blocked inside the embedded preview. Allow popups or tap "Open in Browser Tab for Google Sign-In" below.';
  }
  if (cleanCode === 'auth/popup-blocked') {
    return 'Browser blocked the Google sign-in popup. Allow popups or open the app in a full browser tab.';
  }
  if (cleanCode === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' && window.location ? window.location.hostname || window.location.origin : '';
    return `Domain "${host}" is not authorized in Firebase Console (Project: vansh-cuisine-360 → Authentication → Settings → Authorized domains).`;
  }
  if (cleanCode === 'auth/operation-not-allowed') {
    return 'This sign-in provider is not enabled in Firebase Console (Authentication → Sign-in method).';
  }
  if (cleanCode === 'auth/invalid-credential' || cleanCode === 'auth/wrong-password' || cleanCode === 'auth/user-not-found') {
    return 'Invalid email or password. Please check your credentials and try again.';
  }
  if (cleanCode === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Switch to Customer Login.';
  }
  if (cleanCode === 'auth/too-many-requests') {
    return 'Too many authentication attempts. Wait a few minutes before retrying.';
  }
  if (cleanCode === 'auth/user-disabled') {
    return 'This account has been disabled in Firebase Authentication.';
  }
  if (cleanCode === 'auth/network-request-failed') {
    return 'Network unavailable. Check internet connection and retry.';
  }
  return cleanMsg || 'Authentication failed. Check Firebase Console settings.';
}

function isInsidePreviewIframe() {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
}

function isPermissionDeniedError(err) {
  const raw = String(err?.code || '') + ' ' + String(err?.message || err || '');
  return /permission-denied|Missing or insufficient permissions/i.test(raw);
}

function extractErrorPath(err, fallbackPath = '') {
  const msg = String(err?.message || '');
  if (msg.startsWith('{') && msg.endsWith('}')) {
    try {
      const parsed = JSON.parse(msg);
      if (parsed && typeof parsed.path === 'string' && parsed.path.trim()) {
        return parsed.path.trim();
      }
    } catch {
      // Ignore non-JSON error text
    }
  }
  return fallbackPath;
}

function renderOwnerRulesBanner() {
  const banner = $('ownerRulesBanner');
  if (!banner) return;
  if (!ownerRulesBannerState) {
    banner.classList.add('hidden');
    return;
  }
  banner.classList.remove('hidden');
  const titleEl = $('ownerRulesBannerTitle');
  const textEl = $('ownerRulesBannerText');
  const checkCmdEl = $('ownerRulesCheckCmd');
  const acctEmail = ownerAuthState?.user?.email || '<owner-email>';
  const pathText = ownerRulesBannerState.path ? ` on /${ownerRulesBannerState.path.replace(/^\/+/, '')}` : '';
  if (titleEl) {
    titleEl.textContent = ownerRulesBannerState.title || 'Firestore Rules or Token Claim Required';
  }
  if (textEl) {
    textEl.textContent = `Firestore denied access${pathText}. Deploy the latest rules to project vansh-cuisine-360 and confirm ${acctEmail} holds the verified role: "owner" custom claim, then refresh token claims.`;
  }
  if (checkCmdEl) {
    checkCmdEl.textContent = `node scripts/set-staff-claim.mjs --check ${acctEmail}`;
  }
}

function showOwnerRulesBanner(err, fallbackPath = '') {
  ownerRulesBannerState = {
    title: 'Firestore Permission Denied — Action Needed',
    path: extractErrorPath(err, fallbackPath),
    at: Date.now()
  };
  renderOwnerRulesBanner();
  const dot = document.querySelector('#ownerLiveBar .owner-live-dot');
  if (dot) dot.classList.add('is-warning');
  if ($('ownerLiveSyncText')) {
    $('ownerLiveSyncText').textContent = 'Permission error — review banner above';
  }
}

function clearOwnerRulesBanner() {
  ownerRulesBannerState = null;
  renderOwnerRulesBanner();
  const dot = document.querySelector('#ownerLiveBar .owner-live-dot');
  if (dot) dot.classList.remove('is-warning');
  if ($('ownerLiveSyncText')) {
    $('ownerLiveSyncText').textContent = 'Real-time sync active';
  }
}

function renderOwnerDashboard() {
  const authCard = $('ownerAuthCard');
  const verifyCard = $('ownerVerifyCard');
  const shell = $('ownerAppShell');
  const syncBadge = $('ownerSyncStatus');
  const logoutBtn = $('ownerLogoutBtn');
  const openTabLink = $('ownerOpenTabLink');
  if (!authCard || !shell) return;

  if (openTabLink && typeof window !== 'undefined') {
    const inIframe = isInsidePreviewIframe();
    openTabLink.classList.toggle('hidden', !inIframe);
    if (inIframe) {
      const targetUrl = new URL(window.location.href);
      targetUrl.hash = '#owner';
      openTabLink.href = targetUrl.toString();
    }
  }

  const isHi = document.documentElement.lang === 'hi';
  const state = ownerAuthState || { status: 'signed_out', role: 'guest', isStaff: false, user: null };
  const perms = getRolePermissions(state.role);

  if (state.isStaff) {
    authCard.classList.add('hidden');
    if (verifyCard) verifyCard.classList.add('hidden');
    if ($('ownerAuthMessage')) $('ownerAuthMessage').classList.add('hidden');
    shell.classList.remove('hidden');
    if (logoutBtn) logoutBtn.classList.remove('hidden');
    if (syncBadge) {
      syncBadge.textContent = `Verified ${perms.label} · ${state.user?.email || ''}`;
    }
  } else if (state.status === 'customer_signed_in' && state.user && !state.isAnonymous) {
    authCard.classList.add('hidden');
    if (verifyCard) verifyCard.classList.remove('hidden');
    shell.classList.add('hidden');
    if (logoutBtn) logoutBtn.classList.remove('hidden');
    if ($('ownerVerifyHeading')) {
      $('ownerVerifyHeading').textContent = state.claimStatus === 'unauthorized_claim'
        ? `Unauthorized Staff Role Claim ("${state.rawRole}")`
        : 'Signed In as Customer Account — Missing Staff Claim';
    }
    if ($('ownerVerifyText')) {
      $('ownerVerifyText').textContent = state.claimStatus === 'unauthorized_claim'
        ? `Signed in as ${state.user.email} with unrecognized claim role="${state.rawRole}". Allowed server-assigned claims are owner, manager, kitchen, waiter, or delivery.`
        : `Signed in as ${state.user.email} without a Firebase Auth staff custom claim (owner, manager, kitchen, waiter, or delivery). Ask the restaurant Owner or run "node scripts/set-staff-claim.mjs ${state.user.email} owner", then click "Refresh Token Claims".`;
    }
    if (syncBadge) {
      syncBadge.textContent = isHi ? 'कस्टम क्लेम आवश्यक' : 'Staff Custom Claim Required';
    }
    return;
  } else {
    authCard.classList.remove('hidden');
    if (verifyCard) verifyCard.classList.add('hidden');
    shell.classList.add('hidden');
    if (logoutBtn) logoutBtn.classList.add('hidden');
    if (state.status === 'auth_error' && $('ownerAuthMessage')) {
      $('ownerAuthMessage').textContent = formatOwnerAuthError(state.errorCode, state.errorMessage);
      $('ownerAuthMessage').classList.remove('hidden');
      $('ownerAuthMessage').classList.add('status-error');
    }
    if (syncBadge) {
      syncBadge.textContent = isHi ? 'स्टाफ़ लॉगिन आवश्यक' : 'Staff Sign-In Required';
    }
    return;
  }

  // Enforce role-based tab & KPI visibility (Master Menu & Daily Offers strictly Owner-only)
  const isVerifiedOwner = Boolean(state.isOwner && perms.canManageMenu);
  const tabAllowed = {
    orders: true,
    parties: perms.canViewParties,
    ledger: perms.canViewBills,
    invoices: perms.canManageInvoices,
    menu: isVerifiedOwner,
    offers: isVerifiedOwner,
    roles: perms.canViewRoles,
    settings: perms.canManageSettings
  };
  if (!tabAllowed[activeOwnerTab]) {
    activeOwnerTab = 'orders';
  }
  document.querySelectorAll('[data-owner-tab]').forEach(btn => {
    const key = btn.dataset.ownerTab || 'orders';
    const allowed = Boolean(tabAllowed[key]);
    btn.classList.toggle('hidden', !allowed);
    const active = allowed && key === activeOwnerTab;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  if ($('ownerKpiTablesCard')) $('ownerKpiTablesCard').classList.toggle('hidden', !perms.canViewFloor);
  if ($('ownerFloorSection')) $('ownerFloorSection').classList.toggle('hidden', !perms.canViewFloor);
  if ($('ownerKpiBillsCard')) $('ownerKpiBillsCard').classList.toggle('hidden', !perms.canViewBills);
  if ($('ownerKpiRevCard')) $('ownerKpiRevCard').classList.toggle('hidden', !perms.canViewBills);
  if ($('ownerExportCsvBtn')) $('ownerExportCsvBtn').classList.toggle('hidden', !perms.canExportLedger);

  // Sync top live-tracking controls (Sound / Auto-Flow / Banner)
  renderOwnerRulesBanner();
  const dict = getLangDict();
  if ($('ownerSoundToggle')) {
    $('ownerSoundToggle').setAttribute('aria-pressed', String(soundAlertEnabled));
    $('ownerSoundToggle').textContent = soundAlertEnabled ? dict.soundOn : dict.soundOff;
  }
  if ($('ownerAutoFlowToggle')) {
    $('ownerAutoFlowToggle').setAttribute('aria-pressed', String(autoFlowEnabled));
    $('ownerAutoFlowToggle').textContent = autoFlowEnabled ? dict.autoFlowOn : dict.autoFlowOff;
    $('ownerAutoFlowToggle').classList.toggle('hidden', !perms.canAdvanceTo.length);
  }
  const liveDot = document.querySelector('#ownerLiveBar .owner-live-dot');
  if (liveDot) liveDot.classList.toggle('is-warning', Boolean(ownerRulesBannerState));
  if ($('ownerLiveSyncText')) {
    $('ownerLiveSyncText').textContent = ownerRulesBannerState
      ? (isHi ? 'अनुमति त्रुटि — ऊपर दिया गया बैनर देखें' : 'Permission error — review banner above')
      : (isHi ? 'लाइव फ़ायरस्टोर सिंक सक्रिय' : 'Real-time sync active');
  }

  // Authenticated Staff Metrics & Panes
  const visibleOrders = perms.canViewAllOrderTypes
    ? activeOrders
    : activeOrders.filter(o => o.orderType === 'Home Delivery');
  const ownerDate = $('ownerLedgerDate') ? $('ownerLedgerDate').value : '';
  const stats = computeDailySalesStats(visibleOrders, completedBills, ownerDate);

  // Merge computed dine-in states with real-time Firestore /tables snapshots
  const mergedTableMap = computeTableStatusMap(activeOrders, completedBills);
  let liveOccupiedCount = 0;
  for (let n = 1; n <= TABLE_COUNT; n++) {
    const cloudTable = cloudTablesMap[n];
    if (!mergedTableMap[n].order && !mergedTableMap[n].bill && cloudTable && cloudTable.status && cloudTable.status !== 'available') {
      mergedTableMap[n] = {
        ...mergedTableMap[n],
        state: cloudTable.status,
        occupied: cloudTable.status !== 'completed'
      };
    }
    if (mergedTableMap[n].occupied) liveOccupiedCount += 1;
  }

  if ($('ownerKpiOrdersVal')) $('ownerKpiOrdersVal').textContent = String(stats.activeTotal);
  if ($('ownerKpiOrdersSub')) {
    $('ownerKpiOrdersSub').textContent = isHi
      ? `${stats.receivedCount} नए · ${stats.confirmedCount} पुष्ट · ${stats.preparingCount} बन रहे · ${stats.readyCount} तैयार · ${stats.servedCount} सर्व`
      : `${stats.receivedCount} Rec · ${stats.confirmedCount} Conf · ${stats.preparingCount} Prep · ${stats.readyCount} Ready · ${stats.servedCount} Served`;
  }
  if ($('ownerKpiTablesVal')) $('ownerKpiTablesVal').textContent = `${liveOccupiedCount} / ${TABLE_COUNT}`;
  if ($('ownerKpiTablesSub')) {
    const freeTables = Math.max(0, TABLE_COUNT - liveOccupiedCount);
    $('ownerKpiTablesSub').textContent = isHi ? `${freeTables} खाली टेबल` : `${freeTables} Available`;
  }
  if ($('ownerKpiBillsVal')) $('ownerKpiBillsVal').textContent = String(stats.completedCount);
  if ($('ownerKpiSettledSub')) {
    $('ownerKpiSettledSub').textContent = isHi
      ? `${stats.settledCount} पूर्ण · ${stats.pendingCount} बकाया`
      : `${stats.settledCount} Settled · ${stats.pendingCount} Pending`;
  }
  if ($('ownerKpiRevVal')) $('ownerKpiRevVal').textContent = formatMoney(stats.revenue);
  if ($('ownerKpiPendingCount')) {
    $('ownerKpiPendingCount').textContent = isHi
      ? `बकाया: ${formatMoney(stats.pendingAmount)} (${stats.pendingCount})`
      : `Pending: ${formatMoney(stats.pendingAmount)} (${stats.pendingCount})`;
  }

  // Toggle active Staff/Owner sub-pane
  const panes = {
    orders: $('ownerPaneOrders'),
    parties: $('ownerPaneParties'),
    ledger: $('ownerPaneLedger'),
    invoices: $('ownerPaneInvoices'),
    menu: $('ownerPaneMenu'),
    offers: $('ownerPaneOffers'),
    roles: $('ownerPaneRoles'),
    settings: $('ownerPaneSettings')
  };
  Object.entries(panes).forEach(([key, el]) => {
    if (el) el.classList.toggle('hidden', activeOwnerTab !== key || !tabAllowed[key]);
  });

  // 1. Live Orders Pane — 12-Table Live Floor Map + Stage-Filtered KOT Grid
  const ownerMapHost = $('ownerTableMap');
  if (ownerMapHost && perms.canViewFloor) {
    ownerMapHost.replaceChildren();
    for (let n = 1; n <= TABLE_COUNT; n++) {
      const info = mergedTableMap[n];
      const btn = document.createElement('button');
      btn.type = 'button';
      const cssState =
        info.state === 'bill_pending'
          ? ' occupied bill-pending'
          : info.state === 'ready'
            ? ' occupied ready'
            : info.state === 'completed'
              ? ' completed'
              : info.occupied
                ? ' occupied'
                : '';
      btn.className = 't-box' + cssState + (ownerKdsTableFilter === n ? ' selected-table' : '');
      btn.dataset.ownerTableTile = String(n);
      btn.dataset.tableState = info.state;
      btn.setAttribute('aria-label', `Table ${n}, ${getLocalizedTableStateLabel(info.state)}`);

      const title = document.createElement('strong');
      title.textContent = isHi ? `टेबल ${n}` : `Table ${n}`;

      const sub = document.createElement('span');
      if (info.order) {
        sub.textContent = `${info.order.id} · ${getLocalizedTableStateLabel(info.state)}`;
      } else if (info.bill) {
        sub.textContent = `${info.bill.billNumber || info.bill.id} · ${getLocalizedTableStateLabel(info.state)}`;
      } else {
        sub.textContent = getLocalizedTableStateLabel(info.state);
      }

      btn.append(title, sub);
      btn.addEventListener('click', () => {
        if (info.order) {
          ownerKdsTableFilter = ownerKdsTableFilter === n ? null : n;
          renderOwnerDashboard();
        } else if (info.bill && perms.canViewBills) {
          openBillModal(info.bill.id);
        } else {
          toast(isHi ? `टेबल ${n} अभी खाली है` : `Table ${n} is currently available`);
        }
      });
      ownerMapHost.append(btn);
    }
  }
  if ($('ownerClearTableFilterBtn')) {
    $('ownerClearTableFilterBtn').classList.toggle('hidden', ownerKdsTableFilter === null);
  }

  document.querySelectorAll('[data-owner-kds-filter]').forEach(btn => {
    const active = (btn.dataset.ownerKdsFilter || 'all') === ownerKdsStatusFilter;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  const ordersHost = $('ownerOrdersList');
  if (ordersHost) {
    ordersHost.replaceChildren();
    const sourceList = ownerKdsStatusFilter === 'completed' ? completedBills : visibleOrders;
    const filteredOrders = sourceList.filter(o => {
      const status = normalizeOrderStatus(o.status);
      const statusOk = ownerKdsStatusFilter === 'all' || status === ownerKdsStatusFilter;
      const tableOk = ownerKdsTableFilter === null || o.tableNumber === ownerKdsTableFilter;
      return statusOk && tableOk;
    });
    if (!filteredOrders.length) {
      const empty = document.createElement('div');
      empty.className = 'panel kitchen-empty';
      empty.textContent = isHi
        ? 'इस फ़िल्टर में कोई ऑर्डर नहीं है। नए ग्राहक ऑर्डर स्वतः यहाँ दिखाई देंगे।'
        : 'No matching orders in this filter right now. New Firestore orders appear here automatically.';
      ordersHost.append(empty);
    } else {
      filteredOrders.forEach(o => {
        ordersHost.append(buildTicketCardElement(o, { showCustomerContact: true }));
      });
    }
  }

  // 2. Party Enquiries Pane (Owner & Manager)
  const partiesHost = $('ownerPartiesList');
  if (partiesHost && perms.canViewParties) {
    partiesHost.replaceChildren();
    if (!partyEnquiries.length) {
      const empty = document.createElement('div');
      empty.className = 'panel kitchen-empty';
      empty.textContent = isHi
        ? 'अभी कोई पार्टी पूछताछ नहीं है।'
        : 'No party enquiries received yet.';
      partiesHost.append(empty);
    } else {
      partyEnquiries.forEach(p => {
        const card = document.createElement('article');
        card.className = 'kds-card';

        const top = document.createElement('div');
        top.className = 'kds-top';
        const left = document.createElement('div');
        const title = document.createElement('strong');
        title.className = 'kds-title';
        title.textContent = `${p.partyType} · ${p.customerName}`;
        const meta = document.createElement('div');
        meta.className = 'kds-meta';
        meta.textContent = `${p.id} · ${p.eventDate} · ${p.guestCount} guests · ${p.phone}`;
        left.append(title, meta);

        const stBadge = document.createElement('span');
        stBadge.className = 'kds-status-label';
        stBadge.textContent = getLocalizedPartyStatusLabel(p.status).toUpperCase();
        top.append(left, stBadge);
        card.append(top);

        if (p.foodPreferences) {
          const pref = document.createElement('p');
          pref.className = 'muted small-note';
          pref.style.margin = '0';
          pref.textContent = `Food: ${p.foodPreferences}`;
          card.append(pref);
        }
        if (p.specialRequirements) {
          const req = document.createElement('p');
          req.className = 'muted small-note';
          req.style.margin = '0';
          req.textContent = `Notes: ${p.specialRequirements}`;
          card.append(req);
        }

        const actions = document.createElement('div');
        actions.className = 'kds-actions';

        const select = document.createElement('select');
        select.className = 'party-status-select';
        select.setAttribute('aria-label', `Update status for ${p.customerName}`);
        ALLOWED_PARTY_STATUSES.forEach(st => {
          const opt = document.createElement('option');
          opt.value = st;
          opt.textContent = getLocalizedPartyStatusLabel(st);
          if (st === p.status) opt.selected = true;
          select.append(opt);
        });
        select.addEventListener('change', () => {
          const res = updatePartyEnquiryStatusList(partyEnquiries, p.id, select.value);
          if (!res.updated) return;
          partyEnquiries = res.enquiries;
          persistOpsState(true);
          if (window.VC360Firebase && perms.canManageParties) {
            window.VC360Firebase.updatePartyEnquiryStatus(p.id, select.value).catch(err => {
              if (isPermissionDeniedError(err)) {
                showOwnerRulesBanner(err, `partyEnquiries/${p.id}`);
              } else {
                toast(isHi ? 'क्लाउड सिंक विफल — स्थानीय रूप से सहेजा गया' : 'Cloud sync failed — status saved locally');
              }
            });
          }
          renderOwnerDashboard();
          toast(`${p.id} → ${getLocalizedPartyStatusLabel(select.value)}`);
        });

        const callLink = document.createElement('a');
        callLink.className = 'outline sm-btn';
        callLink.href = `tel:${p.phone}`;
        callLink.textContent = isHi ? 'कॉल करें' : 'Call Guest';

        actions.append(select, callLink);
        card.append(actions);
        partiesHost.append(card);
      });
    }
  }

  // 3. Ledger Pane
  if (perms.canViewBills) {
    renderBillsListInto($('ownerBillsList'), filterBillsByDate(completedBills, ownerDate));
  }

  // 3B. WhatsApp & Digital Invoices Pane (Owner & Manager)
  if (perms.canManageInvoices) {
    if (state.user && waStatusCheckedForUid !== state.user.uid) {
      waStatusCheckedForUid = state.user.uid;
      refreshWhatsAppApiStatus(true);
    }
    renderOwnerInvoicesPane();
  }

  // 3C. Owner Master Menu & Daily Offers Manager (strictly Owner custom claim only)
  if (isVerifiedOwner) {
    renderOwnerMenuManagement();
    renderOwnerOffersManager();
  }

  // 4. Settings Form sync (Owner)
  if ($('settingTaxPercent') && document.activeElement !== $('settingTaxPercent')) {
    $('settingTaxPercent').value = String(restaurantSettings.taxPercent || 0);
  }
  if ($('settingGstNumber') && document.activeElement !== $('settingGstNumber')) {
    $('settingGstNumber').value = String(restaurantSettings.gstNumber || '');
  }
  if ($('settingPromoHeadline') && document.activeElement !== $('settingPromoHeadline')) {
    $('settingPromoHeadline').value = String(restaurantSettings.promoHeadline || '');
  }
  if ($('settingPromoActive')) $('settingPromoActive').checked = Boolean(restaurantSettings.promoActive);
  if ($('settingWaAutoInvoice')) $('settingWaAutoInvoice').checked = restaurantSettings.whatsappAutoInvoice !== false;
  if ($('settingAutoFlow')) $('settingAutoFlow').checked = Boolean(restaurantSettings.autoFlowDefault);
  if ($('settingSoundAlert')) $('settingSoundAlert').checked = Boolean(restaurantSettings.soundDefault);
}

// ==================== OWNER MASTER MENU CONTROL & DAILY OFFER STUDIO (OWNER-ONLY) ====================

function syncOwnerCategoryOptions(selectId, includeAll = false) {
  const select = $(selectId);
  if (!select) return;
  const currentVal = select.value;
  const opts = [];
  if (includeAll) {
    const allOpt = document.createElement('option');
    allOpt.value = 'All';
    allOpt.textContent = `All ${menuData.categories.length || 27} Categories`;
    opts.push(allOpt);
  }
  (menuData.categories || []).forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    opts.push(opt);
  });
  select.replaceChildren(...opts);
  if (currentVal && Array.from(select.options).some(o => o.value === currentVal)) {
    select.value = currentVal;
  }
}

function updateBulkSelectionCounters() {
  const n = selectedMenuRowIds.size;
  if ($('bulkPriceSelectedCount')) $('bulkPriceSelectedCount').textContent = String(n);
  if ($('bulkImgSelectedCount')) $('bulkImgSelectedCount').textContent = String(n);
}

function renderOwnerMenuManagement() {
  if (!ownerAuthState.isOwner || ownerAuthState.role !== 'owner') return;

  syncOwnerCategoryOptions('ownerMenuCategoryFilter', true);
  syncOwnerCategoryOptions('dishEditCategory', false);

  const items = menuData.items || [];
  const totalCount = items.length;
  const activeCount = items.filter(d => d.isActive !== false && d.inStock !== false).length;
  const inactiveCount = totalCount - activeCount;
  const discountedCount = items.filter(d => d.hasDiscount).length;
  const imgCoverage = computeUniqueImageCoverage(items, uniqueDishImageManifest, menuCatalogOverrides);

  if ($('menuKpiTotal')) $('menuKpiTotal').textContent = String(totalCount);
  if ($('menuKpiCats')) $('menuKpiCats').textContent = `${menuData.categories.length} Categories`;
  if ($('menuKpiActive')) $('menuKpiActive').textContent = String(activeCount);
  if ($('menuKpiInactive')) $('menuKpiInactive').textContent = `${inactiveCount} Hidden / Out of stock`;
  if ($('menuKpiDiscounted')) $('menuKpiDiscounted').textContent = String(discountedCount);
  if ($('menuKpiCustomImg')) $('menuKpiCustomImg').textContent = `${imgCoverage.uniqueReadyCount} / ${imgCoverage.total}`;
  if ($('menuKpiCustomImgSub')) {
    $('menuKpiCustomImgSub').textContent = `${imgCoverage.pendingCount} pending · ${imgCoverage.customUploadedCount} owner uploads`;
  }

  const query = $('ownerMenuSearch') ? $('ownerMenuSearch').value : '';
  const catFilter = $('ownerMenuCategoryFilter') ? $('ownerMenuCategoryFilter').value : 'All';
  const statusFilter = $('ownerMenuStatusFilter') ? $('ownerMenuStatusFilter').value : 'all';
  const sort = $('ownerMenuSort') ? $('ownerMenuSort').value : 'default';

  let rows = filterAndSortMenu(items, { category: catFilter, query, sort, includeInactive: true });
  if (statusFilter === 'active') {
    rows = rows.filter(d => d.isActive !== false && d.inStock !== false);
  } else if (statusFilter === 'inactive') {
    rows = rows.filter(d => d.isActive === false || d.inStock === false);
  } else if (statusFilter === 'discounted') {
    rows = rows.filter(d => d.hasDiscount);
  } else if (statusFilter === 'custom_img') {
    rows = rows.filter(d => Boolean(d.imageUrl));
  } else if (statusFilter === 'unique_verified') {
    rows = rows.filter(d => Boolean(getDishVisual(d).isUnique));
  } else if (statusFilter === 'needs_unique_img') {
    rows = rows.filter(d => !getDishVisual(d).isUnique);
  }

  if ($('ownerMenuCountNote')) {
    $('ownerMenuCountNote').textContent = `Showing ${rows.length} of ${totalCount} dishes across ${menuData.categories.length} categories · ${imgCoverage.uniqueReadyCount}/${imgCoverage.total} unique photos`;
  }

  const selectAllEl = $('ownerMenuSelectAll');
  if (selectAllEl) {
    selectAllEl.checked = rows.length > 0 && rows.every(r => selectedMenuRowIds.has(r.id));
  }
  updateBulkSelectionCounters();

  const tbody = $('ownerMenuTableBody');
  if (tbody) {
    const trNodes = rows.map(dish => {
      const tr = document.createElement('tr');

      // 1. Dish + Checkbox
      const tdDish = document.createElement('td');
      const wrap = document.createElement('div');
      wrap.className = 'owner-dish-cell';
      const label = document.createElement('label');
      label.className = 'checkbox-inline';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = selectedMenuRowIds.has(dish.id);
      cb.setAttribute('aria-label', `Select ${dish.name}`);
      cb.addEventListener('change', () => {
        if (cb.checked) selectedMenuRowIds.add(dish.id);
        else selectedMenuRowIds.delete(dish.id);
        updateBulkSelectionCounters();
      });
      const strong = document.createElement('strong');
      strong.textContent = dish.name;
      label.append(cb, strong);

      const sub = document.createElement('small');
      sub.textContent = [dish.id, dish.nameHi, dish.specialTags?.join(', ')].filter(Boolean).join(' · ');
      wrap.append(label, sub);
      tdDish.append(wrap);

      // 2. Category
      const tdCat = document.createElement('td');
      tdCat.textContent = dish.category;

      // 3. Image + Unique Status indicator
      const tdImg = document.createElement('td');
      const visual = getDishVisual(dish);
      const img = document.createElement('img');
      img.className = 'owner-dish-thumb';
      img.src = visual.srcSm || visual.src;
      img.alt = dish.name;
      img.width = 48;
      img.height = 38;
      img.loading = 'lazy';
      const imgFlag = document.createElement('small');
      imgFlag.className = 'muted';
      imgFlag.style.display = 'block';
      imgFlag.textContent = visual.isUnique ? 'Unique' : 'Shared';
      tdImg.append(img, imgFlag);

      // 4. Regular Price
      const tdReg = document.createElement('td');
      tdReg.className = 'num';
      tdReg.textContent = dish.priceType === 'MRP' ? 'MRP' : formatMoney(dish.regularPrice ?? dish.price);

      // 5. Offer Price / Live Selling Price
      const tdOffer = document.createElement('td');
      tdOffer.className = 'num';
      if (dish.priceType === 'MRP') {
        tdOffer.textContent = 'MRP';
      } else if (dish.hasDiscount) {
        const strongOffer = document.createElement('strong');
        strongOffer.textContent = `${formatMoney(dish.price)} (${dish.discountPercent}% OFF)`;
        tdOffer.append(strongOffer);
      } else {
        tdOffer.textContent = '—';
      }

      // 6. Status
      const tdStatus = document.createElement('td');
      const pill = document.createElement('span');
      const ok = dish.isActive !== false && dish.inStock !== false;
      pill.className = 'owner-status-pill' + (ok ? '' : ' is-inactive');
      pill.textContent = dish.isActive === false
        ? 'Hidden'
        : dish.inStock === false
          ? 'Out of Stock'
          : 'Active';
      tdStatus.append(pill);

      // 7. Action
      const tdAct = document.createElement('td');
      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'outline sm-btn';
      editBtn.textContent = 'Edit';
      editBtn.setAttribute('aria-label', `Edit ${dish.name}`);
      editBtn.addEventListener('click', () => openDishEditorModal(dish.id, editBtn));
      tdAct.append(editBtn);

      tr.append(tdDish, tdCat, tdImg, tdReg, tdOffer, tdStatus, tdAct);
      return tr;
    });
    tbody.replaceChildren(...trNodes);
  }

  // Render Backups list
  const backupsHost = $('ownerMenuBackupsList');
  if (backupsHost) {
    if (!menuBackupsList.length) {
      const empty = document.createElement('p');
      empty.className = 'muted small-note';
      empty.style.margin = '0';
      empty.textContent = 'No menu snapshots yet. Create a Snapshot or run a Bulk Price Update.';
      backupsHost.replaceChildren(empty);
    } else {
      const nodes = menuBackupsList.slice(0, 10).map(bk => {
        const row = document.createElement('div');
        row.className = 'owner-history-row';
        const info = document.createElement('div');
        const t = document.createElement('strong');
        t.textContent = bk.label || bk.id;
        const m = document.createElement('small');
        m.className = 'muted';
        m.style.display = 'block';
        const dt = bk.createdAt ? new Date(bk.createdAt).toLocaleString('en-IN') : '';
        m.textContent = `${bk.overrideCount ?? 0} overrides · ${dt}`;
        info.append(t, m);

        const rbBtn = document.createElement('button');
        rbBtn.type = 'button';
        rbBtn.className = 'outline sm-btn';
        rbBtn.textContent = 'Restore';
        rbBtn.addEventListener('click', () => handleRestoreBackup(bk));
        row.append(info, rbBtn);
        return row;
      });
      backupsHost.replaceChildren(...nodes);
    }
  }

  // Render Audit Trail
  const auditHost = $('ownerMenuAuditList');
  if (auditHost) {
    if (!menuAuditLogsList.length) {
      const empty = document.createElement('p');
      empty.className = 'muted small-note';
      empty.style.margin = '0';
      empty.textContent = 'No menu audit entries recorded yet.';
      auditHost.replaceChildren(empty);
    } else {
      const nodes = menuAuditLogsList.slice(0, 12).map(lg => {
        const row = document.createElement('div');
        row.className = 'owner-history-row';
        const info = document.createElement('div');
        const t = document.createElement('strong');
        t.textContent = lg.summary || lg.action || 'Menu update';
        const m = document.createElement('small');
        m.className = 'muted';
        m.style.display = 'block';
        const dt = lg.createdAt ? new Date(lg.createdAt).toLocaleString('en-IN') : '';
        m.textContent = `${lg.actorEmail || 'Owner'}${dt ? ` · ${dt}` : ''}`;
        info.append(t, m);
        const tag = document.createElement('small');
        tag.className = 'muted';
        tag.textContent = `${lg.affectedCount ?? 1} item(s)`;
        row.append(info, tag);
        return row;
      });
      auditHost.replaceChildren(...nodes);
    }
  }
}

async function handleRestoreBackup(bk) {
  if (!ownerAuthState.isOwner || ownerAuthState.role !== 'owner') return;
  try {
    const targetMap = JSON.parse(bk.overridesJson || '{}');
    menuCatalogOverrides = targetMap && typeof targetMap === 'object' ? targetMap : {};
    const audit = {
      id: `MLOG-${Date.now().toString(36)}`,
      action: 'rollback_backup',
      summary: `Restored backup: ${bk.label || bk.id}`,
      affectedCount: Object.keys(menuCatalogOverrides).length || 181,
      actorEmail: ownerAuthState.user?.email || '',
      createdAt: Date.now()
    };
    menuAuditLogsList = [audit, ...menuAuditLogsList].slice(0, 40);
    saveCatalogLocalCache();
    rebuildLiveCatalog({ reRender: true });
    if (window.VC360Firebase && typeof window.VC360Firebase.restoreMenuBackup === 'function') {
      await window.VC360Firebase.restoreMenuBackup(menuCatalogOverrides, audit);
    }
    toast(`Menu restored to snapshot "${bk.label || bk.id}"`);
  } catch (err) {
    toast(err?.message || 'Could not restore backup');
  }
}

function renderDishGalleryThumbs() {
  const host = $('dishEditGalleryThumbs');
  if (!host) return;
  const nodes = dishEditTempGallery.map((url, idx) => {
    const wrap = document.createElement('div');
    wrap.className = 'dish-gallery-thumb-wrap';
    const img = document.createElement('img');
    img.src = url;
    img.alt = `Dish gallery photo ${idx + 1}`;
    const rmBtn = document.createElement('button');
    rmBtn.type = 'button';
    rmBtn.className = 'dish-gallery-remove';
    rmBtn.textContent = '×';
    rmBtn.setAttribute('aria-label', `Remove gallery photo ${idx + 1}`);
    rmBtn.addEventListener('click', () => {
      dishEditTempGallery.splice(idx, 1);
      renderDishGalleryThumbs();
    });
    wrap.append(img, rmBtn);
    return wrap;
  });
  host.replaceChildren(...nodes);
}

function openDishEditorModal(dishId, triggerEl = null) {
  if (!ownerAuthState.isOwner || ownerAuthState.role !== 'owner') {
    toast('Only the verified Owner can edit menu dishes.');
    return;
  }
  const modal = $('dishEditorModal');
  const dish = (menuData.items || []).find(d => d.id === dishId);
  if (!modal || !dish) return;

  lastDishEditorTrigger = triggerEl || document.activeElement;
  syncOwnerCategoryOptions('dishEditCategory', false);

  if ($('dishEditorTitle')) $('dishEditorTitle').textContent = `Edit Dish · ${dish.name}`;
  if ($('dishEditId')) $('dishEditId').value = dish.id;
  if ($('dishEditImageUrl')) $('dishEditImageUrl').value = dish.imageUrl || '';
  if ($('dishEditImageSha256')) $('dishEditImageSha256').value = menuCatalogOverrides[dish.id]?.imageSha256 || '';
  if ($('dishEditPreviewImg')) $('dishEditPreviewImg').src = getDishVisual(dish).src;
  if ($('dishEditName')) $('dishEditName').value = dish.name || '';
  if ($('dishEditNameHi')) $('dishEditNameHi').value = dish.nameHi || '';
  if ($('dishEditCategory')) $('dishEditCategory').value = dish.category || '';
  if ($('dishEditPriceType')) $('dishEditPriceType').value = dish.priceType === 'MRP' ? 'MRP' : 'fixed';
  if ($('dishEditRegularPrice')) $('dishEditRegularPrice').value = dish.regularPrice || dish.basePrice || '';
  if ($('dishEditPrice')) $('dishEditPrice').value = dish.basePrice ?? dish.price ?? '';
  if ($('dishEditOfferPrice')) $('dishEditOfferPrice').value = dish.offerPrice || '';
  if ($('dishEditVegLabel')) $('dishEditVegLabel').value = dish.vegLabel || 'Pure Veg';
  if ($('dishEditPortion')) $('dishEditPortion').value = dish.portionSize || '';
  if ($('dishEditPrepMins')) $('dishEditPrepMins').value = String(dish.prepMinutes || 15);
  if ($('dishEditDesc')) $('dishEditDesc').value = dish.description || '';
  if ($('dishEditDescHi')) $('dishEditDescHi').value = dish.descriptionHi || '';
  if ($('dishEditActive')) $('dishEditActive').checked = dish.isActive !== false;
  if ($('dishEditInStock')) $('dishEditInStock').checked = dish.inStock !== false;
  if ($('dishEditBestseller')) $('dishEditBestseller').checked = Boolean(dish.isBestseller);
  if ($('dishEditFeatured')) $('dishEditFeatured').checked = Boolean(dish.isFeatured);
  if ($('dishEditFileInput')) $('dishEditFileInput').value = '';
  if ($('dishEditGalleryInput')) $('dishEditGalleryInput').value = '';
  if ($('dishEditorStatus')) $('dishEditorStatus').classList.add('hidden');
  if ($('dishEditPriceRow')) $('dishEditPriceRow').classList.toggle('hidden', dish.priceType === 'MRP');

  const tagSet = new Set(Array.isArray(dish.specialTags) ? dish.specialTags : []);
  document.querySelectorAll('#dishEditTagsWrap input[name="dishTag"]').forEach(cb => {
    cb.checked = tagSet.has(cb.value);
  });

  dishEditTempGallery = Array.isArray(dish.galleryImages) ? dish.galleryImages.slice() : [];
  renderDishGalleryThumbs();

  modal.classList.remove('hidden');
  if ($('dishEditName')) $('dishEditName').focus();
}

function closeDishEditorModal() {
  const modal = $('dishEditorModal');
  if (modal && !modal.classList.contains('hidden')) {
    modal.classList.add('hidden');
    if (lastDishEditorTrigger && typeof lastDishEditorTrigger.focus === 'function') {
      lastDishEditorTrigger.focus();
    }
    lastDishEditorTrigger = null;
  }
}

function syncOfferDishSelectOptions(filterText = '') {
  const select = $('offerDishSelect');
  if (!select) return;
  const currentVal = select.value;
  const q = String(filterText || '').trim().toLowerCase();
  const candidates = (menuData.items || []).filter(item => {
    if (item.priceType === 'MRP') return false;
    if (!q) return true;
    return `${item.name} ${item.nameHi || ''} ${item.category} ${item.id}`.toLowerCase().includes(q);
  });
  const opts = candidates.map(item => {
    const opt = document.createElement('option');
    opt.value = item.id;
    const baseP = item.regularPrice || item.basePrice || item.price;
    opt.textContent = `${item.name} (${item.category} · ${formatMoney(baseP)})`;
    return opt;
  });
  select.replaceChildren(...opts);
  if (currentVal && Array.from(select.options).some(o => o.value === currentVal)) {
    select.value = currentVal;
  }
}

function formatDatetimeLocalValue(ts) {
  const d = new Date(Number(ts || Date.now()));
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function buildOfferCandidateFromForm() {
  const dishId = $('offerDishSelect') ? $('offerDishSelect').value : '';
  const dish = (menuData.items || []).find(d => d.id === dishId);
  if (!dish || dish.priceType === 'MRP') return { error: 'Select a valid fixed-price dish for this offer.' };

  const origPrice = Number(dish.regularPrice || dish.basePrice || dish.price || 0);
  const discType = $('offerDiscountType') && $('offerDiscountType').value === 'fixed' ? 'fixed' : 'percent';
  const discVal = Number($('offerDiscountValue') ? $('offerDiscountValue').value : 0);
  const calc = calculateOfferPricing(origPrice, discType, discVal);
  if (!calc.valid) {
    return { error: 'Discount value must produce an offer price at least ₹1 lower than regular price.' };
  }

  const startStr = $('offerStartAt') ? $('offerStartAt').value : '';
  const expStr = $('offerExpiresAt') ? $('offerExpiresAt').value : '';
  const startAt = startStr ? new Date(startStr).getTime() : Date.now();
  const expiresAt = expStr ? new Date(expStr).getTime() : Date.now() + 86400000;
  if (!Number.isFinite(startAt) || !Number.isFinite(expiresAt) || expiresAt <= startAt) {
    return { error: 'Expiry date & time must be strictly after Start date & time.' };
  }

  const maxQty = Math.max(1, Math.min(10000, Math.round(Number($('offerMaxQty')?.value || 50))));
  const editId = $('offerEditId') ? $('offerEditId').value.trim() : '';
  const existing = editId ? dailyOffersList.find(o => o.id === editId) : null;

  return {
    dish,
    offer: {
      id: editId || `OFFER-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
      offerType: $('offerTypeSelect') ? $('offerTypeSelect').value : DAILY_OFFER_TYPES[0],
      dishId: dish.id,
      dishName: dish.name,
      dishNameHi: dish.nameHi || '',
      category: dish.category,
      originalPrice: calc.originalPrice,
      discountType: discType,
      discountValue: Math.round(discVal),
      offerPrice: calc.offerPrice,
      discountPercent: calc.discountPercent,
      promoNote: sanitizeText($('offerPromoNote')?.value || '', 180),
      promoNoteHi: sanitizeText($('offerPromoNoteHi')?.value || '', 180),
      imageUrl: dish.imageUrl || getDishVisual(dish).src,
      startAt,
      expiresAt,
      maxQty,
      remainingQty: existing ? Math.min(maxQty, Number(existing.remainingQty ?? maxQty)) : maxQty,
      active: Boolean($('offerActiveToggle')?.checked)
    }
  };
}

function updateOfferLivePreview() {
  const host = $('ownerOfferLivePreview');
  const priceBox = $('offerComputedPreview');
  if (!host) return;
  const res = buildOfferCandidateFromForm();
  if (res.error) {
    if (priceBox) priceBox.value = '—';
    const p = document.createElement('p');
    p.className = 'muted small-note';
    p.textContent = res.error;
    host.replaceChildren(p);
    return;
  }
  if (priceBox) {
    priceBox.value = `${formatMoney(res.offer.offerPrice)} (${res.offer.discountPercent}% OFF ${formatMoney(res.offer.originalPrice)})`;
  }
  host.replaceChildren(buildDailyOfferCardElement(res.offer, res.dish, { isPreview: true }));
}

function resetOwnerOfferForm() {
  if ($('offerEditId')) $('offerEditId').value = '';
  if ($('offerFormTitle')) $('offerFormTitle').textContent = 'Create New Daily Offer';
  if ($('saveDailyOfferBtn')) $('saveDailyOfferBtn').textContent = 'Publish Daily Offer';
  if ($('offerDiscountType')) $('offerDiscountType').value = 'percent';
  if ($('offerDiscountValue')) $('offerDiscountValue').value = '15';
  if ($('offerMaxQty')) $('offerMaxQty').value = '50';
  if ($('offerPromoNote')) $('offerPromoNote').value = '';
  if ($('offerPromoNoteHi')) $('offerPromoNoteHi').value = '';
  if ($('offerActiveToggle')) $('offerActiveToggle').checked = true;
  if ($('offerStartAt')) $('offerStartAt').value = formatDatetimeLocalValue(Date.now());
  if ($('offerExpiresAt')) $('offerExpiresAt').value = formatDatetimeLocalValue(Date.now() + 24 * 60 * 60 * 1000);
  if ($('ownerOfferFormStatus')) $('ownerOfferFormStatus').classList.add('hidden');
  updateOfferLivePreview();
}

function renderOwnerOffersManager() {
  if (!ownerAuthState.isOwner || ownerAuthState.role !== 'owner') return;

  syncOfferDishSelectOptions($('offerDishFilterInput') ? $('offerDishFilterInput').value : '');
  if ($('offerStartAt') && !$('offerStartAt').value) {
    $('offerStartAt').value = formatDatetimeLocalValue(Date.now());
  }
  if ($('offerExpiresAt') && !$('offerExpiresAt').value) {
    $('offerExpiresAt').value = formatDatetimeLocalValue(Date.now() + 24 * 60 * 60 * 1000);
  }
  updateOfferLivePreview();

  const host = $('ownerOffersList');
  if (!host) return;
  const nowMs = Date.now();
  const dishMap = new Map((menuData.items || []).map(d => [d.id, d]));

  const filtered = (Array.isArray(dailyOffersList) ? dailyOffersList : []).filter(offer => {
    const st = getOfferLifecycleStatus(offer, nowMs, dishMap.get(offer.dishId));
    if (ownerOfferFilter === 'active') return st === 'active';
    if (ownerOfferFilter === 'scheduled') return st === 'scheduled';
    if (ownerOfferFilter === 'expired') return st !== 'active' && st !== 'scheduled';
    return true;
  });

  if (!filtered.length) {
    const p = document.createElement('p');
    p.className = 'muted small-note';
    p.style.margin = '0';
    p.textContent = 'No Daily Offers match this filter yet.';
    host.replaceChildren(p);
    return;
  }

  const nodes = filtered.map(offer => {
    const dish = dishMap.get(offer.dishId);
    const st = getOfferLifecycleStatus(offer, nowMs, dish);
    const row = document.createElement('div');
    row.className = 'owner-offer-item';

    const main = document.createElement('div');
    main.className = 'owner-offer-item-main';
    const thumb = document.createElement('img');
    thumb.className = 'owner-dish-thumb';
    thumb.src = offer.imageUrl || (dish ? getDishVisual(dish).srcSm || getDishVisual(dish).src : './assets/images/cat-indian-feast-sm.webp');
    thumb.alt = offer.dishName || '';
    thumb.width = 48;
    thumb.height = 38;

    const copy = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = `${offer.offerType} · ${offer.dishName} (${formatMoney(offer.offerPrice)} from ${formatMoney(offer.originalPrice)} · ${offer.discountPercent}% OFF)`;
    const meta = document.createElement('small');
    meta.className = 'muted';
    meta.style.display = 'block';
    meta.textContent = `${st.toUpperCase()} · ${formatOfferValidityLabel(offer, false)} · ${offer.remainingQty ?? offer.maxQty}/${offer.maxQty} left`;
    copy.append(title, meta);
    main.append(thumb, copy);

    const acts = document.createElement('div');
    acts.className = 'owner-offer-item-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'outline sm-btn';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => {
      if ($('offerEditId')) $('offerEditId').value = offer.id;
      if ($('offerFormTitle')) $('offerFormTitle').textContent = `Edit Offer · ${offer.dishName}`;
      if ($('saveDailyOfferBtn')) $('saveDailyOfferBtn').textContent = 'Update Daily Offer';
      if ($('offerTypeSelect')) $('offerTypeSelect').value = offer.offerType || DAILY_OFFER_TYPES[0];
      syncOfferDishSelectOptions('');
      if ($('offerDishSelect')) $('offerDishSelect').value = offer.dishId;
      if ($('offerDiscountType')) $('offerDiscountType').value = offer.discountType === 'fixed' ? 'fixed' : 'percent';
      if ($('offerDiscountValue')) $('offerDiscountValue').value = String(offer.discountValue || offer.discountPercent || 10);
      if ($('offerStartAt')) $('offerStartAt').value = formatDatetimeLocalValue(offer.startAt);
      if ($('offerExpiresAt')) $('offerExpiresAt').value = formatDatetimeLocalValue(offer.expiresAt);
      if ($('offerMaxQty')) $('offerMaxQty').value = String(offer.maxQty || 50);
      if ($('offerPromoNote')) $('offerPromoNote').value = offer.promoNote || '';
      if ($('offerPromoNoteHi')) $('offerPromoNoteHi').value = offer.promoNoteHi || '';
      if ($('offerActiveToggle')) $('offerActiveToggle').checked = Boolean(offer.active);
      updateOfferLivePreview();
      $('ownerOfferForm')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'outline sm-btn';
    toggleBtn.textContent = offer.active ? 'Disable' : 'Enable';
    toggleBtn.addEventListener('click', async () => {
      const nextOffer = { ...offer, active: !offer.active };
      dailyOffersList = dailyOffersList.map(o => (o.id === offer.id ? nextOffer : o));
      const audit = {
        id: `MLOG-${Date.now().toString(36)}`,
        action: nextOffer.active ? 'offer_enabled' : 'offer_disabled',
        summary: `${nextOffer.active ? 'Enabled' : 'Disabled'} offer: ${offer.dishName}`,
        affectedCount: 1,
        actorEmail: ownerAuthState.user?.email || '',
        createdAt: Date.now()
      };
      menuAuditLogsList = [audit, ...menuAuditLogsList].slice(0, 40);
      saveCatalogLocalCache();
      rebuildLiveCatalog({ reRender: true });
      if (window.VC360Firebase && typeof window.VC360Firebase.saveDailyOffer === 'function') {
        await window.VC360Firebase.saveDailyOffer(nextOffer, audit).catch(() => {});
      }
      toast(nextOffer.active ? 'Offer enabled' : 'Offer disabled');
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'danger outline sm-btn';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', async () => {
      dailyOffersList = dailyOffersList.filter(o => o.id !== offer.id);
      const audit = {
        id: `MLOG-${Date.now().toString(36)}`,
        action: 'offer_deleted',
        summary: `Deleted offer: ${offer.dishName}`,
        affectedCount: 1,
        actorEmail: ownerAuthState.user?.email || '',
        createdAt: Date.now()
      };
      menuAuditLogsList = [audit, ...menuAuditLogsList].slice(0, 40);
      saveCatalogLocalCache();
      rebuildLiveCatalog({ reRender: true });
      if (window.VC360Firebase && typeof window.VC360Firebase.deleteDailyOffer === 'function') {
        await window.VC360Firebase.deleteDailyOffer(offer.id, audit).catch(() => {});
      }
      toast('Daily Offer deleted');
    });

    acts.append(editBtn, toggleBtn, delBtn);
    row.append(main, acts);
    return row;
  });

  host.replaceChildren(...nodes);
}

async function refreshWhatsAppApiStatus(silent = false) {
  if (!window.VC360Firebase || !ownerAuthState.isStaff || typeof window.VC360Firebase.getWhatsAppIntegrationStatus !== 'function') {
    waIntegrationStatus = { configured: false, reason: 'not_signed_in', mode: 'fallback_manual', missing: [] };
    renderOwnerInvoicesPane();
    return;
  }
  try {
    const res = await window.VC360Firebase.getWhatsAppIntegrationStatus();
    waIntegrationStatus = res || { configured: false, mode: 'fallback_manual', missing: [] };
  } catch (err) {
    waIntegrationStatus = {
      configured: false,
      mode: 'fallback_manual',
      reason: 'cloud_function_unreachable',
      error: err && err.message ? String(err.message) : 'Cloud Function getWhatsAppIntegrationStatus not deployed yet'
    };
    if (!silent) toast('WhatsApp Cloud API check completed (using local PDF / manual fallback)');
  }
  renderOwnerInvoicesPane();
}

function renderOwnerInvoicesPane() {
  const coexSummary = summarizeCoexistenceState(waIntegrationStatus, waCoexistenceDoc);

  const banner = $('ownerWaConfigBanner');
  if (banner) {
    if (waIntegrationStatus && waIntegrationStatus.configured) {
      const sourceLabel = waIntegrationStatus.credentialSource === 'coexistence_oauth'
        ? `Meta WhatsApp Business Coexistence Connected (${WA_NUMBER_DISPLAY})`
        : 'Meta WhatsApp Business Cloud API Connected';
      banner.textContent = `${sourceLabel} (${waIntegrationStatus.apiVersion || 'v21.0'} · Template: ${waIntegrationStatus.templateName || 'vansh_bill_invoice_pdf'}). Automatic PDF invoice dispatch is active.`;
      banner.classList.remove('status-error');
    } else {
      const missingList = Array.isArray(waIntegrationStatus?.missing) && waIntegrationStatus.missing.length
        ? `Missing WhatsApp Cloud/Coexistence credentials: ${waIntegrationStatus.missing.join(', ')}. `
        : '';
      banner.textContent = `Manual Fallback Mode Active: ${missingList}Real A4 PDF invoices are generated locally, and one-click "Manual WhatsApp ↗" links prefill the customer bill to their WhatsApp number (${WA_NUMBER_DISPLAY} official sender).`;
    }
  }

  // Meta WhatsApp Business App Coexistence panel updates
  if ($('ownerCoexBadge')) {
    $('ownerCoexBadge').textContent = coexSummary.badgeLabel;
    $('ownerCoexBadge').classList.toggle('is-connected', coexSummary.connected);
  }
  if ($('ownerCoexMetaAppId')) $('ownerCoexMetaAppId').textContent = coexSummary.metaAppIdLabel;
  if ($('ownerCoexWabaPhone')) $('ownerCoexWabaPhone').textContent = coexSummary.wabaPhoneLabel;
  if ($('ownerCoexModeVal')) $('ownerCoexModeVal').textContent = coexSummary.modeLabel;
  if ($('ownerCoexSyncStats')) $('ownerCoexSyncStats').textContent = coexSummary.syncLine;
  if ($('coexOAuthCallbackUrl')) $('coexOAuthCallbackUrl').textContent = coexSummary.oauthCallbackUrl;
  if ($('coexWebhookUrl')) $('coexWebhookUrl').textContent = coexSummary.webhookUrl;

  if ($('connectWhatsAppCoexBtn')) {
    const canConnect = Boolean(ownerAuthState.isOwner);
    $('connectWhatsAppCoexBtn').disabled = !canConnect;
    $('connectWhatsAppCoexBtn').textContent = coexSummary.connected
      ? 'Reconnect / Refresh WhatsApp Business'
      : 'Connect WhatsApp Business';
  }
  if ($('resetCoexBridgeBtn')) {
    $('resetCoexBridgeBtn').classList.toggle('hidden', !(coexSummary.connected && ownerAuthState.isOwner));
  }

  // Synthesize display list combining stored invoices and completedBills missing explicit invoice record yet
  const byOrderId = new Map();
  invoicesList.forEach(inv => {
    if (inv && inv.orderId) byOrderId.set(inv.orderId, inv);
  });
  completedBills.forEach(bill => {
    if (bill && bill.id && !byOrderId.has(bill.id)) {
      byOrderId.set(bill.id, buildClientInvoiceRecord(bill, {
        gstNumber: bill.gstNumber || restaurantSettings.gstNumber,
        restaurantLegalName: restaurantSettings.restaurantLegalName,
        deliveryStatus: bill.whatsappStatus || 'fallback_manual'
      }));
    }
  });
  const combinedInvoices = Array.from(byOrderId.values()).sort((a, b) => Number(b.completedAt || b.createdAt || 0) - Number(a.completedAt || a.createdAt || 0));

  const invStats = computeInvoiceDeliveryStats(combinedInvoices);
  if ($('invKpiTotal')) $('invKpiTotal').textContent = String(invStats.totalCount ?? 0);
  if ($('invKpiDelivered')) $('invKpiDelivered').textContent = String(invStats.deliveredOrSentCount ?? 0);
  if ($('invKpiPending')) $('invKpiPending').textContent = String(invStats.pendingOrFallbackCount ?? 0);
  if ($('invKpiFailed')) $('invKpiFailed').textContent = String(invStats.failedCount ?? 0);

  const filtered = combinedInvoices.filter(inv => {
    const st = String(inv.whatsappStatus || inv.deliveryStatus || 'generated').toLowerCase();
    if (invoiceFilter === 'sent') return ['sent', 'delivered', 'read', 'manual_sent'].includes(st);
    if (invoiceFilter === 'fallback_manual') return ['fallback_manual', 'generated', 'opted_out'].includes(st);
    if (invoiceFilter === 'failed') return ['failed', 'pending'].includes(st);
    return true;
  });

  const host = $('ownerInvoicesList');
  if (host) {
    host.replaceChildren();
    if (!filtered.length) {
      const empty = document.createElement('p');
      empty.className = 'muted';
      empty.style.margin = '0';
      empty.textContent = 'No invoices match this filter yet. Completing any kitchen order generates an A4 PDF invoice automatically.';
      host.append(empty);
    } else {
      filtered.slice(0, 60).forEach(inv => {
        const row = document.createElement('div');
        row.className = 'wa-invoice-row';

        const info = document.createElement('div');
        info.className = 'wa-invoice-info';
        const title = document.createElement('strong');
        title.textContent = `${inv.invoiceNumber || inv.id} · ${inv.guest || 'Guest'} (${inv.tableLabel || inv.orderType || ''})`;
        const meta = document.createElement('small');
        const recipientLabel = inv.whatsappPhone || inv.recipientE164 || inv.phone || 'No WhatsApp number';
        const stLabel = String(inv.whatsappStatus || inv.deliveryStatus || 'generated').toUpperCase();
        meta.textContent = `${formatMoney(inv.grandTotal || 0)} · ${inv.paymentStatus || 'Pending'} · To: ${recipientLabel} · Status: ${stLabel}`;
        info.append(title, meta);

        if (inv.whatsappError) {
          const errSmall = document.createElement('small');
          errSmall.className = 'wa-invoice-err';
          errSmall.textContent = inv.whatsappError;
          info.append(errSmall);
        }

        const acts = document.createElement('div');
        acts.className = 'wa-invoice-actions';

        const pdfBtn = document.createElement('button');
        pdfBtn.type = 'button';
        pdfBtn.className = 'outline sm-btn';
        pdfBtn.textContent = 'Download PDF';
        pdfBtn.addEventListener('click', () => downloadInvoicePdfFile(inv));
        acts.append(pdfBtn);

        const waMsg = buildBillText(inv, inv);
        const custWaUrl = buildWhatsAppCustomerUrl(inv.whatsappPhone || inv.recipientE164 || inv.phone, waMsg);
        if (custWaUrl) {
          const waBtn = document.createElement('a');
          waBtn.className = 'green sm-btn';
          waBtn.href = custWaUrl;
          waBtn.target = '_blank';
          waBtn.rel = 'noopener noreferrer';
          waBtn.textContent = 'Manual WhatsApp ↗';
          waBtn.addEventListener('click', () => {
            const updated = upsertInvoiceRecord({
              ...inv,
              deliveryStatus: 'manual_sent',
              whatsappStatus: 'manual_sent',
              manualSendCount: Number(inv.manualSendCount || 0) + 1,
              whatsappUpdatedAt: Date.now()
            });
            if (window.VC360Firebase && ownerAuthState.isStaff && typeof window.VC360Firebase.syncInvoiceRecord === 'function') {
              window.VC360Firebase.syncInvoiceRecord(updated).catch(() => {});
            }
            appendWhatsappLog({
              invoiceId: updated.id,
              invoiceNumber: updated.invoiceNumber,
              orderId: updated.orderId,
              recipientE164: updated.recipientE164,
              channel: 'manual_wa_me',
              status: 'manual_sent'
            });
            renderOwnerInvoicesPane();
            renderLiveOrderTracker();
          });
          acts.append(waBtn);
        }

        const retryBtn = document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.className = 'gold sm-btn';
        retryBtn.textContent = 'Auto-Retry';
        retryBtn.addEventListener('click', async () => {
          retryBtn.disabled = true;
          try {
            await triggerAutoInvoiceForBill(
              completedBills.find(b => b.id === inv.orderId) || inv,
              { forceRetry: true }
            );
          } finally {
            retryBtn.disabled = false;
          }
        });
        acts.append(retryBtn);

        row.append(info, acts);
        host.append(row);
      });
    }
  }

  const logsHost = $('ownerWhatsappLogsList');
  if (logsHost) {
    logsHost.replaceChildren();
    if (!whatsappLogs.length) {
      const empty = document.createElement('p');
      empty.className = 'muted small-note';
      empty.style.margin = '0';
      empty.textContent = 'No WhatsApp delivery audit logs recorded yet.';
      logsHost.append(empty);
    } else {
      whatsappLogs.slice(0, 30).forEach(log => {
        const row = document.createElement('div');
        row.className = 'wa-log-row';
        const left = document.createElement('span');
        const ts = log.createdAt ? new Date(log.createdAt).toLocaleString('en-IN') : '';
        left.textContent = `${log.invoiceNumber || log.invoiceId || log.orderId} · ${log.recipientE164 || log.recipient || '—'} · ${log.channel || log.source || 'cloud'}`;
        const right = document.createElement('small');
        right.className = 'muted';
        right.textContent = `${String(log.status || '').toUpperCase()}${ts ? ` · ${ts}` : ''}`;
        row.append(left, right);
        logsHost.append(row);
      });
    }
  }

  const coexMsgsHost = $('ownerCoexMessagesList');
  if (coexMsgsHost) {
    coexMsgsHost.replaceChildren();
    if (!waCoexistenceMessages.length) {
      const empty = document.createElement('p');
      empty.className = 'muted small-note';
      empty.style.margin = '0';
      empty.textContent = 'No WhatsApp Coexistence messages or mobile app echoes recorded yet. Incoming messages and mobile WhatsApp Business App echoes appear here once Meta webhooks are active.';
      coexMsgsHost.append(empty);
    } else {
      waCoexistenceMessages.slice(0, 30).forEach(msg => {
        const row = document.createElement('div');
        row.className = 'wa-coex-msg-row';

        const main = document.createElement('div');
        main.className = 'wa-coex-msg-main';
        const title = document.createElement('strong');
        const dir = String(msg.direction || 'inbound');
        const dirLabel = dir === 'outbound_app_echo'
          ? 'MOBILE APP ECHO'
          : dir.includes('history')
            ? 'HISTORY SYNC'
            : 'INBOUND CUSTOMER';
        const peer = msg.direction === 'outbound_app_echo'
          ? `To ${msg.to || '—'}`
          : `${msg.profileName ? `${msg.profileName} ` : ''}(${msg.from || '—'})`;
        title.textContent = `${dirLabel} · ${peer}`;

        const body = document.createElement('p');
        body.textContent = msg.textBody || `[${msg.type || 'message'}]`;
        main.append(title, body);

        const right = document.createElement('small');
        right.className = 'muted';
        const tsStr = msg.timestampMs ? new Date(msg.timestampMs).toLocaleString('en-IN') : '';
        right.textContent = `${String(msg.type || 'text').toUpperCase()}${tsStr ? ` · ${tsStr}` : ''}`;

        row.append(main, right);
        coexMsgsHost.append(row);
      });
    }
  }
}

function mergeById(cloudList, localList) {
  const map = new Map();
  for (const item of Array.isArray(localList) ? localList : []) {
    if (item && item.id) map.set(item.id, item);
  }
  for (const item of Array.isArray(cloudList) ? cloudList : []) {
    if (item && item.id) {
      const prev = map.get(item.id);
      if (!prev || Number(item.updatedAt || 0) >= Number(prev.updatedAt || 0)) {
        map.set(item.id, item);
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
}

let activeSubscriptionKey = '';

function resetCloudSubscriptionKey() {
  activeSubscriptionKey = '';
}

function syncRoleSubscriptions(state) {
  if (typeof window === 'undefined' || !window.VC360Firebase) return;
  const fb = window.VC360Firebase;
  if (!fb.isReady()) return;

  if (!state || !state.user || state.isAnonymous || state.status === 'anonymous_guest') {
    activeSubscriptionKey = '';
    customerOrders = [];
    customerInvoices = [];
    waCoexistenceDoc = null;
    waCoexistenceMessages = [];
    menuBackupsList = [];
    menuAuditLogsList = [];
    return;
  }

  const nextKey = `${state.user.uid}:${state.role}`;
  if (activeSubscriptionKey === nextKey) return;
  activeSubscriptionKey = nextKey;

  if (typeof fb.fetchCustomerProfile === 'function') {
    fb.fetchCustomerProfile(state.user.uid)
      .then(profile => {
        if (profile) {
          if ($('custName') && !$('custName').value && profile.name) $('custName').value = profile.name;
          if ($('custPhone') && !$('custPhone').value && profile.phone) $('custPhone').value = profile.phone;
        } else if ($('custName') && !$('custName').value && state.user.displayName) {
          $('custName').value = state.user.displayName;
        }
      })
      .catch(() => {});
  }

  if (typeof fb.subscribeCustomerOrders === 'function') {
    fb.subscribeCustomerOrders(
      ordersList => {
        customerOrders = ordersList;
        for (const cloudOrder of ordersList) {
          const idx = activeOrders.findIndex(a => a.id === cloudOrder.id);
          if (idx >= 0) {
            activeOrders[idx] = { ...activeOrders[idx], ...cloudOrder };
          }
        }
        renderCustomerAuthUI();
        renderLiveOrderTracker();
      },
      () => {},
      invList => {
        customerInvoices = Array.isArray(invList) ? invList : [];
        renderLiveOrderTracker();
      }
    );
  }

  if (state.isStaff) {
    fb.subscribeStaffStreams({
      onOrderRequests: cloudOrders => {
        const activeCloud = cloudOrders.filter(o => normalizeOrderStatus(o.status) !== 'completed');
        const hasBrandNew = activeCloud.some(o => !lastSeenOrderIds.has(o.id));
        activeOrders = mergeById(activeCloud, activeOrders).filter(o => normalizeOrderStatus(o.status) !== 'completed');
        activeOrders.forEach(o => lastSeenOrderIds.add(o.id));
        if (hasBrandNew) playKitchenChime('new');
        persistOpsState(false);
        if (ownerRulesBannerState && ownerRulesBannerState.path === 'staff streams') clearOwnerRulesBanner();
        renderKitchenView();
        renderOwnerDashboard();
      },
      onKitchenOrders: cloudKots => {
        const activeKots = cloudKots.filter(o => normalizeOrderStatus(o.status) !== 'completed');
        activeOrders = mergeById(activeKots, activeOrders).filter(o => normalizeOrderStatus(o.status) !== 'completed');
        persistOpsState(false);
        renderKitchenView();
        renderOwnerDashboard();
      },
      onTables: cloudTables => {
        const nextMap = {};
        if (Array.isArray(cloudTables)) {
          cloudTables.forEach(t => {
            const num = Number(t?.tableNumber || 0);
            if (num >= 1 && num <= TABLE_COUNT) {
              nextMap[num] = t;
            }
          });
        }
        cloudTablesMap = nextMap;
        renderKitchenView();
        renderOwnerDashboard();
      },
      onBills: cloudBills => {
        completedBills = mergeById(cloudBills, completedBills);
        persistOpsState(false);
        renderKitchenView();
        renderOwnerDashboard();
      },
      onInvoices: cloudInvoices => {
        invoicesList = mergeById(cloudInvoices, invoicesList);
        persistOpsState(false);
        renderOwnerDashboard();
        renderLiveOrderTracker();
      },
      onWhatsappLogs: cloudLogs => {
        whatsappLogs = mergeById(cloudLogs, whatsappLogs);
        persistOpsState(false);
        renderOwnerDashboard();
      },
      onCoexistence: coex => {
        waCoexistenceDoc = coex || null;
        renderOwnerDashboard();
      },
      onWhatsappMessages: msgs => {
        waCoexistenceMessages = Array.isArray(msgs) ? msgs : [];
        renderOwnerDashboard();
      },
      onPartyEnquiries: cloudParties => {
        partyEnquiries = mergeById(cloudParties, partyEnquiries);
        persistOpsState(false);
        renderOwnerDashboard();
      },
      onSettings: cfg => {
        if (cfg && typeof cfg === 'object') {
          restaurantSettings = {
            taxPercent: Math.min(28, Math.max(0, Number(cfg.taxPercent || 0))),
            autoFlowDefault: Boolean(cfg.autoFlowDefault),
            soundDefault: cfg.soundDefault !== false,
            promoActive: Boolean(cfg.promoActive),
            promoHeadline: String(cfg.promoHeadline || '').trim().slice(0, 140),
            gstNumber: String(cfg.gstNumber || '').trim().toUpperCase().slice(0, 20),
            restaurantLegalName: String(cfg.restaurantLegalName || 'VANSH CUISINE 360').trim().slice(0, 100),
            whatsappAutoInvoice: cfg.whatsappAutoInvoice !== false
          };
          saveJSON(OPS_STORAGE_KEYS.settings, restaurantSettings);
          syncPromoBanner();
          drawCart();
          renderOwnerDashboard();
        }
      },
      onError: err => {
        const msg = err && err.message ? String(err.message) : '';
        if (isPermissionDeniedError(err)) {
          showOwnerRulesBanner(err, 'staff streams');
        }
        if ($('ownerSyncStatus')) {
          $('ownerSyncStatus').textContent = msg.includes('permission')
            ? 'Firestore permission denied for current role'
            : 'Firestore sync error (check rules & network)';
        }
      }
    });

    if (state.isOwner && state.role === 'owner' && typeof fb.subscribeOwnerMenuAdmin === 'function') {
      fb.subscribeOwnerMenuAdmin({
        onBackups: backups => {
          menuBackupsList = Array.isArray(backups) ? backups : [];
          saveCatalogLocalCache();
          renderOwnerMenuManagement();
        },
        onAuditLogs: logs => {
          menuAuditLogsList = Array.isArray(logs) ? logs : [];
          saveCatalogLocalCache();
          renderOwnerMenuManagement();
        },
        onError: err => {
          if (isPermissionDeniedError(err)) {
            showOwnerRulesBanner(err, 'menuBackups / menuAuditLogs');
          }
        }
      });
    }
  }
}

function initFirebaseIntegration() {
  if (firebaseBound || typeof window === 'undefined' || !window.VC360Firebase) return;
  const fb = window.VC360Firebase;
  if (!fb.isReady()) return;
  firebaseBound = true;

  // Subscribe to public menuCatalog & active dailyOffers immediately for all customers
  if (typeof fb.subscribePublicMenuAndOffers === 'function') {
    fb.subscribePublicMenuAndOffers({
      onMenuOverrides: overridesMap => {
        menuCatalogOverrides = overridesMap && typeof overridesMap === 'object' ? overridesMap : {};
        saveCatalogLocalCache();
        rebuildLiveCatalog({ reRender: true });
      },
      onDailyOffers: offers => {
        dailyOffersList = Array.isArray(offers) ? offers : [];
        saveCatalogLocalCache();
        rebuildLiveCatalog({ reRender: true });
      }
    });
  }

  // Fetch non-PII public restaurant config (tax %, GSTIN, auto-invoice flag & live promo banner)
  fb.fetchPublicSettings()
    .then(cfg => {
      if (cfg && typeof cfg === 'object') {
        restaurantSettings = {
          taxPercent: Math.min(28, Math.max(0, Number(cfg.taxPercent || 0))),
          autoFlowDefault: Boolean(cfg.autoFlowDefault),
          soundDefault: cfg.soundDefault !== false,
          promoActive: Boolean(cfg.promoActive),
          promoHeadline: String(cfg.promoHeadline || '').trim().slice(0, 140),
          gstNumber: String(cfg.gstNumber || '').trim().toUpperCase().slice(0, 20),
          restaurantLegalName: String(cfg.restaurantLegalName || 'VANSH CUISINE 360').trim().slice(0, 100),
          whatsappAutoInvoice: cfg.whatsappAutoInvoice !== false
        };
        saveJSON(OPS_STORAGE_KEYS.settings, restaurantSettings);
        syncPromoBanner();
        drawCart();
      }
    })
    .catch(() => {});

  fb.onAuthChange(state => {
    ownerAuthState = state;
    syncRoleSubscriptions(state);
    renderKitchenView();
    renderOwnerDashboard();
  });
}

async function copyText(text) {
  const msgs = getLangDict().messages;
  if (!text) {
    toast(msgs.copyFirst);
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    toast(msgs.orderCopied);
  } catch {
    toast(msgs.copyUnavailable);
  }
}

function networkState() {
  const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
  const bar = $('netbar');
  const txt = $('nettext');
  if (bar) {
    bar.classList.toggle('online', online);
    bar.classList.toggle('offline', !online);
  }
  if (txt) {
    const hi = document.documentElement.lang === 'hi';
    if (online) {
      txt.textContent = hi
        ? 'ऑनलाइन मोड — इंटरनेट कनेक्शन सक्रिय है'
        : 'Online — Digital menu synced';
    } else {
      txt.textContent = hi
        ? 'ऑफ़लाइन मोड — सहेजा गया मेन्यू और कार्ट उपलब्ध हैं'
        : 'Offline mode — Cached menu and cart remain available';
    }
  }
}

function applyLanguage() {
  const lang = document.documentElement.lang === 'hi' ? 'hi' : 'en';
  const dict = I18N[lang];

  if ($('langBtn')) {
    $('langBtn').textContent = lang === 'hi' ? 'English' : 'हिंदी';
  }

  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n;
    if (dict[key]) {
      if (key === 'iosSteps') {
        renderMultilineText(el, dict[key]);
      } else {
        el.textContent = dict[key];
      }
    }
  });

  // Update desktop navigation labels while preserving #cartCount and #kitchenCount spans
  document.querySelectorAll('.primary-nav [data-nav]').forEach(btn => {
    const navKey = btn.dataset.nav;
    const countSpan = btn.querySelector('.count-num');
    if (dict.navDesktop[navKey]) {
      btn.textContent = dict.navDesktop[navKey] + (countSpan ? ' ' : '');
      if (countSpan) btn.append(countSpan);
    }
  });

  // Update form labels by htmlFor
  document.querySelectorAll('label[for]').forEach(label => {
    const target = label.getAttribute('for');
    if (dict.labels[target]) {
      label.textContent = dict.labels[target];
    }
  });

  // Localize <select> option display labels while preserving canonical English values
  const localizeSelect = (selectId, optionMap) => {
    const select = $(selectId);
    if (!select || !optionMap) return;
    Array.from(select.options).forEach(opt => {
      if (optionMap[opt.value]) opt.textContent = optionMap[opt.value];
    });
  };
  localizeSelect('sortSelect', dict.sortOptions);
  localizeSelect('orderType', dict.orderTypeOptions);
  localizeSelect('partyType', dict.partyTypeOptions);

  if ($('searchInput')) {
    $('searchInput').placeholder =
      lang === 'hi' ? '181 शाकाहारी व्यंजन खोजें…' : 'Search 181 vegetarian dishes…';
  }
  if ($('orderingSearchInput')) {
    $('orderingSearchInput').placeholder =
      lang === 'hi' ? 'व्यंजन खोजें…' : 'Search dishes…';
  }

  updateMenuStats();
  hydrateHomepageFromMenu();
  renderMenu();
  networkState();
  drawCart();
  renderOrderingModeBar();
  drawOrderingCategories();
  renderOrderingMenu();
  updateFullscreenButtons();
  renderActiveTableBar();
  renderKitchenView();
  renderOwnerDashboard();
}

function toggleLanguage() {
  const next = document.documentElement.lang === 'hi' ? 'en' : 'hi';
  document.documentElement.lang = next;
  saveJSON('vc360_lang', next);
  applyLanguage();
  toast(next === 'hi' ? 'हिंदी इंटरफ़ेस सक्रिय' : 'English interface active');
}

function handleClearCart() {
  const btn = $('clearCart');
  if (!btn) return;
  if (!Object.keys(cart).length) {
    toast(getLangDict().messages.cartEmpty);
    return;
  }

  const lang = document.documentElement.lang === 'hi' ? 'hi' : 'en';
  if (btn.dataset.confirming === '1') {
    cart = {};
    saveJSON('vc360_cart', cart);
    btn.dataset.confirming = '0';
    btn.textContent = I18N[lang].clearCartBtn;
    if (clearConfirmTimer) clearTimeout(clearConfirmTimer);
    drawCart();
    renderMenu();
    renderOrderingMenu();
    updateSpecialButtons();
    toast(lang === 'hi' ? 'कार्ट खाली कर दिया गया' : 'Cart cleared');
  } else {
    btn.dataset.confirming = '1';
    btn.textContent = I18N[lang].clearCartConfirm;
    if (clearConfirmTimer) clearTimeout(clearConfirmTimer);
    clearConfirmTimer = setTimeout(() => {
      btn.dataset.confirming = '0';
      btn.textContent = I18N[document.documentElement.lang === 'hi' ? 'hi' : 'en'].clearCartBtn;
    }, 3500);
  }
}

function setupInstallUi() {
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;

  if (isStandalone) return;

  const isIOS = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  if (isIOS && $('installBtn')) {
    $('installBtn').classList.remove('hidden');
  }

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredInstall = e;
    if ($('installBtn')) $('installBtn').classList.remove('hidden');
  });

  window.addEventListener('appinstalled', () => {
    deferredInstall = null;
    if ($('installBtn')) $('installBtn').classList.add('hidden');
    toast('VANSH CUISINE 360 installed');
  });
}

async function installApp() {
  if (deferredInstall) {
    deferredInstall.prompt();
    await deferredInstall.userChoice;
    deferredInstall = null;
    if ($('installBtn')) $('installBtn').classList.add('hidden');
    return;
  }
  const isIOS = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  if (isIOS && $('iosInstallModal')) {
    $('iosInstallModal').classList.remove('hidden');
    return;
  }
  toast('Use browser menu → Add to Home screen');
}

function bindEvents() {
  document.querySelectorAll('[data-view]').forEach(el => {
    el.addEventListener('click', e => {
      if (el.tagName === 'A') e.preventDefault();
      go(el.dataset.view, el.dataset.category || null);
    });
    if (el.dataset.view === 'menu' || el.dataset.view === 'gallery') {
      const warmTarget = el.dataset.view;
      const warm = () => preloadSectionImages(warmTarget, { force: true });
      el.addEventListener('pointerenter', warm, { once: true, passive: true });
      el.addEventListener('focus', warm, { once: true });
    }
  });

  document.querySelectorAll('[data-add-dish]').forEach(btn => {
    btn.addEventListener('click', () => addToCart(btn.dataset.addDish));
  });

  if ($('searchInput')) $('searchInput').addEventListener('input', renderMenu);
  if ($('orderingSearchInput')) $('orderingSearchInput').addEventListener('input', renderOrderingMenu);
  if ($('sortSelect')) $('sortSelect').addEventListener('change', renderMenu);

  if ($('orderingFullscreenBtn')) {
    $('orderingFullscreenBtn').addEventListener('click', () => toggleOrderingFullscreen(undefined, { useNative: true }));
  }
  if ($('menuFullscreenBtn')) {
    $('menuFullscreenBtn').addEventListener('click', () => toggleOrderingFullscreen(undefined, { useNative: true }));
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement && orderingFullscreen) {
        toggleOrderingFullscreen(false);
      }
    });
  }

  if ($('modeOnlineBtn')) {
    $('modeOnlineBtn').addEventListener('click', () => {
      if ($('orderType')) {
        $('orderType').value = lastOnlineOrderType === 'Takeaway / Pickup' ? 'Takeaway / Pickup' : 'Home Delivery';
        toggleAddress();
        saveDraft();
        drawCart();
        renderOrderingModeBar();
      }
    });
  }
  if ($('modeTableBtn')) {
    $('modeTableBtn').addEventListener('click', () => {
      if ($('orderType')) {
        $('orderType').value = 'Dine-in / Table Service';
        if ($('tableNumber') && !$('tableNumber').value && activeTableSession) {
          $('tableNumber').value = String(activeTableSession);
        }
        toggleAddress();
        saveDraft();
        drawCart();
        renderOrderingModeBar();
      }
    });
  }
  [$('onlineDeliveryBtn'), $('onlineTakeawayBtn')].forEach(btn => {
    if (!btn) return;
    btn.addEventListener('click', () => {
      const targetType = btn.dataset.fulfillment || 'Home Delivery';
      lastOnlineOrderType = targetType;
      if ($('orderType')) {
        $('orderType').value = targetType;
        toggleAddress();
        saveDraft();
        drawCart();
        renderOrderingModeBar();
      }
    });
  });

  if ($('resetFiltersBtn')) {
    $('resetFiltersBtn').addEventListener('click', () => {
      selectedCategory = 'All';
      if ($('searchInput')) $('searchInput').value = '';
      if ($('sortSelect')) $('sortSelect').value = 'default';
      drawCategories();
      renderMenu();
    });
  }

  if ($('clearCart')) $('clearCart').addEventListener('click', handleClearCart);

  if ($('checkoutForm')) {
    $('checkoutForm').addEventListener('input', () => {
      saveDraft();
      drawCart();
    });
    $('checkoutForm').addEventListener('change', () => {
      saveDraft();
      drawCart();
      renderOrderingModeBar();
    });
    $('checkoutForm').addEventListener('submit', submitOrder);
  }
  if ($('custPhone')) {
    $('custPhone').addEventListener('input', () => $('custPhone').setCustomValidity(''));
  }
  if ($('custWhatsappSame')) {
    $('custWhatsappSame').addEventListener('change', () => {
      syncWhatsappPhoneToggle();
      saveDraft();
      drawCart();
    });
  }
  if ($('custWhatsappPhone')) {
    $('custWhatsappPhone').addEventListener('input', () => $('custWhatsappPhone').setCustomValidity(''));
  }
  if ($('partyPhone')) {
    $('partyPhone').addEventListener('input', () => $('partyPhone').setCustomValidity(''));
  }

  if ($('partyForm')) $('partyForm').addEventListener('submit', submitParty);
  if ($('orderType')) {
    $('orderType').addEventListener('change', () => {
      if ($('orderType').value === 'Home Delivery' || $('orderType').value === 'Takeaway / Pickup') {
        lastOnlineOrderType = $('orderType').value;
      }
      toggleAddress();
      drawCart();
      renderOrderingModeBar();
    });
  }
  if ($('tableNumber')) {
    $('tableNumber').addEventListener('change', () => {
      $('tableNumber').setCustomValidity('');
      if ($('tableNumber').value) setActiveTableSession($('tableNumber').value);
      drawCart();
      renderOrderingModeBar();
    });
  }
  if ($('copyOrder')) $('copyOrder').addEventListener('click', () => copyText(lastOrder));

  // Context strips & Live Tracker actions
  if ($('clearTableSessionBtn')) {
    $('clearTableSessionBtn').addEventListener('click', () => {
      setActiveTableSession(null);
      if ($('orderType') && $('orderType').value === 'Dine-in / Table Service') {
        $('orderType').value = 'Home Delivery';
        toggleAddress();
        saveDraft();
        renderOrderingModeBar();
      }
      toast('Table session cleared');
    });
  }
  if ($('openLiveTrackerBtn')) {
    $('openLiveTrackerBtn').addEventListener('click', () => go('cart'));
  }
  if ($('trackerViewBillBtn')) {
    $('trackerViewBillBtn').addEventListener('click', () => {
      const tracked = getTrackedOrder();
      if (tracked) openBillModal(tracked.id);
    });
  }
  if ($('trackerDownloadPdfBtn')) {
    $('trackerDownloadPdfBtn').addEventListener('click', () => {
      const tracked = getTrackedOrder();
      if (tracked) downloadInvoicePdfFile(tracked);
    });
  }
  if ($('trackerReorderBtn')) {
    $('trackerReorderBtn').addEventListener('click', () => {
      const tracked = getTrackedOrder();
      if (!tracked || !Array.isArray(tracked.items)) return;
      tracked.items.forEach(it => {
        cart[it.id] = (cart[it.id] || 0) + Number(it.qty || 1);
      });
      saveJSON('vc360_cart', cart);
      drawCart();
      renderMenu();
      renderOrderingMenu();
      updateSpecialButtons();
      toast('Items restored to cart for quick reorder');
    });
  }

  // Kitchen Operations controls
  if ($('autoFlowToggle')) {
    $('autoFlowToggle').addEventListener('click', () => {
      autoFlowEnabled = !autoFlowEnabled;
      saveJSON(OPS_STORAGE_KEYS.autoFlow, autoFlowEnabled);
      renderKitchenView();
      toast(autoFlowEnabled ? 'Auto-Flow enabled' : 'Auto-Flow paused (manual mode)');
    });
  }
  if ($('soundAlertToggle')) {
    $('soundAlertToggle').addEventListener('click', () => {
      soundAlertEnabled = !soundAlertEnabled;
      saveJSON(OPS_STORAGE_KEYS.soundAlert, soundAlertEnabled);
      if (soundAlertEnabled) playKitchenChime('new');
      renderKitchenView();
    });
  }
  if ($('kitchenRefreshBtn')) {
    $('kitchenRefreshBtn').addEventListener('click', () => {
      loadOpsState();
      renderKitchenView();
      toast('Kitchen display synced');
    });
  }
  if ($('clearTableFilterBtn')) {
    $('clearTableFilterBtn').addEventListener('click', () => {
      kdsTableFilter = null;
      renderKitchenView();
    });
  }
  if ($('ownerAutoFlowToggle')) {
    $('ownerAutoFlowToggle').addEventListener('click', () => {
      autoFlowEnabled = !autoFlowEnabled;
      saveJSON(OPS_STORAGE_KEYS.autoFlow, autoFlowEnabled);
      renderKitchenView();
      renderOwnerDashboard();
      toast(autoFlowEnabled ? 'Auto-Flow enabled' : 'Auto-Flow paused (manual mode)');
    });
  }
  if ($('ownerSoundToggle')) {
    $('ownerSoundToggle').addEventListener('click', () => {
      soundAlertEnabled = !soundAlertEnabled;
      saveJSON(OPS_STORAGE_KEYS.soundAlert, soundAlertEnabled);
      if (soundAlertEnabled) playKitchenChime('new');
      renderKitchenView();
      renderOwnerDashboard();
    });
  }
  if ($('ownerLiveRefreshBtn')) {
    $('ownerLiveRefreshBtn').addEventListener('click', () => {
      loadOpsState();
      renderKitchenView();
      renderOwnerDashboard();
      toast('Live dashboard synced');
    });
  }
  if ($('ownerClearTableFilterBtn')) {
    $('ownerClearTableFilterBtn').addEventListener('click', () => {
      ownerKdsTableFilter = null;
      renderOwnerDashboard();
    });
  }
  document.querySelectorAll('[data-owner-kds-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      ownerKdsStatusFilter = btn.dataset.ownerKdsFilter || 'all';
      document.querySelectorAll('[data-owner-kds-filter]').forEach(b => {
        const active = b.dataset.ownerKdsFilter === ownerKdsStatusFilter;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderOwnerDashboard();
    });
  });
  document.querySelectorAll('[data-kds-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      kdsStatusFilter = btn.dataset.kdsFilter || 'all';
      document.querySelectorAll('[data-kds-filter]').forEach(b => {
        const active = b.dataset.kdsFilter === kdsStatusFilter;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderKitchenView();
    });
  });
  if ($('ledgerDateFilter')) {
    $('ledgerDateFilter').addEventListener('change', e => {
      ledgerDateFilter = e.target.value || '';
      renderKitchenView();
    });
  }
  if ($('clearLedgerDateBtn')) {
    $('clearLedgerDateBtn').addEventListener('click', () => {
      ledgerDateFilter = '';
      if ($('ledgerDateFilter')) $('ledgerDateFilter').value = '';
      renderKitchenView();
    });
  }
  if ($('exportBillsCsvBtn')) $('exportBillsCsvBtn').addEventListener('click', () => exportBillsCsv());
  if ($('printTableQRBtn')) {
    $('printTableQRBtn').addEventListener('click', () => {
      renderTableQrs();
      document.body.classList.add('printing-qrs');
      window.print();
      setTimeout(() => document.body.classList.remove('printing-qrs'), 600);
    });
  }

  // Bill Receipt Modal controls
  if ($('billModalClose')) $('billModalClose').addEventListener('click', closeBillModal);
  if ($('billReceiptModal')) {
    $('billReceiptModal').addEventListener('click', e => {
      if (e.target === $('billReceiptModal')) closeBillModal();
    });
  }
  if ($('billDownloadPdfBtn')) {
    $('billDownloadPdfBtn').addEventListener('click', () => {
      const order = findOrderOrBillById(activeBillModalId);
      if (order) downloadInvoicePdfFile(order);
    });
  }
  if ($('billPrintBtn')) {
    $('billPrintBtn').addEventListener('click', () => {
      document.body.classList.add('printing-receipt');
      window.print();
      setTimeout(() => document.body.classList.remove('printing-receipt'), 600);
    });
  }
  if ($('billCopyBtn')) {
    $('billCopyBtn').addEventListener('click', () => {
      const order = findOrderOrBillById(activeBillModalId);
      if (order) copyText(buildBillText(order, findInvoiceForOrder(order.orderId || order.id)));
    });
  }
  if ($('billWaBtn')) {
    $('billWaBtn').addEventListener('click', () => {
      const order = findOrderOrBillById(activeBillModalId);
      if (!order) return;
      const existingInv = findInvoiceForOrder(order.orderId || order.id);
      const baseInv = existingInv || buildClientInvoiceRecord(order, { gstNumber: order.gstNumber || restaurantSettings.gstNumber });
      const updated = upsertInvoiceRecord({
        ...baseInv,
        deliveryStatus: 'manual_sent',
        whatsappStatus: 'manual_sent',
        manualSendCount: Number(baseInv.manualSendCount || 0) + 1,
        whatsappUpdatedAt: Date.now()
      });
      if (window.VC360Firebase && ownerAuthState.isStaff && typeof window.VC360Firebase.syncInvoiceRecord === 'function') {
        window.VC360Firebase.syncInvoiceRecord(updated).catch(() => {});
      }
      appendWhatsappLog({
        invoiceId: updated.id,
        invoiceNumber: updated.invoiceNumber,
        orderId: updated.orderId,
        recipientE164: updated.recipientE164,
        channel: 'manual_wa_me',
        status: 'manual_sent'
      });
      renderOwnerDashboard();
      renderLiveOrderTracker();
    });
  }
  const syncUpdatedBillToCloud = updatedBill => {
    if (!updatedBill || !window.VC360Firebase || !ownerAuthState.isStaff) return;
    const todayKey = getTodayISODate();
    const todayStats = computeDailySalesStats(activeOrders, completedBills, todayKey);
    window.VC360Firebase.syncBillAndLedger(updatedBill, {
      dateKey: todayKey,
      billCount: todayStats.completedCount,
      settledCount: todayStats.settledCount,
      pendingCount: todayStats.pendingCount,
      revenue: todayStats.revenue,
      pendingAmount: todayStats.pendingAmount
    }).catch(() => {});
    if (updatedBill.tableNumber >= 1 && updatedBill.tableNumber <= TABLE_COUNT) {
      const nextTableStatus = updatedBill.tableReleased
        ? 'available'
        : normalizePaymentStatus(updatedBill.paymentStatus) === 'Pending'
          ? 'bill_pending'
          : 'completed';
      window.VC360Firebase.syncTableState(
        updatedBill.tableNumber,
        nextTableStatus,
        updatedBill.tableReleased ? null : updatedBill.id
      ).catch(() => {});
    }
  };
  if ($('billApplyDiscountBtn')) {
    $('billApplyDiscountBtn').addEventListener('click', () => {
      if (!activeBillModalId) return;
      const existing = completedBills.find(b => b.id === activeBillModalId);
      if (!existing) return;
      const rawDiscount = Number($('billDiscountInput') ? $('billDiscountInput').value : 0);
      const safeDiscount = Number.isFinite(rawDiscount) && rawDiscount >= 0 ? Math.round(rawDiscount) : 0;
      const res = updateBillPaymentStatus(completedBills, activeBillModalId, existing.paymentStatus, {
        paymentMethod: existing.paymentMethod,
        discount: safeDiscount
      });
      if (!res.updated) return;
      completedBills = res.bills;
      upsertInvoiceRecord(buildClientInvoiceRecord(res.updated, {
        ...(findInvoiceForOrder(res.updated.orderId || res.updated.id) || {}),
        gstNumber: res.updated.gstNumber || restaurantSettings.gstNumber
      }));
      persistOpsState(true);
      syncUpdatedBillToCloud(res.updated);
      renderKitchenView();
      renderOwnerDashboard();
      openBillModal(activeBillModalId);
      toast(`Discount ${formatMoney(res.updated.discount)} applied`);
    });
  }
  if ($('receiptPaymentRow')) {
    $('receiptPaymentRow').querySelectorAll('[data-set-payment]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!activeBillModalId) return;
        const res = updateBillPaymentStatus(completedBills, activeBillModalId, btn.dataset.setPayment, {
          paymentMethod: btn.dataset.payMethod || null
        });
        if (!res.updated) return;
        completedBills = res.bills;
        const existingInv = findInvoiceForOrder(res.updated.orderId || res.updated.id);
        const syncedInv = upsertInvoiceRecord(buildClientInvoiceRecord(res.updated, {
          ...(existingInv || {}),
          gstNumber: res.updated.gstNumber || restaurantSettings.gstNumber
        }));
        persistOpsState(true);
        syncUpdatedBillToCloud(res.updated);
        if (window.VC360Firebase && ownerAuthState.isStaff && typeof window.VC360Firebase.syncInvoiceRecord === 'function') {
          window.VC360Firebase.syncInvoiceRecord(syncedInv).catch(() => {});
        }
        renderKitchenView();
        renderOwnerDashboard();
        openBillModal(activeBillModalId);
        toast(`Payment recorded: ${res.updated.paymentStatus}`);
      });
    });
  }
  if ($('billReleaseTableBtn')) {
    $('billReleaseTableBtn').addEventListener('click', () => {
      if (!activeBillModalId) return;
      const existing = completedBills.find(b => b.id === activeBillModalId);
      if (!existing) return;
      const res = updateBillPaymentStatus(completedBills, activeBillModalId, existing.paymentStatus, {
        paymentMethod: existing.paymentMethod,
        releaseTable: true
      });
      if (!res.updated) return;
      completedBills = res.bills;
      persistOpsState(true);
      syncUpdatedBillToCloud(res.updated);
      renderKitchenView();
      renderOwnerDashboard();
      closeBillModal();
      toast(`Table ${existing.tableNumber} released and marked available`);
    });
  }

  // Customer Account Registration, Login & Guest Checkout Controls
  const showCustomerAuthMsg = (msg, isError = false) => {
    const el = $('custAuthMessage');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    el.classList.toggle('status-error', isError);
  };
  const setCustomerAuthMode = mode => {
    customerAuthMode = mode === 'register' ? 'register' : 'login';
    const isReg = customerAuthMode === 'register';
    if ($('custRegisterFields')) $('custRegisterFields').classList.toggle('hidden', !isReg);
    if ($('custTabLogin')) {
      $('custTabLogin').classList.toggle('active', !isReg);
      $('custTabLogin').setAttribute('aria-selected', String(!isReg));
    }
    if ($('custTabRegister')) {
      $('custTabRegister').classList.toggle('active', isReg);
      $('custTabRegister').setAttribute('aria-selected', String(isReg));
    }
    if ($('custAuthSubmitBtn')) $('custAuthSubmitBtn').textContent = isReg ? 'Create Customer Account' : 'Sign In';
    if ($('custAuthMessage')) $('custAuthMessage').classList.add('hidden');
  };
  if ($('toggleCustomerAuthBtn')) {
    $('toggleCustomerAuthBtn').addEventListener('click', () => {
      if ($('customerAuthPanel')) $('customerAuthPanel').classList.toggle('hidden');
    });
  }
  if ($('custTabLogin')) $('custTabLogin').addEventListener('click', () => setCustomerAuthMode('login'));
  if ($('custTabRegister')) $('custTabRegister').addEventListener('click', () => setCustomerAuthMode('register'));
  if ($('custContinueGuestBtn')) {
    $('custContinueGuestBtn').addEventListener('click', () => {
      if ($('customerAuthPanel')) $('customerAuthPanel').classList.add('hidden');
      toast('Continuing with Guest Checkout');
    });
  }
  if ($('customerAuthForm')) {
    $('customerAuthForm').addEventListener('submit', async e => {
      e.preventDefault();
      if ($('custAuthMessage')) $('custAuthMessage').classList.add('hidden');
      if (!window.VC360Firebase || !window.VC360Firebase.isReady()) {
        showCustomerAuthMsg('Firebase Auth is currently unavailable offline.', true);
        return;
      }
      const btn = $('custAuthSubmitBtn');
      if (btn) btn.disabled = true;
      try {
        const email = $('custAuthEmail') ? $('custAuthEmail').value.trim() : '';
        const password = $('custAuthPassword') ? $('custAuthPassword').value : '';
        if (customerAuthMode === 'register') {
          const name = $('custAuthName') ? $('custAuthName').value.trim() : '';
          const phone = $('custAuthPhone') ? $('custAuthPhone').value.trim() : '';
          ownerAuthState = await window.VC360Firebase.registerCustomer({ name, phone, email, password });
          toast('Customer account created');
        } else {
          ownerAuthState = await window.VC360Firebase.signInWithEmail({ email, password });
          toast('Signed in to customer account');
        }
        syncRoleSubscriptions(ownerAuthState);
        renderCustomerAuthUI();
        renderKitchenView();
        renderOwnerDashboard();
      } catch (err) {
        const code = err && err.code ? String(err.code) : '';
        const msg = err && err.message ? String(err.message) : '';
        showCustomerAuthMsg(formatOwnerAuthError(code, msg), true);
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }
  if ($('custForgotPwdBtn')) {
    $('custForgotPwdBtn').addEventListener('click', async () => {
      if (!window.VC360Firebase || !window.VC360Firebase.isReady()) {
        showCustomerAuthMsg('Firebase Auth is unavailable offline.', true);
        return;
      }
      const email = $('custAuthEmail') ? $('custAuthEmail').value.trim() : '';
      if (!email) {
        showCustomerAuthMsg('Enter your registered email address first to reset your password.', true);
        return;
      }
      try {
        await window.VC360Firebase.resetPassword(email);
        showCustomerAuthMsg(`Password reset email sent to ${email}. Check your inbox or spam folder.`, false);
      } catch (err) {
        const code = err && err.code ? String(err.code) : '';
        const msg = err && err.message ? String(err.message) : '';
        showCustomerAuthMsg(formatOwnerAuthError(code, msg), true);
      }
    });
  }

  if ($('custGoogleSignInBtn')) {
    $('custGoogleSignInBtn').addEventListener('click', async () => {
      if (!window.VC360Firebase || !window.VC360Firebase.isReady()) {
        toast('Firebase Auth unavailable offline');
        return;
      }
      const btn = $('custGoogleSignInBtn');
      btn.disabled = true;
      try {
        const res = await window.VC360Firebase.signInWithGoogle();
        if (res && res.redirected) {
          toast('Redirecting to Google Sign-In…');
          return;
        }
        ownerAuthState = res;
        syncRoleSubscriptions(ownerAuthState);
        renderCustomerAuthUI();
        renderKitchenView();
        renderOwnerDashboard();
        toast('Signed in with Google');
      } catch (err) {
        const code = err && err.code ? String(err.code) : '';
        const msg = err && err.message ? String(err.message) : '';
        toast(formatOwnerAuthError(code, msg));
      } finally {
        btn.disabled = false;
      }
    });
  }

  // Staff & Owner Dashboard — Firebase Authentication & Custom-Claim RBAC Controls
  const showOwnerAuthMsg = (msg, isError = false) => {
    const el = $('ownerAuthMessage');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    el.classList.toggle('status-error', isError);
  };

  if ($('ownerGoogleSignInBtn')) {
    $('ownerGoogleSignInBtn').addEventListener('click', async () => {
      const loginBtn = $('ownerGoogleSignInBtn');
      if ($('ownerAuthMessage')) $('ownerAuthMessage').classList.add('hidden');
      if (!window.VC360Firebase || !window.VC360Firebase.isReady()) {
        showOwnerAuthMsg('Firebase Auth is currently unavailable offline. Check internet connection and try again.', true);
        return;
      }
      loginBtn.disabled = true;
      try {
        const authRes = await window.VC360Firebase.signInWithGoogle();
        if (authRes && authRes.redirected) {
          toast('Redirecting to Google Sign-In…');
          return;
        }
        ownerAuthState = authRes;
        syncRoleSubscriptions(ownerAuthState);
        renderKitchenView();
        renderOwnerDashboard();
        if (authRes.isStaff) {
          if ($('ownerAuthMessage')) $('ownerAuthMessage').classList.add('hidden');
          toast(`Signed in as ${getRolePermissions(authRes.role).label}`);
        } else {
          toast('Signed in — staff custom claim required for Staff Portal');
        }
      } catch (err) {
        const code = err && err.code ? String(err.code) : '';
        const msg = err && err.message ? String(err.message) : '';
        showOwnerAuthMsg(formatOwnerAuthError(code, msg), true);
      } finally {
        loginBtn.disabled = false;
      }
    });
  }

  if ($('staffEmailLoginForm')) {
    $('staffEmailLoginForm').addEventListener('submit', async e => {
      e.preventDefault();
      if ($('ownerAuthMessage')) $('ownerAuthMessage').classList.add('hidden');
      if (!window.VC360Firebase || !window.VC360Firebase.isReady()) {
        showOwnerAuthMsg('Firebase Auth is currently unavailable offline.', true);
        return;
      }
      const btn = $('staffEmailSignInBtn');
      if (btn) btn.disabled = true;
      try {
        const email = $('staffLoginEmail') ? $('staffLoginEmail').value.trim() : '';
        const password = $('staffLoginPassword') ? $('staffLoginPassword').value : '';
        const authRes = await window.VC360Firebase.signInWithEmail({ email, password });
        ownerAuthState = authRes;
        syncRoleSubscriptions(ownerAuthState);
        renderKitchenView();
        renderOwnerDashboard();
        toast(authRes.isStaff ? `Signed in as ${getRolePermissions(authRes.role).label}` : 'Signed in — staff custom claim required');
      } catch (err) {
        const code = err && err.code ? String(err.code) : '';
        const msg = err && err.message ? String(err.message) : '';
        showOwnerAuthMsg(formatOwnerAuthError(code, msg), true);
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  if ($('staffForgotPwdBtn')) {
    $('staffForgotPwdBtn').addEventListener('click', async () => {
      if (!window.VC360Firebase || !window.VC360Firebase.isReady()) {
        showOwnerAuthMsg('Firebase Auth is currently unavailable offline.', true);
        return;
      }
      const email = $('staffLoginEmail') ? $('staffLoginEmail').value.trim() : '';
      if (!email) {
        showOwnerAuthMsg('Enter your staff email address first to send a password reset link.', true);
        return;
      }
      try {
        await window.VC360Firebase.resetPassword(email);
        showOwnerAuthMsg(`Password reset email sent to ${email}.`, false);
      } catch (err) {
        const code = err && err.code ? String(err.code) : '';
        const msg = err && err.message ? String(err.message) : '';
        showOwnerAuthMsg(formatOwnerAuthError(code, msg), true);
      }
    });
  }

  const handleOwnerLogout = async () => {
    resetCloudSubscriptionKey();
    if (window.VC360Firebase) {
      try {
        await window.VC360Firebase.signOutUser();
      } catch {
        // Ignore sign-out errors
      }
    }
    customerOrders = [];
    waCoexistenceDoc = null;
    waCoexistenceMessages = [];
    ownerAuthState = {
      status: 'signed_out',
      role: 'guest',
      rawRole: '',
      claimStatus: 'signed_out',
      isAnonymous: false,
      isStaff: false,
      isOwner: false,
      isCustomer: false,
      permissions: ROLE_PERMISSIONS.guest,
      user: null
    };
    renderKitchenView();
    renderOwnerDashboard();
    toast('Signed out securely');
  };
  if ($('ownerLogoutBtn')) $('ownerLogoutBtn').addEventListener('click', handleOwnerLogout);
  if ($('ownerVerifyLogoutBtn')) $('ownerVerifyLogoutBtn').addEventListener('click', handleOwnerLogout);
  if ($('kitchenGateSignOutBtn')) $('kitchenGateSignOutBtn').addEventListener('click', handleOwnerLogout);
  if ($('custSignOutBtn')) $('custSignOutBtn').addEventListener('click', handleOwnerLogout);

  if ($('ownerResendVerifyBtn')) {
    $('ownerResendVerifyBtn').addEventListener('click', async () => {
      if (!window.VC360Firebase) return;
      try {
        await window.VC360Firebase.sendOwnerVerificationEmail();
        toast('Verification email sent to your inbox');
      } catch {
        toast('Could not send verification email right now');
      }
    });
  }

  const refreshClaimsAction = async () => {
    if (!window.VC360Firebase) return;
    try {
      const refreshed = await window.VC360Firebase.refreshAuthUser();
      ownerAuthState = refreshed;
      syncRoleSubscriptions(refreshed);
      renderKitchenView();
      renderOwnerDashboard();
      toast(
        refreshed.isStaff
          ? `Staff role active: ${getRolePermissions(refreshed.role).label}`
          : refreshed.claimStatus === 'unauthorized_claim'
            ? `Unrecognized custom claim "${refreshed.rawRole}"`
            : 'No staff custom claim found on this account yet'
      );
    } catch {
      toast('Could not refresh custom claims');
    }
  };
  if ($('ownerRecheckVerifyBtn')) $('ownerRecheckVerifyBtn').addEventListener('click', refreshClaimsAction);
  if ($('kitchenRefreshClaimsBtn')) $('kitchenRefreshClaimsBtn').addEventListener('click', refreshClaimsAction);
  if ($('ownerBannerRefreshClaimsBtn')) {
    $('ownerBannerRefreshClaimsBtn').addEventListener('click', async () => {
      clearOwnerRulesBanner();
      await refreshClaimsAction();
    });
  }
  if ($('ownerBannerDismissBtn')) {
    $('ownerBannerDismissBtn').addEventListener('click', () => clearOwnerRulesBanner());
  }

  document.querySelectorAll('[data-owner-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeOwnerTab = btn.dataset.ownerTab || 'orders';
      document.querySelectorAll('[data-owner-tab]').forEach(b => {
        const active = b.dataset.ownerTab === activeOwnerTab;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderOwnerDashboard();
    });
  });

  document.querySelectorAll('[data-inv-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      invoiceFilter = btn.dataset.invFilter || 'all';
      document.querySelectorAll('[data-inv-filter]').forEach(b => {
        const active = b.dataset.invFilter === invoiceFilter;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderOwnerInvoicesPane();
    });
  });
  if ($('ownerRefreshWaStatusBtn')) {
    $('ownerRefreshWaStatusBtn').addEventListener('click', () => refreshWhatsAppApiStatus(false));
  }

  const showCoexStatus = (msg, isError = false) => {
    const el = $('ownerCoexActionStatus');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    el.classList.toggle('status-error', isError);
  };

  if ($('copyCoexCallbackBtn')) {
    $('copyCoexCallbackBtn').addEventListener('click', async () => {
      const val = $('coexOAuthCallbackUrl') ? $('coexOAuthCallbackUrl').textContent.trim() : '';
      if (!val) return;
      try {
        await navigator.clipboard.writeText(val);
        toast('OAuth Callback URL copied');
      } catch {
        toast('Copy blocked — select and copy the Callback URL manually');
      }
    });
  }

  if ($('copyCoexWebhookBtn')) {
    $('copyCoexWebhookBtn').addEventListener('click', async () => {
      const val = $('coexWebhookUrl') ? $('coexWebhookUrl').textContent.trim() : '';
      if (!val) return;
      try {
        await navigator.clipboard.writeText(val);
        toast('Webhook URL copied');
      } catch {
        toast('Copy blocked — select and copy the Webhook URL manually');
      }
    });
  }

  if ($('connectWhatsAppCoexBtn')) {
    $('connectWhatsAppCoexBtn').addEventListener('click', async () => {
      if (!window.VC360Firebase || !ownerAuthState.isOwner) {
        showCoexStatus('Sign in with your verified Owner account before connecting Meta WhatsApp Business.', true);
        return;
      }
      if (typeof window.VC360Firebase.startWhatsAppEmbeddedSignup !== 'function') {
        showCoexStatus('WhatsApp Coexistence client bridge is unavailable.', true);
        return;
      }

      const btn = $('connectWhatsAppCoexBtn');
      btn.disabled = true;
      showCoexStatus('Checking Meta Embedded Signup readiness on Cloud Functions…', false);

      // Open blank popup synchronously on user click so browsers never block it
      const popup = typeof window.open === 'function'
        ? window.open('about:blank', 'vc360_meta_coex', 'width=640,height=780,scrollbars=yes,resizable=yes')
        : null;

      try {
        const res = await window.VC360Firebase.startWhatsAppEmbeddedSignup(window.location.origin);
        if (!res || !res.ok || !res.authUrl) {
          if (popup && !popup.closed) popup.close();
          if ($('ownerCoexSetupGuide')) $('ownerCoexSetupGuide').open = true;
          const missing = Array.isArray(res?.missingMetaSetup) && res.missingMetaSetup.length
            ? res.missingMetaSetup.join(', ')
            : 'META_APP_ID, META_EMBEDDED_SIGNUP_CONFIG_ID, META_APP_SECRET';
          showCoexStatus(
            `Meta App Coexistence cannot launch yet — missing server config: ${missing}. Review the Meta App Setup guide below, deploy Cloud Functions with those secrets, and retry.`,
            true
          );
          await refreshWhatsAppApiStatus(true);
          return;
        }

        let expectedOrigin = 'https://us-central1-vansh-cuisine-360.cloudfunctions.net';
        try {
          if (res.oauthCallbackUrl) expectedOrigin = new URL(res.oauthCallbackUrl).origin;
        } catch {
          // keep default origin
        }

        let pollTimer = null;
        const cleanupListener = () => {
          window.removeEventListener('message', onCoexMessage);
          if (pollTimer) {
            clearInterval(pollTimer);
            pollTimer = null;
          }
        };

        const onCoexMessage = ev => {
          if (ev.origin !== expectedOrigin || !ev.data || ev.data.type !== 'VC360_WA_COEX_RESULT') return;
          cleanupListener();
          showCoexStatus(ev.data.message || (ev.data.ok ? 'WhatsApp Business Coexistence connected!' : 'Meta connection failed.'), !ev.data.ok);
          refreshWhatsAppApiStatus(true);
        };
        window.addEventListener('message', onCoexMessage);

        if (!popup || popup.closed) {
          cleanupListener();
          showCoexStatus('Popup window was blocked by your browser. Allow popups for this site and click Connect WhatsApp Business again.', true);
          return;
        }

        popup.location.href = res.authUrl;
        showCoexStatus(`Meta Embedded Signup opened. Sign in with Facebook, select WABA / ${WA_NUMBER_DISPLAY}, and scan the QR code inside your WhatsApp Business mobile app.`, false);

        pollTimer = setInterval(() => {
          if (popup.closed) {
            cleanupListener();
            refreshWhatsAppApiStatus(true);
          }
        }, 800);
      } catch (err) {
        if (popup && !popup.closed) popup.close();
        if ($('ownerCoexSetupGuide')) $('ownerCoexSetupGuide').open = true;
        const msg = err && err.message ? String(err.message) : 'Could not reach Cloud Function startWhatsAppEmbeddedSignup.';
        showCoexStatus(`Coexistence setup unavailable until Cloud Functions & Meta secrets are deployed: ${msg}`, true);
      } finally {
        btn.disabled = false;
      }
    });
  }

  if ($('resetCoexBridgeBtn')) {
    $('resetCoexBridgeBtn').addEventListener('click', async () => {
      if (!window.VC360Firebase || !ownerAuthState.isOwner) return;
      const btn = $('resetCoexBridgeBtn');
      btn.disabled = true;
      try {
        await window.VC360Firebase.clearWhatsAppCoexistenceBridge();
        waCoexistenceDoc = null;
        showCoexStatus(`App bridge token cleared. Your WhatsApp Business mobile account (${WA_NUMBER_DISPLAY}) was NOT disconnected or modified.`, false);
        await refreshWhatsAppApiStatus(true);
      } catch (err) {
        const msg = err && err.message ? String(err.message) : 'Failed to clear app bridge.';
        showCoexStatus(msg, true);
      } finally {
        btn.disabled = false;
      }
    });
  }

  if ($('ownerLedgerDate')) {
    $('ownerLedgerDate').addEventListener('change', () => renderOwnerDashboard());
  }
  if ($('ownerExportCsvBtn')) {
    $('ownerExportCsvBtn').addEventListener('click', () => {
      exportBillsCsv($('ownerLedgerDate') ? $('ownerLedgerDate').value : '');
    });
  }

  if ($('assignRoleForm')) {
    $('assignRoleForm').addEventListener('submit', async e => {
      e.preventDefault();
      const statusEl = $('roleAssignStatus');
      const btn = $('roleAssignBtn');
      const showRoleMsg = (msg, isError) => {
        if (!statusEl) return;
        statusEl.textContent = msg;
        statusEl.classList.remove('hidden');
        statusEl.classList.toggle('status-error', isError);
      };
      if (!window.VC360Firebase || !ownerAuthState.isOwner) {
        showRoleMsg('Owner custom claim authentication is required to assign roles.', true);
        return;
      }
      const email = $('roleAssignEmail') ? $('roleAssignEmail').value.trim() : '';
      const role = $('roleAssignSelect') ? $('roleAssignSelect').value : 'kitchen';
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showRoleMsg('Enter a valid staff email address.', true);
        return;
      }
      if (btn) btn.disabled = true;
      try {
        const res = await window.VC360Firebase.assignStaffRole(email, role);
        showRoleMsg(`Updated ${res.email} to role "${res.role}". User must sign out and back in to refresh claims.`, false);
        toast(`Role updated: ${res.role}`);
      } catch (err) {
        const msg = err && err.message ? String(err.message) : 'Failed to update staff claim.';
        showRoleMsg(`${msg} (If Cloud Functions are not deployed yet, run: node scripts/set-staff-claim.mjs ${email} ${role})`, true);
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  if ($('ownerSettingsForm')) {
    $('ownerSettingsForm').addEventListener('submit', async e => {
      e.preventDefault();
      const rawTax = Number($('settingTaxPercent') ? $('settingTaxPercent').value : 0);
      const safeTax = Number.isFinite(rawTax) ? Math.min(28, Math.max(0, Math.round(rawTax * 10) / 10)) : 0;
      const gstVal = sanitizeText($('settingGstNumber') ? $('settingGstNumber').value : '', 20).toUpperCase();
      const nextSettings = {
        taxPercent: safeTax,
        autoFlowDefault: Boolean($('settingAutoFlow') && $('settingAutoFlow').checked),
        soundDefault: Boolean($('settingSoundAlert') && $('settingSoundAlert').checked),
        promoActive: Boolean($('settingPromoActive') && $('settingPromoActive').checked),
        promoHeadline: sanitizeText($('settingPromoHeadline') ? $('settingPromoHeadline').value : '', 140),
        gstNumber: gstVal,
        restaurantLegalName: restaurantSettings.restaurantLegalName || 'VANSH CUISINE 360',
        whatsappAutoInvoice: Boolean(!$('settingWaAutoInvoice') || $('settingWaAutoInvoice').checked)
      };
      restaurantSettings = nextSettings;
      autoFlowEnabled = nextSettings.autoFlowDefault;
      soundAlertEnabled = nextSettings.soundDefault;
      saveJSON(OPS_STORAGE_KEYS.settings, restaurantSettings);
      saveJSON(OPS_STORAGE_KEYS.autoFlow, autoFlowEnabled);
      saveJSON(OPS_STORAGE_KEYS.soundAlert, soundAlertEnabled);
      syncPromoBanner();

      let cloudSynced = false;
      if (window.VC360Firebase && ownerAuthState.isOwner) {
        try {
          const res = await window.VC360Firebase.savePublicSettings(nextSettings);
          cloudSynced = Boolean(res && res.synced);
        } catch {
          cloudSynced = false;
        }
      }
      drawCart();
      renderKitchenView();
      renderOwnerDashboard();
      toast(cloudSynced ? 'Settings saved to Firebase Cloud' : 'Settings saved locally');
    });
  }

  // ==================== OWNER MASTER MENU & DAILY OFFERS EVENT LISTENERS ====================
  if ($('ownerMenuSearch')) $('ownerMenuSearch').addEventListener('input', () => renderOwnerMenuManagement());
  if ($('ownerMenuCategoryFilter')) $('ownerMenuCategoryFilter').addEventListener('change', () => renderOwnerMenuManagement());
  if ($('ownerMenuStatusFilter')) $('ownerMenuStatusFilter').addEventListener('change', () => renderOwnerMenuManagement());
  if ($('ownerMenuSort')) $('ownerMenuSort').addEventListener('change', () => renderOwnerMenuManagement());

  if ($('ownerMenuSelectAll')) {
    $('ownerMenuSelectAll').addEventListener('change', e => {
      if (!ownerAuthState.isOwner) return;
      const checked = Boolean(e.target.checked);
      const query = $('ownerMenuSearch') ? $('ownerMenuSearch').value : '';
      const catFilter = $('ownerMenuCategoryFilter') ? $('ownerMenuCategoryFilter').value : 'All';
      const statusFilter = $('ownerMenuStatusFilter') ? $('ownerMenuStatusFilter').value : 'all';
      const sort = $('ownerMenuSort') ? $('ownerMenuSort').value : 'default';
      let rows = filterAndSortMenu(menuData.items, { category: catFilter, query, sort, includeInactive: true });
      if (statusFilter === 'active') rows = rows.filter(d => d.isActive !== false && d.inStock !== false);
      else if (statusFilter === 'inactive') rows = rows.filter(d => d.isActive === false || d.inStock === false);
      else if (statusFilter === 'discounted') rows = rows.filter(d => d.hasDiscount);
      else if (statusFilter === 'custom_img') rows = rows.filter(d => Boolean(d.imageUrl));
      rows.forEach(r => {
        if (checked) selectedMenuRowIds.add(r.id);
        else selectedMenuRowIds.delete(r.id);
      });
      renderOwnerMenuManagement();
    });
  }

  if ($('ownerToggleBulkPriceBtn') && $('ownerBulkPricePanel')) {
    $('ownerToggleBulkPriceBtn').addEventListener('click', () => {
      if (!ownerAuthState.isOwner) return;
      $('ownerBulkPricePanel').classList.toggle('hidden');
      if ($('ownerBulkImagePanel')) $('ownerBulkImagePanel').classList.add('hidden');
      updateBulkSelectionCounters();
    });
  }
  if ($('ownerCloseBulkPriceBtn') && $('ownerBulkPricePanel')) {
    $('ownerCloseBulkPriceBtn').addEventListener('click', () => $('ownerBulkPricePanel').classList.add('hidden'));
  }
  if ($('ownerToggleBulkImageBtn') && $('ownerBulkImagePanel')) {
    $('ownerToggleBulkImageBtn').addEventListener('click', () => {
      if (!ownerAuthState.isOwner) return;
      $('ownerBulkImagePanel').classList.toggle('hidden');
      if ($('ownerBulkPricePanel')) $('ownerBulkPricePanel').classList.add('hidden');
      updateBulkSelectionCounters();
    });
  }
  if ($('ownerCloseBulkImgBtn') && $('ownerBulkImagePanel')) {
    $('ownerCloseBulkImgBtn').addEventListener('click', () => $('ownerBulkImagePanel').classList.add('hidden'));
  }

  if ($('bulkPricePreviewBtn')) {
    $('bulkPricePreviewBtn').addEventListener('click', () => {
      if (!ownerAuthState.isOwner) return;
      const box = $('bulkPricePreviewBox');
      const applyBtn = $('bulkPriceApplyBtn');
      const mode = $('bulkPriceMode') ? $('bulkPriceMode').value : 'percent_dec';
      const val = Number($('bulkPriceValue') ? $('bulkPriceValue').value : 0);
      const ids = selectedMenuRowIds.size > 0
        ? Array.from(selectedMenuRowIds)
        : (menuData.items || []).filter(d => d.priceType !== 'MRP').map(d => d.id);
      const res = applyBulkPriceChange(menuData.items, ids, { mode, value: val });
      pendingBulkPriceUpdates = res;
      if (applyBtn) applyBtn.disabled = res.updatedOverrides.length === 0;
      if (box) {
        box.classList.remove('hidden');
        const head = document.createElement('strong');
        head.textContent = `Preview: ${res.previewRows.length} fixed-price dish(es) will update`;
        const lines = res.previewRows.slice(0, 6).map(r => {
          const d = document.createElement('small');
          d.className = 'muted';
          d.textContent = `${r.name}: ${formatMoney(r.oldPrice)} → ${formatMoney(r.newPrice)}`;
          return d;
        });
        box.replaceChildren(head, ...lines);
      }
    });
  }

  if ($('bulkPriceApplyBtn')) {
    $('bulkPriceApplyBtn').addEventListener('click', async () => {
      if (!ownerAuthState.isOwner || !pendingBulkPriceUpdates || !pendingBulkPriceUpdates.updatedOverrides.length) return;
      const btn = $('bulkPriceApplyBtn');
      btn.disabled = true;
      try {
        const snapshot = createMenuBackupPayload(menuCatalogOverrides, `Pre-Bulk Price Update (${pendingBulkPriceUpdates.updatedOverrides.length} dishes)`);
        const nextMap = { ...menuCatalogOverrides };
        pendingBulkPriceUpdates.updatedOverrides.forEach(entry => {
          nextMap[entry.id] = entry;
        });
        const audit = {
          id: `MLOG-${Date.now().toString(36)}`,
          action: 'bulk_price_update',
          summary: `Bulk price update across ${pendingBulkPriceUpdates.updatedOverrides.length} dishes`,
          affectedCount: pendingBulkPriceUpdates.updatedOverrides.length,
          actorEmail: ownerAuthState.user?.email || '',
          createdAt: Date.now()
        };
        menuCatalogOverrides = nextMap;
        menuBackupsList = [snapshot, ...menuBackupsList].slice(0, 20);
        menuAuditLogsList = [audit, ...menuAuditLogsList].slice(0, 40);
        saveCatalogLocalCache();
        rebuildLiveCatalog({ reRender: true });
        if (window.VC360Firebase && typeof window.VC360Firebase.bulkSaveMenuCatalog === 'function') {
          await window.VC360Firebase.bulkSaveMenuCatalog(pendingBulkPriceUpdates.updatedOverrides, snapshot, audit);
        }
        pendingBulkPriceUpdates = null;
        if ($('bulkPricePreviewBox')) $('bulkPricePreviewBox').classList.add('hidden');
        if ($('ownerBulkPricePanel')) $('ownerBulkPricePanel').classList.add('hidden');
        toast('Bulk price update applied with automatic backup!');
      } catch (err) {
        toast(err?.message || 'Bulk price update failed');
      } finally {
        btn.disabled = false;
      }
    });
  }

  if ($('bulkImgApplyBtn')) {
    $('bulkImgApplyBtn').addEventListener('click', async () => {
      if (!ownerAuthState.isOwner || ownerAuthState.role !== 'owner') return;
      if (selectedMenuRowIds.size !== 1) {
        toast('Strict Unique Rule: select exactly 1 dish to upload a unique photo (never reuse one image across dishes).');
        return;
      }
      const btn = $('bulkImgApplyBtn');
      const file = $('bulkImgFileInput')?.files?.[0];
      let targetUrl = sanitizeText($('bulkImgUrlInput')?.value || '', 500);
      let shaHex = '';
      btn.disabled = true;
      try {
        const selectedDishes = (menuData.items || []).filter(d => selectedMenuRowIds.has(d.id));
        const dish = selectedDishes[0];
        if (!dish) throw new Error('Select 1 dish first.');

        if (file) {
          if (!window.VC360Firebase || typeof window.VC360Firebase.uploadDishImage !== 'function') {
            throw new Error('Firebase Storage upload is unavailable.');
          }
          const webpBlob = await compressImageFileToWebP(file, 900, 0.84);
          shaHex = await computeBlobSha256(webpBlob);
          const dupShaOwner = findDuplicateImageHashOwner(shaHex, dish.id, uniqueDishImageManifest, menuCatalogOverrides, menuData.items);
          if (dupShaOwner) {
            throw new Error(`Duplicate image blocked: already used by ${dupShaOwner.dishName} (${dupShaOwner.dishId}).`);
          }
          const up = await window.VC360Firebase.uploadDishImage(webpBlob, dish.id, 'main');
          targetUrl = up.url;
        }
        if (!isSafeImageUrl(targetUrl)) {
          throw new Error('Upload an image file or provide a valid https:// / ./ asset URL.');
        }
        const dupUrlOwner = findDuplicateImageUrlOwner(targetUrl, dish.id, menuCatalogOverrides, menuData.items);
        if (dupUrlOwner) {
          throw new Error(`Duplicate image URL blocked: already used by ${dupUrlOwner.dishName} (${dupUrlOwner.dishId}).`);
        }

        const snapshot = createMenuBackupPayload(menuCatalogOverrides, `Pre-Unique Photo Assign (${dish.name})`);
        const entry = {
          ...(menuCatalogOverrides[dish.id] || {}),
          id: dish.id,
          name: dish.name,
          nameHi: dish.nameHi || '',
          category: dish.category,
          description: dish.description || '',
          descriptionHi: dish.descriptionHi || '',
          regularPrice: dish.regularPrice ?? dish.basePrice ?? dish.price ?? null,
          price: dish.basePrice ?? dish.price ?? null,
          offerPrice: dish.offerPrice || null,
          priceType: dish.priceType === 'MRP' ? 'MRP' : 'fixed',
          isActive: dish.isActive !== false,
          inStock: dish.inStock !== false,
          vegLabel: dish.vegLabel || 'Pure Veg',
          portionSize: dish.portionSize || '',
          prepMinutes: dish.prepMinutes || 15,
          isBestseller: Boolean(dish.isBestseller),
          isFeatured: Boolean(dish.isFeatured),
          specialTags: Array.isArray(dish.specialTags) ? dish.specialTags : [],
          imageUrl: targetUrl,
          imageSha256: shaHex || menuCatalogOverrides[dish.id]?.imageSha256 || '',
          galleryImages: Array.isArray(dish.galleryImages) ? dish.galleryImages : []
        };
        const prevOverrides = menuCatalogOverrides;
        const prevBackups = menuBackupsList;
        const prevLogs = menuAuditLogsList;
        const nextMap = { ...menuCatalogOverrides, [entry.id]: entry };
        const audit = {
          id: `MLOG-${Date.now().toString(36)}`,
          action: 'unique_image_assign',
          summary: `Assigned unique dish photo to ${dish.name}`,
          affectedCount: 1,
          actorEmail: ownerAuthState.user?.email || '',
          createdAt: Date.now()
        };
        try {
          if (window.VC360Firebase && typeof window.VC360Firebase.bulkSaveMenuCatalog === 'function') {
            await window.VC360Firebase.bulkSaveMenuCatalog([entry], snapshot, audit);
          }
          menuCatalogOverrides = nextMap;
          menuBackupsList = [snapshot, ...menuBackupsList].slice(0, 20);
          menuAuditLogsList = [audit, ...menuAuditLogsList].slice(0, 40);
          saveCatalogLocalCache();
          rebuildLiveCatalog({ reRender: true });
        } catch (writeErr) {
          menuCatalogOverrides = prevOverrides;
          menuBackupsList = prevBackups;
          menuAuditLogsList = prevLogs;
          const msg = String(writeErr?.message || '');
          if (msg.includes('permission-denied') || msg.includes('Missing or insufficient permissions')) {
            showOwnerRulesBanner(writeErr, `menuCatalog/${dish.id}`);
            throw new Error('Firestore blocked menuCatalog write (permission-denied). Review the banner above to deploy firestore.rules and refresh owner claims.');
          }
          throw writeErr;
        }
        if ($('ownerBulkImagePanel')) $('ownerBulkImagePanel').classList.add('hidden');
        toast(`Saved unique photo for "${dish.name}"`);
      } catch (err) {
        toast(err?.message || 'Could not assign unique dish photo');
      } finally {
        btn.disabled = false;
      }
    });
  }

  if ($('ownerCreateBackupBtn')) {
    $('ownerCreateBackupBtn').addEventListener('click', async () => {
      if (!ownerAuthState.isOwner) return;
      const snapshot = createMenuBackupPayload(menuCatalogOverrides, `Owner Snapshot ${new Date().toLocaleTimeString('en-IN')}`);
      menuBackupsList = [snapshot, ...menuBackupsList].slice(0, 20);
      saveCatalogLocalCache();
      renderOwnerMenuManagement();
      if (window.VC360Firebase && typeof window.VC360Firebase.bulkSaveMenuCatalog === 'function') {
        await window.VC360Firebase.bulkSaveMenuCatalog([], snapshot, null).catch(() => {});
      }
      toast('Menu snapshot created');
    });
  }

  if ($('ownerExportMenuBtn')) {
    $('ownerExportMenuBtn').addEventListener('click', () => {
      if (!ownerAuthState.isOwner) return;
      const payload = {
        exportedAt: new Date().toISOString(),
        restaurant: 'VANSH CUISINE 360',
        categories: menuData.categories,
        items: menuData.items,
        overrides: menuCatalogOverrides
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vansh-cuisine-360-master-menu-${getTodayISODate()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast('Exported master menu JSON');
    });
  }

  if ($('ownerImportMenuBtn') && $('ownerMenuImportInput')) {
    $('ownerImportMenuBtn').addEventListener('click', () => {
      if (!ownerAuthState.isOwner) return;
      $('ownerMenuImportInput').click();
    });
    $('ownerMenuImportInput').addEventListener('change', async e => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file || !ownerAuthState.isOwner) return;
      try {
        const text = await file.text();
        const result = validateMenuImportPayload(text, baseMenuData.items);
        if (!result.ok) {
          toast(result.error || 'Import rejected');
          return;
        }
        const snapshot = createMenuBackupPayload(menuCatalogOverrides, 'Pre-JSON Import Backup');
        const entries = Object.values(result.overridesMap);
        const audit = {
          id: `MLOG-${Date.now().toString(36)}`,
          action: 'json_import',
          summary: `Imported verified menu JSON (${entries.length} records)`,
          affectedCount: entries.length,
          actorEmail: ownerAuthState.user?.email || '',
          createdAt: Date.now()
        };
        menuCatalogOverrides = result.overridesMap;
        menuBackupsList = [snapshot, ...menuBackupsList].slice(0, 20);
        menuAuditLogsList = [audit, ...menuAuditLogsList].slice(0, 40);
        saveCatalogLocalCache();
        rebuildLiveCatalog({ reRender: true });
        if (window.VC360Firebase && typeof window.VC360Firebase.bulkSaveMenuCatalog === 'function') {
          await window.VC360Firebase.bulkSaveMenuCatalog(entries, snapshot, audit);
        }
        toast(`Imported ${entries.length} dishes successfully`);
      } catch {
        toast('Could not read imported JSON file');
      }
    });
  }

  // Single Dish Editor Modal
  if ($('dishEditorCloseBtn')) $('dishEditorCloseBtn').addEventListener('click', closeDishEditorModal);
  if ($('dishEditorCancelBtn')) $('dishEditorCancelBtn').addEventListener('click', closeDishEditorModal);
  if ($('dishEditorModal')) {
    $('dishEditorModal').addEventListener('click', e => {
      if (e.target === $('dishEditorModal')) closeDishEditorModal();
    });
  }
  if ($('dishEditPriceType')) {
    $('dishEditPriceType').addEventListener('change', e => {
      if ($('dishEditPriceRow')) $('dishEditPriceRow').classList.toggle('hidden', e.target.value === 'MRP');
    });
  }
  if ($('dishRemoveCustomImgBtn')) {
    $('dishRemoveCustomImgBtn').addEventListener('click', () => {
      const dishId = $('dishEditId')?.value;
      const dish = (menuData.items || []).find(d => d.id === dishId);
      if ($('dishEditImageUrl')) $('dishEditImageUrl').value = '';
      if ($('dishEditImageSha256')) $('dishEditImageSha256').value = '';
      if ($('dishEditPreviewImg') && dish) {
        $('dishEditPreviewImg').src = getDishVisual({ ...dish, imageUrl: '' }).src;
      }
    });
  }
  if ($('dishEditFileInput')) {
    $('dishEditFileInput').addEventListener('change', async e => {
      const file = e.target.files?.[0];
      if (!file || !ownerAuthState.isOwner) return;
      const dishId = $('dishEditId')?.value || 'dish';
      const statusEl = $('dishEditorStatus');
      try {
        const webpBlob = await compressImageFileToWebP(file, 900, 0.84);
        const shaHex = await computeBlobSha256(webpBlob);
        const dupOwner = findDuplicateImageHashOwner(shaHex, dishId, uniqueDishImageManifest, menuCatalogOverrides, menuData.items);
        if (dupOwner) {
          throw new Error(`Duplicate photo blocked: already assigned to "${dupOwner.dishName}" (${dupOwner.dishId}). Upload a unique photo for this dish.`);
        }
        if (window.VC360Firebase && typeof window.VC360Firebase.uploadDishImage === 'function') {
          if (statusEl) {
            statusEl.textContent = 'Uploading unique WebP photo to Firebase Storage…';
            statusEl.classList.remove('hidden', 'status-error');
          }
          const up = await window.VC360Firebase.uploadDishImage(webpBlob, dishId, 'main');
          if ($('dishEditImageUrl')) $('dishEditImageUrl').value = up.url;
          if ($('dishEditImageSha256')) $('dishEditImageSha256').value = shaHex;
          if ($('dishEditPreviewImg')) $('dishEditPreviewImg').src = up.url;
          if (statusEl) statusEl.textContent = 'Unique WebP dish photo uploaded and ready to save.';
        } else {
          throw new Error('Firebase Storage is not ready.');
        }
      } catch (err) {
        if (statusEl) {
          statusEl.textContent = err?.message || 'Image upload failed';
          statusEl.classList.remove('hidden');
          statusEl.classList.add('status-error');
        }
      }
    });
  }
  if ($('dishEditGalleryInput')) {
    $('dishEditGalleryInput').addEventListener('change', async e => {
      const files = Array.from(e.target.files || []).slice(0, Math.max(0, 6 - dishEditTempGallery.length));
      if (!files.length || !ownerAuthState.isOwner) return;
      const dishId = $('dishEditId')?.value || 'dish';
      const statusEl = $('dishEditorStatus');
      try {
        for (let i = 0; i < files.length; i++) {
          const webpBlob = await compressImageFileToWebP(files[i], 900, 0.82);
          if (window.VC360Firebase && typeof window.VC360Firebase.uploadDishImage === 'function') {
            const up = await window.VC360Firebase.uploadDishImage(webpBlob, dishId, `gal-${i + 1}`);
            if (up.url && dishEditTempGallery.length < 6) dishEditTempGallery.push(up.url);
          }
        }
        renderDishGalleryThumbs();
        if (statusEl) {
          statusEl.textContent = 'Gallery photos uploaded.';
          statusEl.classList.remove('hidden', 'status-error');
        }
      } catch (err) {
        if (statusEl) {
          statusEl.textContent = err?.message || 'Gallery upload failed';
          statusEl.classList.remove('hidden');
          statusEl.classList.add('status-error');
        }
      }
    });
  }

  if ($('dishEditorForm')) {
    $('dishEditorForm').addEventListener('submit', async e => {
      e.preventDefault();
      if (!ownerAuthState.isOwner || ownerAuthState.role !== 'owner') return;
      const dishId = $('dishEditId')?.value.trim();
      const name = sanitizeText($('dishEditName')?.value || '', 120);
      const priceType = $('dishEditPriceType')?.value === 'MRP' ? 'MRP' : 'fixed';
      const priceVal = priceType === 'MRP' ? null : Math.round(Number($('dishEditPrice')?.value || 0));
      const regRaw = priceType === 'MRP' ? null : Math.round(Number($('dishEditRegularPrice')?.value || 0));
      const offRaw = priceType === 'MRP' ? null : Math.round(Number($('dishEditOfferPrice')?.value || 0));
      const statusEl = $('dishEditorStatus');

      if (!dishId || name.length < 2) {
        if (statusEl) {
          statusEl.textContent = 'Enter a valid dish name.';
          statusEl.classList.remove('hidden');
          statusEl.classList.add('status-error');
        }
        return;
      }
      if (priceType === 'fixed' && (!Number.isFinite(priceVal) || priceVal < 1)) {
        if (statusEl) {
          statusEl.textContent = 'Enter a valid selling price (₹1 or higher).';
          statusEl.classList.remove('hidden');
          statusEl.classList.add('status-error');
        }
        return;
      }

      const regularPrice = priceType === 'MRP' ? null : (regRaw && regRaw > priceVal ? regRaw : priceVal);
      const offerPrice = priceType === 'MRP' ? null : (offRaw && offRaw > 0 && offRaw < regularPrice ? offRaw : null);
      const tags = [];
      document.querySelectorAll('#dishEditTagsWrap input[name="dishTag"]:checked').forEach(cb => tags.push(cb.value));

      const cleanImageUrl = sanitizeText($('dishEditImageUrl')?.value || '', 500);
      if (
        cleanImageUrl &&
        !/^\.\/assets\/[A-Za-z0-9._/\-]+$/.test(cleanImageUrl) &&
        !cleanImageUrl.startsWith('https://firebasestorage.googleapis.com/')
      ) {
        if (statusEl) {
          statusEl.textContent = 'Use a Firebase Storage upload URL or a local ./assets/... dish photo path (external URLs are blocked by Firestore rules).';
          statusEl.classList.remove('hidden');
          statusEl.classList.add('status-error');
        }
        return;
      }

      const cleanSha = sanitizeText($('dishEditImageSha256')?.value || '', 80);
      const overrideDoc = {
        id: dishId,
        name,
        nameHi: sanitizeText($('dishEditNameHi')?.value || '', 120),
        category: sanitizeText($('dishEditCategory')?.value || '', 80),
        description: sanitizeText($('dishEditDesc')?.value || '', 320),
        descriptionHi: sanitizeText($('dishEditDescHi')?.value || '', 320),
        priceType,
        regularPrice,
        price: priceVal,
        offerPrice,
        isActive: Boolean($('dishEditActive')?.checked),
        inStock: Boolean($('dishEditInStock')?.checked),
        vegLabel: sanitizeText($('dishEditVegLabel')?.value || 'Pure Veg', 40) || 'Pure Veg',
        portionSize: sanitizeText($('dishEditPortion')?.value || '', 60),
        prepMinutes: Math.max(1, Math.min(240, Math.round(Number($('dishEditPrepMins')?.value || 15)))),
        isBestseller: Boolean($('dishEditBestseller')?.checked),
        isFeatured: Boolean($('dishEditFeatured')?.checked),
        specialTags: tags,
        imageUrl: cleanImageUrl,
        imageSha256: /^[a-fA-F0-9]{64}$/.test(cleanSha) ? cleanSha.toLowerCase() : '',
        galleryImages: dishEditTempGallery.slice(0, 6)
      };

      const audit = {
        id: `MLOG-${Date.now().toString(36)}`,
        action: 'dish_edited',
        summary: `Updated ${overrideDoc.name} (${priceType === 'MRP' ? 'MRP' : formatMoney(offerPrice || priceVal)})`,
        affectedCount: 1,
        actorEmail: ownerAuthState.user?.email || '',
        createdAt: Date.now()
      };

      const saveBtn = $('dishEditorSaveBtn');
      if (saveBtn) saveBtn.disabled = true;
      const prevOverrides = menuCatalogOverrides;
      const prevLogs = menuAuditLogsList;
      try {
        if (window.VC360Firebase && typeof window.VC360Firebase.saveDishOverride === 'function') {
          await window.VC360Firebase.saveDishOverride(dishId, overrideDoc, audit);
        }
        menuCatalogOverrides = { ...prevOverrides, [dishId]: overrideDoc };
        menuAuditLogsList = [audit, ...prevLogs].slice(0, 40);
        saveCatalogLocalCache();
        rebuildLiveCatalog({ reRender: true });
        closeDishEditorModal();
        toast(`Saved "${overrideDoc.name}"`);
      } catch (err) {
        menuCatalogOverrides = prevOverrides;
        menuAuditLogsList = prevLogs;
        const rawMsg = String(err?.message || '');
        if (isPermissionDeniedError(err)) {
          showOwnerRulesBanner(err, `menuCatalog/${dishId}`);
        }
        if (statusEl) {
          statusEl.textContent =
            rawMsg.includes('permission-denied') || rawMsg.includes('Missing or insufficient permissions')
              ? 'Save blocked by Firestore rules (permission-denied on menuCatalog/' + dishId + '). Deploy the latest firestore.rules to project vansh-cuisine-360 and verify your account has the role: "owner" custom claim.'
              : rawMsg || 'Could not save dish override';
          statusEl.classList.remove('hidden');
          statusEl.classList.add('status-error');
        }
      } finally {
        if (saveBtn) saveBtn.disabled = false;
      }
    });
  }

  // Daily Offer Studio
  if ($('offerDishFilterInput')) {
    $('offerDishFilterInput').addEventListener('input', e => {
      syncOfferDishSelectOptions(e.target.value);
      updateOfferLivePreview();
    });
  }
  ['offerTypeSelect', 'offerDishSelect', 'offerDiscountType', 'offerDiscountValue', 'offerStartAt', 'offerExpiresAt', 'offerMaxQty', 'offerPromoNote', 'offerPromoNoteHi', 'offerActiveToggle'].forEach(id => {
    const el = $(id);
    if (el) {
      el.addEventListener('input', updateOfferLivePreview);
      el.addEventListener('change', updateOfferLivePreview);
    }
  });
  if ($('resetOfferFormBtn')) $('resetOfferFormBtn').addEventListener('click', resetOwnerOfferForm);
  document.querySelectorAll('[data-owner-offer-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      ownerOfferFilter = btn.dataset.ownerOfferFilter || 'all';
      document.querySelectorAll('[data-owner-offer-filter]').forEach(b => {
        const active = b.dataset.ownerOfferFilter === ownerOfferFilter;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderOwnerOffersManager();
    });
  });

  if ($('ownerOfferForm')) {
    $('ownerOfferForm').addEventListener('submit', async e => {
      e.preventDefault();
      if (!ownerAuthState.isOwner || ownerAuthState.role !== 'owner') return;
      const statusEl = $('ownerOfferFormStatus');
      const res = buildOfferCandidateFromForm();
      if (res.error) {
        if (statusEl) {
          statusEl.textContent = res.error;
          statusEl.classList.remove('hidden');
          statusEl.classList.add('status-error');
        }
        return;
      }

      const btn = $('saveDailyOfferBtn');
      if (btn) btn.disabled = true;
      try {
        const isEdit = dailyOffersList.some(o => o.id === res.offer.id);
        dailyOffersList = isEdit
          ? dailyOffersList.map(o => (o.id === res.offer.id ? res.offer : o))
          : [res.offer, ...dailyOffersList];
        const audit = {
          id: `MLOG-${Date.now().toString(36)}`,
          action: isEdit ? 'offer_updated' : 'offer_created',
          summary: `${isEdit ? 'Updated' : 'Published'} ${res.offer.offerType}: ${res.offer.dishName} (${res.offer.discountPercent}% OFF)`,
          affectedCount: 1,
          actorEmail: ownerAuthState.user?.email || '',
          createdAt: Date.now()
        };
        menuAuditLogsList = [audit, ...menuAuditLogsList].slice(0, 40);
        saveCatalogLocalCache();
        rebuildLiveCatalog({ reRender: true });
        if (window.VC360Firebase && typeof window.VC360Firebase.saveDailyOffer === 'function') {
          await window.VC360Firebase.saveDailyOffer(res.offer, audit);
        }
        resetOwnerOfferForm();
        toast('Daily Offer published & synced live!');
      } catch (err) {
        if (statusEl) {
          statusEl.textContent = err?.message || 'Could not save Daily Offer';
          statusEl.classList.remove('hidden');
          statusEl.classList.add('status-error');
        }
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  if ($('themeSelect')) {
    $('themeSelect').addEventListener('change', e => {
      const theme = ALLOWED_THEMES.includes(e.target.value) ? e.target.value : 'royal-gold';
      document.documentElement.dataset.theme = theme;
      saveJSON('vc360_theme', theme);
      syncThemeColorMeta(theme);
    });
  }

  if ($('langBtn')) $('langBtn').addEventListener('click', toggleLanguage);
  if ($('refreshBtn')) $('refreshBtn').addEventListener('click', () => location.reload());
  if ($('installBtn')) $('installBtn').addEventListener('click', installApp);
  const closeIosModal = () => {
    const modal = $('iosInstallModal');
    if (modal && !modal.classList.contains('hidden')) {
      modal.classList.add('hidden');
      if ($('installBtn') && !$('installBtn').classList.contains('hidden')) {
        $('installBtn').focus();
      }
    }
  };
  if ($('iosModalClose')) {
    $('iosModalClose').addEventListener('click', closeIosModal);
  }
  if ($('iosInstallModal')) {
    $('iosInstallModal').addEventListener('click', e => {
      if (e.target === $('iosInstallModal')) closeIosModal();
    });
  }

  let activeQrUrl = '';
  let lastQrTrigger = null;

  const getModalFocusable = modal =>
    Array.from(
      modal.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter(el => el.offsetParent !== null);

  const setBackgroundInert = isInert => {
    const targets = document.querySelectorAll(
      'body > a.skip-link, body > #netbar, body > header.sitehead, body > #main-content, body > footer.sitefoot, body > nav.mobilebar'
    );
    targets.forEach(el => {
      if (isInert) {
        el.setAttribute('aria-hidden', 'true');
        el.inert = true;
      } else {
        el.removeAttribute('aria-hidden');
        el.inert = false;
      }
    });
  };

  const openQrModal = () => {
    const modal = $('qrShareModal');
    const host = $('qrCodeContainer');
    const urlEl = $('qrUrlDisplay');
    const triggerBtn = $('shareQrBtn');
    if (!modal || !host) return;
    lastQrTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : triggerBtn;
    activeQrUrl = getPwaShareUrl();
    const matrix = generateQrMatrix(activeQrUrl);
    host.replaceChildren(renderQrSvg(matrix, activeQrUrl));
    if (urlEl) urlEl.textContent = activeQrUrl;
    modal.classList.remove('hidden');
    if (triggerBtn) triggerBtn.setAttribute('aria-expanded', 'true');
    setBackgroundInert(true);
    const focusables = getModalFocusable(modal);
    const initialTarget = $('qrModalClose') || focusables[0];
    if (initialTarget) initialTarget.focus();
  };

  const closeQrModal = () => {
    const modal = $('qrShareModal');
    const triggerBtn = $('shareQrBtn');
    if (modal && !modal.classList.contains('hidden')) {
      modal.classList.add('hidden');
      if (triggerBtn) triggerBtn.setAttribute('aria-expanded', 'false');
      setBackgroundInert(false);
      const restoreTarget =
        lastQrTrigger && typeof lastQrTrigger.focus === 'function' ? lastQrTrigger : triggerBtn;
      lastQrTrigger = null;
      if (restoreTarget) restoreTarget.focus();
    }
  };

  if ($('shareQrBtn')) {
    $('shareQrBtn').setAttribute('aria-haspopup', 'dialog');
    $('shareQrBtn').setAttribute('aria-controls', 'qrShareModal');
    $('shareQrBtn').setAttribute('aria-expanded', 'false');
    $('shareQrBtn').addEventListener('click', openQrModal);
  }
  if ($('qrModalClose')) $('qrModalClose').addEventListener('click', closeQrModal);
  if ($('qrShareModal')) {
    $('qrShareModal').addEventListener('click', e => {
      if (e.target === $('qrShareModal')) closeQrModal();
    });
  }
  if ($('qrCopyUrlBtn')) {
    $('qrCopyUrlBtn').addEventListener('click', async () => {
      const msgs = getLangDict().messages;
      const urlToCopy = activeQrUrl || getPwaShareUrl();
      try {
        await navigator.clipboard.writeText(urlToCopy);
        toast(msgs.qrLinkCopied);
      } catch {
        toast(msgs.copyUnavailable);
      }
    });
  }

  document.addEventListener('keydown', e => {
    const qrModal = $('qrShareModal');
    if (e.key === 'Tab' && qrModal && !qrModal.classList.contains('hidden')) {
      const focusables = getModalFocusable(qrModal);
      if (focusables.length) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && (document.activeElement === first || !qrModal.contains(document.activeElement))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (document.activeElement === last || !qrModal.contains(document.activeElement))) {
          e.preventDefault();
          first.focus();
        }
      }
      return;
    }
    if (e.key === 'Escape') {
      closeIosModal();
      closeQrModal();
      closeBillModal();
      closeDishEditorModal();
      if (orderingFullscreen) toggleOrderingFullscreen(false);
    }
  });

  let lastResumeClaimCheck = 0;
  const resumeAuthCheck = ({ forceBfcache = false } = {}) => {
    const fb = window.VC360Firebase;
    if (!fb || !fb.isReady()) return;
    const state = ownerAuthState;
    if (!state || !state.user || state.isAnonymous) return;
    const needsClaimCheck = forceBfcache || state.claimStatus === 'missing_claim' || state.claimStatus === 'unauthorized_claim';
    if (!needsClaimCheck) return;
    const now = Date.now();
    if (!forceBfcache && now - lastResumeClaimCheck < 5000) return;
    lastResumeClaimCheck = now;
    fb.refreshAuthUser()
      .then(refreshed => {
        ownerAuthState = refreshed;
        syncRoleSubscriptions(refreshed);
        renderKitchenView();
        renderOwnerDashboard();
      })
      .catch(() => {});
  };

  window.addEventListener('pageshow', event => {
    if (event && event.persisted) {
      resumeAuthCheck({ forceBfcache: true });
    }
  });
  window.addEventListener('hashchange', () => {
    const h = String(window.location.hash || '').replace(/^#/, '').toLowerCase();
    if (['home', 'menu', 'party', 'cart', 'kitchen', 'owner'].includes(h)) {
      go(h);
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      resumeAuthCheck();
    }
  });
  window.addEventListener('online', () => {
    networkState();
    resumeAuthCheck();
  });
  window.addEventListener('offline', networkState);
}

async function init() {
  cart = loadJSON('vc360_cart', {});
  restoreDraft();
  bindEvents();
  attachImageFallbacks();
  networkState();
  setPartyDateMinimum();
  setupInstallUi();

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker
      .register('./service-worker.js', { updateViaCache: 'none' })
      .then(reg => reg.update())
      .catch(() => toast('Offline cache setup could not start.'));
  }

  loadCatalogLocalCache();

  let menuLoaded = false;
  try {
    const [res, manifestRes] = await Promise.all([
      fetch('./menu-data.json', { cache: 'no-cache' }),
      fetch('./dish-images-manifest.json', { cache: 'no-cache' }).catch(() => null)
    ]);
    if (manifestRes && manifestRes.ok) {
      try {
        const parsedManifest = await manifestRes.json();
        setUniqueDishImageManifest(parsedManifest);
      } catch {}
    }
    if (!res.ok) throw new Error('Menu data could not load');
    const raw = await res.json();
    baseMenuData = normalizeMenuData(raw);
    menuData = mergeMenuWithOverrides(baseMenuData, menuCatalogOverrides, dailyOffersList, Date.now());
    saveJSON('vc360_menu_cache', baseMenuData);
    menuLoaded = true;
  } catch {
    const cached = loadJSON('vc360_menu_cache', null);
    if (cached && Array.isArray(cached.categories) && Array.isArray(cached.items)) {
      baseMenuData = normalizeMenuData(cached);
      menuData = mergeMenuWithOverrides(baseMenuData, menuCatalogOverrides, dailyOffersList, Date.now());
      menuLoaded = true;
      toast('Showing saved offline menu');
    } else {
      if ($('menuGrid')) {
        $('menuGrid').textContent =
          'Menu unavailable. Check your connection and refresh. Your saved cart and details remain on this device.';
      }
      if ($('menuStats')) $('menuStats').textContent = 'Menu unavailable';
    }
  }

  updateMenuStats();

  hydrateHomepageFromMenu();
  drawCategories();
  renderMenu();
  if (menuLoaded) cleanCart();
  drawCart();
  updateSpecialButtons();
  loadOpsState();

  // Auto-detect ?table=1..12 from Table QR code scans (or restore active table session)
  const scannedTable = parseTableParam(typeof location !== 'undefined' ? location.search : '');
  const savedTable = loadJSON(OPS_STORAGE_KEYS.activeTable, null);
  if (scannedTable) {
    setActiveTableSession(scannedTable, { navigateToOrder: true });
  } else if (savedTable >= 1 && savedTable <= TABLE_COUNT) {
    setActiveTableSession(savedTable);
  }

  const initialHash = typeof location !== 'undefined' ? String(location.hash || '').replace(/^#/, '').toLowerCase() : '';
  if (!scannedTable && ['owner', 'kitchen', 'menu', 'party', 'cart'].includes(initialHash)) {
    go(initialHash);
  }

  applyLanguage();
  renderKitchenView();
  renderOwnerDashboard();
  initFirebaseIntegration();
  if (typeof window !== 'undefined') {
    window.addEventListener('vc360:firebase-ready', initFirebaseIntegration, { once: true });
  }
  startOpsAutomationEngine();
  if (typeof setInterval !== 'undefined') {
    setInterval(() => {
      rebuildLiveCatalog({ reRender: true });
    }, 60000);
  }
  setupImagePreloading();
}

// Export pure logic for Node.js unit tests without breaking static browser loading
const VC360Core = {
  CALL_NUMBER,
  CALL_NUMBER_DISPLAY,
  WA_NUMBER,
  WA_NUMBER_DISPLAY,
  WA_BASE_URL,
  ALLOWED_THEMES,
  FEATURED_SPECIALS,
  PRELOAD_IMAGE_GROUPS,
  TABLE_COUNT,
  ALLOWED_ORDER_STATUSES,
  ALLOWED_PAYMENT_STATUSES,
  ALLOWED_PAYMENT_METHODS,
  ALLOWED_PARTY_STATUSES,
  ALLOWED_TABLE_STATES,
  STAFF_ROLES,
  ROLE_PERMISSIONS,
  getRolePermissions,
  evaluateStaffRole,
  evaluateOwnerAccount,
  formatOwnerAuthError,
  resolveOrderingPanelMode,
  formatMoney,
  sanitizeText,
  normalizeMenuData,
  filterAndSortMenu,
  cleanCartEntries,
  computeCartTotals,
  isValidIndianPhone,
  formatWhatsAppPhone,
  getTodayISODate,
  buildOrderMessage,
  buildPartyMessage,
  buildWhatsAppUrl,
  buildWhatsAppCustomerUrl,
  getCategorySummary,
  getPwaShareUrl,
  parseTableParam,
  buildTableQrUrl,
  estimatePrepMinutes,
  getSmartPairings,
  normalizeOrderStatus,
  normalizePaymentStatus,
  derivePaymentMethod,
  computeBillBreakdown,
  createOrderRecord,
  advanceOrderStatus,
  completeOrderToBill,
  updateBillPaymentStatus,
  filterBillsByDate,
  createPartyEnquiryRecord,
  updatePartyEnquiryStatusList,
  computeTableStatusMap,
  computeDailySalesStats,
  buildBillText,
  buildBillsCsv,
  buildClientInvoiceRecord,
  pdfAsciiSafe,
  buildInvoicePdfBytes,
  computeInvoiceDeliveryStats,
  summarizeCoexistenceState,
  getPreloadTargets,
  createImagePreloader,
  preloadSectionImages,
  getPreloadStatus: () => imagePreloader.getStats(),
  generateQrMatrix,
  FEATURED_HOME_CATEGORIES,
  DISH_CATEGORY_VISUALS,
  isSafeImageUrl,
  setUniqueDishImageManifest,
  computeUniqueImageCoverage,
  findDuplicateImageHashOwner,
  findDuplicateImageUrlOwner,
  getDishVisual,
  getDishDisplayName,
  getDishDescription,
  getExtraHomepageCategories,
  DAILY_OFFER_TYPES,
  DAILY_OFFER_TYPE_HI,
  DISH_SPECIAL_TAGS,
  getOfferLifecycleStatus,
  isOfferActiveAt,
  calculateOfferPricing,
  mergeMenuWithOverrides,
  applyBulkPriceChange,
  createMenuBackupPayload,
  validateMenuImportPayload
};

if (typeof globalThis !== 'undefined') {
  globalThis.VC360Core = VC360Core;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = VC360Core;
}

if (typeof document !== 'undefined') {
  init();
}