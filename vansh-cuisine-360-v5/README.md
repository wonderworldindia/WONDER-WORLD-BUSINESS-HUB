# VANSH CUISINE 360 — V5 Development

V5 starts from the preserved V4 customer experience and adds a Firebase-ready owner operations foundation.

## Included
- Existing V4 menu, styling, core app and WebP imagery copied by Git blob reference.
- Separate V5 service-worker cache namespace.
- Firebase Authentication owner sign-in scaffold.
- Firestore order request and party enquiry persistence hooks.
- Admin-only dashboard and status updates.
- Firestore security rules and Firebase setup guide.
- Smoke tests for menu integrity and security configuration.

## Important setup
Firebase is disabled until `firebase-config.js` is populated with the project's Web App config and `firestore.rules` is published. Set the owner admin custom claim from a trusted Admin SDK environment only. Do not put service-account keys in this repository.

## Run tests
`npm test`

## Deployment
This is a development build. Do not point production QR codes or customer links to this folder until Firebase setup, tests, App Check, browser testing and owner acceptance are complete.
