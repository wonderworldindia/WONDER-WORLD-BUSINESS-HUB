import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const ROOT = process.cwd();
const V3_DIR = path.join(ROOT, 'businesses', 'vansh-cuisine-360-v3');
const V4_DIR = path.join(ROOT, 'businesses', 'vansh-cuisine-360-v4');

const core = require(path.join(V4_DIR, 'app.js'));
const v3MenuBuf = fs.readFileSync(path.join(V3_DIR, 'menu-data.json'));
const v4MenuBuf = fs.readFileSync(path.join(V4_DIR, 'menu-data.json'));
const v4Html = fs.readFileSync(path.join(V4_DIR, 'index.html'), 'utf8');
const v4AppJs = fs.readFileSync(path.join(V4_DIR, 'app.js'), 'utf8');
const v4SwJs = fs.readFileSync(path.join(V4_DIR, 'service-worker.js'), 'utf8');
const v4Manifest = JSON.parse(fs.readFileSync(path.join(V4_DIR, 'manifest.json'), 'utf8'));

function sha256(buf: Buffer): string {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function walkFiles(dir: string, base = dir): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, base));
    } else {
      out.push('./' + path.relative(base, full).replace(/\\/g, '/'));
    }
  }
  return out.sort();
}

test('V4 menu-data.json is byte-for-byte identical to V3 baseline (27 categories, 181 dishes, exact prices & MRP)', () => {
  assert.equal(sha256(v4MenuBuf), sha256(v3MenuBuf), 'V4 menu-data.json drifted from V3');
  const raw = JSON.parse(v4MenuBuf.toString('utf8'));
  const normalized = core.normalizeMenuData(raw);

  assert.equal(normalized.categories.length, 27);
  assert.equal(normalized.items.length, 181);

  const mrpItems = normalized.items.filter((i: { priceType: string }) => i.priceType === 'MRP');
  assert.equal(mrpItems.length, 3);
  assert.deepEqual(
    mrpItems.map((i: { id: string }) => i.id),
    ['dish-9', 'dish-180', 'dish-181']
  );

  const fixedItems = normalized.items.filter(
    (i: { priceType: string; price: number | null }) =>
      i.priceType === 'fixed' && typeof i.price === 'number' && i.price > 0
  );
  assert.equal(fixedItems.length, 178);
});

test('V4 app.js contains zero unsafe DOM sinks or dynamic code evaluation', () => {
  const forbiddenPatterns: Array<[string, RegExp]> = [
    ['innerHTML', /\.innerHTML\b/],
    ['outerHTML', /\.outerHTML\b/],
    ['insertAdjacentHTML', /\.insertAdjacentHTML\b/],
    ['document.write', /document\.write\b/],
    ['eval()', /\beval\s*\(/],
    ['new Function', /\bnew\s+Function\s*\(/]
  ];
  for (const [label, regex] of forbiddenPatterns) {
    assert.equal(regex.test(v4AppJs), false, `Forbidden pattern found in V4 app.js: ${label}`);
  }
});

test('V4 index.html enforces strict Content-Security-Policy, referrer policy, and zero duplicate IDs', () => {
  assert.match(v4Html, /<meta\s+name="referrer"\s+content="strict-origin-when-cross-origin"/i);
  assert.match(v4Html, /<meta\s+http-equiv="Content-Security-Policy"/i);
  assert.match(v4Html, /script-src\s+'self'/i);
  assert.match(v4Html, /object-src\s+'none'/i);

  const ids = [...v4Html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  const seen = new Set<string>();
  const duplicates: string[] = [];
  for (const id of ids) {
    if (seen.has(id)) duplicates.push(id);
    seen.add(id);
  }
  assert.deepEqual(duplicates, [], `Duplicate IDs found: ${duplicates.join(', ')}`);

  // Every target="_blank" link must include rel="noopener noreferrer"
  const blankLinks = [...v4Html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/gi)].map(m => m[0]);
  assert.ok(blankLinks.length >= 4, 'Expected external target="_blank" links');
  for (const tag of blankLinks) {
    assert.match(tag, /rel="noopener noreferrer"/i, `Missing noopener noreferrer on ${tag}`);
  }
});

test('V4 input sanitization strips control characters and preserves exact WhatsApp/tel destinations', () => {
  const dirty = '  Aarav\x00\x07\x1F\r\nSharma  ';
  assert.equal(core.sanitizeText(dirty, 80), 'Aarav\nSharma');

  const raw = JSON.parse(v4MenuBuf.toString('utf8'));
  const normalized = core.normalizeMenuData(raw);
  const msg = core.buildOrderMessage({
    cartObj: { 'dish-127': 2, 'dish-180': 1 },
    items: normalized.items,
    customer: {
      name: '<img src=x onerror=alert(1)>\x00',
      phone: '9876543210',
      orderType: 'Home Delivery',
      address: 'Near Badi Nahar\x07, Malpura',
      landmark: 'Katara Market',
      instructions: 'Extra spicy\x1B'
    }
  });
  assert.equal(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(msg), false);
  assert.match(msg, /Priced items subtotal: ₹400/);
  assert.match(msg, /MRP items: 1 unit\(s\)/);

  const waUrl = core.buildWhatsAppUrl(msg);
  assert.ok(waUrl.startsWith('https://wa.me/9368576483?text='));

  // All WhatsApp URLs in V4 index.html must exclusively point to 9368576483
  const waLinks = [...v4Html.matchAll(/https:\/\/wa\.me\/(\d+)/g)].map(m => m[1]);
  assert.ok(waLinks.length >= 4);
  for (const num of waLinks) {
    assert.equal(num, '9368576483');
  }

  // Telephone links preserved
  assert.doesNotMatch(v4Html, new RegExp(['936857', '6489'].join('')));
  assert.match(v4Html, /href="tel:8104689152"/);
});

test('V4 has zero broken references, zero orphaned assets, and clean SW cache versioning', () => {
  const allFiles = new Set(walkFiles(V4_DIR));
  const referenced = new Set<string>([
    './index.html',
    './README.md',
    './service-worker.js',
    './menu-data.json'
  ]);

  // Extract local ./ references from index.html
  for (const match of v4Html.matchAll(/(?:href|src|imagesrcset|srcset)="([^"]+)"/g)) {
    const val = match[1];
    for (const token of val.split(',')) {
      const candidate = token.trim().split(/\s+/)[0];
      if (candidate.startsWith('./')) {
        assert.ok(allFiles.has(candidate), `Missing asset referenced in index.html: ${candidate}`);
        referenced.add(candidate);
      }
    }
  }

  // Extract manifest icons
  assert.ok(Array.isArray(v4Manifest.icons) && v4Manifest.icons.length >= 4);
  for (const icon of v4Manifest.icons) {
    assert.ok(allFiles.has(icon.src), `Missing icon referenced in manifest.json: ${icon.src}`);
    referenced.add(icon.src);
  }

  // Extract service worker CORE list and verify version bump
  assert.match(v4SwJs, /v4-prod-\d+/);
  const coreMatch = v4SwJs.match(/const\s+CORE\s*=\s*\[([\s\S]*?)\];/);
  assert.ok(coreMatch, 'Service worker CORE array not found');
  const coreEntries = [...coreMatch[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  assert.ok(coreEntries.length >= 30);
  for (const entry of coreEntries) {
    if (entry === './') continue;
    assert.ok(allFiles.has(entry), `Missing asset in SW CORE: ${entry}`);
    referenced.add(entry);
  }

  // Verify zero orphaned files in V4 release folder
  const orphans = [...allFiles].filter(f => !referenced.has(f));
  assert.deepEqual(orphans, [], `Orphaned unreferenced files in V4: ${orphans.join(', ')}`);
});

test('V4 Share via QR Code button, modal, PWA URL resolver, and ISO QR matrix generator work cleanly', () => {
  assert.match(v4Html, /id="shareQrBtn"[^>]*>Share via QR Code<\/button>/);
  assert.match(v4Html, /id="qrShareModal"/);
  assert.match(v4Html, /id="qrCodeContainer"/);

  const normalizedUrl = core.getPwaShareUrl(
    'https://wonderworldindia.github.io/WONDER-WORLD-BUSINESS-HUB/businesses/vansh-cuisine-360-v4/index.html?ref=1#home'
  );
  assert.equal(
    normalizedUrl,
    'https://wonderworldindia.github.io/WONDER-WORLD-BUSINESS-HUB/businesses/vansh-cuisine-360-v4/'
  );

  // Version 1 (21x21) for short URL, Version 6 (41x41) for 91-byte GitHub Pages PWA URL
  const small = core.generateQrMatrix('https://a.co');
  assert.equal(small.length, 21);

  const prodMatrix = core.generateQrMatrix(normalizedUrl);
  const n = prodMatrix.length;
  assert.equal(n, 41, 'Expected Version 6-M (41x41) matrix for 91-byte PWA URL');
  assert.ok(prodMatrix.every((row: boolean[]) => row.length === n));

  // Verify top-left, top-right, bottom-left 7x7 finder corners & dark module
  assert.equal(prodMatrix[0][0], true);
  assert.equal(prodMatrix[3][3], true);
  assert.equal(prodMatrix[1][1], false);
  assert.equal(prodMatrix[0][n - 1], true);
  assert.equal(prodMatrix[n - 1][0], true);
  assert.equal(prodMatrix[n - 8][8], true, 'Fixed dark module must be dark');

  // Verify accessible event listeners & focus management hooks for shareQrBtn / qrModalClose
  assert.match(v4AppJs, /\$\('shareQrBtn'\)\.addEventListener\('click',\s*openQrModal\)/);
  assert.match(v4AppJs, /\$\('qrModalClose'\)\.addEventListener\('click',\s*closeQrModal\)/);
  assert.match(v4AppJs, /aria-haspopup/);
  assert.match(v4AppJs, /aria-expanded/);
  assert.match(v4AppJs, /el\.inert\s*=\s*true/);
  assert.match(v4AppJs, /restoreTarget\.focus\(\)/);
});
