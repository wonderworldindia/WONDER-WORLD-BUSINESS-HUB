# V5 Firestore security verification

## Run source-contract tests

From this directory:

```sh
npm install
npm test
```

These Node tests check that browser payload fields match the Firestore Rules allow-lists, create operations use the initial `new` status and server timestamps, the admin dashboard checks the `admin` custom claim, and status-only updates plus default-deny rules are present.

## Run real Firestore Emulator tests

Prerequisites: Node.js 20+ and Java 21.

```sh
npm run test:emulator
```

This command starts the Firestore Emulator using the local `firestore.rules` file and runs `tests/firestore-emulator.test.mjs` against the emulator project ID `demo-vansh-cuisine-360-v5`. It does not connect to or modify a production Firebase project.

The emulator suite checks:
- Public creation of valid order requests and party enquiries.
- Public and ordinary signed-in user read/update/delete restrictions.
- Invalid phone values, extra fields, forged timestamps and privileged initial statuses.
- Admin custom-claim read access and valid status progression.
- Rejection of immutable-field edits, skipped/terminal status transitions and unknown collections.

## Continuous integration

The GitHub Actions workflow installs dependencies, runs source-contract tests, then runs the Firestore Emulator suite on pushes to `v5-development` and pull requests targeting `main` or `v5-development`. Treat the tests as verified only after the workflow reports success.

## Current Firebase setup state

The committed `firebase-config.js` still contains placeholders. The V5 browser app is therefore not connected to a real Firebase Web App until its Web App config is added. Emulator tests use a separate demo project ID and never require production credentials.

Do not point tests at production, publish rules, or modify live customer data as part of test execution.
