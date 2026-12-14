import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesContent = fs.readFileSync('firestore.rules', 'utf8');

test('firestore.rules uses rules_version 2 and default deny safety net', () => {
  assert.match(rulesContent, /rules_version\s*=\s*'2';/);
  assert.match(rulesContent, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);
});

test('firestore.rules covers every collection defined in firebase-blueprint.json', () => {
  const blueprint = JSON.parse(fs.readFileSync('firebase-blueprint.json', 'utf8')) as {
    firestore: Record<string, unknown>;
  };
  const collections = Object.keys(blueprint.firestore);
  assert.ok(collections.includes('/products/{productId}'));
  assert.ok(collections.includes('/orders/{orderId}'));
  assert.ok(collections.includes('/users/{userId}'));
  assert.ok(collections.includes('/users/{userId}/private/{docId}'));
  assert.ok(collections.includes('/admins/{userId}'));
  assert.ok(collections.includes('/imageAuditRuns/{runId}'));

  assert.match(rulesContent, /match \/products\/\{productId\}/);
  assert.match(rulesContent, /match \/orders\/\{orderId\}/);
  assert.match(rulesContent, /match \/users\/\{userId\}/);
  assert.match(rulesContent, /match \/private\/\{docId\}/);
  assert.match(rulesContent, /match \/admins\/\{userId\}/);
  assert.match(rulesContent, /match \/imageAuditRuns\/\{runId\}/);
});

test('firestore.rules enforces verified email, strict key guards, and no blanket list reads', () => {
  assert.match(rulesContent, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesContent, /isValidProduct\(incoming\(\)\)/);
  assert.match(rulesContent, /isValidOrder\(incoming\(\)\)/);
  assert.match(rulesContent, /isValidUserPrivateInfo\(incoming\(\)\)/);
  assert.match(rulesContent, /allow list:\s*if isAdmin\(\) \|\| \(isSignedIn\(\) && existing\(\)\.ownerUid == request\.auth\.uid\);/);
  assert.equal(/allow list:\s*if isSignedIn\(\);/.test(rulesContent), false);
});
