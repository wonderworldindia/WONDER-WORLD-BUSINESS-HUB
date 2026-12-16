# VANSH CUISINE 360 — Firebase backend setup

This folder is a security-rules starting point only. Firebase is **not connected or deployed** by this commit.

## Before enabling live ordering
1. Create or select the restaurant's Firebase project.
2. Enable Authentication providers (Anonymous for guest checkout; Email/Password or Google for registered customers).
3. Create the Firestore database.
4. Review `firestore.rules` with the real order schema and deploy using Firebase CLI: `firebase deploy --only firestore:rules`.
5. Configure a trusted server (Cloud Functions / Cloud Run) using the Firebase Admin SDK to assign custom claims. Never let a browser assign its own role.
6. Add the Firebase web app configuration to the front-end through a public web config file or environment-based build. Do not commit service-account keys or private Admin credentials.
7. Test customer, guest, waiter, kitchen, delivery, manager and owner access with the Firebase Emulator Suite before production.

## Intended role model
- `owner`: full restaurant administration
- `manager`: menu / table / operations administration
- `waiter`: create and view operational table tickets
- `kitchen`: read tickets and update preparation status
- `delivery`: read assigned delivery tickets and update delivery status
- customer / anonymous customer: create orders and read only their own orders

## Important limitations
- The existing V4 customer flow still uses local cart state and WhatsApp handoff.
- The existing Kitchen Display is device-local; this rules file does not make it real-time.
- Anonymous customers must first sign in with Firebase Anonymous Auth and use that UID as `customerId`.
- The rules are a baseline and must be aligned to the final validated document schema before deployment.
- No online payment is configured. Do not collect card / UPI credentials in Firestore.
