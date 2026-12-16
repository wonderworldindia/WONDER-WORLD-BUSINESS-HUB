# VANSH CUISINE 360 — Unified V4 Production Build

Prepared as a clean, hardened production release copy derived strictly from the `businesses/vansh-cuisine-360-v3/` baseline without modifying V3.

## Preserved Baseline
- Exact `menu-data.json` (27 categories, 181 dishes, 178 fixed-price items, 3 MRP items, 6 owner-verification flags) — SHA-256 identical to V3
- All branding, visual design, Royal Black / Champagne Gold / Warm Ivory palette, and all 5 themes
- WhatsApp destination strictly `https://wa.me/9368576483` and unchanged telephone links (removed obsolete legacy phone contact, `tel:8104689152`)
- Responsive HD WebP category & hero photography explicitly disclosed as illustrative culinary/hospitality photography
- Bilingual Hindi/English UI, cart persistence, party/function booking, and V3-compatible service worker cache namespace (`vansh-cuisine-360-v4-*`)

## Hardening & Fixes Applied in V4
1. **360px Android Mobile Layout**: Fixed horizontal overflow (`scrollWidth: 370px -> 360px`) caused by the full-width `View Complete Menu` button on 360px screens.
2. **Zero `innerHTML` Sinks**: Replaced the single remaining `innerHTML` assignment in `app.js` with safe DOM text/element construction (`createTextNode` + `createElement('br')`).
3. **Security Headers & Input Sanitization**: Added static `Content-Security-Policy` (`script-src 'self'`, `object-src 'none'`) and `referrer` policy meta tags in `index.html`, plus control-character stripping (`sanitizeText`) on all WhatsApp order and party enquiry inputs.
4. **Menu Search UX**: Automatically expands search across `'All'` categories when a query yields zero matches in a previously selected category, and resets category filter cleanly when navigating to Menu from Home.
5. **Modal Accessibility & Complete Hindi Controls**: Added `Escape` key and backdrop click dismissal on the iOS install modal, and localized `<select>` options, `#menuStats`, and toast/status messages in Hindi mode.
6. **Release Hygiene**: Excluded 3 unreferenced legacy SVG placeholders (`hero-pizza.svg`, `indian-thali.svg`, `restaurant-interior.svg`) and bumped the service worker cache version (`v4-prod-1`) for clean cache rollover.

## Unified Business Hub Release — 11 Dec 2026
- The Business Hub now exposes one VANSH CUISINE 360 customer entry at `businesses/vansh-cuisine-360/index.html`; that canonical URL forwards to this production app.
- V2 and V3 folders remain intact as rollback/reference archives and are no longer presented as separate customer-facing versions.
- V3 and V4 production menu JSON were compared: byte-for-byte equivalent, with 27 categories and 181 menu records.
- Kitchen table map, KDS order cards and completed-bill rows now use DOM element creation and `textContent`; the four kitchen `innerHTML` assignments were removed.
- Static verification after the update: 29 local relative references in V4 `index.html` resolve to files in the V4 directory; no missing local page assets were found.
- Real-device Android/iOS testing, WhatsApp handoff, install flow and offline cold-start still require browser/device verification. Do not treat these as passed based only on static checks.


## V4.1 — 15 Dec 2026 (same V4 path)
- Updated page metadata for Indian search/social previews and set the canonical URL to the existing V4 Pages route.
- Added language/viewport metadata without changing the application entry points.
- Improved visible keyboard focus, reduced-motion handling, and small-screen hero/button spacing.
- Bumped the existing V4 service-worker cache key so returning visitors fetch the revised page and stylesheet.
- Preserved the existing menu dataset, 181 dish records, prices, WhatsApp destination, cart/order flow, QR share panel, five theme choices, PWA assets and V4 folder path.
- The browser-only Hotel Staff PIN remains a convenience panel, not secure staff authorization. Do not use it to protect customer PII, KDS or financial endpoints.


## V4.2 — Ordering Hub (16 Dec 2026)
- Kept the existing V4 directory and page URL; added a customer-facing table / online ordering hub to the home view.
- Table selector supports tables 1–12 and passes the chosen table into the existing V4 dine-in checkout flow.
- Online ordering shortcuts reuse the existing 181-item menu, cart, checkout and WhatsApp handoff. No prices or menu records were changed.
- Added bilingual English/Hindi labels that follow the existing language switch.
- Added staff quick shortcuts to Kitchen Tickets and the existing Kitchen view's delivery-related tickets. The browser PIN is explicitly a convenience gate only, not secure authorization.
- Existing kitchen tickets are device-local. Multi-device real-time sync, customer accounts, secure staff roles and online payment are not active until a Firebase/backend is configured, security rules are deployed and end-to-end tests pass.
- The ordering hub is displayed only on the Home view, not over Menu, Cart, Party or Kitchen screens.
- Static source verification: new scripts/styles are included in the V4 HTML and service-worker precache. Live browser/device testing remains necessary.

- Added a Firebase CLI config and starter Firestore security rules for customer-owned orders and custom-claim staff roles. These are not deployed; schema review, Firebase project setup, Authentication, custom-claim provisioning and emulator tests are required before enabling live operations.

- Firebase client integration started using the existing `vansh-cuisine-360-v5` project. Online and dine-in checkout now attempt to create customer-owned Firestore documents in `orders`; guest checkout uses Firebase Anonymous Authentication.
- Kitchen view includes staff email/password sign-in and a shared Firestore order feed for users with a trusted custom claim `role` in `owner | manager | kitchen | waiter | delivery`. Staff status updates are written to Firestore.
- IMPORTANT: Enable Anonymous sign-in in Firebase Authentication before guest cloud ordering works. The existing Email/Password provider supports staff login. Assign custom claims only from a trusted Admin SDK environment; never from the browser.
- The Firebase rules file is a starter policy and must be deployed to the project after review. Until deployed, Firestore may reject writes/reads under the currently active console rules. The browser PIN remains a convenience-only local control.

- Added customer email/password registration and sign-in to the Home ordering hub. Signed-in customer orders are linked to the Firebase Auth UID; guests use anonymous Auth when that provider is enabled.
