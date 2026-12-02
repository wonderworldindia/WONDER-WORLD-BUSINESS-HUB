# VANSH CUISINE 360 V5 — Firebase Setup

## Current state
The V5 frontend and owner dashboard are wired for Firebase Authentication and Cloud Firestore, but Firebase is intentionally disabled until the owner supplies a Firebase Web App configuration and deploys the rules. No Firebase project, credentials, service-account key, paid plan, or live database has been created by this repository change.

## 1. Create or select a Firebase project
1. Open Firebase Console and select the intended project.
2. Register a Web App.
3. Copy the Web App configuration values into `firebase-config.js`.
4. Enable Authentication → Email/Password.
5. Create the Cloud Firestore database in production mode.
6. Publish `firestore.rules` to Firestore Rules.

## 2. Admin access
- Create the owner user in Firebase Authentication.
- Do NOT let the browser set admin privileges.
- Set the custom claim `admin: true` using a trusted Admin SDK environment (Cloud Functions/admin environment or a secured local admin script). Never commit a service-account JSON or private key.
- The dashboard checks the verified ID token's `admin` claim. Firestore rules independently enforce the same claim.

Example trusted Admin SDK operation (run only in a secured server/admin environment):
```js
await getAuth().setCustomUserClaims(uid, { admin: true });
```
If the user has other custom claims, preserve them when setting claims rather than overwriting them accidentally.

## 3. Firestore collections
- `orderRequests`: customer order requests; public create only, admin read/update/delete.
- `partyEnquiries`: party/function enquiries; public create only, admin read/update/delete.
- Status values: `new`, `contacted`, `confirmed`, `completed`, `cancelled`.

## 4. Public launch safeguards
- Configure Firebase Authentication authorized domains for the exact website host.
- Enable Firebase App Check before public traffic and consider reCAPTCHA Enterprise where appropriate.
- Review Firestore usage limits, budget alerts and abuse monitoring.
- Add server-side rate limiting / anti-abuse controls for public writes before production.
- Restrict API key by allowed website referrers and required APIs in Google Cloud; remember the web API key is not a secret.
- Do not store card data, passwords, government IDs or unnecessary sensitive data.
- Define retention/deletion policy for customer phone numbers and addresses.

## 5. Validation
- Check that a non-admin authenticated user cannot read requests.
- Check that an unauthenticated visitor can create only valid requests.
- Check that a visitor cannot update/delete a request.
- Check that an admin can list requests and change only status.
- Test with Firebase Emulator Suite before production.

## 6. Current behavior
If Firebase config remains placeholder, the customer menu and WhatsApp flows still work; cloud persistence is skipped. WhatsApp remains the customer-facing order request channel. A submitted request is not an accepted order until the restaurant confirms it.
