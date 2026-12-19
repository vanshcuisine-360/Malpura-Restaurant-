# VANSH CUISINE 360 — V4 Production Release

Upgraded in-place inside `businesses/vansh-cuisine-360-v4/` for GitHub Pages (`wonderworldindia/WONDER-WORLD-BUSINESS-HUB`, branch `main`, folder `vansh-cuisine-360-v4/`).

## Preserved Baseline
- Exact `menu-data.json` (27 categories, 181 dishes, 178 fixed-price items, 3 MRP items, 6 owner-verification flags) — byte-for-byte identical to V3.
- Branding, Royal Black & Champagne Gold signature aesthetic, all 5 themes, WhatsApp Ordering & Support (`https://wa.me/919368576483` / `+91 93685 76483`), and Voice / Call helpline (`tel:+918104689152` / `+91 81046 89152`).
- Responsive HD WebP food & hospitality photography (104 unique verified pure-veg dish WebP pairs plus category fallback assets covering all 27 menu categories and 181 dishes), with lightweight idle + navigation image preloading.
- Bilingual Hindi/English interface, SEO metadata (`robots.txt`, `sitemap.xml`, `Schema.org Restaurant` JSON-LD), and offline-ready PWA service worker (`service-worker.js`, cache namespace `vansh-cuisine-360-v4-2026-12-19-v4-prod-31`).

## Production Upgrade Highlights
1. **Customer Authentication, Password Reset & Guest Checkout**: Customers can register, sign in via Email/Password or Google Sign-In, reset forgotten passwords (`#custForgotPwdBtn`), or order seamlessly as Guests (isolated via Firebase Anonymous Auth when enabled). Authenticated customers see real-time updates for *only* their own orders (`customerUid == request.auth.uid`).
2. **Dish-Rich Menu & Full-Screen Ordering Panel**: Every dish card in Menu and Quick Picker displays a crisp pure-veg photo, category badge, tailored vegetarian description, and authoritative price, plus Online Ordering (Delivery / Takeaway) & 12-Table QR ordering (`?table=1..12`), pre-submission order summary, unique Order IDs (`VC-xxxx`), initial status `Received`, 5-stage live tracker (`Received → Preparing → Ready → Served → Completed`), and WhatsApp sharing.
3. **12-Table Automated Floor Management**: Interactive `Table 1`–`Table 12` map with real-time operational states and offline-generated SVG Table QR codes with Download SVG, single-table print, and Print All 12 Table QRs.
4. **Live Cloud Kitchen Display System (KOT)**: Strictly gated behind Firebase Custom Claims (`owner`, `manager`, `kitchen`, `waiter`, `delivery`). Delivery accounts see only `Home Delivery` orders.
5. **5-Role Custom-Claim RBAC & Server-Side Cloud Functions (`functions/`)**:
   - Verified server-side via `request.auth.token.role` in `/firestore.rules`, `/storage.rules`, `/firestore.indexes.json`, and `getIdTokenResult(user).claims.role` in frontend.
   - `submitOrder` Cloud Function validates >4-item orders and computes authoritative prices from `menu-data.json` with per-UID rate limiting.
   - `setStaffRole` Cloud Function allows an authenticated Owner to assign staff custom claims cleanly from `#ownerPaneRoles` (with CLI script fallback).
   - Zero hardcoded owner UIDs, zero admin passwords, zero service-account keys, and zero `innerHTML` / `eval` sinks anywhere in client scripts.
6. **Automatic Billing, Live Promo Banner, Daily Ledger & Party Booking**: Deterministic bill numbers (`BILL-<OrderID>`), configurable tax, Owner-controlled storefront announcement banner (`#livePromoBanner`), manual UPI/Cash settlement tracking, CSV export, and `partyEnquiries`.

## Required Firebase Console Activation & Setup Steps (Project: `vansh-cuisine-360`)
1. **Enable Authentication Sign-in Methods**:
   - Firebase Console → `vansh-cuisine-360` → **Authentication → Sign-in method** → enable **Email/Password**, **Google**, and optionally **Anonymous** (for isolated guest order tracking).
2. **Add Authorized Domains**:
   - Firebase Console → **Authentication → Settings → Authorized domains** → add `vansh-cuisine-360.ai.studio`, `wonderworldindia.github.io`, `localhost`, and any active preview hostnames.
3. **Enable Cloud Firestore & Deploy Security Rules, Indexes & Storage Rules**:
   - Create Firestore database (Native mode) and Storage bucket, then deploy:
     ```bash
     firebase deploy --only firestore:rules,firestore:indexes,storage --project vansh-cuisine-360
     ```
   - *(Optional, requires Blaze plan)* Deploy Cloud Functions (`submitOrder`, `setStaffRole`):
     ```bash
     firebase deploy --only functions --project vansh-cuisine-360
     ```
4. **Assign Initial Owner / Staff Custom Claims (`owner`, `manager`, `kitchen`, `waiter`, `delivery`)**:
   - Run the Admin SDK CLI helper outside the browser with a service account JSON:
     ```bash
     export GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json
     node scripts/set-staff-claim.mjs owner@example.com owner
     ```
   - Staff accounts without a custom claim default safely to `customer` privileges.
