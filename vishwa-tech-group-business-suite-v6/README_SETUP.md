# VISHWA TECH GROUP – All-in-One Business Suite V6

## Package Contents
1. `Vishwa_Tech_Group_All_in_One_Business_Suite_V6.html` — Complete standalone V6 application.
2. `firestore.rules` — Firestore rules for Admin and Partner data access.
3. `README_SETUP.md` — Firebase setup guide and production safety notes.

## Quick Firebase Setup
1. Enable Email/Password Authentication in Firebase.
2. Create an Admin user and record the User UID.
3. Create Cloud Firestore in Production Mode.
4. Create `users/{ADMIN_UID}` with `role: "admin"`.
5. Publish `firestore.rules` after testing with the Firebase Emulator Suite.
6. Open the HTML app, choose Firebase Setup, paste the Firebase Web App config JSON, then sync records.

## Safety
Local Mode is an offline preview only, not secure authentication. Never store real customer, payment or partner data in Local Mode. Never place service-account JSON or private keys in browser code. Verify role isolation with two partner test users and an admin in the Firebase Emulator Suite before production.
