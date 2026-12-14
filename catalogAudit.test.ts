import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { MENU_ITEMS } from '../data/menuCatalog.ts';
import {
  computeImageAudit,
  filterBirthdayStoreItems,
} from './catalogAudit.ts';
import {
  getFolderForProduct,
  isSafeImagePath,
  validateProductDraft,
} from './blueprintValidation.ts';

test('master catalog has 181 products with unique image paths, existing disk assets, and zero duplicate hashes', () => {
  assert.equal(MENU_ITEMS.length, 181);
  const audit = computeImageAudit(MENU_ITEMS);
  assert.equal(audit.totalProducts, 181);
  assert.equal(audit.missingCount, 0);
  assert.equal(audit.duplicateCount, 0);
  assert.equal(audit.aiGeneratedCount, 6);
  assert.equal(audit.verifiedPhotoCount, 8);
  assert.equal(audit.pendingCount, 167);
  assert.equal(audit.verifiedTotalCount, 14);

  const hashes = new Set<string>();
  for (const item of MENU_ITEMS) {
    const rel = item.img.replace(/^\//, '');
    const full = path.resolve(process.cwd(), 'public', rel);
    assert.ok(fs.existsSync(full), `Missing asset on disk: ${full}`);
    const digest = crypto.createHash('md5').update(fs.readFileSync(full)).digest('hex');
    assert.equal(hashes.has(digest), false, `Duplicate hash for product #${item.id}`);
    hashes.add(digest);
  }
});

test('computeImageAudit detects duplicates, missing paths, and broken product IDs', () => {
  const sample = [
    { ...MENU_ITEMS[0] },
    { ...MENU_ITEMS[1], img: MENU_ITEMS[0].img }, // duplicate image
    { ...MENU_ITEMS[2], img: 'bad-path.png' }, // invalid/missing path
  ];
  const audit = computeImageAudit(sample, [MENU_ITEMS[0].id]);
  assert.equal(audit.duplicateCount, 1);
  assert.equal(audit.missingCount, 1);
  assert.equal(audit.brokenCount, 1);
  assert.deepEqual(audit.duplicateGroups[0].productIds, [MENU_ITEMS[0].id, MENU_ITEMS[1].id]);
});

test('filterBirthdayStoreItems accurately separates cakes, chocolates, pastries, kits, and accessories', () => {
  const blackForest = filterBirthdayStoreItems(MENU_ITEMS, 'black_forest');
  assert.ok(blackForest.length >= 2);
  assert.ok(blackForest.every((i) => i.en.toLowerCase().includes('black forest')));

  const dairyMilk = filterBirthdayStoreItems(MENU_ITEMS, 'dairymilk_gifts');
  assert.equal(dairyMilk.length, 6);
  assert.ok(dairyMilk.every((i) => i.cat === 'dairymilk'));

  const kits = filterBirthdayStoreItems(MENU_ITEMS, 'party_kits');
  assert.ok(kits.some((i) => i.id === 165));
  assert.ok(kits.some((i) => i.id === 172));

  const accessories = filterBirthdayStoreItems(MENU_ITEMS, 'birthday_accessories');
  assert.ok(accessories.some((i) => i.id === 166));
  assert.ok(accessories.every((i) => i.cat === 'birthday_store'));

  const oreoSearch = filterBirthdayStoreItems(MENU_ITEMS, 'all', 'oreo');
  assert.ok(oreoSearch.some((i) => i.id === 153));
  assert.ok(oreoSearch.some((i) => i.id === 158));
  assert.ok(oreoSearch.some((i) => i.id === 163));
});

test('validateProductDraft and path helpers enforce firebase-blueprint constraints', () => {
  const good = validateProductDraft({
    cat: 'cakes',
    en: 'Belgian Dark Chocolate Cake',
    hi: 'बेल्जियन चॉकलेट केक',
    price: 420,
    star: true,
    desc: 'Rich eggless dark chocolate sponge layered with ganache.',
    isCelebration: true,
  });
  assert.equal(good.ok, true);
  assert.equal(good.sanitized?.price, 420);

  const bad = validateProductDraft({
    cat: 'BAD!',
    en: 'A',
    hi: '',
    price: 0,
    star: false,
    desc: 'No',
    img: '../etc/passwd',
    isCelebration: false,
  });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.length >= 3);

  assert.equal(isSafeImagePath('/assets/products/cakes/146-test.jpg'), true);
  assert.equal(isSafeImagePath('/assets/../secret.txt'), false);
  assert.equal(isSafeImagePath('javascript:alert(1)'), false);
  assert.equal(getFolderForProduct({ id: 164, cat: 'dairymilk', en: 'Bouquet' }), 'chocolates');
  assert.equal(getFolderForProduct({ id: 165, cat: 'birthday_store', en: 'Decor Combo Kit' }), 'birthday-kits');
});
