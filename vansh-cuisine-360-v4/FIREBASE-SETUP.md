# Firebase setup — VANSH CUISINE 360 V4

1. Open Firebase Console → Firestore Database → Rules.
2. Replace the rules with this folder's `firestore.rules` and Publish.
3. In `firebase-owner.js` and `firebase-customer.js`, replace `PASTE_API_KEY` with the apiKey from your Firebase Web App config. The Web config is client-side configuration; never place passwords or service-account private keys in these files.
4. Keep Email/Password enabled and `wonderworldindia.github.io` in Authentication → Settings → Authorized domains.
5. Test one customer checkout and one party enquiry. Confirm both documents appear in the owner dashboard, and verify that an unverified/non-owner account cannot read them.

Owner dashboard URL after deployment:
`https://wonderworldindia.github.io/WONDER-WORLD-BUSINESS-HUB/vansh-cuisine-360-v4/owner.html`

Customer requests are saved as `orderRequests`; party requests as `partyEnquiries`. Only the exact verified owner UID/email can read records and update status. New requests are not automatically confirmed; the existing WhatsApp handoff remains.

The existing local Kitchen/table QR workflow is still device-local and is not migrated by this update.