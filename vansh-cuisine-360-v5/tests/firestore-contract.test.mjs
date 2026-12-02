import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const base = new URL('../', import.meta.url);
const read = (name) => readFile(new URL(name, base), 'utf8');

const [rules, data, admin, config] = await Promise.all([
  read('firestore.rules'),
  read('firebase-data.js'),
  read('admin.js'),
  read('firebase-config.js')
]);

function functionBody(source, name) {
  const start = source.indexOf(`function ${name}()`);
  assert.notEqual(start, -1, `Missing rules function: ${name}`);
  const next = source.indexOf('\n    function ', start + 1);
  return source.slice(start, next === -1 ? source.length : next);
}

test('order request payload matches Firestore allow-list and validation', () => {
  const body = functionBody(rules, 'validOrderCreate');
  for (const field of ['name','phone','orderType','address','landmark','instructions','cart','message','status','createdAt']) {
    assert.match(body, new RegExp("'" + field + "'"), `Rules must include ${field}`);
    assert.match(data, new RegExp(`${field}:`), `Client payload must send ${field}`);
  }
  assert.match(body, /data\.status == 'new'/);
  assert.match(body, /data\.createdAt == request\.time/);
  assert.match(data, /createdAt:serverTimestamp\(\)/);
  assert.match(data, /status:'new'/);
  assert.match(body, /data\.cart is list/);
});

test('party enquiry payload matches Firestore allow-list and validation', () => {
  const body = functionBody(rules, 'validPartyCreate');
  for (const field of ['name','phone','type','date','guests','needs','message','status','createdAt']) {
    assert.match(body, new RegExp(`'\\${field}'`), `Rules must include ${field}`);
    assert.match(data, new RegExp(`${field}:`), `Client payload must send ${field}`);
  }
  assert.match(body, /data\.status == 'new'/);
  assert.match(body, /data\.createdAt == request\.time/);
  assert.match(body, /data\.guests is string/);
  assert.match(data, /createdAt:serverTimestamp\(\)/);
});

test('public create is limited to the two request collections', () => {
  assert.match(rules, /match \/orderRequests\/\{requestId\} \{[\s\S]*?allow create: if validOrderCreate\(\)/);
  assert.match(rules, /match \/partyEnquiries\/\{enquiryId\} \{[\s\S]*?allow create: if validPartyCreate\(\)/);
  assert.match(rules, /allow read: if isAdmin\(\)/);
  assert.match(rules, /allow delete: if isAdmin\(\)/);
  assert.match(rules, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
});

test('admin dashboard requires the admin custom claim before showing data', () => {
  assert.match(admin, /getIdTokenResult\(true\)/);
  assert.match(admin, /token\.claims\.admin!==true/);
  assert.match(admin, /getDocs\(query\(collection\(db,name\)/);
  assert.match(admin, /updateDoc\(doc\(db,collectionName,id\),\{status:select\.value\}\)/);
  assert.match(rules, /request\.auth\.token\.admin == true/);
});

test('admin status transitions and immutable-field restriction exist', () => {
  assert.match(rules, /function validStatusTransition\(oldStatus, newStatus\)/);
  assert.match(rules, /newStatus in \['contacted', 'confirmed', 'cancelled'\]/);
  assert.match(rules, /newStatus in \['confirmed', 'cancelled'\]/);
  assert.match(rules, /newStatus in \['completed', 'cancelled'\]/);
  assert.match(rules, /affectedKeys\(\)\.hasOnly\(\['status'\]\)/);
  assert.match(admin, /\['new','contacted','confirmed','completed','cancelled'\]/);
});

test('Firebase config contains placeholders only; no service-account material', () => {
  assert.match(config, /REPLACE_WITH_PROJECT_ID/);
  assert.match(config, /REPLACE_WITH_FIREBASE_WEB_API_KEY/);
  assert.doesNotMatch(config, /private_key|client_email|BEGIN PRIVATE KEY/);
});
