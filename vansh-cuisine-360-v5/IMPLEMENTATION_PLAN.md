# VANSH CUISINE 360 V5 — Safe Implementation Plan

Status: Planning baseline
Date: 2026-12-02
Repository: wonderworldindia/WONDER-WORLD-BUSINESS-HUB

## 1. Non-negotiable preservation rules

- The original `vansh-cuisine-360-v4/` directory is read-only for V5 work.
- The immutable V4 snapshot is stored at `backups/vansh-cuisine-360-v4/` on branch `backup/vansh-v4-immutable-2026-12-02` and is included in this development branch ancestry.
- V4 files are copied into the backup using their existing Git blob SHAs; no image, archive, menu or code bytes were rewritten.
- The existing V4 release ZIP is retained unchanged.
- V5 work stays in `vansh-cuisine-360-v5/` and branch `v5-development`.
- No production deployment, V4 replacement, deletion of old images, contact-number change, menu price change or payment activation without explicit owner review.

## 2. Verified V4 baseline

- Source commit: `168c3ddf08e6fbe8eedfe37df07ffdbfcdd30de9`.
- V4 source inventory: 67 files.
- Existing V4 ZIP: 1,958,643 bytes; Git blob SHA `b2af0b1b1dca33b45a22aeba34e7edb4e94cb310`.
- Menu data: 27 categories, 181 dishes, 178 fixed-price entries and 3 MRP entries.
- Existing app includes search, category filters, sorting, cart, WhatsApp order enquiry, party enquiry, Hindi/English toggle, five themes, QR share logic and service-worker caching.
- App code contains 68 named functions and no detected `innerHTML` assignment in the inspected JavaScript.

## 3. Audit findings to address

### P0 — release blockers
1. Correct the V4 test suite's directory assumptions before using it as a V5 template. Current test expects `businesses/vansh-cuisine-360-v4`, while actual V4 is at repository root `vansh-cuisine-360-v4`.
2. Add an explicit test command and make test paths deterministic.
3. Align QR share URL, README, project path and actual intended deployment route.
4. Verify every local HTML and service-worker asset reference against the exact release directory.
5. Run browser/runtime checks; source inspection alone is not a functional test.

### P1 — data and operational safeguards
1. Preserve menu data exactly during migration; assert 27 categories, 181 entries, unique IDs, 178 fixed prices and 3 MRP entries.
2. Keep MRP items clearly marked for owner confirmation.
3. Do not guess which telephone number is canonical. V4 currently has WhatsApp 9368576483 and telephone 8104689152; obtain owner confirmation before changing either.
4. Treat existing JPG assets as unused candidates only. Do not delete until image inventory and visual comparison prove they are redundant.
5. Make clear that WhatsApp ordering creates a request, not a confirmed order or payment.

### P2 — maintainability and performance
1. Separate the static customer-facing app from unused React/Vite scaffold only after verifying build and deployment dependencies.
2. Review duplicate/orphan assets and archive them before any removal.
3. Keep PWA cache namespace/version specific to V5; test upgrade and rollback.
4. Check keyboard accessibility, focus management, form validation, image fallbacks and small-screen layouts.

## 4. Proposed V5 scope

- Customer website: premium restaurant home, bilingual menu, search, categories, dish details, cart and QR sharing.
- Owner/admin area: authenticated access, menu availability and price editing, order/enquiry review and simple dashboard.
- Orders: distinguish draft, WhatsApp request and owner-confirmed status. No claim of automatic order acceptance.
- Party enquiries: store or route enquiry only after a secure storage method is selected.
- Reports: daily enquiries, order requests and menu performance where reliable data exists.
- PWA: installability, offline menu read, cache update and safe rollback.
- Security: no secrets in client code; role-protected admin operations; validate inputs on the trusted backend.

## 5. Build and release gates

1. Inventory and freeze V4 baseline.
2. Build V5 customer UI using a copied, validated menu baseline.
3. Choose and implement a secure admin authentication and data-storage architecture; do not expose API keys or admin credentials in HTML/JavaScript.
4. Add automated unit tests for menu normalization, cart totals, MRP handling, phone validation, order-message generation, date validation and QR URL normalization.
5. Add integration/browser tests for language toggle, all navigation, cart, checkout, party form, QR modal, image loading and install/offline flows.
6. Verify responsive layouts at 360px, 390px, 768px and desktop widths.
7. Run security checks, build, tests and a manual owner acceptance checklist.
8. Open a draft pull request to `main`; do not merge or deploy until the owner approves.

## 6. Acceptance criteria

- V4 original directory and ZIP remain unchanged.
- Backup snapshot includes all 67 V4 files and a per-file Git blob inventory.
- V5 menu migration is exact and test-verified.
- No broken local asset references.
- All critical customer and admin flows pass.
- No secret credentials in client-side files.
- QR points to the confirmed V5 production URL.
- Production switch is reversible and only happens after explicit owner approval.

## 7. Open owner decisions before final production

- Confirm canonical telephone contact and WhatsApp destination.
- Confirm whether admin/order data should use Firebase or another backend.
- Confirm whether customer data should be stored, and retention/access rules.
- Confirm the final V5 public URL and whether V4 remains available as a fallback.
