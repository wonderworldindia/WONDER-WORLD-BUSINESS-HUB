import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildUpiPaymentUri,
  buildWhatsAppOrderUrl,
  calculateEventQuote,
  calculateOrderTotals,
  detectSuspiciousPayload,
  isSafeExternalUrl,
  sanitizePlainText,
} from './enterpriseLogic.ts';

test('sanitizePlainText strips HTML tags, control chars, and enforces max length', () => {
  const cleaned = sanitizePlainText('  <b>Hello</b>\n\u0007 World  ', 12);
  assert.equal(cleaned, 'Hello World');
  assert.equal(detectSuspiciousPayload('<img src=x onerror=alert(1)>'), true);
  assert.equal(detectSuspiciousPayload('Rajesh Sharma'), false);
});

test('isSafeExternalUrl permits only WhatsApp HTTPS and UPI payment URIs', () => {
  assert.equal(isSafeExternalUrl('https://wa.me/918104689152?text=Hello'), true);
  assert.equal(isSafeExternalUrl(buildUpiPaymentUri('VC-1024', 525)), true);
  assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
  assert.equal(isSafeExternalUrl('data:text/html,<script>alert(1)</script>'), false);
});

test('calculateOrderTotals computes 5% GST split and ₹30 delivery charge', () => {
  const dineIn = calculateOrderTotals([{ price: 200, qty: 2 }], 'Table 4');
  assert.deepEqual(dineIn, { sub: 400, cgst: 10, sgst: 10, gst: 20, deliv: 0, grand: 420 });

  const delivery = calculateOrderTotals([{ price: 200, qty: 2 }], 'Home Delivery');
  assert.deepEqual(delivery, { sub: 400, cgst: 10, sgst: 10, gst: 20, deliv: 30, grand: 450 });
});

test('calculateEventQuote clamps guests and calculates 30% booking advance', () => {
  const quote = calculateEventQuote(349, 40);
  assert.deepEqual(quote, { rate: 349, guests: 40, total: 13960, advance: 4188 });

  const clampedLow = calculateEventQuote(249, 2);
  assert.equal(clampedLow.guests, 15);
  assert.equal(clampedLow.total, 249 * 15);
});

test('buildWhatsAppOrderUrl returns validated wa.me link', () => {
  const totals = calculateOrderTotals([{ price: 170, qty: 1 }], 'Table 2');
  const url = buildWhatsAppOrderUrl({
    table: 'Table 2',
    guest: 'Aarav',
    items: [{ id: 1, name: 'Paneer Butter Masala', hi: 'पनीर बटर मसाला', price: 170, qty: 1 }],
    totals,
    orderId: 'VC-4401',
  });
  assert.equal(isSafeExternalUrl(url), true);
  assert.ok(url.includes('VC-4401'));
});
