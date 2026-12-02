# V5 Firestore security verification

## What this repository test does

Run from this directory with:

```sh
npm test
```

The Node test suite checks that the actual V5 browser payload fields match the Firestore Rules allow-lists, that create operations use the initial `new` status and server timestamps, that the admin dashboard checks the `admin` custom claim, and that status-only updates and the default-deny catch-all are present.

These are **source-contract tests**. They do not execute Firestore Security Rules against the Firebase Rules runtime and must not be reported as Emulator PASS results.

## Real Firestore Emulator verification (not run by GitHub source tests)

Prerequisites: Node.js, Firebase CLI, and the Firebase Emulator Suite.

1. Install the Rules unit-testing dependencies in a dedicated test workspace: `@firebase/rules-unit-testing`, `firebase`, and `firebase-tools`.
2. Configure the test project ID as a non-production emulator project.
3. Load the exact `firestore.rules` file into the Firestore Emulator.
4. Use unauthenticated context for public order/enquiry create and read/update/delete denial checks.
5. Use authenticated normal-user context for read/update/delete denial checks.
6. Use authenticated context with custom claims `{ admin: true }` for admin read and status update checks.
7. Assert invalid payloads, missing/extra fields, non-`new` public status, forged timestamps, invalid status transitions, immutable-field edits, and unknown collections are denied.
8. Run `firebase emulators:exec --only firestore "node --test tests/firestore-emulator.test.mjs"`.

Do not point these tests at production. Do not publish rules or modify live customer data as part of test execution.

## Current Firebase setup state

The committed `firebase-config.js` still contains placeholders. Therefore the V5 web app is not connected to the Firebase project until the Firebase Web App config is added. Firestore rules being published in the console does not by itself configure the browser app or create the `orderRequests` / `partyEnquiries` collections; those collections appear after a successful client write.
