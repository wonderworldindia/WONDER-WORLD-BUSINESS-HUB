import test from 'node:test';
import assert from 'node:assert/strict';
import { MENU_BY_ID } from '../src/data/menuCatalog.ts';
import {
  hashPasscode,
  resolveSafeProductAssetPath,
  SlidingWindowLimiter,
  signTableQrToken,
  signToken,
  transitionOrderStatus,
  validateAdminPasscodeChange,
  validateAndBuildOrder,
  validateImageUploadPayload,
  verifyPasscode,
  verifyTableQrToken,
  verifyToken,
} from './securityEngine.ts';

test('scrypt passcode hashing verifies valid passcode and rejects wrong passcode', () => {
  const hash = hashPasscode('RoyalAgra#2026');
  assert.ok(hash.includes(':'));
  assert.equal(verifyPasscode('RoyalAgra#2026', hash), true);
  assert.equal(verifyPasscode('wrong-passcode', hash), false);
});

test('validateAdminPasscodeChange verifies current passcode and enforces policy', () => {
  const hash = hashPasscode('OldPass#2026');
  assert.equal(validateAdminPasscodeChange('wrong-pass', 'NewPass#2026', hash).code, 401);
  assert.equal(validateAdminPasscodeChange('OldPass#2026', 'short', hash).ok, false);
  assert.equal(validateAdminPasscodeChange('OldPass#2026', 'OldPass#2026', hash).ok, false);
  assert.equal(validateAdminPasscodeChange('OldPass#2026', 'NewPass#2026', hash).ok, true);
});

test('HMAC session token signs, verifies, and rejects tampered or expired tokens', () => {
  const secret = 'test-secret-key-32-bytes-minimum';
  const token = signToken({ role: 'admin', exp: Date.now() + 60_000 }, secret);
  const decoded = verifyToken<{ role: string; exp: number }>(token, secret);
  assert.equal(decoded?.role, 'admin');

  const tampered = token.slice(0, -2) + 'xx';
  assert.equal(verifyToken(tampered, secret), null);

  const expired = signToken({ role: 'admin', exp: Date.now() - 1000 }, secret);
  assert.equal(verifyToken(expired, secret), null);
});

test('Table QR HMAC signatures verify valid tables and reject rotated or altered table numbers', () => {
  const seed = 'seed-abc-123';
  const sig = signTableQrToken(4, seed, 1);
  assert.equal(verifyTableQrToken(4, sig, seed, 1), true);
  assert.equal(verifyTableQrToken(5, sig, seed, 1), false);
  assert.equal(verifyTableQrToken(4, sig, seed, 2), false);
});

test('SlidingWindowLimiter blocks excess requests within window', () => {
  const limiter = new SlidingWindowLimiter(3, 10_000);
  const t0 = 1_000_000;
  assert.equal(limiter.check('ip1', t0).allowed, true);
  assert.equal(limiter.check('ip1', t0 + 100).allowed, true);
  assert.equal(limiter.check('ip1', t0 + 200).allowed, true);
  assert.equal(limiter.check('ip1', t0 + 300).allowed, false);
  assert.equal(limiter.check('ip1', t0 + 11_000).allowed, true);
});

test('validateAndBuildOrder enforces authoritative server catalog prices and strips XSS', () => {
  const item1 = MENU_BY_ID.get(1)!;
  const result = validateAndBuildOrder(
    {
      table: 'Table 3',
      guest: '<img src=x onerror=alert(1)>Rajesh',
      cakeNote: '<script>steal()</script>Happy Birthday',
      items: [{ id: 1, qty: 2, price: 1 }], // attempted price tamper
      clientGrandTotal: 2,
    },
    MENU_BY_ID
  );

  assert.equal(result.ok, true);
  assert.equal(result.suspiciousInputDetected, true);
  assert.equal(result.priceTamperAttempted, true);
  assert.ok(result.order);
  assert.equal(result.order.sub, item1.price * 2);
  assert.equal(result.order.gst, Math.round(item1.price * 2 * 0.05));
  assert.equal(result.order.grand, result.order.sub + result.order.gst);
  assert.equal(result.order.guest.includes('<'), false);
  assert.equal(result.order.cakeNote.includes('<script>'), false);
});

test('validateAndBuildOrder rejects invalid table mode, negative qty, and missing delivery address', () => {
  const badTable = validateAndBuildOrder(
    { table: 'VIP Root', items: [{ id: 1, qty: 1 }] },
    MENU_BY_ID
  );
  assert.equal(badTable.ok, false);

  const badQty = validateAndBuildOrder(
    { table: 'Table 1', items: [{ id: 1, qty: -5 }] },
    MENU_BY_ID
  );
  assert.equal(badQty.ok, false);

  const missingAddr = validateAndBuildOrder(
    { table: 'Home Delivery', addr: 'ab', items: [{ id: 1, qty: 1 }] },
    MENU_BY_ID
  );
  assert.equal(missingAddr.ok, false);
});

test('transitionOrderStatus enforces strict forward KDS workflow', () => {
  assert.deepEqual(transitionOrderStatus('new', 'preparing'), { ok: true, status: 'preparing' });
  assert.deepEqual(transitionOrderStatus('preparing', 'ready'), { ok: true, status: 'ready' });
  assert.equal(transitionOrderStatus('new', 'ready').ok, false);
  assert.equal(transitionOrderStatus('ready', 'new').ok, false);
});

test('resolveSafeProductAssetPath rejects traversal and permits valid asset paths', () => {
  const safe = resolveSafeProductAssetPath('cakes', '146-royal-cake.png');
  assert.ok(safe);
  assert.equal(safe.publicPath, '/assets/products/cakes/146-royal-cake.png');

  assert.equal(resolveSafeProductAssetPath('../secrets', 'evil.png'), null);
  assert.equal(resolveSafeProductAssetPath('cakes', '../../etc/passwd.png'), null);
  assert.equal(resolveSafeProductAssetPath('cakes', 'script.js'), null);
});

test('validateImageUploadPayload checks MIME magic bytes and rejects forged headers', () => {
  const pngHeader = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    Buffer.alloc(48, 0xab),
  ]);
  const validPng = `data:image/png;base64,${pngHeader.toString('base64')}`;
  const res = validateImageUploadPayload(validPng);
  assert.equal(res.ok, true);
  assert.equal(res.ext, 'png');

  const forgedPng = `data:image/png;base64,${Buffer.alloc(48, 0x41).toString('base64')}`;
  assert.equal(validateImageUploadPayload(forgedPng).ok, false);
  assert.equal(validateImageUploadPayload('data:text/html;base64,PGgxPkZha2U8L2gxPg==').ok, false);
});
