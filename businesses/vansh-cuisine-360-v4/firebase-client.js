// VANSH CUISINE 360 — Firebase Authentication, Custom-Claim RBAC & Cloud Firestore Bridge
// GitHub Pages & static web compatible ES Module (no bundler required)
// Firebase Project: vansh-cuisine-360
// Security is enforced server-side via Firestore Security Rules + Firebase Auth Custom Claims.
// Zero admin passwords, service-account credentials, or private keys exist in frontend code.

import { initializeApp, getApps } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInAnonymously,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
  onAuthStateChanged,
  onIdTokenChanged,
  getIdTokenResult,
  sendEmailVerification,
  reload
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocs,
  getDocFromServer,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  writeBatch,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import {
  getFunctions,
  httpsCallable
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-functions.js';
import {
  getStorage,
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
  deleteObject
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-storage.js';

const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyAHQbR2DByfTBawO_nLBcno4qvZPjjO2QE',
  authDomain: 'vansh-cuisine-360.firebaseapp.com',
  projectId: 'vansh-cuisine-360',
  storageBucket: 'vansh-cuisine-360.firebasestorage.app',
  messagingSenderId: '102961073431',
  appId: '1:102961073431:web:76fbefbe02041e99907b52',
  measurementId: 'G-RRHFVQCT36'
};

const STAFF_ROLES = ['owner', 'manager', 'kitchen', 'waiter', 'delivery'];

const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write'
};

let app = null;
let auth = null;
let db = null;
let storageClient = null;
let functionsClient = null;
let googleProvider = null;
let initialized = false;
let initError = null;
let activeStaffUnsubs = [];
let activeCustomerUnsubs = [];
let activePublicUnsubs = [];
let redirectChecked = false;
let authListenerBound = false;
let persistencePromise = Promise.resolve();
let lastForceRefreshedUid = null;
const authChangeListeners = new Set();
let currentAuthState = {
  status: 'signed_out',
  role: 'guest',
  rawRole: '',
  claimStatus: 'signed_out',
  isAnonymous: false,
  isStaff: false,
  isOwner: false,
  isCustomer: false,
  claims: {},
  user: null
};

function isEmbeddedIframe() {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch (_err) {
    return true;
  }
}

function normalizeTimestamp(val) {
  if (!val) return Date.now();
  if (typeof val === 'number') return val;
  if (typeof val.toMillis === 'function') return val.toMillis();
  if (typeof val.seconds === 'number') return val.seconds * 1000;
  const parsed = Date.parse(String(val));
  return Number.isFinite(parsed) ? parsed : Date.now();
}

function stripUndefinedFields(value) {
  if (Array.isArray(value)) {
    return value.map(item => stripUndefinedFields(item));
  }
  if (value && typeof value === 'object' && value.constructor === Object) {
    const out = {};
    for (const [key, val] of Object.entries(value)) {
      if (val !== undefined) {
        out[key] = stripUndefinedFields(val);
      }
    }
    return out;
  }
  return value;
}

function normalizeDocData(docSnap) {
  const raw = stripUndefinedFields(docSnap.data() || {});
  const normalized = {
    ...raw,
    id: raw.id || docSnap.id,
    createdAt: normalizeTimestamp(raw.createdAt),
    updatedAt: normalizeTimestamp(raw.updatedAt)
  };
  if (raw.completedAt) normalized.completedAt = normalizeTimestamp(raw.completedAt);
  else delete normalized.completedAt;
  if (raw.paidAt) normalized.paidAt = normalizeTimestamp(raw.paidAt);
  else delete normalized.paidAt;
  return normalized;
}

function handleFirestoreError(error, operationType, path) {
  const current = auth ? auth.currentUser : null;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    code: error && error.code ? String(error.code) : '',
    authInfo: {
      userId: current?.uid || null,
      email: current?.email || null,
      emailVerified: Boolean(current?.emailVerified),
      isAnonymous: Boolean(current?.isAnonymous),
      tenantId: current?.tenantId || null,
      providerInfo: (current?.providerData || []).map(provider => ({
        providerId: provider.providerId || null,
        email: provider.email || null
      }))
    },
    operationType,
    path: path || null
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  const wrapped = new Error(JSON.stringify(errInfo));
  if (error && error.code) wrapped.code = error.code;
  throw wrapped;
}

function evaluateUserWithClaims(user, claims = {}) {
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
      claims: {},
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
      claims: {},
      user: {
        uid: user.uid,
        email: '',
        displayName: 'Guest',
        emailVerified: false,
        isAnonymous: true
      }
    };
  }
  const rawRole = typeof claims.role === 'string' ? claims.role.trim().toLowerCase() : '';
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
    claims: isStaff ? { role } : rawRole ? { role: rawRole } : {},
    user: {
      uid: user.uid,
      email: user.email || '',
      displayName: user.displayName || '',
      emailVerified: Boolean(user.emailVerified),
      isAnonymous: false
    }
  };
}

function notifyAuthListeners(state) {
  for (const listener of authChangeListeners) {
    try {
      listener(state);
    } catch (_err) {
      // Isolate callback failures from other subscribers
    }
  }
}

async function resolveAuthState(user, forceRefresh = false) {
  if (!user) {
    lastForceRefreshedUid = null;
    currentAuthState = evaluateUserWithClaims(null, {});
    return currentAuthState;
  }
  if (user.isAnonymous) {
    lastForceRefreshedUid = null;
    currentAuthState = evaluateUserWithClaims(user, {});
    return currentAuthState;
  }

  let claims = {};
  const shouldForce = Boolean(forceRefresh) || lastForceRefreshedUid !== user.uid;
  try {
    if (shouldForce && typeof user.getIdToken === 'function') {
      await user.getIdToken(true);
      lastForceRefreshedUid = user.uid;
    }
    const tokenResult = await getIdTokenResult(user, shouldForce);
    claims = tokenResult && tokenResult.claims ? tokenResult.claims : {};
  } catch (_err) {
    claims = {};
  }
  currentAuthState = evaluateUserWithClaims(user, claims);
  return currentAuthState;
}

async function testConnection() {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration for vansh-cuisine-360.');
    }
  }
}

function ensureInitialized() {
  if (initialized) return true;
  try {
    app = getApps().length ? getApps()[0] : initializeApp(FIREBASE_CONFIG);
    auth = getAuth(app);
    googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: 'select_account' });
    persistencePromise = setPersistence(auth, browserLocalPersistence).catch(() => {});
    db = getFirestore(app);
    storageClient = getStorage(app);
    functionsClient = getFunctions(app, 'us-central1');
    initialized = true;
    initError = null;
    testConnection();
    return true;
  } catch (err) {
    initError = err;
    return false;
  }
}

function clearStaffSubscriptions() {
  for (const unsub of activeStaffUnsubs) {
    try {
      if (typeof unsub === 'function') unsub();
    } catch (_err) {
      // Ignore cleanup errors
    }
  }
  activeStaffUnsubs = [];
}

function clearCustomerSubscriptions() {
  for (const unsub of activeCustomerUnsubs) {
    try {
      if (typeof unsub === 'function') unsub();
    } catch (_err) {
      // Ignore cleanup errors
    }
  }
  activeCustomerUnsubs = [];
}

function clearPublicSubscriptions() {
  for (const unsub of activePublicUnsubs) {
    try {
      if (typeof unsub === 'function') unsub();
    } catch (_err) {
      // Ignore cleanup errors
    }
  }
  activePublicUnsubs = [];
}

function sanitizeOrderPayloadForFirestore(order, uid, { isAnonymous = false } = {}) {
  const hasUid = Boolean(uid);
  const isPermanentCustomer = hasUid && !isAnonymous;
  const rawTable = Number(order.tableNumber);
  const safeOrderType = String(order.orderType || 'Home Delivery');
  const tableNumber =
    safeOrderType === 'Dine-in / Table Service' && Number.isInteger(rawTable) && rawTable >= 1 && rawTable <= 12
      ? rawTable
      : null;
  const cleanGuest = String(order.guest || 'Guest').trim().slice(0, 80);
  const cleanPhone = String(order.phone || '').trim().slice(0, 20);
  const cleanWhatsapp = String(order.whatsappPhone || order.phone || '').trim().slice(0, 20);
  const cleanAddress = safeOrderType === 'Home Delivery' ? String(order.address || '').trim().slice(0, 300) : '';
  const sanitizedItems = (Array.isArray(order.items) ? order.items : []).slice(0, 60).map(it => {
    const qty = Math.min(100, Math.max(1, Math.round(Number(it.qty || 1))));
    const isMrp = it.priceType === 'MRP';
    const price = isMrp || it.price === null || it.price === undefined ? null : Number(it.price);
    const lineTotal = isMrp || price === null ? null : Number((price * qty).toFixed(2));
    return {
      id: String(it.id || '').trim(),
      name: String(it.name || '').trim().slice(0, 100),
      category: String(it.category || '').trim().slice(0, 60),
      qty,
      price,
      priceType: isMrp ? 'MRP' : 'fixed',
      lineTotal
    };
  });
  const computedUnits = sanitizedItems.reduce((sum, it) => sum + it.qty, 0);
  const computedSubtotal = sanitizedItems.reduce(
    (sum, it) => sum + (it.priceType === 'fixed' && it.lineTotal !== null ? it.lineTotal : 0),
    0
  );
  return {
    id: String(order.id).trim(),
    clientRequestId: String(order.clientRequestId || order.id).trim().slice(0, 80),
    customerUid: hasUid ? String(uid) : null,
    isGuest: !isPermanentCustomer,
    orderType: safeOrderType,
    tableNumber,
    tableLabel: String(order.tableLabel || safeOrderType).trim().slice(0, 40),
    guest: cleanGuest.length >= 2 ? cleanGuest : 'Guest',
    phone: cleanPhone,
    whatsappPhone: cleanWhatsapp,
    whatsappOptIn: order.whatsappOptIn !== false,
    address: cleanAddress,
    landmark: safeOrderType === 'Home Delivery' ? String(order.landmark || '').trim().slice(0, 120) : '',
    notes: String(order.notes || '').trim().slice(0, 300),
    items: sanitizedItems,
    units: Math.min(200, Math.max(1, Math.round(Number(computedUnits || order.units || 1)))),
    subtotal: Math.max(0, Number(computedSubtotal.toFixed(2))),
    mrpUnits: Math.min(100, Math.max(0, Math.round(Number(order.mrpUnits || 0)))),
    estimatedMinutes: Math.min(120, Math.max(5, Math.round(Number(order.estimatedMinutes || 15)))),
    status: 'received',
    paymentStatus: 'Pending',
    paymentMethod: 'Pending',
    source: 'v4-web',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };
}

function sanitizePartyPayloadForFirestore(enquiry, uid) {
  return {
    id: String(enquiry.id),
    clientRequestId: String(enquiry.clientRequestId || enquiry.id),
    customerUid: uid ? String(uid) : null,
    customerName: String(enquiry.customerName || '').slice(0, 80),
    phone: String(enquiry.phone || '').slice(0, 15),
    partyType: String(enquiry.partyType || 'Birthday Party').slice(0, 60),
    eventDate: String(enquiry.eventDate || '').slice(0, 20),
    guestCount: Math.min(1000, Math.max(5, Number(enquiry.guestCount || 5))),
    foodPreferences: String(enquiry.foodPreferences || '').slice(0, 300),
    specialRequirements: String(enquiry.specialRequirements || '').slice(0, 500),
    message: String(enquiry.message || '').slice(0, 1200),
    status: 'new',
    source: 'v4-web',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };
}

async function upsertUserProfileDocument(user, { name = '', phone = '' } = {}) {
  if (!db || !user || !user.uid || user.isAnonymous) return;
  const ref = doc(db, 'users', user.uid);
  const cleanName = String(name || user.displayName || user.email?.split('@')[0] || 'Customer').trim().slice(0, 80);
  const cleanPhone = String(phone || '').replace(/[^0-9+]/g, '').slice(0, 20);
  const cleanEmail = String(user.email || '').trim().slice(0, 160);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const updates = {
        name: cleanName.length >= 2 ? cleanName : existing.data().name || 'Customer',
        updatedAt: serverTimestamp()
      };
      if (cleanPhone) updates.phone = cleanPhone;
      await updateDoc(ref, updates);
    } else {
      await setDoc(ref, {
        uid: user.uid,
        name: cleanName.length >= 2 ? cleanName : 'Customer',
        phone: cleanPhone,
        email: cleanEmail || `${user.uid}@vansh.local`,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
  } catch (err) {
    // Non-fatal profile sync error (e.g., if Firestore isn't enabled yet)
    console.warn('User profile sync skipped:', err?.message || err);
  }
}

const bridge = {
  projectId: FIREBASE_CONFIG.projectId,
  staffRoles: STAFF_ROLES,
  OperationType,

  isReady() {
    return ensureInitialized();
  },

  getInitError() {
    return initError ? String(initError.message || initError) : null;
  },

  getAuthState() {
    if (!ensureInitialized() || !auth) {
      return { status: 'offline', role: 'guest', rawRole: '', claimStatus: 'offline', isAnonymous: false, isStaff: false, isOwner: false, isCustomer: false, claims: {}, user: null };
    }
    return currentAuthState;
  },

  onAuthChange(callback) {
    if (!ensureInitialized() || !auth) {
      callback({ status: 'offline', role: 'guest', rawRole: '', claimStatus: 'offline', isAnonymous: false, isStaff: false, isOwner: false, isCustomer: false, claims: {}, user: null });
      return () => {};
    }

    if (typeof callback === 'function') {
      authChangeListeners.add(callback);
    }

    if (!redirectChecked) {
      redirectChecked = true;
      persistencePromise
        .then(() => getRedirectResult(auth))
        .then(async cred => {
          if (cred && cred.user) {
            upsertUserProfileDocument(cred.user);
            const state = await resolveAuthState(cred.user, true);
            notifyAuthListeners(state);
          }
        })
        .catch(err => {
          const code = err && err.code ? String(err.code) : '';
          const message = err && err.message ? String(err.message) : '';
          if (code || message) {
            notifyAuthListeners({
              status: 'auth_error',
              role: 'guest',
              rawRole: '',
              claimStatus: 'auth_error',
              isAnonymous: false,
              isStaff: false,
              isOwner: false,
              isCustomer: false,
              claims: {},
              errorCode: code,
              errorMessage: message,
              user: null
            });
          }
        });
    }

    if (!authListenerBound) {
      authListenerBound = true;
      persistencePromise.then(() => {
        onIdTokenChanged(auth, async user => {
          if (!user) {
            clearStaffSubscriptions();
            clearCustomerSubscriptions();
          }
          const state = await resolveAuthState(user, false);
          notifyAuthListeners(state);
        });
      });
    } else if (typeof callback === 'function' && auth.currentUser) {
      callback(currentAuthState);
    }

    return () => {
      if (typeof callback === 'function') {
        authChangeListeners.delete(callback);
      }
    };
  },

  async registerCustomer({ name, phone, email, password }) {
    if (!ensureInitialized() || !auth) {
      throw new Error('Firebase Auth SDK unavailable right now.');
    }
    await persistencePromise;
    const cleanName = String(name || '').trim().slice(0, 80);
    const cleanEmail = String(email || '').trim();
    if (cleanName.length < 2) throw new Error('Enter your full name (at least 2 characters).');
    if (!cleanEmail) throw new Error('Enter a valid email address.');
    if (!password || String(password).length < 6) throw new Error('Password must be at least 6 characters.');

    const cred = await createUserWithEmailAndPassword(auth, cleanEmail, String(password));
    if (cred.user) {
      await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
      upsertUserProfileDocument(cred.user, { name: cleanName, phone });
    }
    const state = await resolveAuthState(cred.user, true);
    notifyAuthListeners(state);
    return state;
  },

  async signInWithEmail({ email, password }) {
    if (!ensureInitialized() || !auth) {
      throw new Error('Firebase Auth SDK unavailable right now.');
    }
    await persistencePromise;
    const cleanEmail = String(email || '').trim();
    if (!cleanEmail || !password) {
      throw new Error('Enter email and password.');
    }
    const cred = await signInWithEmailAndPassword(auth, cleanEmail, String(password));
    if (cred.user) {
      upsertUserProfileDocument(cred.user);
    }
    const state = await resolveAuthState(cred.user, true);
    notifyAuthListeners(state);
    return state;
  },

  async signInWithGoogle({ useRedirect = false } = {}) {
    if (!ensureInitialized() || !auth || !googleProvider) {
      throw new Error('Firebase Auth SDK unavailable right now.');
    }
    await persistencePromise;

    if (useRedirect) {
      if (isEmbeddedIframe()) {
        const iframeErr = new Error('Google Sign-In redirect is blocked inside embedded preview.');
        iframeErr.code = 'auth/iframe-popup-blocked';
        throw iframeErr;
      }
      await signInWithRedirect(auth, googleProvider);
      return { redirected: true, status: 'redirecting', role: 'guest', isStaff: false, isOwner: false, user: null };
    }

    let cred;
    try {
      cred = await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = err && err.code ? String(err.code) : '';
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        if (isEmbeddedIframe()) {
          const iframeErr = new Error('Google Sign-In popup was blocked inside preview.');
          iframeErr.code = 'auth/iframe-popup-blocked';
          throw iframeErr;
        }
        await signInWithRedirect(auth, googleProvider);
        return { redirected: true, status: 'redirecting', role: 'guest', isStaff: false, isOwner: false, user: null };
      }
      throw err;
    }

    if (cred && cred.user) {
      upsertUserProfileDocument(cred.user);
    }
    const state = await resolveAuthState(cred && cred.user, true);
    notifyAuthListeners(state);
    return state;
  },

  async refreshAuthUser() {
    if (!ensureInitialized() || !auth) {
      lastForceRefreshedUid = null;
      currentAuthState = evaluateUserWithClaims(null, {});
      notifyAuthListeners(currentAuthState);
      return currentAuthState;
    }
    await persistencePromise;
    if (!auth.currentUser) {
      lastForceRefreshedUid = null;
      currentAuthState = evaluateUserWithClaims(null, {});
      notifyAuthListeners(currentAuthState);
      return currentAuthState;
    }
    await reload(auth.currentUser);
    const state = await resolveAuthState(auth.currentUser, true);
    notifyAuthListeners(state);
    return state;
  },

  async sendOwnerVerificationEmail() {
    if (!ensureInitialized() || !auth || !auth.currentUser) {
      throw new Error('Sign in first to request email verification.');
    }
    await sendEmailVerification(auth.currentUser);
    return true;
  },

  async resetPassword(email) {
    if (!ensureInitialized() || !auth) {
      throw new Error('Firebase Auth SDK unavailable offline.');
    }
    const cleanEmail = String(email || '').trim();
    if (!cleanEmail) {
      throw new Error('Enter your registered email address first.');
    }
    await sendPasswordResetEmail(auth, cleanEmail);
    return true;
  },

  async ensureGuestSession() {
    if (!ensureInitialized() || !auth) return null;
    if (auth.currentUser) return auth.currentUser;
    try {
      const cred = await signInAnonymously(auth);
      return cred.user || null;
    } catch (_err) {
      // Anonymous Auth may not be enabled in Firebase Console yet; fall back cleanly to unauthenticated guest create
      return null;
    }
  },

  async signOutUser() {
    clearStaffSubscriptions();
    clearCustomerSubscriptions();
    lastForceRefreshedUid = null;
    currentAuthState = evaluateUserWithClaims(null, {});
    if (!ensureInitialized() || !auth) {
      notifyAuthListeners(currentAuthState);
      return;
    }
    await signOut(auth);
    notifyAuthListeners(currentAuthState);
  },

  // Backward-compatible alias
  async signOutOwner() {
    return this.signOutUser();
  },

  async fetchCustomerProfile(uid) {
    if (!ensureInitialized() || !db || !auth?.currentUser || auth.currentUser.isAnonymous || auth.currentUser.uid !== uid) return null;
    try {
      const snap = await getDoc(doc(db, 'users', uid));
      return snap.exists() ? snap.data() : null;
    } catch (_err) {
      return null;
    }
  },

  async fetchPublicSettings() {
    if (!ensureInitialized() || !db) return null;
    try {
      const snap = await getDoc(doc(db, 'settings', 'publicConfig'));
      return snap.exists() ? snap.data() : null;
    } catch (_err) {
      return null;
    }
  },

  async submitOrderRequest(order) {
    if (!ensureInitialized() || !db) {
      return { synced: false, reason: 'offline' };
    }
    // Establish an isolated Anonymous Auth UID when ordering as guest (if Anonymous Auth is enabled)
    if (!auth?.currentUser) {
      await this.ensureGuestSession();
    }
    const uid = auth?.currentUser ? auth.currentUser.uid : null;
    const isAnonymous = Boolean(auth?.currentUser?.isAnonymous);
    const payload = sanitizeOrderPayloadForFirestore(order, uid, { isAnonymous });

    // For >4 distinct line items, route through server-side Cloud Function (firestore.rules caps direct creates at <= 4 items).
    if (Array.isArray(payload.items) && payload.items.length > 4) {
      if (functionsClient) {
        try {
          const submitFn = httpsCallable(functionsClient, 'submitOrder');
          const fnRes = await submitFn(payload);
          if (fnRes?.data?.ok) {
            return { synced: true, id: payload.id, customerUid: payload.customerUid, isGuest: payload.isGuest, via: 'cloud-function' };
          }
        } catch (_fnErr) {
          // Cloud Function may not be deployed yet on Spark plan; avoid guaranteed rule-rejected direct setDoc.
        }
      }
      return {
        synced: false,
        reason: 'requires_cloud_function',
        id: payload.id,
        itemCount: payload.items.length
      };
    }

    try {
      await setDoc(doc(db, 'orderRequests', payload.id), payload);
      return { synced: true, id: payload.id, customerUid: payload.customerUid, isGuest: payload.isGuest };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `orderRequests/${payload.id}`);
    }
  },

  async submitPartyEnquiry(enquiry) {
    if (!ensureInitialized() || !db) {
      return { synced: false, reason: 'offline' };
    }
    const uid = auth?.currentUser && !auth.currentUser.isAnonymous ? auth.currentUser.uid : null;
    const payload = sanitizePartyPayloadForFirestore(enquiry, uid);
    try {
      await setDoc(doc(db, 'partyEnquiries', payload.id), payload);
      return { synced: true, id: payload.id };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `partyEnquiries/${payload.id}`);
    }
  },

  // Customer-scoped real-time order & invoice tracking (strictly permanent user customerUid == auth.currentUser.uid && isGuest == false)
  subscribeCustomerOrders(onOrders, onError, onInvoices = null) {
    clearCustomerSubscriptions();
    const uid = auth?.currentUser?.uid;
    const isAnonymous = Boolean(auth?.currentUser?.isAnonymous);
    if (!ensureInitialized() || !db || !uid || isAnonymous) {
      return () => {};
    }
    const q = query(
      collection(db, 'orderRequests'),
      where('customerUid', '==', uid),
      where('isGuest', '==', false),
      limit(30)
    );
    const unsub = onSnapshot(
      q,
      snap => {
        const list = snap.docs
          .map(normalizeDocData)
          .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
        if (typeof onOrders === 'function') onOrders(list);
      },
      err => {
        if (typeof onError === 'function') onError(err);
      }
    );
    activeCustomerUnsubs.push(unsub);

    if (typeof onInvoices === 'function') {
      const invQ = query(
        collection(db, 'invoices'),
        where('customerUid', '==', uid),
        where('isGuest', '==', false),
        limit(30)
      );
      const unsubInv = onSnapshot(
        invQ,
        snap => {
          const invList = snap.docs
            .map(normalizeDocData)
            .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
          onInvoices(invList);
        },
        () => {}
      );
      activeCustomerUnsubs.push(unsubInv);
    }

    return clearCustomerSubscriptions;
  },

  // Role-gated real-time subscriptions using verified Firebase Custom Claims
  subscribeStaffStreams(handlers = {}) {
    clearStaffSubscriptions();
    if (!ensureInitialized() || !db || !auth?.currentUser || !currentAuthState.isStaff) {
      return () => {};
    }
    const role = currentAuthState.role;
    const onError = err => {
      if (typeof handlers.onError === 'function') handlers.onError(err);
    };

    const orderReqQuery = role === 'delivery'
      ? query(collection(db, 'orderRequests'), where('orderType', '==', 'Home Delivery'), limit(80))
      : query(collection(db, 'orderRequests'), orderBy('createdAt', 'desc'), limit(80));

    activeStaffUnsubs.push(
      onSnapshot(
        orderReqQuery,
        snap => {
          let rows = snap.docs.map(normalizeDocData);
          if (role === 'delivery') {
            rows = rows.filter(r => r.orderType === 'Home Delivery').sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
          }
          if (typeof handlers.onOrderRequests === 'function') handlers.onOrderRequests(rows);
        },
        onError
      )
    );

    const kitchenQuery = role === 'delivery'
      ? query(collection(db, 'kitchenOrders'), where('orderType', '==', 'Home Delivery'), limit(80))
      : query(collection(db, 'kitchenOrders'), orderBy('createdAt', 'desc'), limit(80));

    activeStaffUnsubs.push(
      onSnapshot(
        kitchenQuery,
        snap => {
          let rows = snap.docs.map(normalizeDocData);
          if (role === 'delivery') {
            rows = rows.filter(r => r.orderType === 'Home Delivery').sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
          }
          if (typeof handlers.onKitchenOrders === 'function') handlers.onKitchenOrders(rows);
        },
        onError
      )
    );

    if (['owner', 'manager', 'kitchen', 'waiter'].includes(role)) {
      activeStaffUnsubs.push(
        onSnapshot(
          collection(db, 'tables'),
          snap => {
            if (typeof handlers.onTables === 'function') handlers.onTables(snap.docs.map(normalizeDocData));
          },
          onError
        )
      );
    }

    if (['owner', 'manager', 'waiter', 'delivery'].includes(role)) {
      const billsQuery = role === 'delivery'
        ? query(collection(db, 'bills'), where('orderType', '==', 'Home Delivery'), limit(120))
        : query(collection(db, 'bills'), orderBy('createdAt', 'desc'), limit(120));

      activeStaffUnsubs.push(
        onSnapshot(
          billsQuery,
          snap => {
            let rows = snap.docs.map(normalizeDocData);
            if (role === 'delivery') {
              rows = rows.filter(r => r.orderType === 'Home Delivery').sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
            }
            if (typeof handlers.onBills === 'function') handlers.onBills(rows);
          },
          onError
        )
      );

      const invQuery = role === 'delivery'
        ? query(collection(db, 'invoices'), where('orderType', '==', 'Home Delivery'), limit(120))
        : query(collection(db, 'invoices'), orderBy('createdAt', 'desc'), limit(120));

      activeStaffUnsubs.push(
        onSnapshot(
          invQuery,
          snap => {
            let rows = snap.docs.map(normalizeDocData);
            if (role === 'delivery') {
              rows = rows.filter(r => r.orderType === 'Home Delivery').sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
            }
            if (typeof handlers.onInvoices === 'function') handlers.onInvoices(rows);
          },
          () => {}
        )
      );
    }

    if (['owner', 'manager'].includes(role)) {
      activeStaffUnsubs.push(
        onSnapshot(
          query(collection(db, 'partyEnquiries'), orderBy('createdAt', 'desc'), limit(80)),
          snap => {
            if (typeof handlers.onPartyEnquiries === 'function') handlers.onPartyEnquiries(snap.docs.map(normalizeDocData));
          },
          onError
        )
      );

      activeStaffUnsubs.push(
        onSnapshot(
          query(collection(db, 'whatsappLogs'), orderBy('createdAt', 'desc'), limit(100)),
          snap => {
            if (typeof handlers.onWhatsappLogs === 'function') handlers.onWhatsappLogs(snap.docs.map(normalizeDocData));
          },
          () => {}
        )
      );

      activeStaffUnsubs.push(
        onSnapshot(
          doc(db, 'settings', 'whatsappCoexistence'),
          snap => {
            if (typeof handlers.onCoexistence === 'function') {
              handlers.onCoexistence(snap.exists() ? snap.data() : null);
            }
          },
          () => {}
        )
      );

      activeStaffUnsubs.push(
        onSnapshot(
          query(collection(db, 'whatsappMessages'), orderBy('timestampMs', 'desc'), limit(40)),
          snap => {
            if (typeof handlers.onWhatsappMessages === 'function') {
              handlers.onWhatsappMessages(snap.docs.map(normalizeDocData));
            }
          },
          () => {}
        )
      );
    }

    activeStaffUnsubs.push(
      onSnapshot(
        doc(db, 'settings', 'publicConfig'),
        snap => {
          if (typeof handlers.onSettings === 'function' && snap.exists()) {
            handlers.onSettings(snap.data());
          }
        },
        onError
      )
    );

    return clearStaffSubscriptions;
  },

  // Backward-compatible alias
  subscribeOwnerStreams(handlers = {}) {
    return this.subscribeStaffStreams(handlers);
  },

  async syncKitchenOrder(order) {
    if (!ensureInitialized() || !db || !currentAuthState.isStaff) {
      return { synced: false };
    }
    const role = currentAuthState.role;
    const staffUid = auth?.currentUser?.uid || null;
    const ticketRef = doc(db, 'kitchenOrders', order.id);

    try {
      const existingSnap = await getDoc(ticketRef);
      if (existingSnap.exists()) {
        const updatePayload = {
          status: order.status,
          assignedStaffUid: staffUid,
          updatedAt: serverTimestamp()
        };
        if (order.status === 'completed' && ['owner', 'manager', 'waiter', 'delivery'].includes(role)) {
          updatePayload.billNumber = String(order.billNumber || `BILL-${order.id}`);
          updatePayload.orderId = String(order.orderId || order.id);
          updatePayload.completedAt = Number(order.completedAt || Date.now());
          updatePayload.tableReleased = Boolean(order.tableReleased);
        }
        await updateDoc(ticketRef, updatePayload);
      } else {
        const clean = stripUndefinedFields({
          ...order,
          assignedStaffUid: staffUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        await setDoc(ticketRef, clean);
      }

      await updateDoc(doc(db, 'orderRequests', order.id), {
        status: order.status,
        assignedStaffUid: staffUid,
        updatedAt: serverTimestamp()
      }).catch(() => {});

      if (order.tableNumber >= 1 && order.tableNumber <= 12 && ['owner', 'manager', 'kitchen', 'waiter'].includes(role)) {
        await setDoc(
          doc(db, 'tables', `table-${order.tableNumber}`),
          {
            tableNumber: order.tableNumber,
            status: order.status,
            activeOrderId: order.status === 'completed' ? null : order.id,
            updatedAt: serverTimestamp()
          },
          { merge: true }
        );
      }
      return { synced: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `kitchenOrders/${order.id}`);
    }
  },

  async syncTableState(tableNumber, status, activeOrderId = null) {
    if (!ensureInitialized() || !db || !['owner', 'manager', 'kitchen', 'waiter'].includes(currentAuthState.role)) {
      return { synced: false };
    }
    if (!Number.isInteger(tableNumber) || tableNumber < 1 || tableNumber > 12) {
      return { synced: false };
    }
    try {
      await setDoc(
        doc(db, 'tables', `table-${tableNumber}`),
        {
          tableNumber,
          status: String(status || 'available'),
          activeOrderId: activeOrderId || null,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
      return { synced: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `tables/table-${tableNumber}`);
    }
  },

  async syncBillAndLedger(bill, dailySummary) {
    const role = currentAuthState.role;
    if (!ensureInitialized() || !db || !['owner', 'manager', 'waiter', 'delivery'].includes(role)) {
      return { synced: false };
    }
    const billDocId = String(bill.billNumber || `BILL-${bill.id}`);
    const billRef = doc(db, 'bills', billDocId);
    try {
      const existingBill = await getDoc(billRef);
      if (existingBill.exists()) {
        const updatePayload = {
          paymentStatus: bill.paymentStatus,
          paymentMethod: bill.paymentMethod,
          paidAt: bill.paidAt || null,
          tableReleased: Boolean(bill.tableReleased),
          updatedAt: serverTimestamp()
        };
        if (bill.invoiceId) updatePayload.invoiceId = String(bill.invoiceId);
        if (bill.invoiceNumber) updatePayload.invoiceNumber = String(bill.invoiceNumber);
        if (bill.invoiceStatus) updatePayload.invoiceStatus = String(bill.invoiceStatus);
        if (bill.whatsappStatus) updatePayload.whatsappStatus = String(bill.whatsappStatus);
        if (bill.whatsappUpdatedAt) updatePayload.whatsappUpdatedAt = Number(bill.whatsappUpdatedAt);
        if (['owner', 'manager'].includes(role)) {
          updatePayload.discount = Number(bill.discount || 0);
          updatePayload.taxAmount = Number(bill.taxAmount || 0);
          updatePayload.grandTotal = Number(bill.grandTotal || 0);
          if (bill.gstNumber !== undefined) updatePayload.gstNumber = String(bill.gstNumber || '');
        }
        await updateDoc(billRef, updatePayload);
      } else {
        const cleanBill = stripUndefinedFields({
          ...bill,
          billNumber: billDocId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        await setDoc(billRef, cleanBill);
      }

      if (dailySummary && dailySummary.dateKey && ['owner', 'manager'].includes(role)) {
        const cleanSummary = stripUndefinedFields({
          ...dailySummary,
          updatedAt: serverTimestamp()
        });
        await setDoc(
          doc(db, 'dailyLedger', dailySummary.dateKey),
          cleanSummary,
          { merge: true }
        );
      }
      return { synced: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `bills/${billDocId}`);
    }
  },

  async updatePartyEnquiryStatus(enquiryId, status) {
    if (!ensureInitialized() || !db || !['owner', 'manager'].includes(currentAuthState.role)) {
      return { synced: false };
    }
    try {
      await updateDoc(doc(db, 'partyEnquiries', String(enquiryId)), {
        status: String(status),
        updatedAt: serverTimestamp()
      });
      return { synced: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `partyEnquiries/${enquiryId}`);
    }
  },

  async savePublicSettings(settings) {
    if (!ensureInitialized() || !db || currentAuthState.role !== 'owner') {
      return { synced: false };
    }
    try {
      await setDoc(
        doc(db, 'settings', 'publicConfig'),
        {
          taxPercent: Math.min(28, Math.max(0, Number(settings.taxPercent || 0))),
          autoFlowDefault: Boolean(settings.autoFlowDefault),
          soundDefault: Boolean(settings.soundDefault),
          promoActive: Boolean(settings.promoActive),
          promoHeadline: String(settings.promoHeadline || '').trim().slice(0, 140),
          gstNumber: String(settings.gstNumber || '').trim().toUpperCase().slice(0, 20),
          restaurantLegalName: String(settings.restaurantLegalName || 'VANSH CUISINE 360').trim().slice(0, 100),
          whatsappAutoInvoice: settings.whatsappAutoInvoice !== false,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
      return { synced: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/publicConfig');
    }
  },

  async assignStaffRole(email, role) {
    if (!ensureInitialized() || !functionsClient || currentAuthState.role !== 'owner') {
      throw new Error('Verified owner authentication and deployed Cloud Functions are required.');
    }
    const callable = httpsCallable(functionsClient, 'setStaffRole');
    const res = await callable({ email: String(email || '').trim().toLowerCase(), role: String(role || '').trim().toLowerCase() });
    return res.data;
  },

  async generateAndSendInvoice(orderId, { forceRetry = false, recipientOverride = '' } = {}) {
    if (!ensureInitialized() || !functionsClient || !currentAuthState.isStaff) {
      throw new Error('Verified staff authentication and deployed Cloud Functions are required.');
    }
    const callable = httpsCallable(functionsClient, 'generateAndSendInvoice');
    const res = await callable({
      orderId: String(orderId || '').trim(),
      forceRetry: Boolean(forceRetry),
      recipientOverride: String(recipientOverride || '').trim()
    });
    return res.data;
  },

  async getWhatsAppIntegrationStatus() {
    if (!ensureInitialized() || !functionsClient || !['owner', 'manager'].includes(currentAuthState.role)) {
      return { configured: false, reason: 'unavailable' };
    }
    const callable = httpsCallable(functionsClient, 'getWhatsAppIntegrationStatus');
    const res = await callable({});
    return res.data;
  },

  async startWhatsAppEmbeddedSignup(returnOrigin = typeof window !== 'undefined' ? window.location.origin : '') {
    if (!ensureInitialized() || !functionsClient || currentAuthState.role !== 'owner') {
      throw new Error('Verified Owner account and deployed Cloud Functions are required.');
    }
    const callable = httpsCallable(functionsClient, 'startWhatsAppEmbeddedSignup');
    const res = await callable({ returnOrigin: String(returnOrigin || '').trim() });
    return res.data;
  },

  async completeWhatsAppEmbeddedSignup({ code, wabaId = '', phoneNumberId = '' } = {}) {
    if (!ensureInitialized() || !functionsClient || currentAuthState.role !== 'owner') {
      throw new Error('Verified Owner account and deployed Cloud Functions are required.');
    }
    const callable = httpsCallable(functionsClient, 'completeWhatsAppEmbeddedSignup');
    const res = await callable({
      code: String(code || '').trim(),
      wabaId: String(wabaId || '').trim(),
      phoneNumberId: String(phoneNumberId || '').trim()
    });
    return res.data;
  },

  async clearWhatsAppCoexistenceBridge() {
    if (!ensureInitialized() || !functionsClient || currentAuthState.role !== 'owner') {
      throw new Error('Verified Owner account and deployed Cloud Functions are required.');
    }
    const callable = httpsCallable(functionsClient, 'clearWhatsAppCoexistenceBridge');
    const res = await callable({});
    return res.data;
  },

  async syncInvoiceRecord(invoice) {
    const role = currentAuthState.role;
    if (!ensureInitialized() || !db || !['owner', 'manager', 'waiter', 'delivery'].includes(role) || !invoice || !invoice.id) {
      return { synced: false };
    }
    const invRef = doc(db, 'invoices', String(invoice.id));
    try {
      const existing = await getDoc(invRef);
      if (existing.exists()) {
        await updateDoc(invRef, stripUndefinedFields({
          deliveryStatus: invoice.deliveryStatus || 'fallback_manual',
          whatsappStatus: invoice.whatsappStatus || invoice.deliveryStatus || 'fallback_manual',
          whatsappMessageId: invoice.whatsappMessageId || null,
          whatsappError: invoice.whatsappError || null,
          whatsappSentAt: invoice.whatsappSentAt || null,
          whatsappDeliveredAt: invoice.whatsappDeliveredAt || null,
          whatsappUpdatedAt: Date.now(),
          manualSendCount: Number(invoice.manualSendCount || existing.data().manualSendCount || 0),
          paymentStatus: invoice.paymentStatus || existing.data().paymentStatus,
          paymentMethod: invoice.paymentMethod || existing.data().paymentMethod,
          invoiceUrl: invoice.invoiceUrl || existing.data().invoiceUrl || null,
          updatedAt: serverTimestamp()
        }));
      } else {
        const cleanInv = stripUndefinedFields({
          id: String(invoice.id),
          invoiceNumber: String(invoice.invoiceNumber || invoice.id),
          billNumber: String(invoice.billNumber || `BILL-${invoice.orderId}`),
          orderId: String(invoice.orderId || ''),
          customerUid: invoice.customerUid || null,
          isGuest: invoice.isGuest !== false,
          orderType: String(invoice.orderType || 'Home Delivery'),
          tableNumber: Number.isInteger(invoice.tableNumber) ? invoice.tableNumber : null,
          tableLabel: String(invoice.tableLabel || invoice.orderType || 'Home Delivery'),
          guest: String(invoice.guest || 'Guest').slice(0, 80),
          phone: String(invoice.phone || ''),
          whatsappPhone: String(invoice.whatsappPhone || invoice.phone || ''),
          whatsappOptIn: invoice.whatsappOptIn !== false,
          recipientE164: String(invoice.recipientE164 || ''),
          gstNumber: String(invoice.gstNumber || ''),
          restaurantLegalName: String(invoice.restaurantLegalName || 'VANSH CUISINE 360'),
          items: Array.isArray(invoice.items) ? invoice.items : [],
          units: Math.max(1, Number(invoice.units || 1)),
          subtotal: Math.max(0, Number(invoice.subtotal || 0)),
          discount: Math.max(0, Number(invoice.discount || 0)),
          taxPercent: Math.max(0, Number(invoice.taxPercent || 0)),
          taxAmount: Math.max(0, Number(invoice.taxAmount || 0)),
          grandTotal: Math.max(0, Number(invoice.grandTotal || 0)),
          mrpUnits: Math.max(0, Number(invoice.mrpUnits || 0)),
          paymentStatus: String(invoice.paymentStatus || 'Pending'),
          paymentMethod: String(invoice.paymentMethod || 'Pending'),
          invoiceUrl: invoice.invoiceUrl || null,
          pdfFileName: String(invoice.pdfFileName || `${invoice.invoiceNumber || invoice.id}.pdf`),
          deliveryStatus: String(invoice.deliveryStatus || 'generated'),
          whatsappStatus: String(invoice.whatsappStatus || invoice.deliveryStatus || 'generated'),
          whatsappMessageId: invoice.whatsappMessageId || null,
          whatsappError: invoice.whatsappError || null,
          whatsappSentAt: invoice.whatsappSentAt || null,
          whatsappDeliveredAt: invoice.whatsappDeliveredAt || null,
          whatsappUpdatedAt: Number(invoice.whatsappUpdatedAt || Date.now()),
          manualSendCount: Number(invoice.manualSendCount || 0),
          source: String(invoice.source || 'v4-client-fallback'),
          generatedByUid: auth?.currentUser?.uid || null,
          completedAt: Number(invoice.completedAt || Date.now()),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        await setDoc(invRef, cleanInv);
      }
      if (['owner', 'manager'].includes(role) && invoice.orderId) {
        await updateDoc(doc(db, 'orderRequests', String(invoice.orderId)), {
          invoiceId: String(invoice.id),
          invoiceNumber: String(invoice.invoiceNumber || invoice.id),
          invoiceStatus: String(invoice.deliveryStatus || 'generated'),
          whatsappStatus: String(invoice.whatsappStatus || invoice.deliveryStatus || 'generated'),
          whatsappUpdatedAt: Date.now(),
          updatedAt: serverTimestamp()
        }).catch(() => {});
      }
      return { synced: true };
    } catch (_err) {
      return { synced: false };
    }
  },

  async logWhatsAppDelivery(entry) {
    const role = currentAuthState.role;
    if (!ensureInitialized() || !db || !['owner', 'manager', 'waiter', 'delivery'].includes(role) || !entry) {
      return { synced: false };
    }
    const logId = String(entry.id || `WLOG-${Date.now()}`);
    try {
      await setDoc(doc(db, 'whatsappLogs', logId), stripUndefinedFields({
        id: logId,
        invoiceId: String(entry.invoiceId || ''),
        invoiceNumber: String(entry.invoiceNumber || entry.invoiceId || ''),
        orderId: String(entry.orderId || ''),
        recipientE164: String(entry.recipientE164 || ''),
        channel: String(entry.channel || 'manual_wa_me'),
        status: String(entry.status || 'fallback_manual'),
        messageId: entry.messageId || null,
        error: entry.error || null,
        triggeredByUid: auth?.currentUser?.uid || null,
        createdAt: serverTimestamp()
      }));
      return { synced: true };
    } catch (_err) {
      return { synced: false };
    }
  },

  subscribePublicMenuAndOffers(handlers = {}) {
    clearPublicSubscriptions();
    if (!ensureInitialized() || !db) {
      return () => {};
    }
    const onError = err => {
      if (typeof handlers.onError === 'function') handlers.onError(err);
    };

    activePublicUnsubs.push(
      onSnapshot(
        collection(db, 'menuCatalog'),
        snap => {
          const map = {};
          snap.docs.forEach(d => {
            const norm = normalizeDocData(d);
            map[norm.id] = norm;
          });
          if (typeof handlers.onMenuCatalog === 'function') handlers.onMenuCatalog(map);
        },
        onError
      )
    );

    activePublicUnsubs.push(
      onSnapshot(
        collection(db, 'dailyOffers'),
        snap => {
          const list = snap.docs
            .map(normalizeDocData)
            .sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0));
          if (typeof handlers.onDailyOffers === 'function') handlers.onDailyOffers(list);
        },
        onError
      )
    );

    return clearPublicSubscriptions;
  },

  subscribeOwnerMenuAdmin(handlers = {}) {
    if (!ensureInitialized() || !db || !auth?.currentUser || currentAuthState.role !== 'owner' || currentAuthState.isAnonymous) {
      return () => {};
    }
    const onError = err => {
      if (typeof handlers.onError === 'function') handlers.onError(err);
    };

    activeStaffUnsubs.push(
      onSnapshot(
        query(collection(db, 'menuBackups'), orderBy('createdAt', 'desc'), limit(20)),
        snap => {
          const list = snap.docs.map(d => ({
            ...stripUndefinedFields(d.data() || {}),
            id: d.id
          }));
          if (typeof handlers.onBackups === 'function') handlers.onBackups(list);
        },
        onError
      )
    );

    activeStaffUnsubs.push(
      onSnapshot(
        query(collection(db, 'menuAuditLogs'), orderBy('createdAt', 'desc'), limit(40)),
        snap => {
          const list = snap.docs.map(d => ({
            ...stripUndefinedFields(d.data() || {}),
            id: d.id
          }));
          if (typeof handlers.onAuditLogs === 'function') handlers.onAuditLogs(list);
        },
        onError
      )
    );

    return () => {};
  },

  async uploadDishImage(blobOrFile, dishId, slot = 'main') {
    if (!ensureInitialized() || !storageClient || !auth?.currentUser || currentAuthState.role !== 'owner' || currentAuthState.isAnonymous) {
      throw new Error('Verified Owner sign-in is required to upload dish photos.');
    }
    if (!blobOrFile || blobOrFile.size <= 0) {
      throw new Error('Select a valid dish image file.');
    }
    if (blobOrFile.size > 5 * 1024 * 1024) {
      throw new Error('Image file must be 5 MB or smaller.');
    }
    const safeDishId = String(dishId || 'dish').replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 32);
    const safeSlot = String(slot || 'main').replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 16);
    const mime = String(blobOrFile.type || 'image/webp').toLowerCase();
    const ext = mime.includes('png') ? 'png' : mime.includes('jpeg') || mime.includes('jpg') ? 'jpg' : mime.includes('avif') ? 'avif' : 'webp';
    const fileName = `${safeDishId}-${safeSlot}-${Date.now().toString(36)}.${ext}`.slice(0, 120);
    const refObj = storageRef(storageClient, `public/menu-images/${fileName}`);
    await uploadBytes(refObj, blobOrFile, {
      contentType: mime.startsWith('image/') ? mime : 'image/webp',
      cacheControl: 'public, max-age=31536000'
    });
    const url = await getDownloadURL(refObj);
    return { url, path: `public/menu-images/${fileName}` };
  },

  async deleteDishImage(url) {
    if (!ensureInitialized() || !storageClient || !auth?.currentUser || currentAuthState.role !== 'owner' || currentAuthState.isAnonymous) {
      return { deleted: false };
    }
    const text = String(url || '').trim();
    if (!text.startsWith('https://firebasestorage.googleapis.com/')) {
      return { deleted: false };
    }
    try {
      const refObj = storageRef(storageClient, text);
      await deleteObject(refObj);
      return { deleted: true };
    } catch (_err) {
      return { deleted: false };
    }
  },

  async appendMenuAuditLog(auditEntry) {
    if (!ensureInitialized() || !db || !auth?.currentUser || currentAuthState.role !== 'owner' || currentAuthState.isAnonymous || !auditEntry) {
      return { synced: false };
    }
    const logId = String(auditEntry.id || `MLOG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
    try {
      await setDoc(
        doc(db, 'menuAuditLogs', logId),
        stripUndefinedFields({
          id: logId,
          action: String(auditEntry.action || 'menu_update').slice(0, 60),
          summary: String(auditEntry.summary || 'Menu catalog updated').slice(0, 240),
          affectedCount: Math.max(0, Math.min(500, Math.round(Number(auditEntry.affectedCount || 0)))),
          actorUid: auth.currentUser.uid,
          actorEmail: String(auth.currentUser.email || '').slice(0, 160),
          createdAt: Number(auditEntry.createdAt || Date.now()),
          serverCreatedAt: serverTimestamp()
        })
      );
      return { synced: true, id: logId };
    } catch (_err) {
      return { synced: false };
    }
  },

  async saveDishOverride(dishId, payload, auditEntry = null) {
    if (!ensureInitialized() || !db || !auth?.currentUser || currentAuthState.role !== 'owner' || currentAuthState.isAnonymous) {
      throw new Error('Verified Owner sign-in is required to edit menu items.');
    }
    const cleanId = String(dishId || '').trim();
    if (!/^[a-zA-Z0-9_-]{2,40}$/.test(cleanId)) {
      throw new Error('Invalid dish ID.');
    }
    const docPayload = stripUndefinedFields({
      id: cleanId,
      name: String(payload.name || '').trim().slice(0, 120),
      nameHi: String(payload.nameHi || '').trim().slice(0, 120),
      category: String(payload.category || '').trim().slice(0, 80),
      description: String(payload.description || '').trim().slice(0, 320),
      descriptionHi: String(payload.descriptionHi || '').trim().slice(0, 320),
      regularPrice: payload.regularPrice !== undefined && payload.regularPrice !== null ? Number(payload.regularPrice) : null,
      price: payload.price !== undefined && payload.price !== null ? Number(payload.price) : null,
      offerPrice: payload.offerPrice !== undefined && payload.offerPrice !== null ? Number(payload.offerPrice) : null,
      priceType: payload.priceType === 'MRP' ? 'MRP' : 'fixed',
      isActive: payload.isActive !== false,
      inStock: payload.inStock !== false,
      vegLabel: String(payload.vegLabel || 'Pure Veg').trim().slice(0, 40),
      portionSize: String(payload.portionSize || '').trim().slice(0, 60),
      prepMinutes: Number.isFinite(Number(payload.prepMinutes)) ? Math.max(1, Math.min(240, Math.round(Number(payload.prepMinutes)))) : 15,
      isBestseller: Boolean(payload.isBestseller),
      isFeatured: Boolean(payload.isFeatured),
      specialTags: Array.isArray(payload.specialTags) ? payload.specialTags.slice(0, 10).map(t => String(t).slice(0, 40)) : [],
      imageUrl: payload.imageUrl ? String(payload.imageUrl).trim().slice(0, 500) : '',
      imageSha256: /^[a-fA-F0-9]{64}$/.test(String(payload.imageSha256 || '').trim()) ? String(payload.imageSha256).trim().toLowerCase() : '',
      galleryImages: Array.isArray(payload.galleryImages) ? payload.galleryImages.slice(0, 6).map(u => String(u).trim().slice(0, 500)).filter(Boolean) : [],
      updatedByUid: auth.currentUser.uid,
      updatedAt: serverTimestamp()
    });

    try {
      await setDoc(doc(db, 'menuCatalog', cleanId), docPayload);
      if (auditEntry) {
        await this.appendMenuAuditLog(auditEntry);
      }
      return { synced: true, id: cleanId };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `menuCatalog/${cleanId}`);
    }
  },

  async bulkSaveMenuCatalog(dishOverridesList, backupSnapshot = null, auditEntry = null) {
    if (!ensureInitialized() || !db || !auth?.currentUser || currentAuthState.role !== 'owner' || currentAuthState.isAnonymous) {
      throw new Error('Verified Owner sign-in is required for bulk menu updates.');
    }
    try {
      if (backupSnapshot && backupSnapshot.id) {
        await setDoc(
          doc(db, 'menuBackups', String(backupSnapshot.id)),
          stripUndefinedFields({
            id: String(backupSnapshot.id),
            label: String(backupSnapshot.label || 'Automatic Backup').slice(0, 120),
            dishCount: Math.max(1, Math.round(Number(backupSnapshot.dishCount || 181))),
            overrideCount: Math.max(0, Math.round(Number(backupSnapshot.overrideCount || 0))),
            overridesJson: String(backupSnapshot.overridesJson || '{}'),
            createdByUid: auth.currentUser.uid,
            createdByEmail: String(auth.currentUser.email || '').slice(0, 160),
            createdAt: Number(backupSnapshot.createdAt || Date.now()),
            serverCreatedAt: serverTimestamp()
          })
        );
      }

      const items = Array.isArray(dishOverridesList) ? dishOverridesList : [];
      for (let i = 0; i < items.length; i += 400) {
        const chunk = items.slice(i, i + 400);
        const batch = writeBatch(db);
        for (const entry of chunk) {
          const cleanId = String(entry.id || '').trim();
          if (!/^[a-zA-Z0-9_-]{2,40}$/.test(cleanId)) continue;
          const cleanDoc = stripUndefinedFields({
            id: cleanId,
            name: String(entry.name || '').trim().slice(0, 120),
            nameHi: String(entry.nameHi || '').trim().slice(0, 120),
            category: String(entry.category || '').trim().slice(0, 80),
            description: String(entry.description || '').trim().slice(0, 320),
            descriptionHi: String(entry.descriptionHi || '').trim().slice(0, 320),
            regularPrice: entry.regularPrice !== undefined && entry.regularPrice !== null ? Number(entry.regularPrice) : null,
            price: entry.price !== undefined && entry.price !== null ? Number(entry.price) : null,
            offerPrice: entry.offerPrice !== undefined && entry.offerPrice !== null ? Number(entry.offerPrice) : null,
            priceType: entry.priceType === 'MRP' ? 'MRP' : 'fixed',
            isActive: entry.isActive !== false,
            inStock: entry.inStock !== false,
            vegLabel: String(entry.vegLabel || 'Pure Veg').trim().slice(0, 40),
            portionSize: String(entry.portionSize || '').trim().slice(0, 60),
            prepMinutes: Number.isFinite(Number(entry.prepMinutes)) ? Math.max(1, Math.min(240, Math.round(Number(entry.prepMinutes)))) : 15,
            isBestseller: Boolean(entry.isBestseller),
            isFeatured: Boolean(entry.isFeatured),
            specialTags: Array.isArray(entry.specialTags) ? entry.specialTags.slice(0, 10).map(t => String(t).slice(0, 40)) : [],
            imageUrl: entry.imageUrl ? String(entry.imageUrl).trim().slice(0, 500) : '',
            imageSha256: /^[a-fA-F0-9]{64}$/.test(String(entry.imageSha256 || '').trim()) ? String(entry.imageSha256).trim().toLowerCase() : '',
            galleryImages: Array.isArray(entry.galleryImages) ? entry.galleryImages.slice(0, 6).map(u => String(u).trim().slice(0, 500)).filter(Boolean) : [],
            updatedByUid: auth.currentUser.uid,
            updatedAt: serverTimestamp()
          });
          batch.set(doc(db, 'menuCatalog', cleanId), cleanDoc);
        }
        await batch.commit();
      }

      if (auditEntry) {
        await this.appendMenuAuditLog(auditEntry);
      }
      return { synced: true, count: items.length };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'menuCatalog/bulk');
    }
  },

  async restoreMenuBackup(targetOverridesMap, auditEntry = null) {
    if (!ensureInitialized() || !db || !auth?.currentUser || currentAuthState.role !== 'owner' || currentAuthState.isAnonymous) {
      throw new Error('Verified Owner sign-in is required to restore menu backups.');
    }
    try {
      const existingSnap = await getDocs(collection(db, 'menuCatalog'));
      const targetMap = targetOverridesMap && typeof targetOverridesMap === 'object' ? targetOverridesMap : {};
      const ops = [];

      existingSnap.docs.forEach(d => {
        if (!Object.prototype.hasOwnProperty.call(targetMap, d.id)) {
          ops.push({ type: 'delete', id: d.id });
        }
      });

      Object.entries(targetMap).forEach(([id, entry]) => {
        if (!entry || typeof entry !== 'object') return;
        ops.push({ type: 'set', id, entry });
      });

      for (let i = 0; i < ops.length; i += 400) {
        const chunk = ops.slice(i, i + 400);
        const batch = writeBatch(db);
        for (const op of chunk) {
          const ref = doc(db, 'menuCatalog', op.id);
          if (op.type === 'delete') {
            batch.delete(ref);
          } else {
            const entry = op.entry;
            batch.set(
              ref,
              stripUndefinedFields({
                id: op.id,
                name: String(entry.name || '').trim().slice(0, 120),
                nameHi: String(entry.nameHi || '').trim().slice(0, 120),
                category: String(entry.category || '').trim().slice(0, 80),
                description: String(entry.description || '').trim().slice(0, 320),
                descriptionHi: String(entry.descriptionHi || '').trim().slice(0, 320),
                regularPrice: entry.regularPrice !== undefined && entry.regularPrice !== null ? Number(entry.regularPrice) : null,
                price: entry.price !== undefined && entry.price !== null ? Number(entry.price) : null,
                offerPrice: entry.offerPrice !== undefined && entry.offerPrice !== null ? Number(entry.offerPrice) : null,
                priceType: entry.priceType === 'MRP' ? 'MRP' : 'fixed',
                isActive: entry.isActive !== false,
                inStock: entry.inStock !== false,
                vegLabel: String(entry.vegLabel || 'Pure Veg').trim().slice(0, 40),
                portionSize: String(entry.portionSize || '').trim().slice(0, 60),
                prepMinutes: Number.isFinite(Number(entry.prepMinutes)) ? Math.max(1, Math.min(240, Math.round(Number(entry.prepMinutes)))) : 15,
                isBestseller: Boolean(entry.isBestseller),
                isFeatured: Boolean(entry.isFeatured),
                specialTags: Array.isArray(entry.specialTags) ? entry.specialTags.slice(0, 10).map(t => String(t).slice(0, 40)) : [],
                imageUrl: entry.imageUrl ? String(entry.imageUrl).trim().slice(0, 500) : '',
                imageSha256: /^[a-fA-F0-9]{64}$/.test(String(entry.imageSha256 || '').trim()) ? String(entry.imageSha256).trim().toLowerCase() : '',
                galleryImages: Array.isArray(entry.galleryImages) ? entry.galleryImages.slice(0, 6).map(u => String(u).trim().slice(0, 500)).filter(Boolean) : [],
                updatedByUid: auth.currentUser.uid,
                updatedAt: serverTimestamp()
              })
            );
          }
        }
        await batch.commit();
      }

      if (auditEntry) {
        await this.appendMenuAuditLog(auditEntry);
      }
      return { synced: true, opsCount: ops.length };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'menuCatalog/restore');
    }
  },

  async saveDailyOffer(offer, auditEntry = null) {
    if (!ensureInitialized() || !db || !auth?.currentUser || currentAuthState.role !== 'owner' || currentAuthState.isAnonymous) {
      throw new Error('Verified Owner sign-in is required to manage Daily Offers.');
    }
    const cleanId = String(offer?.id || `OFFER-${Date.now()}`).trim();
    if (!/^[a-zA-Z0-9_-]{4,40}$/.test(cleanId)) {
      throw new Error('Invalid offer ID.');
    }
    const offerRef = doc(db, 'dailyOffers', cleanId);
    try {
      const existing = await getDoc(offerRef);
      const payload = stripUndefinedFields({
        id: cleanId,
        offerType: String(offer.offerType || "Today's Special Offer"),
        dishId: String(offer.dishId || '').trim(),
        dishName: String(offer.dishName || '').trim().slice(0, 120),
        dishNameHi: String(offer.dishNameHi || '').trim().slice(0, 120),
        category: String(offer.category || '').trim().slice(0, 80),
        originalPrice: Number(offer.originalPrice),
        discountType: offer.discountType === 'fixed' ? 'fixed' : 'percent',
        discountValue: Number(offer.discountValue),
        offerPrice: Number(offer.offerPrice),
        discountPercent: Math.max(1, Math.min(95, Math.round(Number(offer.discountPercent || 1)))),
        promoNote: String(offer.promoNote || '').trim().slice(0, 180),
        promoNoteHi: String(offer.promoNoteHi || '').trim().slice(0, 180),
        imageUrl: offer.imageUrl ? String(offer.imageUrl).trim().slice(0, 500) : '',
        startAt: Math.round(Number(offer.startAt)),
        expiresAt: Math.round(Number(offer.expiresAt)),
        maxQty: Math.max(1, Math.min(10000, Math.round(Number(offer.maxQty || 1)))),
        remainingQty: Math.max(0, Math.min(10000, Math.round(Number(offer.remainingQty ?? offer.maxQty ?? 1)))),
        active: Boolean(offer.active),
        createdByUid: auth.currentUser.uid,
        createdAt: existing.exists() ? existing.data().createdAt : serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      await setDoc(offerRef, payload);
      if (auditEntry) {
        await this.appendMenuAuditLog(auditEntry);
      }
      return { synced: true, id: cleanId };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `dailyOffers/${cleanId}`);
    }
  },

  async deleteDailyOffer(offerId, auditEntry = null) {
    if (!ensureInitialized() || !db || !auth?.currentUser || currentAuthState.role !== 'owner' || currentAuthState.isAnonymous) {
      throw new Error('Verified Owner sign-in is required to delete Daily Offers.');
    }
    const cleanId = String(offerId || '').trim();
    if (!/^[a-zA-Z0-9_-]{4,40}$/.test(cleanId)) {
      throw new Error('Invalid offer ID.');
    }
    try {
      await deleteDoc(doc(db, 'dailyOffers', cleanId));
      if (auditEntry) {
        await this.appendMenuAuditLog(auditEntry);
      }
      return { synced: true, id: cleanId };
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `dailyOffers/${cleanId}`);
    }
  }
};

window.VC360Firebase = bridge;
window.dispatchEvent(new CustomEvent('vc360:firebase-ready', { detail: { ready: bridge.isReady() } }));
