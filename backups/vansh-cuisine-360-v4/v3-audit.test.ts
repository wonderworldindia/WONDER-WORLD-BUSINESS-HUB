import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const V3_DIR = path.resolve(process.cwd(), 'businesses/vansh-cuisine-360-v3');
const core = require(path.join(V3_DIR, 'app.js'));

const html = fs.readFileSync(path.join(V3_DIR, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(V3_DIR, 'style.css'), 'utf8');
const jsSource = fs.readFileSync(path.join(V3_DIR, 'app.js'), 'utf8');
const menuRaw = JSON.parse(fs.readFileSync(path.join(V3_DIR, 'menu-data.json'), 'utf8'));
const manifest = JSON.parse(fs.readFileSync(path.join(V3_DIR, 'manifest.json'), 'utf8'));
const swSource = fs.readFileSync(path.join(V3_DIR, 'service-worker.js'), 'utf8');

test('menu-data.json integrity: 27 categories, 181 unique items, valid prices', () => {
  const menu = core.normalizeMenuData(menuRaw);
  assert.equal(menu.categories.length, 27);
  assert.equal(menu.items.length, 181);

  const ids = new Set<string>();
  const catSet = new Set(menu.categories);
  for (const item of menu.items) {
    assert.ok(!ids.has(item.id), `Duplicate dish id: ${item.id}`);
    ids.add(item.id);
    assert.ok(catSet.has(item.category), `Unknown category: ${item.category}`);
    assert.ok(item.name.trim().length > 0, `Empty dish name for ${item.id}`);
    if (item.priceType === 'MRP') {
      assert.equal(item.price, null);
    } else {
      assert.equal(item.priceType, 'fixed');
      assert.equal(typeof item.price, 'number');
      assert.ok(item.price > 0, `Invalid price for ${item.id}`);
    }
  }
});

test('HTML has zero duplicate IDs and balanced core tags', () => {
  const idMatches = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  const seen = new Set<string>();
  const duplicates: string[] = [];
  for (const id of idMatches) {
    if (seen.has(id)) duplicates.push(id);
    seen.add(id);
  }
  assert.deepEqual(duplicates, [], `Duplicate IDs found: ${duplicates.join(', ')}`);
  assert.ok(html.includes('<!doctype html>'));
  assert.ok(html.includes('</html>'));
});

test('All image, srcset, icon, stylesheet, and manifest paths in HTML exist on disk', () => {
  const assetRefs: string[] = [];
  for (const m of html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)) {
    assetRefs.push(m[1]);
  }
  for (const m of html.matchAll(/(?:srcset|imagesrcset)="([^"]+)"/g)) {
    for (const part of m[1].split(',')) {
      const url = part.trim().split(/\s+/)[0];
      if (url.startsWith('./')) assetRefs.push(url);
    }
  }
  assert.ok(assetRefs.length >= 25, 'Expected responsive image and asset references');
  for (const rel of assetRefs) {
    const resolved = path.resolve(V3_DIR, rel);
    assert.ok(fs.existsSync(resolved), `Missing referenced asset: ${rel}`);
  }
});

test('All 12 required photographic food categories exist and map to valid menu categories', () => {
  const menu = core.normalizeMenuData(menuRaw);
  const catSet = new Set(menu.categories);
  const requiredCards = [
    'Burger',
    'Pizza',
    'Pasta',
    'Sandwich',
    'Momos',
    'Milk Shakes',
    'Dosa',
    'Main Course',
    'Thali',
    'Rice & Biryani',
    'Cakes Without Egg',
    'Mocktails'
  ];
  for (const cat of requiredCards) {
    assert.ok(catSet.has(cat), `Category missing in menu-data.json: ${cat}`);
    assert.ok(html.includes(`data-category="${cat}"`), `Homepage missing category card for: ${cat}`);
  }
});

test('Today Special Recommendations use exact menu-data.json prices only', () => {
  const menu = core.normalizeMenuData(menuRaw);
  const byId = new Map<string, { id: string; price: number | null; name: string }>(
    menu.items.map((i: { id: string; price: number | null; name: string }) => [i.id, i])
  );
  for (const spec of core.FEATURED_SPECIALS) {
    const dish = byId.get(spec.id);
    assert.ok(dish, `Featured special ${spec.id} missing from menu-data.json`);
    assert.ok(
      html.includes(`data-dish-id="${spec.id}"`),
      `HTML missing featured dish card ${spec.id}`
    );
    assert.ok(
      html.includes(`₹${dish.price}`),
      `HTML missing exact menu price ₹${dish.price} for ${dish.name}`
    );
  }
  // Ensure old invented V3 prices are completely gone
  assert.ok(!html.includes('Cheese Burst Pizza'), 'Invented dish Cheese Burst Pizza must not appear');
  assert.ok(!html.includes('₹249'), 'Invented price ₹249 must not appear');
  assert.ok(!html.includes('₹220'), 'Invented price ₹220 must not appear');
});

test('WhatsApp links exclusively use https://wa.me/918104689152 and tel links preserved', () => {
  const waMatches = [...html.matchAll(/https:\/\/wa\.me\/[0-9]+/g)].map(m => m[0]);
  assert.ok(waMatches.length >= 4, 'Expected WhatsApp CTAs across homepage and party view');
  for (const url of waMatches) {
    assert.equal(url, 'https://wa.me/918104689152', `Wrong WhatsApp destination: ${url}`);
  }
  assert.equal(core.WA_BASE_URL, 'https://wa.me/918104689152');
  assert.ok(!html.includes('919368576489'), 'Old WhatsApp number must not appear in HTML');
  assert.ok(!jsSource.includes('919368576489'), 'Old WhatsApp number must not appear in app.js');
  assert.ok(html.includes('href="tel:9368576489"'), 'Telephone link 9368576489 must be preserved');
  assert.ok(html.includes('href="tel:8104689152"'), 'Telephone link 8104689152 must be preserved');
});

test('Cart math, MRP handling, invalid entry cleanup, and WhatsApp order/party builders', () => {
  const menu = core.normalizeMenuData(menuRaw);

  // Cleanup removes invalid IDs, zero/negative, non-integers
  const cleaned = core.cleanCartEntries(
    { 'dish-18': 2, 'dish-180': 1, 'nonexistent': 3, 'dish-1': 0, 'dish-2': -1, 'dish-3': 1.5 },
    menu.items
  );
  assert.equal(cleaned.changed, true);
  assert.deepEqual(cleaned.cart, { 'dish-18': 2, 'dish-180': 1 });

  // Subtotal: 2 * ₹190 (Indo Masala Paneer Pizza) = ₹380, plus 1 MRP item (Soft Drinks)
  const totals = core.computeCartTotals(cleaned.cart, menu.items);
  assert.equal(totals.units, 3);
  assert.equal(totals.fixedTotal, 380);
  assert.equal(totals.mrpUnits, 1);

  const orderMsg = core.buildOrderMessage({
    cartObj: cleaned.cart,
    items: menu.items,
    customer: {
      name: 'Aarav Sharma',
      phone: '9876543210',
      orderType: 'Home Delivery',
      address: 'Katara Market, Malpura',
      landmark: 'Near Badi Nahar',
      instructions: 'Extra oregano'
    }
  });
  assert.ok(orderMsg.includes('Indo Masala Paneer Pizza (8 inches) × 2 = ₹380'));
  assert.ok(orderMsg.includes('Soft Drinks (MRP) × 1 = MRP to confirm'));
  assert.ok(orderMsg.includes('Priced items subtotal: ₹380'));

  const waOrderUrl = core.buildWhatsAppUrl(orderMsg);
  assert.ok(waOrderUrl.startsWith('https://wa.me/918104689152?text='));

  const partyMsg = core.buildPartyMessage({
    name: 'Priya Verma',
    phone: '8123456789',
    type: 'Birthday Party',
    date: '2026-12-15',
    guests: '60',
    needs: 'Eggless Black Forest Cake + Deluxe Thali'
  });
  assert.ok(partyMsg.includes('PARTY / FUNCTION ENQUIRY'));
  assert.ok(partyMsg.includes('Birthday Party'));
  assert.ok(core.buildWhatsAppUrl(partyMsg).startsWith('https://wa.me/918104689152?text='));

  // Phone validation
  assert.equal(core.isValidIndianPhone('9876543210'), true);
  assert.equal(core.isValidIndianPhone('5123456789'), false);
  assert.equal(core.isValidIndianPhone('98765'), false);
});

test('Manifest and Service Worker cache list integrity', () => {
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.short_name.length <= 12);
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 3);
  for (const icon of manifest.icons) {
    assert.ok(icon.purpose !== 'any maskable', 'Separate any and maskable purposes');
    const resolved = path.resolve(V3_DIR, icon.src);
    assert.ok(fs.existsSync(resolved), `Missing manifest icon: ${icon.src}`);
  }

  assert.ok(swSource.includes("PREFIX = 'vansh-cuisine-360-v3-'"));
  const swPaths = [...swSource.matchAll(/'(\.\/[^']+)'/g)].map(m => m[1]);
  assert.ok(swPaths.length >= 30, 'Expected WebP assets in service worker CORE cache');
  for (const p of swPaths) {
    if (p === './') continue;
    const resolved = path.resolve(V3_DIR, p);
    assert.ok(fs.existsSync(resolved), `Service worker caches missing path: ${p}`);
  }

  // Verify all 5 theme selectors exist in CSS
  for (const theme of ['obsidian-ember', 'emerald-darbar', 'burgundy-velvet', 'ivory-palace']) {
    assert.ok(css.includes(`[data-theme="${theme}"]`), `Missing theme CSS block: ${theme}`);
  }
});
