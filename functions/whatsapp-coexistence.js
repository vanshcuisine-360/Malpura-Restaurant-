'use strict';

// VANSH CUISINE 360 — Meta WhatsApp Business App Coexistence & Embedded Signup Engine
// Strictly server-side: never returns Meta App Secret or Business Access Tokens to browser clients.

const crypto = require('node:crypto');
const { formatWhatsAppE164, OFFICIAL_WHATSAPP_NUMBER } = require('./whatsapp-service');

const META_GRAPH_VERSION = 'v21.0';
const EXPECTED_PROJECT_ID = 'vansh-cuisine-360';
const OFFICIAL_WHATSAPP_DISPLAY = '+91 93685 76483';

const REQUIRED_COEXISTENCE_PERMISSIONS = [
  'whatsapp_business_management',
  'whatsapp_business_messaging'
];

const REQUIRED_COEXISTENCE_WEBHOOK_FIELDS = [
  'messages',
  'smb_message_echoes',
  'smb_app_state_sync',
  'history',
  'account_update'
];

function getCoexistenceUrls(env = process.env) {
  const projectId = String(env.GCLOUD_PROJECT || EXPECTED_PROJECT_ID).trim() || EXPECTED_PROJECT_ID;
  const functionsBaseUrl = String(
    env.INVOICE_PUBLIC_BASE_URL ||
    env.FUNCTIONS_BASE_URL ||
    `https://us-central1-${projectId}.cloudfunctions.net`
  ).replace(/\/$/, '');

  const oauthCallbackUrl = String(
    env.META_REDIRECT_URI || `${functionsBaseUrl}/whatsappOAuthCallback`
  ).trim();
  const webhookUrl = `${functionsBaseUrl}/whatsappWebhook`;

  return {
    projectId,
    functionsBaseUrl,
    oauthCallbackUrl,
    webhookUrl
  };
}

function getCoexistenceConfigStatus(env = process.env, coexistenceDoc = null) {
  const metaAppId = String(env.META_APP_ID || '').trim();
  const metaConfigId = String(env.META_EMBEDDED_SIGNUP_CONFIG_ID || '').trim();
  const appSecret = String(env.META_APP_SECRET || env.WHATSAPP_APP_SECRET || '').trim();
  const verifyToken = String(env.WHATSAPP_VERIFY_TOKEN || '').trim();
  const urls = getCoexistenceUrls(env);

  const missingMetaSetup = [];
  if (!metaAppId) missingMetaSetup.push('META_APP_ID');
  if (!metaConfigId) missingMetaSetup.push('META_EMBEDDED_SIGNUP_CONFIG_ID');
  if (!appSecret) missingMetaSetup.push('META_APP_SECRET / WHATSAPP_APP_SECRET');
  if (!verifyToken) missingMetaSetup.push('WHATSAPP_VERIFY_TOKEN');

  const doc = coexistenceDoc && typeof coexistenceDoc === 'object' ? coexistenceDoc : {};
  const connected = Boolean(doc.connected && doc.wabaId && doc.phoneNumberId);

  return {
    officialNumberE164: OFFICIAL_WHATSAPP_NUMBER,
    officialNumberDisplay: OFFICIAL_WHATSAPP_DISPLAY,
    metaAppId,
    metaAppIdConfigured: Boolean(metaAppId),
    metaConfigIdConfigured: Boolean(metaConfigId),
    metaAppSecretConfigured: Boolean(appSecret),
    webhookVerifyConfigured: Boolean(verifyToken),
    embeddedSignupReady: Boolean(metaAppId && metaConfigId && appSecret),
    missingMetaSetup,
    oauthCallbackUrl: urls.oauthCallbackUrl,
    webhookUrl: urls.webhookUrl,
    requiredPermissions: REQUIRED_COEXISTENCE_PERMISSIONS.slice(),
    requiredWebhookFields: REQUIRED_COEXISTENCE_WEBHOOK_FIELDS.slice(),
    connected,
    coexistenceStatus: doc.coexistenceStatus || (connected ? 'connected_coexistence' : 'not_connected'),
    wabaId: doc.wabaId || '',
    phoneNumberId: doc.phoneNumberId || '',
    displayPhoneNumber: doc.displayPhoneNumber || '',
    verifiedName: doc.verifiedName || '',
    businessAccountName: doc.businessAccountName || '',
    isOnBizApp: Boolean(doc.isOnBizApp),
    webhookSubscribed: Boolean(doc.webhookSubscribed),
    expectedNumberMatch: Boolean(doc.expectedNumberMatch),
    historySyncStatus: doc.historySyncStatus || 'pending',
    echoesCount: Number(doc.echoesCount || 0),
    incomingMessagesCount: Number(doc.incomingMessagesCount || 0),
    lastWebhookAt: doc.lastWebhookAt || null,
    connectedAt: doc.connectedAt || null,
    connectedByEmail: doc.connectedByEmail || ''
  };
}

function isAllowedReturnOrigin(rawOrigin, env = process.env) {
  if (!rawOrigin || typeof rawOrigin !== 'string') return null;
  let parsed;
  try {
    parsed = new URL(rawOrigin);
  } catch {
    return null;
  }
  const origin = parsed.origin;
  if (parsed.protocol === 'http:') {
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
      return origin;
    }
    return null;
  }
  if (parsed.protocol !== 'https:') return null;

  const exactAllowed = new Set([
    'https://vansh-cuisine-360.ai.studio',
    'https://vansh-cuisine-360.web.app',
    'https://vansh-cuisine-360.firebaseapp.com'
  ]);
  const appUrlRaw = String(env.APP_URL || '').trim();
  if (appUrlRaw && appUrlRaw !== 'MY_APP_URL') {
    try {
      exactAllowed.add(new URL(appUrlRaw).origin);
    } catch {
      // ignore invalid APP_URL
    }
  }
  if (exactAllowed.has(origin)) return origin;

  // Cloud Run preview/shared URLs for this project container
  if (/^[a-z0-9-]+\.[a-z0-9-]+\.run\.app$/i.test(parsed.hostname) || /^[a-z0-9-]+\.a\.run\.app$/i.test(parsed.hostname)) {
    return origin;
  }
  return null;
}

function buildEmbeddedSignupAuthUrl({
  appId,
  configId,
  redirectUri,
  state
}) {
  const cleanAppId = String(appId || '').trim();
  const cleanConfigId = String(configId || '').trim();
  const cleanRedirect = String(redirectUri || '').trim();
  const cleanState = String(state || '').trim();

  if (!cleanAppId || !/^\d{5,30}$/.test(cleanAppId)) {
    throw new Error('Valid META_APP_ID is required before starting WhatsApp Embedded Signup.');
  }
  if (!cleanConfigId || !/^\d{5,30}$/.test(cleanConfigId)) {
    throw new Error('Valid META_EMBEDDED_SIGNUP_CONFIG_ID is required for WhatsApp Business App Coexistence.');
  }
  if (!cleanRedirect || !/^https?:\/\//i.test(cleanRedirect)) {
    throw new Error('Valid HTTPS OAuth callback URL is required.');
  }
  if (!cleanState || cleanState.length < 16) {
    throw new Error('Secure OAuth CSRF state token is required.');
  }

  const extras = {
    setup: {},
    featureType: 'whatsapp_business_app_onboarding',
    sessionInfoVersion: '3'
  };

  const params = new URLSearchParams({
    client_id: cleanAppId,
    redirect_uri: cleanRedirect,
    response_type: 'code',
    override_default_response_type: 'true',
    config_id: cleanConfigId,
    state: cleanState,
    extras: JSON.stringify(extras)
  });

  return `https://www.facebook.com/${META_GRAPH_VERSION}/dialog/oauth?${params.toString()}`;
}

function generateOAuthStateToken() {
  return crypto.randomBytes(24).toString('hex');
}

async function exchangeOAuthCodeForToken(
  { code, appId, appSecret, redirectUri },
  fetchFn = globalThis.fetch
) {
  if (typeof fetchFn !== 'function') {
    throw new Error('Fetch implementation unavailable for Meta OAuth token exchange.');
  }
  const cleanCode = String(code || '').trim();
  if (!cleanCode) {
    throw new Error('Authorization code missing from Meta OAuth callback.');
  }

  const params = new URLSearchParams({
    client_id: String(appId || '').trim(),
    client_secret: String(appSecret || '').trim(),
    code: cleanCode
  });
  if (redirectUri) {
    params.set('redirect_uri', String(redirectUri).trim());
  }

  const url = `https://graph.facebook.com/${META_GRAPH_VERSION}/oauth/access_token?${params.toString()}`;
  const res = await fetchFn(url, { method: 'GET' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    const errMsg = data?.error?.message || `Meta OAuth token exchange failed (${res.status})`;
    throw new Error(errMsg);
  }
  return {
    accessToken: String(data.access_token),
    tokenType: String(data.token_type || 'bearer'),
    expiresIn: Number(data.expires_in || 0)
  };
}

async function graphGetJson(pathOrUrl, accessToken, fetchFn = globalThis.fetch) {
  const url = pathOrUrl.startsWith('https://')
    ? pathOrUrl
    : `https://graph.facebook.com/${META_GRAPH_VERSION}/${pathOrUrl.replace(/^\//, '')}`;
  const res = await fetchFn(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`
    }
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || `Meta Graph API error (${res.status})`;
    throw new Error(msg);
  }
  return data;
}

async function inspectTokenAndConnectCoexistence(
  { accessToken, appId, appSecret, hintWabaId = '', hintPhoneNumberId = '' },
  fetchFn = globalThis.fetch
) {
  const appAccessToken = `${String(appId || '').trim()}|${String(appSecret || '').trim()}`;
  let scopesGranted = [];
  const candidateWabaIds = [];
  if (hintWabaId) candidateWabaIds.push(String(hintWabaId).trim());

  // 1. Inspect granted scopes & WABA target IDs via Meta debug_token
  const debugParams = new URLSearchParams({
    input_token: accessToken,
    access_token: appAccessToken
  });
  const debugRes = await fetchFn(
    `https://graph.facebook.com/${META_GRAPH_VERSION}/debug_token?${debugParams.toString()}`,
    { method: 'GET' }
  );
  const debugPayload = await debugRes.json().catch(() => ({}));
  const debugData = debugPayload?.data || {};
  if (debugRes.ok && debugData.is_valid === false) {
    throw new Error('Meta returned an invalid Business Access Token.');
  }
  if (Array.isArray(debugData.scopes)) {
    scopesGranted = debugData.scopes.map(s => String(s));
  }
  if (Array.isArray(debugData.granular_scopes)) {
    for (const gs of debugData.granular_scopes) {
      if (gs?.scope && !scopesGranted.includes(gs.scope)) {
        scopesGranted.push(String(gs.scope));
      }
      if (
        ['whatsapp_business_management', 'whatsapp_business_messaging'].includes(gs?.scope) &&
        Array.isArray(gs.target_ids)
      ) {
        for (const tid of gs.target_ids) {
          const cleanId = String(tid || '').trim();
          if (cleanId && !candidateWabaIds.includes(cleanId)) {
            candidateWabaIds.push(cleanId);
          }
        }
      }
    }
  }

  const wabaId = candidateWabaIds[0] || '';
  if (!wabaId) {
    throw new Error('Meta did not return a WhatsApp Business Account ID (waba_id). Verify Embedded Signup permissions and try again.');
  }

  // 2. Inspect WABA metadata & linked phone numbers
  let businessAccountName = '';
  try {
    const wabaInfo = await graphGetJson(`${wabaId}?fields=id,name,account_review_status`, accessToken, fetchFn);
    businessAccountName = String(wabaInfo.name || '');
  } catch {
    businessAccountName = '';
  }

  const phoneListRes = await graphGetJson(
    `${wabaId}/phone_numbers?fields=id,display_phone_number,verified_name,quality_rating,platform_type,is_on_biz_app`,
    accessToken,
    fetchFn
  );
  const phoneRows = Array.isArray(phoneListRes?.data) ? phoneListRes.data : [];

  // Prefer the exact restaurant official number (+91 93685 76483), or hintPhoneNumberId, or first WABA number
  let matchedPhone = phoneRows.find(p => formatWhatsAppE164(p.display_phone_number) === OFFICIAL_WHATSAPP_NUMBER) || null;
  if (!matchedPhone && hintPhoneNumberId) {
    matchedPhone = phoneRows.find(p => String(p.id) === String(hintPhoneNumberId)) || null;
  }
  if (!matchedPhone && phoneRows.length > 0) {
    matchedPhone = phoneRows[0];
  }

  if (!matchedPhone || !matchedPhone.id) {
    throw new Error('No linked WhatsApp phone number was returned for this WhatsApp Business Account.');
  }

  const phoneNumberId = String(matchedPhone.id);
  const displayPhoneNumber = String(matchedPhone.display_phone_number || '');
  const verifiedName = String(matchedPhone.verified_name || '');
  const isOnBizApp = Boolean(matchedPhone.is_on_biz_app);
  const expectedNumberMatch = formatWhatsAppE164(displayPhoneNumber) === OFFICIAL_WHATSAPP_NUMBER;

  // 3. Subscribe app to WABA webhooks so messages, statuses, echoes, and history arrive automatically
  let webhookSubscribed = false;
  let webhookSubscribeError = '';
  try {
    const subRes = await fetchFn(
      `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(wabaId)}/subscribed_apps`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      }
    );
    const subData = await subRes.json().catch(() => ({}));
    webhookSubscribed = Boolean(subRes.ok && (subData.success === true || !subData.error));
    if (!webhookSubscribed) {
      webhookSubscribeError = subData?.error?.message || `Webhook subscription returned HTTP ${subRes.status}`;
    }
  } catch (err) {
    webhookSubscribeError = err instanceof Error ? err.message : 'Webhook subscription failed';
  }

  return {
    wabaId,
    phoneNumberId,
    displayPhoneNumber,
    verifiedName,
    businessAccountName,
    isOnBizApp,
    expectedNumberMatch,
    coexistenceStatus: isOnBizApp ? 'connected_coexistence' : 'connected_cloud_only',
    webhookSubscribed,
    webhookSubscribeError,
    scopesGranted
  };
}

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderOAuthCallbackHtml({
  ok,
  returnOrigin,
  status = '',
  message = '',
  displayPhoneNumber = '',
  wabaId = '',
  isOnBizApp = false
}) {
  const safeOrigin = returnOrigin && /^https?:\/\//i.test(returnOrigin) ? returnOrigin : '';
  const payloadJson = JSON.stringify({
    type: 'VC360_WA_COEX_RESULT',
    ok: Boolean(ok),
    status: String(status || (ok ? 'connected' : 'failed')),
    message: String(message || ''),
    displayPhoneNumber: String(displayPhoneNumber || ''),
    wabaId: String(wabaId || ''),
    isOnBizApp: Boolean(isOnBizApp)
  }).replace(/</g, '\\u003c');

  const safeMsg = escapeHtml(message || (ok ? 'WhatsApp Business connected.' : 'Connection could not be completed.'));
  const targetOriginLiteral = JSON.stringify(safeOrigin).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>VANSH CUISINE 360 — WhatsApp Business Connection</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #0c0a08; color: #f6efe2; padding: 32px; text-align: center; }
    .card { max-width: 460px; margin: 40px auto; padding: 24px; border-radius: 14px; border: 1px solid #c9a24c; background: #17130e; }
    h1 { font-size: 1.2rem; color: #e8c776; margin-top: 0; }
    p { line-height: 1.5; color: #e5dccb; }
    button { margin-top: 14px; padding: 10px 18px; border-radius: 8px; border: 1px solid #c9a24c; background: #c9a24c; color: #0c0a08; font-weight: 700; cursor: pointer; }
  </style>
</head>
<body>
  <div class="card">
    <h1>${ok ? 'WhatsApp Business Linked' : 'WhatsApp Coexistence Not Linked'}</h1>
    <p>${safeMsg}</p>
    <button type="button" onclick="window.close()">Close Window</button>
  </div>
  <script>
    (function () {
      var payload = ${payloadJson};
      var targetOrigin = ${targetOriginLiteral};
      try {
        if (window.opener && targetOrigin) {
          window.opener.postMessage(payload, targetOrigin);
          if (payload.ok) {
            setTimeout(function () { window.close(); }, 900);
          }
        }
      } catch (_err) {}
    })();
  </script>
</body>
</html>`;
}

module.exports = {
  META_GRAPH_VERSION,
  EXPECTED_PROJECT_ID,
  OFFICIAL_WHATSAPP_DISPLAY,
  REQUIRED_COEXISTENCE_PERMISSIONS,
  REQUIRED_COEXISTENCE_WEBHOOK_FIELDS,
  getCoexistenceUrls,
  getCoexistenceConfigStatus,
  isAllowedReturnOrigin,
  buildEmbeddedSignupAuthUrl,
  generateOAuthStateToken,
  exchangeOAuthCodeForToken,
  inspectTokenAndConnectCoexistence,
  renderOAuthCallbackHtml
};
