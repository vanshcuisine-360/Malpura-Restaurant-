'use strict';

// Pure authoritative order validation & pricing engine shared by Cloud Functions and Node unit tests.
// Ensures item prices, totals, MRP units, and initial order status can never be forged by a client.

const ALLOWED_ORDER_TYPES = ['Home Delivery', 'Takeaway / Pickup', 'Dine-in / Table Service'];
const STAFF_ROLES = ['owner', 'manager', 'kitchen', 'waiter', 'delivery', 'customer'];

function cleanString(value, maxLen = 300) {
  return String(value ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function validateAndPriceOrder(payload, menuItems, options = {}) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Order payload is required.');
  }
  if (!Array.isArray(menuItems) || menuItems.length === 0) {
    throw new Error('Authoritative menu catalog is unavailable.');
  }

  const taxPercent = Math.min(28, Math.max(0, Number(options.taxPercent || 0)));
  const uid = options.uid ? String(options.uid) : null;
  const isAnonymous = Boolean(options.isAnonymous);

  const guest = cleanString(payload.guest || payload.name, 80);
  if (guest.length < 2) {
    throw new Error('Customer name must be at least 2 characters.');
  }

  const phone = cleanString(payload.phone, 20);
  if (!/^[6-9]\d{9}$/.test(phone)) {
    throw new Error('A valid 10-digit Indian mobile number starting with 6-9 is required.');
  }

  const orderType = cleanString(payload.orderType, 40);
  if (!ALLOWED_ORDER_TYPES.includes(orderType)) {
    throw new Error('Unsupported order type.');
  }

  let tableNumber = null;
  if (orderType === 'Dine-in / Table Service') {
    const parsedTable = Number(payload.tableNumber);
    if (!Number.isInteger(parsedTable) || parsedTable < 1 || parsedTable > 12) {
      throw new Error('Dine-in orders require a table number between 1 and 12.');
    }
    tableNumber = parsedTable;
  }

  const address = orderType === 'Home Delivery' ? cleanString(payload.address, 300) : '';
  if (orderType === 'Home Delivery' && address.length < 5) {
    throw new Error('Complete delivery address is required for Home Delivery.');
  }

  const landmark = orderType === 'Home Delivery' ? cleanString(payload.landmark, 120) : '';
  const notes = cleanString(payload.notes || payload.instructions, 300);

  const rawItems = Array.isArray(payload.items) ? payload.items : [];
  if (rawItems.length < 1 || rawItems.length > 60) {
    throw new Error('Order must contain between 1 and 60 line items.');
  }

  const catalogMap = new Map(menuItems.map(item => [item.id, item]));
  const mergedQty = new Map();

  for (const entry of rawItems) {
    if (!entry || typeof entry !== 'object') {
      throw new Error('Invalid order line entry.');
    }
    const id = cleanString(entry.id, 40);
    const catalogItem = catalogMap.get(id);
    if (!catalogItem) {
      throw new Error(`Unknown menu dish referenced: ${id || '(empty)'}`);
    }
    const qty = Number(entry.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) {
      throw new Error(`Invalid quantity for ${catalogItem.name}.`);
    }
    mergedQty.set(id, Math.min(99, (mergedQty.get(id) || 0) + qty));
  }

  let units = 0;
  let subtotal = 0;
  let mrpUnits = 0;
  const authoritativeItems = [];

  for (const [id, qty] of mergedQty.entries()) {
    const item = catalogMap.get(id);
    units += qty;
    if (item.priceType === 'MRP' || item.price === null || item.price === undefined) {
      mrpUnits += qty;
      authoritativeItems.push({
        id: item.id,
        name: item.name,
        category: item.category,
        qty,
        price: null,
        priceType: 'MRP',
        lineTotal: null
      });
    } else {
      const unitPrice = Number(item.price);
      const lineTotal = unitPrice * qty;
      subtotal += lineTotal;
      authoritativeItems.push({
        id: item.id,
        name: item.name,
        category: item.category,
        qty,
        price: unitPrice,
        priceType: 'fixed',
        lineTotal
      });
    }
  }

  const taxAmount = taxPercent > 0 ? Math.round((subtotal * taxPercent) / 100) : 0;
  const grandTotal = subtotal + taxAmount;

  const orderId = cleanString(payload.id, 40) || `VC-${Date.now().toString().slice(-6)}`;
  if (!/^VC-[A-Za-z0-9_-]{2,36}$/.test(orderId)) {
    throw new Error('Invalid order ID format.');
  }
  const clientRequestId = cleanString(payload.clientRequestId, 80) || `REQ-${orderId}-${Date.now()}`;

  const isPermanentCustomer = Boolean(uid) && !isAnonymous;

  return {
    id: orderId,
    clientRequestId,
    customerUid: uid,
    isGuest: !isPermanentCustomer,
    orderType,
    tableNumber,
    tableLabel: tableNumber ? `Table ${tableNumber}` : orderType,
    guest,
    phone,
    address,
    landmark,
    notes,
    items: authoritativeItems,
    units,
    subtotal,
    discount: 0,
    taxPercent,
    taxAmount,
    grandTotal,
    mrpUnits,
    estimatedMinutes: Math.min(35, Math.max(10, 10 + Math.min(18, units * 2))),
    status: 'received',
    paymentStatus: 'Pending',
    paymentMethod: 'Pending',
    source: 'v4-cloud-fn'
  };
}

function validateStaffRoleAssignment(callerClaims, targetEmail, targetRole, callerEmail = '') {
  if (callerClaims?.firebase?.sign_in_provider === 'anonymous') {
    throw new Error('Permission denied: Anonymous accounts cannot assign staff roles.');
  }
  const callerRole = callerClaims && typeof callerClaims.role === 'string' ? callerClaims.role.trim().toLowerCase() : '';
  if (callerRole !== 'owner') {
    throw new Error('Permission denied: Only a verified owner can assign staff roles.');
  }
  const normalizedEmail = cleanString(targetEmail, 160).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('Enter a valid staff account email address.');
  }
  const role = cleanString(targetRole, 30).toLowerCase();
  if (!STAFF_ROLES.includes(role)) {
    throw new Error(`Invalid role "${role}". Allowed roles: ${STAFF_ROLES.join(', ')}.`);
  }
  if (callerEmail && normalizedEmail === callerEmail.toLowerCase() && role !== 'owner') {
    throw new Error('Self-demotion is blocked to prevent locking out the last owner account.');
  }
  return { email: normalizedEmail, role };
}

function buildMergedStaffClaims(existingClaims, role) {
  const normalizedRole = cleanString(role, 30).toLowerCase();
  if (!STAFF_ROLES.includes(normalizedRole)) {
    throw new Error(`Invalid role "${normalizedRole}". Allowed roles: ${STAFF_ROLES.join(', ')}.`);
  }
  const merged =
    existingClaims && typeof existingClaims === 'object' && !Array.isArray(existingClaims)
      ? { ...existingClaims }
      : {};
  if (normalizedRole === 'customer') {
    delete merged.role;
  } else {
    merged.role = normalizedRole;
  }
  return Object.keys(merged).length === 0 ? null : merged;
}

module.exports = {
  ALLOWED_ORDER_TYPES,
  STAFF_ROLES,
  validateAndPriceOrder,
  validateStaffRoleAssignment,
  buildMergedStaffClaims
};

