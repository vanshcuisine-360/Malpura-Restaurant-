'use strict';

// VANSH CUISINE 360 — Server-Side Meta WhatsApp Business Cloud API v21.0 Integration
// All credentials read strictly from server environment variables; never exposed to client code.

const crypto = require('node:crypto');

const OFFICIAL_WHATSAPP_NUMBER = '919368576483';
const OFFICIAL_CALL_NUMBER_DISPLAY = '+91 81046 89152';
const DEFAULT_TEMPLATE_NAME = 'vansh_bill_invoice_pdf';
const DEFAULT_TEMPLATE_LANG = 'en';
const META_GRAPH_VERSION = 'v21.0';

function formatWhatsAppE164(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (/^[6-9]\d{9}$/.test(digits)) {
    return `91${digits}`;
  }
  if (/^91[6-9]\d{9}$/.test(digits)) {
    return digits;
  }
  if (/^0[6-9]\d{9}$/.test(digits)) {
    return `91${digits.slice(1)}`;
  }
  return null;
}

function resolveEffectiveWhatsAppEnv(env = process.env, coexistenceSecrets = null) {
  const sec = coexistenceSecrets && typeof coexistenceSecrets === 'object' ? coexistenceSecrets : {};
  const envToken = String(env.WHATSAPP_ACCESS_TOKEN || '').trim();
  const envPhoneId = String(env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const envWabaId = String(env.WHATSAPP_BUSINESS_ACCOUNT_ID || '').trim();
  const secToken = String(sec.accessToken || '').trim();
  const secPhoneId = String(sec.phoneNumberId || '').trim();
  const secWabaId = String(sec.wabaId || '').trim();

  const token = secToken || envToken;
  const phoneId = secPhoneId || envPhoneId;
  const wabaId = secWabaId || envWabaId;

  return {
    token,
    phoneId,
    wabaId,
    credentialSource: secToken && secPhoneId ? 'coexistence_oauth' : (envToken && envPhoneId ? 'env_secrets' : 'none')
  };
}

function getWhatsAppConfigStatus(env = process.env, coexistenceSecrets = null) {
  const resolved = resolveEffectiveWhatsAppEnv(env, coexistenceSecrets);
  const token = resolved.token;
  const phoneId = resolved.phoneId;
  const wabaId = resolved.wabaId;
  const verifyToken = String(env.WHATSAPP_VERIFY_TOKEN || '').trim();
  const appSecret = String(env.META_APP_SECRET || env.WHATSAPP_APP_SECRET || '').trim();
  const templateName = String(env.WHATSAPP_TEMPLATE_NAME || DEFAULT_TEMPLATE_NAME).trim() || DEFAULT_TEMPLATE_NAME;
  const templateLang = String(env.WHATSAPP_TEMPLATE_LANG || DEFAULT_TEMPLATE_LANG).trim() || DEFAULT_TEMPLATE_LANG;

  const missing = [];
  if (!token) missing.push('WHATSAPP_ACCESS_TOKEN');
  if (!phoneId) missing.push('WHATSAPP_PHONE_NUMBER_ID');

  const webhookMissing = [];
  if (!verifyToken) webhookMissing.push('WHATSAPP_VERIFY_TOKEN');
  if (!appSecret) webhookMissing.push('META_APP_SECRET / WHATSAPP_APP_SECRET');

  return {
    configured: Boolean(token && phoneId),
    credentialSource: resolved.credentialSource,
    webhookConfigured: webhookMissing.length === 0,
    missing,
    webhookMissing,
    templateName,
    templateLang,
    hasBusinessAccountId: Boolean(wabaId),
    phoneNumberIdMasked: phoneId ? `***${phoneId.slice(-4)}` : ''
  };
}

function buildManualWhatsAppBillMessage(invoice = {}) {
  const invoiceNo = invoice.invoiceNumber || `INV-${invoice.orderId || invoice.id || 'VC'}`;
  const billNo = invoice.billNumber || `BILL-${invoice.orderId || invoice.id || 'VC'}`;
  const orderId = invoice.orderId || invoice.id || '';
  const items = Array.isArray(invoice.items) ? invoice.items : [];
  const itemLines = items.map(it => {
    const qty = Number(it.qty || 1);
    const totalStr = it.lineTotal === null || it.lineTotal === undefined ? 'MRP' : `₹${Number(it.lineTotal)}`;
    return `• ${it.name} × ${qty} = ${totalStr}`;
  });
  const totalAmount = Number(invoice.grandTotal || invoice.subtotal || 0);
  const lines = [
    'VANSH CUISINE 360 — DIGITAL INVOICE',
    `Invoice No: ${invoiceNo}`,
    `Bill No: ${billNo} | Order ID: ${orderId}`,
    `Customer: ${invoice.guest || invoice.customerName || 'Guest'}`,
    invoice.gstNumber ? `GSTIN: ${invoice.gstNumber}` : '',
    '',
    ...itemLines,
    '',
    `Subtotal: ₹${Number(invoice.subtotal || 0)}`,
    Number(invoice.discount || 0) > 0 ? `Discount: -₹${Number(invoice.discount)}` : '',
    Number(invoice.taxAmount || 0) > 0 ? `Tax (${Number(invoice.taxPercent || 0)}%): ₹${Number(invoice.taxAmount)}` : '',
    `Grand Total: ₹${totalAmount}`,
    `Payment Status: ${invoice.paymentStatus || 'Pending'} (${invoice.paymentMethod || 'Pending'})`,
    invoice.invoiceUrl ? `Download PDF Invoice: ${invoice.invoiceUrl}` : '',
    '',
    `Thank you for choosing VANSH CUISINE 360! Call: ${OFFICIAL_CALL_NUMBER_DISPLAY} | WhatsApp Support: +91 93685 76483`
  ];
  return lines.filter(Boolean).join('\n');
}

function buildManualCustomerWhatsAppUrl(invoice = {}) {
  const recipient = formatWhatsAppE164(invoice.whatsappRecipient || invoice.phone) || OFFICIAL_WHATSAPP_NUMBER;
  const text = buildManualWhatsAppBillMessage(invoice);
  return `https://wa.me/${recipient}?text=${encodeURIComponent(text)}`;
}

function buildWhatsAppTemplatePayload({
  toE164,
  templateName = DEFAULT_TEMPLATE_NAME,
  templateLang = DEFAULT_TEMPLATE_LANG,
  mediaId = '',
  invoiceLink = '',
  filename = 'VanshCuisine360-Invoice.pdf',
  customerName = 'Guest',
  invoiceNumber = 'INV-VC',
  orderId = 'VC-ORDER',
  totalFormatted = '₹0',
  paymentStatus = 'Pending'
}) {
  const documentHeader = mediaId
    ? { type: 'document', document: { id: mediaId, filename } }
    : { type: 'document', document: { link: invoiceLink, filename } };

  return {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: toE164,
    type: 'template',
    template: {
      name: templateName,
      language: { code: templateLang },
      components: [
        {
          type: 'header',
          parameters: [documentHeader]
        },
        {
          type: 'body',
          parameters: [
            { type: 'text', text: String(customerName || 'Guest').slice(0, 60) },
            { type: 'text', text: String(invoiceNumber || 'INV-VC').slice(0, 40) },
            { type: 'text', text: String(orderId || 'VC-ORDER').slice(0, 40) },
            { type: 'text', text: String(totalFormatted || '₹0').slice(0, 30) },
            { type: 'text', text: String(paymentStatus || 'Pending').slice(0, 40) }
          ]
        }
      ]
    }
  };
}

function verifyMetaWebhookSignature(rawBody, signatureHeader, appSecret) {
  const secret = String(appSecret || '').trim();
  if (!secret) {
    return { ok: false, reason: 'WHATSAPP_APP_SECRET is not configured' };
  }
  const header = String(signatureHeader || '').trim();
  if (!header.startsWith('sha256=')) {
    return { ok: false, reason: 'Missing sha256 signature header' };
  }
  const receivedHex = header.slice(7).toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(receivedHex)) {
    return { ok: false, reason: 'Malformed signature hex digest' };
  }
  const bodyBuf = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody || ''), 'utf8');
  const expectedHex = crypto.createHmac('sha256', secret).update(bodyBuf).digest('hex');
  const a = Buffer.from(receivedHex, 'hex');
  const b = Buffer.from(expectedHex, 'hex');
  const match = a.length === b.length && crypto.timingSafeEqual(a, b);
  return match ? { ok: true, reason: 'verified' } : { ok: false, reason: 'Signature mismatch' };
}

function extractMessageTextPreview(msg) {
  if (!msg || typeof msg !== 'object') return '';
  if (msg.text && typeof msg.text.body === 'string') return msg.text.body.slice(0, 500);
  if (msg.button && typeof msg.button.text === 'string') return msg.button.text.slice(0, 500);
  if (msg.interactive?.button_reply?.title) return msg.interactive.button_reply.title.slice(0, 500);
  if (msg.interactive?.list_reply?.title) return msg.interactive.list_reply.title.slice(0, 500);
  if (msg.document?.filename) return `[Document: ${msg.document.filename}]`.slice(0, 500);
  if (msg.image?.caption) return `[Image] ${msg.image.caption}`.slice(0, 500);
  if (msg.type) return `[${String(msg.type)}]`;
  return '';
}

function parseWebhookStatusEvents(payload) {
  const events = [];
  const entries = Array.isArray(payload?.entry) ? payload.entry : [];
  for (const entry of entries) {
    const changes = Array.isArray(entry?.changes) ? entry.changes : [];
    for (const change of changes) {
      const statuses = Array.isArray(change?.value?.statuses) ? change.value.statuses : [];
      for (const st of statuses) {
        if (!st || !st.id || !st.status) continue;
        const normalizedStatus = String(st.status).toLowerCase();
        const tsNum = Number(st.timestamp || 0);
        const firstErr = Array.isArray(st.errors) && st.errors[0] ? st.errors[0] : null;
        events.push({
          messageId: String(st.id),
          recipientId: String(st.recipient_id || ''),
          status: ['sent', 'delivered', 'read', 'failed'].includes(normalizedStatus) ? normalizedStatus : 'sent',
          timestampMs: tsNum > 0 ? tsNum * 1000 : Date.now(),
          errorCode: firstErr?.code ? String(firstErr.code) : '',
          errorMessage: firstErr?.title || firstErr?.message || ''
        });
      }
    }
  }
  return events;
}

function parseWebhookCoexistenceEvents(payload) {
  const messages = [];
  const echoes = [];
  const historyMessages = [];
  const accountUpdates = [];
  let appStateSyncCount = 0;

  const entries = Array.isArray(payload?.entry) ? payload.entry : [];
  for (const entry of entries) {
    const changes = Array.isArray(entry?.changes) ? entry.changes : [];
    for (const change of changes) {
      const field = String(change?.field || '');
      const val = change?.value || {};
      const meta = val.metadata || {};
      const contacts = Array.isArray(val.contacts) ? val.contacts : [];
      const contactByWaId = new Map(
        contacts
          .filter(c => c && c.wa_id)
          .map(c => [String(c.wa_id), String(c.profile?.name || '')])
      );

      // 1. Standard inbound customer messages
      if (field === 'messages' || Array.isArray(val.messages)) {
        const rawMsgs = Array.isArray(val.messages) ? val.messages : [];
        for (const m of rawMsgs) {
          if (!m || !m.id) continue;
          const from = String(m.from || '');
          const tsNum = Number(m.timestamp || 0);
          messages.push({
            messageId: String(m.id),
            direction: 'inbound',
            source: 'whatsapp_customer',
            from,
            to: String(meta.display_phone_number || ''),
            phoneNumberId: String(meta.phone_number_id || ''),
            profileName: contactByWaId.get(from) || '',
            type: String(m.type || 'text'),
            textBody: extractMessageTextPreview(m),
            timestampMs: tsNum > 0 ? tsNum * 1000 : Date.now()
          });
        }
      }

      // 2. Coexistence mobile Business App echoes (messages sent/edited/revoked directly on phone app)
      if (field === 'smb_message_echoes' || Array.isArray(val.message_echoes)) {
        const rawEchoes = Array.isArray(val.message_echoes) ? val.message_echoes : [];
        for (const e of rawEchoes) {
          if (!e || !e.id) continue;
          const tsNum = Number(e.timestamp || 0);
          const editInfo = e.edit || null;
          echoes.push({
            messageId: String(e.id),
            direction: 'outbound_app_echo',
            source: 'whatsapp_business_app',
            from: String(e.from || meta.display_phone_number || ''),
            to: String(e.to || ''),
            phoneNumberId: String(meta.phone_number_id || ''),
            type: String(e.type || 'text'),
            textBody: extractMessageTextPreview(e),
            isEdit: Boolean(editInfo?.original_message_id),
            originalMessageId: String(editInfo?.original_message_id || ''),
            isRevoked: e.type === 'revoke' || Boolean(e.revoke),
            timestampMs: tsNum > 0 ? tsNum * 1000 : Date.now()
          });
        }
      }

      // 3. Coexistence chat history sync
      if (field === 'history' && Array.isArray(val.history)) {
        for (const chunk of val.history) {
          const threads = Array.isArray(chunk?.threads) ? chunk.threads : [];
          for (const th of threads) {
            const threadMsgs = Array.isArray(th?.messages) ? th.messages : [];
            for (const hm of threadMsgs) {
              if (!hm || !hm.id) continue;
              const tsNum = Number(hm.timestamp || 0);
              historyMessages.push({
                messageId: String(hm.id),
                direction: hm.from === meta.display_phone_number ? 'outbound_history' : 'inbound_history',
                source: 'coexistence_history_sync',
                threadId: String(th.id || ''),
                from: String(hm.from || ''),
                to: String(hm.to || ''),
                phoneNumberId: String(meta.phone_number_id || ''),
                type: String(hm.type || 'text'),
                textBody: extractMessageTextPreview(hm),
                timestampMs: tsNum > 0 ? tsNum * 1000 : Date.now()
              });
            }
          }
        }
      }

      // 4. Coexistence app state/contact sync
      if (field === 'smb_app_state_sync' && Array.isArray(val.state_sync)) {
        appStateSyncCount += val.state_sync.length;
      }

      // 5. Account updates (ban, capability, or coexistence disconnect notification)
      if (field === 'account_update' && val.event) {
        accountUpdates.push({
          event: String(val.event),
          phoneNumber: String(val.phone_number || ''),
          wabaId: String(entry?.id || ''),
          timestampMs: Date.now()
        });
      }
    }
  }

  return {
    messages,
    echoes,
    historyMessages,
    appStateSyncCount,
    accountUpdates
  };
}

async function uploadPdfMediaToMeta({ pdfBuffer, filename, accessToken, phoneNumberId }, fetchFn = globalThis.fetch) {
  if (typeof fetchFn !== 'function') {
    throw new Error('Fetch implementation unavailable for Meta Media API.');
  }
  const form = new FormData();
  form.append('messaging_product', 'whatsapp');
  form.append('type', 'application/pdf');
  const blob = new Blob([pdfBuffer], { type: 'application/pdf' });
  form.append('file', blob, filename);

  const url = `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(phoneNumberId)}/media`;
  const res = await fetchFn(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`
    },
    body: form
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.id) {
    const errMsg = data?.error?.message || `Meta media upload failed (${res.status})`;
    throw new Error(errMsg);
  }
  return String(data.id);
}

async function sendWhatsAppTemplateMessage({ payload, accessToken, phoneNumberId }, fetchFn = globalThis.fetch) {
  if (typeof fetchFn !== 'function') {
    throw new Error('Fetch implementation unavailable for Meta Messages API.');
  }
  const url = `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(phoneNumberId)}/messages`;
  const res = await fetchFn(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  const msgId = Array.isArray(data?.messages) && data.messages[0]?.id ? String(data.messages[0].id) : '';
  if (!res.ok || !msgId) {
    const errMsg = data?.error?.message || `Meta message send failed (${res.status})`;
    throw new Error(errMsg);
  }
  return { messageId: msgId, raw: data };
}

async function sendCustomerInvoiceViaWhatsApp({ invoice, pdfBuffer, env = process.env, coexistenceSecrets = null }, fetchFn = globalThis.fetch) {
  const manualWaUrl = buildManualCustomerWhatsAppUrl(invoice);

  if (invoice.whatsappOptIn === false) {
    return {
      status: 'opted_out',
      messageId: '',
      mediaId: '',
      error: 'Customer did not opt in to WhatsApp invoice updates.',
      manualWaUrl
    };
  }

  const recipientE164 = formatWhatsAppE164(invoice.whatsappRecipient || invoice.phone);
  if (!recipientE164) {
    return {
      status: 'failed',
      messageId: '',
      mediaId: '',
      error: 'Valid 10-digit WhatsApp mobile number is missing.',
      manualWaUrl
    };
  }

  const cfg = getWhatsAppConfigStatus(env, coexistenceSecrets);
  const resolved = resolveEffectiveWhatsAppEnv(env, coexistenceSecrets);
  if (!cfg.configured) {
    return {
      status: 'fallback_manual',
      recipientE164,
      messageId: '',
      mediaId: '',
      missing: cfg.missing,
      error: `WhatsApp Cloud API / Coexistence credentials not connected (${cfg.missing.join(', ')}). Use manual WhatsApp link or PDF download.`,
      manualWaUrl
    };
  }

  const accessToken = resolved.token;
  const phoneNumberId = resolved.phoneId;
  const filename = `VanshCuisine360-${invoice.invoiceNumber || invoice.orderId || 'Invoice'}.pdf`;

  const mediaId = await uploadPdfMediaToMeta(
    { pdfBuffer, filename, accessToken, phoneNumberId },
    fetchFn
  );

  const payload = buildWhatsAppTemplatePayload({
    toE164: recipientE164,
    templateName: cfg.templateName,
    templateLang: cfg.templateLang,
    mediaId,
    invoiceLink: invoice.invoiceUrl || '',
    filename,
    customerName: invoice.guest || invoice.customerName || 'Guest',
    invoiceNumber: invoice.invoiceNumber || `INV-${invoice.orderId || invoice.id}`,
    orderId: invoice.orderId || invoice.id || '',
    totalFormatted: `₹${Number(invoice.grandTotal || invoice.subtotal || 0)}`,
    paymentStatus: `${invoice.paymentStatus || 'Pending'} (${invoice.paymentMethod || 'Pending'})`
  });

  const sent = await sendWhatsAppTemplateMessage(
    { payload, accessToken, phoneNumberId },
    fetchFn
  );

  return {
    status: 'sent',
    recipientE164,
    messageId: sent.messageId,
    mediaId,
    sentAt: Date.now(),
    manualWaUrl
  };
}

module.exports = {
  OFFICIAL_WHATSAPP_NUMBER,
  DEFAULT_TEMPLATE_NAME,
  DEFAULT_TEMPLATE_LANG,
  formatWhatsAppE164,
  resolveEffectiveWhatsAppEnv,
  getWhatsAppConfigStatus,
  buildManualWhatsAppBillMessage,
  buildManualCustomerWhatsAppUrl,
  buildWhatsAppTemplatePayload,
  verifyMetaWebhookSignature,
  parseWebhookStatusEvents,
  parseWebhookCoexistenceEvents,
  uploadPdfMediaToMeta,
  sendWhatsAppTemplateMessage,
  sendCustomerInvoiceViaWhatsApp
};
