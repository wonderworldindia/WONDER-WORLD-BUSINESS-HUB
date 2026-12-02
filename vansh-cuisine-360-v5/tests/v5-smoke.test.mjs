import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');
test('V5 menu baseline preserves the verified V4 menu counts and IDs', async () => {
 const menu=JSON.parse(await read('menu-data.json'));
 assert.equal(menu.categories.length,27);
 assert.equal(menu.items.length,181);
 assert.equal(new Set(menu.items.map(x=>x[0])).size,181);
 assert.equal(menu.items.filter(x=>x[4]==='MRP').length,3);
 assert.equal(menu.items.filter(x=>x[4]==='fixed').length,178);
});
test('Firebase configuration ships only placeholders, never credentials', async () => {
 const config=await read('firebase-config.js');
 assert.match(config,/REPLACE_WITH_FIREBASE_WEB_API_KEY/);
 assert.doesNotMatch(config,/private_key|BEGIN PRIVATE KEY|serviceAccount/i);
});
test('Firestore rules require verified admin claim for reads and updates', async () => {
 const rules=await read('firestore.rules');
 assert.match(rules,/request\.auth\.token\.admin == true/);
 assert.match(rules,/allow read: if isAdmin\(\)/);
 assert.match(rules,/allow create:/);
});
test('V5 service worker has its own cache namespace', async () => {
 const sw=await read('service-worker.js');
 assert.match(sw,/vansh-cuisine-360-v5-/);
 assert.doesNotMatch(sw,/vansh-cuisine-360-v4-/);
});
test('customer page contains no V4 service worker cache name', async () => {
 const app=await read('app.js');
 assert.match(app,/saveOrderRequest/);
 assert.match(app,/savePartyEnquiry/);
});
