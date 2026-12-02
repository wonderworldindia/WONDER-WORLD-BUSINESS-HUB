import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';

const projectId = 'demo-vansh-cuisine-360-v5';
const rules = await readFile(new URL('../firestore.rules', import.meta.url), 'utf8');
let env;

const validOrder = () => ({
  name: 'Test Customer', phone: '9876543210', orderType: 'Delivery',
  address: 'Test address', landmark: '', instructions: '',
  cart: [{ id: 'dish-1', qty: 2 }], message: '',
  status: 'new', createdAt: serverTimestamp()
});
const validParty = () => ({
  name: 'Test Customer', phone: '9876543210', type: 'Birthday',
  date: '2026-12-20', guests: '20', needs: 'Basic decoration',
  message: '', status: 'new', createdAt: serverTimestamp()
});

before(async () => {
  env = await initializeTestEnvironment({ projectId, firestore: { rules } });
});
after(async () => { await env?.cleanup(); });
beforeEach(async () => { await env.clearFirestore(); });

test('public visitor can create a valid order request', async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertSucceeds(setDoc(doc(db, 'orderRequests/order-1'), validOrder()));
});

test('public visitor can create a valid party enquiry', async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertSucceeds(setDoc(doc(db, 'partyEnquiries/party-1'), validParty()));
});

test('public visitor cannot read, update, or delete an order', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await setDoc(doc(ctx.firestore(), 'orderRequests/order-2'), {
      ...validOrder(), createdAt: new Date()
    });
  });
  const db = env.unauthenticatedContext().firestore();
  const ref = doc(db, 'orderRequests/order-2');
  await assertFails(getDoc(ref));
  await assertFails(updateDoc(ref, { status: 'contacted' }));
  await assertFails(deleteDoc(ref));
});

test('signed-in non-admin cannot read or update customer requests', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await setDoc(doc(ctx.firestore(), 'orderRequests/order-3'), {
      ...validOrder(), createdAt: new Date()
    });
  });
  const db = env.authenticatedContext('customer-1').firestore();
  const ref = doc(db, 'orderRequests/order-3');
  await assertFails(getDoc(ref));
  await assertFails(updateDoc(ref, { status: 'contacted' }));
});

test('invalid phone, extra fields, and forged timestamps are rejected', async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertFails(setDoc(doc(db, 'orderRequests/bad-phone'), {
    ...validOrder(), phone: 'not-a-phone'
  }));
  await assertFails(setDoc(doc(db, 'orderRequests/extra-field'), {
    ...validOrder(), isAdmin: true
  }));
  await assertFails(setDoc(doc(db, 'orderRequests/forged-time'), {
    ...validOrder(), createdAt: new Date('2020-01-01T00:00:00Z')
  }));
});

test('public visitor cannot create a request with a privileged initial status', async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertFails(setDoc(doc(db, 'orderRequests/forged-status'), {
    ...validOrder(), status: 'confirmed'
  }));
});

test('admin custom claim permits read and valid status-only progression', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await setDoc(doc(ctx.firestore(), 'orderRequests/admin-order'), {
      ...validOrder(), createdAt: new Date()
    });
  });
  const db = env.authenticatedContext('owner-1', { admin: true }).firestore();
  const ref = doc(db, 'orderRequests/admin-order');
  await assertSucceeds(getDoc(ref));
  await assertSucceeds(updateDoc(ref, { status: 'contacted' }));
});

test('admin cannot change immutable customer fields', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await setDoc(doc(ctx.firestore(), 'orderRequests/immutable-order'), {
      ...validOrder(), createdAt: new Date()
    });
  });
  const db = env.authenticatedContext('owner-1', { admin: true }).firestore();
  await assertFails(updateDoc(doc(db, 'orderRequests/immutable-order'), {
    status: 'contacted', phone: '9999999999'
  }));
});

test('admin cannot skip workflow states or change terminal status', async () => {
  await env.withSecurityRulesDisabled(async ctx => {
    await setDoc(doc(ctx.firestore(), 'orderRequests/transition-order'), {
      ...validOrder(), createdAt: new Date()
    });
    await setDoc(doc(ctx.firestore(), 'orderRequests/done-order'), {
      ...validOrder(), status: 'completed', createdAt: new Date()
    });
  });
  const db = env.authenticatedContext('owner-1', { admin: true }).firestore();
  await assertFails(updateDoc(doc(db, 'orderRequests/transition-order'), {
    status: 'completed'
  }));
  await assertFails(updateDoc(doc(db, 'orderRequests/done-order'), {
    status: 'contacted'
  }));
});

test('unknown collections deny access by default', async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertFails(setDoc(doc(db, 'privateData/secret'), { value: 'nope' }));
});
