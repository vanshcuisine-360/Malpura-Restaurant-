'use strict';

// VANSH CUISINE 360 — Zero-Dependency Pure PDF-1.4 Invoice Generator & Token Signer
// Works cleanly inside Firebase Cloud Functions (Node.js) and unit tests without Chromium or native binaries.

const crypto = require('node:crypto');

function cleanAscii(val, maxLen = 120) {
  return String(val ?? '')
    .replace(/₹/g, 'Rs. ')
    .replace(/[•·]/g, '-')
    .replace(/[–—]/g, '-')
    .replace(/[×]/g, 'x')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function escapePdfString(val) {
  return cleanAscii(val, 200)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function formatInrAscii(amount) {
  const n = Number(amount || 0);
  return 'Rs. ' + n.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

function wrapLine(text, maxChars = 48) {
  const clean = cleanAscii(text, 240);
  if (clean.length <= maxChars) return [clean];
  const words = clean.split(' ');
  const lines = [];
  let current = '';
  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= maxChars) {
      current += ' ' + w;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Generates a single-page A4 PDF-1.4 document buffer for a restaurant bill/invoice.
 * Includes VC360 Royal Gold monogram vector emblem, restaurant address, Call +91 81046 89152 & WhatsApp +91 93685 76483,
 * optional GSTIN, invoice/bill IDs, itemized pricing table, discount/tax/grand total, and payment status.
 */
function buildInvoicePdfBuffer(invoice = {}) {
  const invoiceNo = cleanAscii(invoice.invoiceNumber || `INV-${invoice.orderId || invoice.id || 'VC'}`, 48);
  const billNo = cleanAscii(invoice.billNumber || `BILL-${invoice.orderId || invoice.id || 'VC'}`, 48);
  const orderId = cleanAscii(invoice.orderId || invoice.id || 'VC-ORDER', 48);
  const gstNumber = cleanAscii(invoice.gstNumber || '', 30);
  const customerName = cleanAscii(invoice.guest || invoice.customerName || 'Guest', 60);
  const customerPhone = cleanAscii(invoice.whatsappRecipient || invoice.phone || '—', 24);
  const orderType = cleanAscii(invoice.tableLabel || invoice.orderType || 'Dine-in', 44);
  const address = cleanAscii(invoice.address || '', 90);
  const paymentStatus = cleanAscii(invoice.paymentStatus || 'Pending', 32);
  const paymentMethod = cleanAscii(invoice.paymentMethod || 'Pending', 24);
  const dateSource = Number(invoice.completedAt || invoice.createdAt || Date.now());
  const dateFormatted = cleanAscii(
    new Date(dateSource).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short'
    }),
    48
  );

  const subtotal = Number(invoice.subtotal || 0);
  const discount = Number(invoice.discount || 0);
  const taxPercent = Number(invoice.taxPercent || 0);
  const taxAmount = Number(invoice.taxAmount || 0);
  const grandTotal = Number(
    invoice.grandTotal !== undefined ? invoice.grandTotal : Math.max(0, subtotal - discount + taxAmount)
  );
  const mrpUnits = Number(invoice.mrpUnits || 0);
  const items = Array.isArray(invoice.items) ? invoice.items : [];

  // A4: 595 x 842 pt
  const cmds = [];
  const pushText = (font, size, x, y, text, colorRgb = '0.11 0.10 0.09') => {
    cmds.push(`BT /${font} ${size} Tf ${colorRgb} rg 1 0 0 1 ${x} ${y} Tm (${escapePdfString(text)}) Tj ET`);
  };
  const drawRect = (x, y, w, h, fillRgb, strokeRgb = null) => {
    cmds.push('q');
    if (fillRgb) cmds.push(`${fillRgb} rg`);
    if (strokeRgb) cmds.push(`${strokeRgb} RG 1 w`);
    cmds.push(`${x} ${y} ${w} ${h} re ${fillRgb && strokeRgb ? 'B' : fillRgb ? 'f' : 'S'}`);
    cmds.push('Q');
  };
  const drawLine = (x1, y1, x2, y2, strokeRgb = '0.84 0.80 0.72', width = 0.75) => {
    cmds.push(`q ${width} w ${strokeRgb} RG ${x1} ${y1} m ${x2} ${y2} l S Q`);
  };

  // Royal Black & Gold Header Banner
  drawRect(36, 720, 523, 86, '0.07 0.06 0.05', '0.79 0.64 0.30');

  // Monogram VC360 Emblem
  drawRect(52, 742, 46, 46, '0.14 0.11 0.08', '0.84 0.69 0.35');
  pushText('F2', 14, 60, 767, 'VC', '0.94 0.81 0.50');
  pushText('F2', 9, 60, 752, '360', '0.84 0.69 0.35');

  // Restaurant Branding Header
  pushText('F2', 20, 112, 774, 'VANSH CUISINE 360', '0.96 0.93 0.86');
  pushText('F1', 10, 112, 757, '100% Pure Vegetarian Family Restaurant | Tax & Order Invoice', '0.84 0.69 0.35');
  pushText('F1', 9, 112, 741, 'Near Badi Nahar, Katara Market, Malpura, Agra 283102', '0.85 0.82 0.76');
  pushText('F1', 9, 112, 728, 'Call: +91 81046 89152 | WhatsApp: +91 93685 76483', '0.85 0.82 0.76');

  if (gstNumber) {
    pushText('F2', 9.5, 418, 774, `GSTIN: ${gstNumber}`, '0.94 0.81 0.50');
  }
  pushText('F2', 10, 418, 755, `INVOICE: ${invoiceNo}`, '0.96 0.93 0.86');

  // Invoice Meta Strip
  drawRect(36, 622, 523, 86, '0.98 0.97 0.94', '0.86 0.82 0.74');
  pushText('F2', 9.5, 50, 690, 'BILL TO / CUSTOMER', '0.48 0.39 0.20');
  pushText('F2', 11, 50, 674, customerName);
  pushText('F1', 9.5, 50, 658, `WhatsApp / Mobile: ${customerPhone}`);
  pushText('F1', 9.5, 50, 643, `Order Mode: ${orderType}`);
  if (address) {
    pushText('F1', 8.5, 50, 629, `Delivery: ${address}`);
  }

  pushText('F2', 9.5, 345, 690, 'INVOICE DETAILS', '0.48 0.39 0.20');
  pushText('F1', 9.5, 345, 674, `Invoice No: ${invoiceNo}`);
  pushText('F1', 9.5, 345, 659, `Bill / Order: ${billNo} / ${orderId}`);
  pushText('F1', 9.5, 345, 644, `Date: ${dateFormatted}`);
  pushText('F2', 9.5, 345, 629, `Payment: ${paymentStatus} (${paymentMethod})`);

  // Items Table Header
  let y = 594;
  drawRect(36, y, 523, 22, '0.12 0.10 0.08');
  pushText('F2', 9.5, 48, y + 7, 'DISH / ITEM DESCRIPTION', '0.94 0.81 0.50');
  pushText('F2', 9.5, 355, y + 7, 'QTY', '0.94 0.81 0.50');
  pushText('F2', 9.5, 415, y + 7, 'RATE', '0.94 0.81 0.50');
  pushText('F2', 9.5, 492, y + 7, 'AMOUNT', '0.94 0.81 0.50');

  y -= 18;
  const maxItemRows = 16;
  const displayItems = items.slice(0, maxItemRows);
  displayItems.forEach((it, idx) => {
    if (idx % 2 === 1) {
      drawRect(36, y - 4, 523, 18, '0.98 0.97 0.95');
    }
    const lines = wrapLine(it.name || 'Menu Item', 46);
    pushText('F1', 9.5, 48, y + 1, lines[0]);
    pushText('F1', 9.5, 360, y + 1, String(Number(it.qty || 1)));
    pushText('F1', 9.5, 415, y + 1, it.price === null || it.price === undefined ? 'MRP' : formatInrAscii(it.price));
    pushText(
      'F2',
      9.5,
      492,
      y + 1,
      it.lineTotal === null || it.lineTotal === undefined ? 'MRP' : formatInrAscii(it.lineTotal)
    );
    y -= 19;
  });

  if (items.length > maxItemRows) {
    pushText('F1', 8.5, 48, y + 2, `+ ${items.length - maxItemRows} additional item(s) included in order ${orderId}`, '0.45 0.42 0.38');
    y -= 16;
  }

  drawLine(36, y + 8, 559, y + 8, '0.79 0.64 0.30', 1);

  // Totals Summary Box
  y -= 14;
  pushText('F1', 10, 355, y, 'Subtotal (Priced Items):');
  pushText('F2', 10, 492, y, formatInrAscii(subtotal));

  if (discount > 0) {
    y -= 16;
    pushText('F1', 10, 355, y, 'Discount:');
    pushText('F2', 10, 492, y, `- ${formatInrAscii(discount)}`);
  }

  if (taxPercent > 0 || taxAmount > 0) {
    y -= 16;
    pushText('F1', 10, 355, y, `GST / Tax (${taxPercent}%):`);
    pushText('F2', 10, 492, y, formatInrAscii(taxAmount));
  }

  y -= 26;
  drawRect(340, y - 6, 219, 24, '0.07 0.06 0.05', '0.79 0.64 0.30');
  pushText('F2', 11, 352, y + 2, 'GRAND TOTAL:', '0.94 0.81 0.50');
  pushText('F2', 11.5, 478, y + 2, formatInrAscii(grandTotal), '0.96 0.93 0.86');

  if (mrpUnits > 0) {
    y -= 18;
    pushText('F1', 8.5, 48, y, `Note: Includes ${mrpUnits} MRP unit(s) billed at actual printed-pack MRP.`, '0.48 0.39 0.20');
  }

  // Footer Bar
  drawLine(36, 92, 559, 92, '0.84 0.80 0.72', 0.75);
  pushText('F2', 9.5, 48, 74, 'Thank you for dining with VANSH CUISINE 360 — Royal Taste. Timeless Experience.', '0.35 0.28 0.14');
  pushText('F1', 8.5, 48, 58, 'Digital invoice. Call: +91 81046 89152 | Official WhatsApp: +91 93685 76483', '0.45 0.42 0.38');
  if (invoice.invoiceUrl) {
    pushText('F1', 8, 48, 44, `Verify / Download: ${cleanAscii(invoice.invoiceUrl, 96)}`, '0.45 0.42 0.38');
  }

  const streamContent = cmds.join('\n');
  const streamBytes = Buffer.byteLength(streamContent, 'latin1');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${streamBytes} >>\nstream\n${streamContent}\nendstream\nendobj\n`
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'latin1'));
    pdf += obj;
  }
  const xrefOffset = Buffer.byteLength(pdf, 'latin1');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'latin1');
}

function generateInvoiceAccessToken() {
  return crypto.randomBytes(24).toString('hex');
}

function hashInvoiceAccessToken(rawToken, signingSecret = '') {
  const token = String(rawToken || '');
  const secret = String(signingSecret || '');
  if (secret) {
    return crypto.createHmac('sha256', secret).update(token).digest('hex');
  }
  return crypto.createHash('sha256').update(token).digest('hex');
}

function verifyInvoiceAccessToken(rawToken, expectedHash, signingSecret = '') {
  if (!rawToken || !expectedHash || typeof rawToken !== 'string' || typeof expectedHash !== 'string') {
    return false;
  }
  const candidate = hashInvoiceAccessToken(rawToken, signingSecret);
  const a = Buffer.from(candidate, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  if (a.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

module.exports = {
  buildInvoicePdfBuffer,
  generateInvoiceAccessToken,
  hashInvoiceAccessToken,
  verifyInvoiceAccessToken,
  cleanAscii,
  formatInrAscii
};
