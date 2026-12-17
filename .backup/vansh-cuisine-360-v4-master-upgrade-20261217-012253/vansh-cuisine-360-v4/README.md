# VANSH CUISINE 360 — V4 Production Release

Upgraded in-place inside `businesses/vansh-cuisine-360-v4/` for GitHub Pages (`wonderworldindia/WONDER-WORLD-BUSINESS-HUB`, branch `main`, folder `vansh-cuisine-360-v4/`).

## Preserved Baseline
- Exact `menu-data.json` (27 categories, 181 dishes, 178 fixed-price items, 3 MRP items, 6 owner-verification flags) — byte-for-byte identical to V3.
- Branding, Royal Black / Champagne Gold / Warm Ivory palette, all 5 themes, WhatsApp destination (`https://wa.me/918104689152`), and telephone numbers (`9368576489`, `8104689152`).
- Responsive HD WebP category & hero photography explicitly disclosed as illustrative culinary/hospitality photography, with lightweight idle + navigation image preloading.
- Bilingual Hindi/English interface and offline-ready PWA service worker (`service-worker.js`, cache namespace `vansh-cuisine-360-v3-2026-12-16-v4-prod-10`).

## Production Upgrade Highlights
1. **Customer Authentication & Guest Checkout**: Customers can register or sign in via Email/Password or Google Sign-In (`#customerAuthPanel`), or order seamlessly as Guests. Authenticated customers see real-time updates for *only* their own orders (`customerUid == request.auth.uid`).
2. **Customer Ordering System & Table QR**: Full-screen Online Ordering (Delivery / Takeaway) & Table Ordering (`?table=1..12`), pre-submission order summary, unique Order IDs (`VC-xxxx`), duplicate submission lock, initial status strictly `Received`, 5-stage live tracker (`Received → Preparing → Ready → Served → Completed`), Firestore `orderRequests` write, and WhatsApp sharing (`https://wa.me/918104689152`).
3. **12-Table Automated Floor Management**: Interactive `Table 1`–`Table 12` map with real-time operational states and offline-generated SVG Table QR codes with Download SVG, single-table print, and Print All 12 Table QRs.
4. **Live Cloud Kitchen Display System (KOT)**: Strictly gated behind Firebase Custom Claims (`owner`, `manager`, `kitchen`, `waiter`, `delivery`). Delivery accounts see only `Home Delivery` orders.
5. **5-Role Custom-Claim RBAC (`Owner`, `Manager`, `Kitchen`, `Waiter`, `Delivery`)**:
   - Verified server-side via `request.auth.token.role` in `/firestore.rules` and `getIdTokenResult(user).claims.role` in frontend.
   - Zero hardcoded owner UIDs, zero admin passwords, zero service-account keys, and zero `innerHTML` / `eval` sinks anywhere in client scripts.
6. **Automatic Billing, Daily Ledger & Party Booking**: Deterministic bill numbers (`BILL-<OrderID>`), configurable tax, manual UPI/Cash settlement tracking, CSV export, and `partyEnquiries`.

## Required Firebase Console Activation & Setup Steps (Project: `vansh-cuisine-360`)
1. **Enable Authentication Sign-in Methods**:
   - Firebase Console → `vansh-cuisine-360` → **Authentication → Sign-in method** → enable **Email/Password** and **Google**.
2. **Add Authorized Domains**:
   - Firebase Console → **Authentication → Settings → Authorized domains** → add `vansh-cuisine-360.ai.studio`, `wonderworldindia.github.io`, `localhost`, and any active preview hostnames.
3. **Enable Cloud Firestore & Publish Security Rules**:
   - Firebase Console → **Firestore Database** → create database (Native mode), then go to **Rules**, paste `/firestore.rules`, and click **Publish** (or deploy via `firebase deploy --only firestore:rules --project vansh-cuisine-360`).
4. **Assign Staff Custom Claims (`owner`, `manager`, `kitchen`, `waiter`, `delivery`)**:
   - Run the Admin SDK CLI helper outside the browser with a service account JSON:
     ```bash
     export GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json
     node scripts/set-staff-claim.mjs owner@example.com owner
     ```
   - Staff accounts without a custom claim default safely to `customer` privileges.

