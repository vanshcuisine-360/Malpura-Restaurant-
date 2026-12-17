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
  getDoc,
  getDocFromServer,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import {
  getFunctions,
  httpsCallable
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-functions.js';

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
let functionsClient = null;
let googleProvider = null;
let initialized = false;
let initError = null;
let activeStaffUnsubs = [];
let activeCustomerUnsubs = [];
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

function sanitizeOrderPayloadForFirestore(order, uid, { isAnonymous = false } = {}) {
  const hasUid = Boolean(uid);
  const isPermanentCustomer = hasUid && !isAnonymous;
  return {
    id: String(order.id),
    clientRequestId: String(order.clientRequestId || order.id),
    customerUid: hasUid ? String(uid) : null,
    isGuest: !isPermanentCustomer,
    orderType: String(order.orderType || 'Home Delivery'),
    tableNumber: Number.isInteger(order.tableNumber) ? order.tableNumber : null,
    tableLabel: String(order.tableLabel || order.orderType || 'Home Delivery'),
    guest: String(order.guest || 'Guest').slice(0, 80),
    phone: String(order.phone || '').slice(0, 20),
    address: String(order.address || '').slice(0, 300),
    landmark: String(order.landmark || '').slice(0, 120),
    notes: String(order.notes || '').slice(0, 300),
    items: (Array.isArray(order.items) ? order.items : []).slice(0, 60).map(it => ({
      id: String(it.id || ''),
      name: String(it.name || '').slice(0, 100),
      category: String(it.category || '').slice(0, 60),
      qty: Math.max(1, Number(it.qty || 1)),
      price: it.price === null || it.price === undefined ? null : Number(it.price),
      priceType: it.priceType === 'MRP' ? 'MRP' : 'fixed',
      lineTotal: it.lineTotal === null || it.lineTotal === undefined ? null : Number(it.lineTotal)
    })),
    units: Math.max(1, Number(order.units || 1)),
    subtotal: Math.max(0, Number(order.subtotal || 0)),
    mrpUnits: Math.max(0, Number(order.mrpUnits || 0)),
    estimatedMinutes: Math.min(120, Math.max(5, Number(order.estimatedMinutes || 15))),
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

    // For >4 distinct line items, try server-side Cloud Function validation first (overcomes CEL loop caps)
    if (functionsClient && Array.isArray(payload.items) && payload.items.length > 4) {
      try {
        const submitFn = httpsCallable(functionsClient, 'submitOrder');
        const fnRes = await submitFn(payload);
        if (fnRes?.data?.ok) {
          return { synced: true, id: payload.id, customerUid: payload.customerUid, isGuest: payload.isGuest, via: 'cloud-function' };
        }
      } catch (_fnErr) {
        // Fall back to direct Firestore write attempt if Cloud Function is not deployed yet
      }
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

  // Customer-scoped real-time order tracking (strictly permanent user customerUid == auth.currentUser.uid && isGuest == false)
  subscribeCustomerOrders(onOrders, onError) {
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
        if (['owner', 'manager'].includes(role)) {
          updatePayload.discount = Number(bill.discount || 0);
          updatePayload.taxAmount = Number(bill.taxAmount || 0);
          updatePayload.grandTotal = Number(bill.grandTotal || 0);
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
  }
};

window.VC360Firebase = bridge;
window.dispatchEvent(new CustomEvent('vc360:firebase-ready', { detail: { ready: bridge.isReady() } }));
