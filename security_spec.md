# Vansh Cuisine 360 — Firestore Security Specification

## 1. Data Invariants
1. **Product Catalog Integrity (`/products/{productId}`)**: Publicly readable for storefront browsing, but only verified administrators (`isAdmin()`) may create, update, or delete products. All product prices must be positive finite numbers (`> 0 && <= 50000`) and image URLs must use safe local asset paths or HTTPS.
2. **Order Ownership & PII Isolation (`/orders/{orderId}`)**: Orders contain customer PII (`guest`, `addr`). Only the creating authenticated user (`ownerUid == request.auth.uid`) or an administrator may read an order. Customers cannot forge `ownerUid`, modify pricing totals after creation, or bypass forward kitchen status transitions (`new -> preparing -> ready -> completed`).
3. **User PII Split Collection (`/users/{userId}` vs `/users/{userId}/private/{docId}`)**: Public user docs never store `email`, `phone`, or `address`. Private contact info is strictly scoped to `isOwner(userId) || isAdmin()`.
4. **Role Escalation Prevention (`/admins/{userId}`)**: Users cannot self-assign admin status in `/users/{userId}` or `/admins/{userId}`. Only existing verified admins (or bootstrapped runtime admin `vanshcuisine@gmail.com` with `email_verified == true`) can manage `/admins/{userId}`.
5. **Admin-Only Image Audit Logs (`/imageAuditRuns/{runId}`)**: Only verified administrators may read or append image audit snapshots.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Product Write**: `POST /products/999` without `request.auth`.
2. **Non-Admin Product Price Tamper**: Authenticated customer attempts `UPDATE /products/1` setting `price: 1`.
3. **Product Shadow Field Injection**: Admin attempts `CREATE /products/200` with extra ghost field `ghostAdminBypass: true`.
4. **Oversized Product ID Poisoning**: Attempting `CREATE /products/<150-char-invalid-id>` failing `isValidId()`.
5. **Order Identity Spoofing**: Authenticated User A creates `/orders/ord1` with `ownerUid: "userB"`.
6. **Unverified Email Order Write**: Authenticated user with `email_verified: false` attempts `CREATE /orders/ord2`.
7. **Client Timestamp Forgery**: Authenticated user creates `/orders/ord3` with `createdAt` set to a custom past timestamp instead of `request.time`.
8. **Order Total Manipulation on Update**: User A updates `/orders/ord1` changing `grand: 1` or `status: "completed"`.
9. **Blanket Order List Scraping**: User A queries `/orders` without filtering `ownerUid == request.auth.uid` (fails `allow list` check on User B's order doc).
10. **PII Leak on Private User Doc**: User A attempts `GET /users/userB/private/info`.
11. **Self-Assigned Admin Escalation**: Customer User A attempts `CREATE /admins/userA` with `{ role: "admin" }`.
12. **Unverified Email Spoofing Admin**: Attacker with `email: "vanshcuisine@gmail.com"` and `email_verified: false` attempts admin operation.
