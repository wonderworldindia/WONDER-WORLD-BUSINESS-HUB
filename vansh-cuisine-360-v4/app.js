'use strict';

const WA_NUMBER = '9368576483';
const WA_BASE_URL = `https://wa.me/${WA_NUMBER}`;
const ALLOWED_THEMES = ['royal-gold', 'obsidian-ember', 'emerald-darbar', 'burgundy-velvet', 'ivory-palace'];

// Featured dishes mapped strictly to real menu-data.json IDs (never invent prices)
const FEATURED_SPECIALS = [
  { id: 'dish-151', image: './cat-main-course.webp', imageSm: './cat-main-course-sm.webp' },
  { id: 'dish-18', image: './cat-pizza.webp', imageSm: './cat-pizza-sm.webp' },
  { id: 'dish-127', image: './cat-thali.webp', imageSm: './cat-thali-sm.webp' },
  { id: 'dish-175', image: './cat-rice-biryani.webp', imageSm: './cat-rice-biryani-sm.webp' }

];

// Existing V4 category photography is reused for menu cards.
// Images are illustrative category photos, not claimed to be exact dish photos.
const MENU_CATEGORY_IMAGES = {
  'Burger': 'cat-burger',
  'Pizza': 'cat-pizza',
  'Pasta': 'cat-pasta',
  'Sides': 'cat-main-course',
  'Veg. Hot Dog': 'cat-sandwich',
  'Between the Breads': 'cat-sandwich',
  'Sandwich': 'cat-sandwich',
  'Soup': 'cat-main-course',
  'Starters': 'cat-main-course',
  'Pav Bhaji': 'cat-main-course',
  'Dosa': 'cat-dosa',
  'Main Course': 'cat-main-course',
  'Wholesome Meals': 'cat-thali',
  'Coffee': 'cat-mocktails',
  'Milk Shakes': 'cat-milkshakes',
  'Mocktails': 'cat-mocktails',
  'Special Kulhad Lassi': 'cat-milkshakes',
  'Juice': 'cat-mocktails',
  'Cakes Without Egg': 'cat-eggless-cakes',
  'Naan Plate': 'cat-main-course',
  'Thali': 'cat-thali',
  'Papad & Sides': 'cat-thali',
  'Momos': 'cat-momos',
  'Indian Food': 'cat-main-course',
  'Breads': 'cat-main-course',
  'Rice & Biryani': 'cat-rice-biryani',
  'Beverages': 'cat-mocktails'
};

function getMenuCategoryImage(category) {
  const stem = MENU_CATEGORY_IMAGES[category] || 'cat-main-course';
  return { full: `./${stem}.webp`, small: `./${stem}-sm.webp` };
}

// ==================== PURE CORE LOGIC (Exported for Unit Testing) ====================

function formatMoney(n) {
  return '₹' + Number(n || 0).toLocaleString('en-IN');
}

function normalizeMenuData(raw) {
  if (!raw || !Array.isArray(raw.categories) || !Array.isArray(raw.items)) {
    throw new Error('Invalid menu data');
  }
  const items = raw.items.map(entry => {
    if (Array.isArray(entry)) {
      const [id, category, name, price, priceType, sourcePage, verify] = entry;
      return { id, category, name, price, priceType, sourcePage, verify: Boolean(verify) };
    }
    return {
      id: entry.id,
      category: entry.category,
      name: entry.name,
      price: entry.price,
      priceType: entry.priceType,
      sourcePage: entry.sourcePage,
      verify: Boolean(entry.verify)
    };
  });
  return {
    restaurant: raw.restaurant || 'VANSH CUISINE 360',
    currency: raw.currency || 'INR',
    categories: raw.categories.slice(),
    items
  };
}

function filterAndSortMenu(items, { category = 'All', query = '', sort = 'default' } = {}) {
  const q = String(query || '').trim().toLowerCase();
  const list = items
    .map((item, idx) => ({ ...item, _idx: idx }))
    .filter(item => {
      const catOk = category === 'All' || item.category === category;
      const queryOk = !q || `${item.name} ${item.category}`.toLowerCase().includes(q);
      return catOk && queryOk;
    });

  if (sort === 'low') {
    list.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
  } else if (sort === 'high') {
    list.sort((a, b) => (b.price ?? -Infinity) - (a.price ?? -Infinity));
  } else if (sort === 'az') {
    list.sort((a, b) => a.name.localeCompare(b.name));
  }
  return list;
}

function cleanCartEntries(cartObj, items) {
  const validIds = new Set(items.map(item => item.id));
  const cleaned = {};
  let changed = false;
  for (const [id, qty] of Object.entries(cartObj || {})) {
    if (validIds.has(id) && Number.isInteger(qty) && qty > 0) {
      cleaned[id] = qty;
    } else {
      changed = true;
    }
  }
  return { cart: cleaned, changed };
}

function computeCartTotals(cartObj, items) {
  const itemMap = new Map(items.map(item => [item.id, item]));
  let units = 0;
  let fixedTotal = 0;
  let mrpUnits = 0;
  const lines = [];

  for (const [id, qty] of Object.entries(cartObj || {})) {
    const item = itemMap.get(id);
    if (!item || !Number.isInteger(qty) || qty <= 0) continue;
    units += qty;
    if (item.priceType === 'MRP') {
      mrpUnits += qty;
      lines.push({ item, qty, lineTotal: null });
    } else {
      const lineTotal = Number(item.price) * qty;
      fixedTotal += lineTotal;
      lines.push({ item, qty, lineTotal });
    }
  }

  return { units, fixedTotal, mrpUnits, lines };
}

function isValidIndianPhone(phone) {
  return /^[6-9]\d{9}$/.test(String(phone || '').trim());
}

function getTodayISODate(now = new Date()) {
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function sanitizeText(val, maxLen = 500) {
  return String(val ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function buildOrderMessage({ cartObj, items, customer }) {
  const totals = computeCartTotals(cartObj, items);
  const itemLines = totals.lines.map(({ item, qty, lineTotal }) =>
    `${item.name} × ${qty} = ${item.priceType === 'MRP' ? 'MRP to confirm' : formatMoney(lineTotal)}`
  );
  const rawOrderType = sanitizeText(customer.orderType, 40);
  const orderType = ['Takeaway / Pickup', 'Dine-in / Table Service'].includes(rawOrderType) ? rawOrderType : 'Home Delivery';
  const tableNumber = orderType === 'Dine-in / Table Service' ? sanitizeText(customer.tableNumber, 3) : '';
  const address = orderType === 'Home Delivery' ? sanitizeText(customer.address, 300) : (orderType === 'Dine-in / Table Service' ? `Restaurant — Table ${tableNumber || 'to be assigned'}` : 'Takeaway');
  const landmark = sanitizeText(customer.landmark, 120) || '—';
  const instructions = sanitizeText(customer.instructions, 300) || '—';

  return [
    'VANSH CUISINE 360 — ORDER REQUEST',
    `Customer: ${sanitizeText(customer.name, 80)}`,
    `Mobile: ${sanitizeText(customer.phone, 20)}`,
    `Order type: ${orderType}`,
    ...(tableNumber ? [`Table: ${tableNumber}`] : []),
    `Address: ${address}`,
    `Landmark: ${landmark}`,
    '',
    'ITEMS',
    itemLines.join('\n'),
    '',
    `Priced items subtotal: ${formatMoney(totals.fixedTotal)}`,
    `MRP items: ${totals.mrpUnits ? `${totals.mrpUnits} unit(s) — actual MRP to be confirmed` : 'None'}`,
    `Special instructions: ${instructions}`,
    '',
    'Order request prepared — waiting for restaurant confirmation. Delivery charges/taxes, availability and final bill to be confirmed by restaurant.'
  ].join('\n');
}

function buildPartyMessage(enquiry) {
  return [
    'VANSH CUISINE 360 — PARTY / FUNCTION ENQUIRY',
    `Name: ${sanitizeText(enquiry.name, 80)}`,
    `Mobile: ${sanitizeText(enquiry.phone, 20)}`,
    `Function: ${sanitizeText(enquiry.type, 60)}`,
    `Date: ${sanitizeText(enquiry.date, 20)}`,
    `Guests: ${sanitizeText(enquiry.guests, 10)}`,
    `Requirements: ${sanitizeText(enquiry.needs, 500) || '—'}`,
    '',
    'Enquiry only. Date availability and package details require restaurant confirmation.'
  ].join('\n');
}

function buildWhatsAppUrl(message) {
  return `${WA_BASE_URL}?text=${encodeURIComponent(message)}`;
}

function getCategorySummary(items, categoryName) {
  const matches = items.filter(item => item.category === categoryName);
  const priced = matches.filter(item => item.priceType !== 'MRP' && typeof item.price === 'number');
  const minPrice = priced.length ? Math.min(...priced.map(item => item.price)) : null;
  return { count: matches.length, minPrice };
}

function getPwaShareUrl(href) {
  const raw = href || (typeof window !== 'undefined' && window.location ? window.location.href : '');
  if (!raw) return 'https://wonderworldindia.github.io/WONDER-WORLD-BUSINESS-HUB/businesses/vansh-cuisine-360-v4/';
  try {
    return new URL('./', raw).href;
  } catch {
    return raw;
  }
}

// Pure ISO/IEC 18004 QR Code Matrix Generator (Byte mode, Error Correction Level M, Versions 1-10)
const QR_VERSIONS_M = [
  null,
  { data: 16, ec: 10, g1: 1, d1: 16, g2: 0, d2: 0, align: [] },
  { data: 28, ec: 16, g1: 1, d1: 28, g2: 0, d2: 0, align: [6, 18] },
  { data: 44, ec: 26, g1: 1, d1: 44, g2: 0, d2: 0, align: [6, 22] },
  { data: 64, ec: 18, g1: 2, d1: 32, g2: 0, d2: 0, align: [6, 26] },
  { data: 86, ec: 24, g1: 2, d1: 43, g2: 0, d2: 0, align: [6, 30] },
  { data: 108, ec: 16, g1: 4, d1: 27, g2: 0, d2: 0, align: [6, 34] },
  { data: 124, ec: 18, g1: 4, d1: 31, g2: 0, d2: 0, align: [6, 22, 38] },
  { data: 154, ec: 22, g1: 2, d1: 38, g2: 2, d2: 39, align: [6, 24, 42] },
  { data: 182, ec: 22, g1: 3, d1: 36, g2: 2, d2: 37, align: [6, 26, 46] },
  { data: 216, ec: 26, g1: 4, d1: 43, g2: 1, d2: 44, align: [6, 28, 50] }
];

const QR_GF_EXP = new Uint8Array(512);
const QR_GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    QR_GF_EXP[i] = x;
    QR_GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11D;
  }
  for (let i = 255; i < 512; i++) {
    QR_GF_EXP[i] = QR_GF_EXP[i - 255];
  }
})();

function qrGfMul(a, b) {
  return a === 0 || b === 0 ? 0 : QR_GF_EXP[QR_GF_LOG[a] + QR_GF_LOG[b]];
}

function qrRsComputeRemainder(data, ecLen) {
  let gen = [1];
  for (let i = 0; i < ecLen; i++) {
    const next = new Array(gen.length + 1).fill(0);
    const factor = QR_GF_EXP[i];
    for (let j = 0; j < gen.length; j++) {
      next[j] ^= gen[j];
      next[j + 1] ^= qrGfMul(gen[j], factor);
    }
    gen = next;
  }
  const rem = new Array(ecLen).fill(0);
  for (let i = 0; i < data.length; i++) {
    const lead = data[i] ^ rem.shift();
    rem.push(0);
    if (lead !== 0) {
      for (let j = 0; j < ecLen; j++) {
        rem[j] ^= qrGfMul(gen[j + 1], lead);
      }
    }
  }
  return rem;
}

function qrMaskCondition(mask, r, c) {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return false;
  }
}

function qrPenaltyScore(modules) {
  const n = modules.length;
  let score = 0;

  // N1: 5+ consecutive same-colored modules in row/col
  for (let r = 0; r < n; r++) {
    let runColor = modules[r][0];
    let runLen = 1;
    for (let c = 1; c < n; c++) {
      if (modules[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runColor = modules[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
  }
  for (let c = 0; c < n; c++) {
    let runColor = modules[0][c];
    let runLen = 1;
    for (let r = 1; r < n; r++) {
      if (modules[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runColor = modules[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
  }

  // N2: 2x2 same-color blocks
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const col = modules[r][c];
      if (col === modules[r][c + 1] && col === modules[r + 1][c] && col === modules[r + 1][c + 1]) {
        score += 3;
      }
    }
  }

  // N3: Finder-like 1:1:3:1:1 patterns preceded/followed by 4 light modules
  const isPat = (arr, i) => {
    const a = arr[i] && !arr[i + 1] && arr[i + 2] && arr[i + 3] && arr[i + 4] && !arr[i + 5] && arr[i + 6] && !arr[i + 7] && !arr[i + 8] && !arr[i + 9] && !arr[i + 10];
    const b = !arr[i] && !arr[i + 1] && !arr[i + 2] && !arr[i + 3] && arr[i + 4] && !arr[i + 5] && arr[i + 6] && arr[i + 7] && arr[i + 8] && !arr[i + 9] && arr[i + 10];
    return a || b;
  };
  for (let r = 0; r < n; r++) {
    for (let c = 0; c <= n - 11; c++) {
      if (isPat(modules[r], c)) score += 40;
    }
  }
  for (let c = 0; c < n; c++) {
    const colArr = modules.map(row => row[c]);
    for (let r = 0; r <= n - 11; r++) {
      if (isPat(colArr, r)) score += 40;
    }
  }

  // N4: Dark module ratio balance
  let dark = 0;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (modules[r][c]) dark++;
    }
  }
  const pct = (dark * 100) / (n * n);
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return score;
}

function generateQrMatrix(text) {
  const bytes = typeof TextEncoder !== 'undefined'
    ? Array.from(new TextEncoder().encode(String(text || '')))
    : Array.from(Buffer.from(String(text || ''), 'utf8'));

  let version = 0;
  for (let v = 1; v < QR_VERSIONS_M.length; v++) {
    const countBits = v <= 9 ? 8 : 16;
    if (4 + countBits + bytes.length * 8 <= QR_VERSIONS_M[v].data * 8) {
      version = v;
      break;
    }
  }
  if (!version) {
    throw new Error('QR payload exceeds supported version 10 capacity');
  }

  const spec = QR_VERSIONS_M[version];
  const size = version * 4 + 17;
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, version <= 9 ? 8 : 16);
  for (const b of bytes) pushBits(b, 8);

  const capBits = spec.data * 8;
  pushBits(0, Math.min(4, capBits - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const dataCodewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    dataCodewords.push(byte);
  }
  for (let padIdx = 0; dataCodewords.length < spec.data; padIdx++) {
    dataCodewords.push(padIdx % 2 === 0 ? 0xEC : 0x11);
  }

  // Split into RS blocks and interleave data + EC codewords
  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (let i = 0; i < spec.g1; i++) {
    const blk = dataCodewords.slice(offset, offset + spec.d1);
    offset += spec.d1;
    dataBlocks.push(blk);
    ecBlocks.push(qrRsComputeRemainder(blk, spec.ec));
  }
  for (let i = 0; i < spec.g2; i++) {
    const blk = dataCodewords.slice(offset, offset + spec.d2);
    offset += spec.d2;
    dataBlocks.push(blk);
    ecBlocks.push(qrRsComputeRemainder(blk, spec.ec));
  }

  const interleaved = [];
  const maxDataLen = Math.max(spec.d1, spec.d2);
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of dataBlocks) {
      if (i < blk.length) interleaved.push(blk[i]);
    }
  }
  for (let i = 0; i < spec.ec; i++) {
    for (const ec of ecBlocks) {
      interleaved.push(ec[i]);
    }
  }

  // Build function-pattern skeleton
  const baseModules = Array.from({ length: size }, () => new Array(size).fill(false));
  const isFunction = Array.from({ length: size }, () => new Array(size).fill(false));
  const setFn = (r, c, dark) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    baseModules[r][c] = Boolean(dark);
    isFunction[r][c] = true;
  };

  // Finder patterns + separators
  const drawFinder = (top, left) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const dark =
          dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFn(top + dr, left + dc, dark);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFn(6, i, i % 2 === 0);
    setFn(i, 6, i % 2 === 0);
  }

  // Alignment patterns
  for (const rCenter of spec.align) {
    for (const cCenter of spec.align) {
      if (
        (rCenter <= 8 && cCenter <= 8) ||
        (rCenter <= 8 && cCenter >= size - 9) ||
        (rCenter >= size - 9 && cCenter <= 8)
      ) {
        continue;
      }
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setFn(rCenter + dr, cCenter + dc, dist !== 1);
        }
      }
    }
  }

  // Reserve format info areas & set fixed dark module
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      setFn(8, i, false);
      setFn(i, 8, false);
    }
  }
  for (let i = size - 8; i < size; i++) {
    setFn(8, i, false);
    setFn(i, 8, false);
  }
  setFn(size - 8, 8, true);

  // Version info (18-bit Golay code) for Version 7+
  if (version >= 7) {
    let rem = version;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
    const verBits = (version << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const bit = Boolean((verBits >>> i) & 1);
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setFn(a, b, bit);
      setFn(b, a, bit);
    }
  }

  // Place interleaved codewords into data modules
  let bitIdx = 0;
  const totalBits = interleaved.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const col = right - j;
        const upward = ((right + 1) & 2) === 0;
        const row = upward ? size - 1 - vert : vert;
        if (!isFunction[row][col]) {
          let dark = false;
          if (bitIdx < totalBits) {
            dark = Boolean((interleaved[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1);
            bitIdx++;
          }
          baseModules[row][col] = dark;
        }
      }
    }
  }

  // Helper to write 15-bit BCH(15,5) format bits for EC Level M (0b00) + mask
  const applyFormat = (modules, mask) => {
    const data = mask & 7; // EC level M = 00
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const fmt = ((data << 10) | rem) ^ 0x5412;
    const bit = pos => Boolean((fmt >>> pos) & 1);

    // Copy 1 around top-left finder
    for (let i = 0; i <= 5; i++) modules[8][i] = bit(14 - i);
    modules[8][7] = bit(8);
    modules[8][8] = bit(7);
    modules[7][8] = bit(6);
    for (let i = 0; i <= 5; i++) modules[5 - i][8] = bit(5 - i);

    // Copy 2 along bottom-left & top-right
    for (let i = 0; i <= 6; i++) modules[size - 1 - i][8] = bit(14 - i);
    for (let i = 0; i <= 7; i++) modules[8][size - 8 + i] = bit(7 - i);
  };

  // Pick optimal mask pattern (0..7)
  let bestModules = null;
  let bestScore = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const cand = baseModules.map((row, r) =>
      row.map((val, c) => (!isFunction[r][c] && qrMaskCondition(mask, r, c) ? !val : val))
    );
    applyFormat(cand, mask);
    const score = qrPenaltyScore(cand);
    if (score < bestScore) {
      bestScore = score;
      bestModules = cand;
    }
  }

  return bestModules;
}

// ==================== BILINGUAL DICTIONARY (EN / HI) ====================

const I18N = {
  en: {
    refreshApp: 'Refresh app',
    topLocation: 'Pure Veg · Malpura, Agra',
    installApp: 'Install App',
    heroKicker: 'Pure Vegetarian Family Restaurant · Malpura, Agra',
    tagline: 'Royal Taste. Timeless Experience.',
    heroLead: 'Handcrafted pure-vegetarian cuisine, warm family hospitality, eggless celebration cakes, and memorable gatherings near Badi Nahar, Malpura.',
    exploreMenu: 'Explore Menu & Order →',
    bookParty: 'Book Party / Function',
    waRestaurant: 'WhatsApp Restaurant',
    proofVeg: '100% Pure Vegetarian',
    proofMenu: '27 Categories & 181 Dishes',
    proofEvents: 'Family Dining & Functions',
    illustrativeShort: 'Illustrative culinary photography',
    illustrativeDining: 'Illustrative hospitality imagery',
    srvDeliveryTitle: 'Home Delivery',
    srvDeliveryDesc: 'Availability & timing confirmed by restaurant',
    srvDineTitle: 'Family Dining',
    srvDineDesc: 'Pure vegetarian comfort for every occasion',
    srvPartyTitle: 'Party & Functions',
    srvPartyDesc: 'Birthday · Kitty Party · Ring Ceremony',
    srvCakeTitle: 'Eggless Cakes',
    srvCakeDesc: 'Fresh celebration cakes crafted without egg',
    catKicker: 'Signature Kitchen Selections',
    catHeading: 'Explore Our 12 Culinary Categories',
    catSub: 'Tap any category to open its complete dish list and prices. Category visuals are illustrative food photography.',
    viewFullMenu: 'View Complete Menu (27 Categories · 181 Dishes) →',
    specKicker: "Chef's Curated Highlights",
    specHeading: "Today's Special Recommendations",
    specSub: 'Direct picks from our official menu — prices shown match our live menu-data.json with zero markup.',
    galKicker: 'The Vansh Experience',
    galHeading: 'Culinary & Dining Showcase',
    galSub: 'Illustrative culinary & hospitality photography — presented to showcase our cuisine categories and dining warmth, not actual photographs of the premises.',
    galCap1: 'Warm Family Hospitality (Illustrative)',
    galCap2: 'Royal Indian Thalis (Illustrative)',
    galCap3: 'Eggless Celebration Cakes (Illustrative)',
    waKicker: 'Instant Table, Order & Party Assistance',
    waHeading: 'Ready to Order or Plan a Family Celebration?',
    waSub: 'Build your cart in our digital menu or message VANSH CUISINE 360 directly on WhatsApp for quick assistance.',
    waChatBtn: 'Chat on WhatsApp ↗',
    waPartyBtn: 'Enquire for Party',
    contactKicker: 'Visit Us · Malpura, Agra',
    openMaps: 'Open in Google Maps ↗',
    menuKicker: 'Explore the Menu',
    menuTitle: 'Complete Digital Menu',
    viewCartBtn: 'View Cart',
    emptyMenuText: 'No matching dishes found.',
    resetFilters: 'Show All Dishes',
    mrpNotice: 'Items marked MRP are billed at the actual printed-pack MRP confirmed by the restaurant. Some Burger entries are marked for owner verification because the printed layout has ambiguous line wrapping. Please confirm before final ordering.',
    cartKicker: 'Your Selection',
    cartTitle: 'Cart & Checkout',
    addMoreBtn: 'Add More Items',
    selectedItems: 'Selected Items',
    subtotalLabel: 'Items subtotal (priced items)',
    mrpLabel: 'MRP items',
    estimatedLabel: 'Estimated subtotal',
    billDisclaimer: 'MRP products are excluded from the numeric estimate until actual MRP is confirmed. Delivery charges, taxes and discounts are not assumed.',
    clearCartBtn: 'Clear Cart',
    clearCartConfirm: 'Tap again to confirm clear',
    customerDetails: 'Customer Details',
    upiNotice: 'UPI Payment option will be added in a future update. No payment is collected in this version.',
    prepareWaOrder: 'Prepare Order on WhatsApp',
    waDisclaimer: 'WhatsApp will open with your order request. This does not mean the restaurant has accepted or confirmed it.',
    copySummary: 'Copy Order Summary',
    partyKicker: 'Celebrations & Events',
    partyTitle: 'Party & Function Booking',
    partySub: 'Birthday Party · Kitty Party · Ring Ceremony · Family Functions',
    sendPartyWa: 'Send Booking Enquiry on WhatsApp',
    planCelebration: 'Plan Your Celebration',
    partyBody1: 'Birthday Party, Kitty Party, Ring Ceremony, and all types of family function booking enquiries are welcome at VANSH CUISINE 360.',
    partyBody2: 'Final date availability, custom pure-vegetarian menus, eggless celebration cakes, and package pricing will be confirmed directly by the restaurant.',
    footNote: 'Customer ordering app · UPI payment reserved for a future update · Food & dining photos are illustrative',
    navHome: 'Home',
    navMenu: 'Menu',
    navParty: 'Party',
    navCart: 'Cart',
    navCall: 'Call',
    iosTitle: 'Install VANSH CUISINE 360',
    iosSteps: '1. Tap the Share button in Safari.\n2. Scroll down and select "Add to Home Screen".',
    shareQrBtn: 'Share via QR Code',
    qrKicker: 'Instant Mobile Menu',
    qrTitle: 'Share via QR Code',
    qrSubtitle: 'Scan this QR code with any phone camera to open the VANSH CUISINE 360 digital menu & app.',
    qrCaption: 'VANSH CUISINE 360 · Pure Veg',
    qrCopyLink: 'Copy App Link',
    closeBtn: 'Close',
    navDesktop: { home: 'Home', menu: 'Menu', party: 'Party / Function', cart: 'Cart' },
    labels: {
      custName: 'Name *',
      custPhone: 'Mobile number *',
      orderType: 'Order type *',
      custAddress: 'Complete delivery address *',
      landmark: 'Landmark',
      instructions: 'Special instructions (optional)',
      partyName: 'Full name *',
      partyPhone: 'Mobile number *',
      partyType: 'Function type *',
      partyDate: 'Event date *',
      partyGuests: 'Estimated guests *',
      partyNeeds: 'Menu preferences / requirements'
    },
    sortOptions: {
      default: 'Menu order',
      low: 'Price: Low to High',
      high: 'Price: High to Low',
      az: 'Name: A to Z'
    },
    orderTypeOptions: {
      'Home Delivery': 'Home Delivery',
      'Takeaway / Pickup': 'Takeaway / Pickup'
    },
    partyTypeOptions: {
      'Birthday Party': 'Birthday Party',
      'Kitty Party': 'Kitty Party',
      'Ring Ceremony': 'Ring Ceremony',
      'Family Function': 'Family Function',
      'Other Event': 'Other Event'
    },
    messages: {
      addItemsFirst: 'Please add food items first',
      orderPrepared: 'Order prepared for WhatsApp',
      orderStatusText: 'Order request prepared — waiting for restaurant confirmation. Use the button below if WhatsApp did not open automatically.',
      openOrderWa: 'Open Order in WhatsApp ↗',
      partyPrepared: 'Party enquiry prepared for WhatsApp',
      partyStatusText: 'Booking enquiry prepared — waiting for restaurant confirmation. Open WhatsApp below to send your enquiry.',
      openEnquiryWa: 'Open Enquiry in WhatsApp ↗',
      chooseFutureDate: 'Please choose today or a future date',
      cartEmpty: 'Cart is already empty',
      copyFirst: 'Prepare an order first',
      orderCopied: 'Order summary copied',
      qrLinkCopied: 'App link copied',
      copyUnavailable: 'Copy is not available in this browser',
      menuUnavailable: 'Menu unavailable'
    }
  },
  hi: {
    refreshApp: 'ऐप रिफ्रेश करें',
    topLocation: 'शुद्ध शाकाहारी · मालपुरा, आगरा',
    installApp: 'ऐप इंस्टॉल करें',
    heroKicker: 'शुद्ध शाकाहारी पारिवारिक रेस्टोरेंट · मालपुरा, आगरा',
    tagline: 'शाही स्वाद। यादगार अनुभव।',
    heroLead: 'मालपुरा, आगरा (बड़ी नहर के पास) में स्वादिष्ट शुद्ध शाकाहारी भोजन, पारिवारिक डाइनिंग, एगलेस केक और यादगार समारोहों की बेहतरीन सुविधा।',
    exploreMenu: 'मेन्यू देखें व ऑर्डर करें →',
    bookParty: 'पार्टी / समारोह बुक करें',
    waRestaurant: 'रेस्टोरेंट से व्हाट्सएप करें',
    proofVeg: '100% शुद्ध शाकाहारी',
    proofMenu: '27 श्रेणियाँ व 181 व्यंजन',
    proofEvents: 'फैमिली डाइनिंग व समारोह',
    illustrativeShort: 'प्रतीकात्मक व्यंजन फ़ोटोग्राफ़ी',
    illustrativeDining: 'प्रतीकात्मक आतिथ्य फ़ोटोग्राफ़ी',
    srvDeliveryTitle: 'होम डिलीवरी',
    srvDeliveryDesc: 'उपलब्धता और समय रेस्टोरेंट द्वारा पुष्टि',
    srvDineTitle: 'फैमिली डाइनिंग',
    srvDineDesc: 'हर अवसर के लिए शुद्ध शाकाहारी भोजन',
    srvPartyTitle: 'पार्टी व समारोह',
    srvPartyDesc: 'बर्थडे · किटी पार्टी · रिंग सेरेमनी',
    srvCakeTitle: 'एगलेस केक',
    srvCakeDesc: 'बिना अंडे के ताज़ा सेलिब्रेशन केक',
    catKicker: 'विशेष किचन श्रेणियाँ',
    catHeading: 'हमारी 12 लोकप्रिय व्यंजन श्रेणियाँ',
    catSub: 'किसी भी श्रेणी पर टैप करें और उसके सभी व्यंजन व वास्तविक मूल्य देखें। श्रेणी के चित्र प्रतीकात्मक फ़ूड फ़ोटोग्राफ़ी हैं।',
    viewFullMenu: 'पूरा मेन्यू देखें (27 श्रेणियाँ · 181 व्यंजन) →',
    specKicker: 'शेफ़ की ख़ास पसंद',
    specHeading: 'आज के विशेष सुझाव',
    specSub: 'हमारे आधिकारिक मेन्यू से चुने गए लोकप्रिय व्यंजन — सभी मूल्य menu-data.json के अनुसार वास्तविक हैं।',
    galKicker: 'वंश अनुभव',
    galHeading: 'व्यंजन एवं आतिथ्य गैलरी',
    galSub: 'प्रतीकात्मक व्यंजन व आतिथ्य फ़ोटोग्राफ़ी — हमारी श्रेणियों और स्वाद की झलक के लिए, रेस्टोरेंट की वास्तविक फ़ोटो नहीं।',
    galCap1: 'आरामदायक पारिवारिक आतिथ्य (प्रतीकात्मक)',
    galCap2: 'शाही भारतीय थाली (प्रतीकात्मक)',
    galCap3: 'एगलेस सेलिब्रेशन केक (प्रतीकात्मक)',
    waKicker: 'तुरंत ऑर्डर और पार्टी सहायता',
    waHeading: 'ऑर्डर देने या समारोह की योजना बनाने के लिए तैयार हैं?',
    waSub: 'डिजिटल मेन्यू से कार्ट तैयार करें या तुरंत जानकारी के लिए सीधे व्हाट्सएप पर संदेश भेजें।',
    waChatBtn: 'व्हाट्सएप पर चैट करें ↗',
    waPartyBtn: 'पार्टी पूछताछ करें',
    contactKicker: 'हमसे मिलें · मालपुरा, आगरा',
    openMaps: 'Google Maps में खोलें ↗',
    menuKicker: 'मेन्यू देखें',
    menuTitle: 'संपूर्ण डिजिटल मेन्यू',
    viewCartBtn: 'कार्ट देखें',
    emptyMenuText: 'कोई मिलता-जुलता व्यंजन नहीं मिला।',
    resetFilters: 'सभी व्यंजन दिखाएँ',
    mrpNotice: 'MRP अंकित उत्पादों का बिल रेस्टोरेंट द्वारा पुष्टि किए गए वास्तविक प्रिंटेड-पैक MRP पर किया जाता है। कुछ बर्गर प्रविष्टियाँ पुष्टि हेतु चिह्नित हैं — अंतिम ऑर्डर से पहले कृपया पुष्टि करें।',
    cartKicker: 'आपका चयन',
    cartTitle: 'कार्ट और चेकआउट',
    addMoreBtn: 'और व्यंजन जोड़ें',
    selectedItems: 'चयनित व्यंजन',
    subtotalLabel: 'व्यंजनों का उप-योग (निश्चित मूल्य)',
    mrpLabel: 'MRP उत्पाद',
    estimatedLabel: 'अनुमानित उप-योग',
    billDisclaimer: 'वास्तविक MRP की पुष्टि होने तक MRP उत्पाद अनुमानित राशि में शामिल नहीं हैं। डिलीवरी शुल्क, टैक्स व छूट अनुमानित नहीं हैं।',
    clearCartBtn: 'कार्ट खाली करें',
    clearCartConfirm: 'खाली करने हेतु पुनः टैप करें',
    customerDetails: 'ग्राहक विवरण',
    upiNotice: 'UPI भुगतान विकल्प आगामी अपडेट में जोड़ा जाएगा। इस संस्करण में कोई ऑनलाइन भुगतान नहीं लिया जाता।',
    prepareWaOrder: 'व्हाट्सएप पर ऑर्डर तैयार करें',
    waDisclaimer: 'आपके ऑर्डर अनुरोध के साथ व्हाट्सएप खुलेगा। इसका अर्थ रेस्टोरेंट द्वारा ऑर्डर की अंतिम स्वीकृति नहीं है।',
    copySummary: 'ऑर्डर विवरण कॉपी करें',
    partyKicker: 'समारोह एवं आयोजन',
    partyTitle: 'पार्टी और समारोह बुकिंग',
    partySub: 'बर्थडे पार्टी · किटी पार्टी · रिंग सेरेमनी · पारिवारिक समारोह',
    sendPartyWa: 'व्हाट्सएप पर बुकिंग पूछताछ भेजें',
    planCelebration: 'अपने समारोह की योजना बनाएँ',
    partyBody1: 'VANSH CUISINE 360 में बर्थडे पार्टी, किटी पार्टी, रिंग सेरेमनी और सभी पारिवारिक समारोहों की बुकिंग पूछताछ का स्वागत है।',
    partyBody2: 'तारीख की उपलब्धता, शुद्ध शाकाहारी मेन्यू, एगलेस केक और पैकेज मूल्य की पुष्टि सीधे रेस्टोरेंट द्वारा की जाएगी।',
    footNote: 'ग्राहक ऑर्डरिंग ऐप · UPI भुगतान आगामी अपडेट हेतु आरक्षित · भोजन व डाइनिंग चित्र प्रतीकात्मक हैं',
    navHome: 'होम',
    navMenu: 'मेन्यू',
    navParty: 'पार्टी',
    navCart: 'कार्ट',
    navCall: 'कॉल',
    iosTitle: 'VANSH CUISINE 360 इंस्टॉल करें',
    iosSteps: '1. Safari में Share बटन पर टैप करें।\n2. नीचे स्क्रॉल करें और "Add to Home Screen" चुनें।',
    shareQrBtn: 'QR कोड से साझा करें',
    qrKicker: 'तुरंत मोबाइल मेन्यू',
    qrTitle: 'QR कोड से साझा करें',
    qrSubtitle: 'VANSH CUISINE 360 का डिजिटल मेन्यू व ऐप खोलने के लिए किसी भी फोन कैमरे से यह QR कोड स्कैन करें।',
    qrCaption: 'VANSH CUISINE 360 · शुद्ध शाकाहारी',
    qrCopyLink: 'ऐप लिंक कॉपी करें',
    closeBtn: 'बंद करें',
    navDesktop: { home: 'होम', menu: 'मेन्यू', party: 'पार्टी / समारोह', cart: 'कार्ट' },
    labels: {
      custName: 'नाम *',
      custPhone: 'मोबाइल नंबर *',
      orderType: 'ऑर्डर का प्रकार *',
      custAddress: 'पूरा डिलीवरी पता *',
      landmark: 'नज़दीकी पहचान',
      instructions: 'विशेष निर्देश (वैकल्पिक)',
      partyName: 'पूरा नाम *',
      partyPhone: 'मोबाइल नंबर *',
      partyType: 'समारोह का प्रकार *',
      partyDate: 'कार्यक्रम की तारीख *',
      partyGuests: 'अनुमानित मेहमान *',
      partyNeeds: 'मेन्यू पसंद / आवश्यकताएँ'
    },
    sortOptions: {
      default: 'मेन्यू क्रम',
      low: 'कीमत: कम से अधिक',
      high: 'कीमत: अधिक से कम',
      az: 'नाम: A से Z'
    },
    orderTypeOptions: {
      'Home Delivery': 'होम डिलीवरी',
      'Takeaway / Pickup': 'टेकअवे / पिकअप'
    },
    partyTypeOptions: {
      'Birthday Party': 'बर्थडे पार्टी',
      'Kitty Party': 'किटी पार्टी',
      'Ring Ceremony': 'रिंग सेरेमनी',
      'Family Function': 'पारिवारिक समारोह',
      'Other Event': 'अन्य कार्यक्रम'
    },
    messages: {
      addItemsFirst: 'कृपया पहले व्यंजन जोड़ें',
      orderPrepared: 'व्हाट्सएप के लिए ऑर्डर तैयार है',
      orderStatusText: 'ऑर्डर अनुरोध तैयार है — रेस्टोरेंट की पुष्टि की प्रतीक्षा है। यदि व्हाट्सएप स्वतः न खुले तो नीचे दिए बटन पर टैप करें।',
      openOrderWa: 'व्हाट्सएप में ऑर्डर खोलें ↗',
      partyPrepared: 'व्हाट्सएप के लिए पार्टी पूछताछ तैयार है',
      partyStatusText: 'बुकिंग पूछताछ तैयार है — रेस्टोरेंट की पुष्टि की प्रतीक्षा है। पूछताछ भेजने के लिए नीचे व्हाट्सएप खोलें।',
      openEnquiryWa: 'व्हाट्सएप में पूछताछ खोलें ↗',
      chooseFutureDate: 'कृपया आज या भविष्य की तारीख चुनें',
      cartEmpty: 'कार्ट पहले से खाली है',
      copyFirst: 'पहले ऑर्डर तैयार करें',
      orderCopied: 'ऑर्डर विवरण कॉपी किया गया',
      qrLinkCopied: 'ऐप लिंक कॉपी किया गया',
      copyUnavailable: 'इस ब्राउज़र में कॉपी उपलब्ध नहीं है',
      menuUnavailable: 'मेन्यू उपलब्ध नहीं है'
    }
  }
};

// ==================== BROWSER RUNTIME ====================

let menuData = { categories: [], items: [] };
let selectedCategory = 'All';
let cart = {};
let deferredInstall = null;
let lastOrder = '';
let clearConfirmTimer = null;
let toastTimer = null;

function $(id) {
  return document.getElementById(id);
}

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw !== null ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    toast('Device storage is unavailable');
  }
}

function toast(msg) {
  const el = $('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2300);
}

function attachImageFallbacks() {
  document.querySelectorAll('img').forEach(img => {
    img.addEventListener('error', () => {
      if (img.parentElement) img.parentElement.classList.add('img-fallback');
      img.style.opacity = '0';
    }, { once: true });
  });
}

function setActiveNav(viewId) {
  document.querySelectorAll('[data-nav]').forEach(btn => {
    const isCurrent = btn.dataset.nav === viewId;
    btn.classList.toggle('active', isCurrent);
    if (isCurrent) {
      btn.setAttribute('aria-current', 'page');
    } else {
      btn.removeAttribute('aria-current');
    }
  });
}

function renderMultilineText(el, text) {
  const lines = String(text || '').split('\n');
  const nodes = [];
  lines.forEach((line, idx) => {
    nodes.push(document.createTextNode(line));
    if (idx < lines.length - 1) nodes.push(document.createElement('br'));
  });
  el.replaceChildren(...nodes);
}

function getLangDict() {
  return I18N[document.documentElement.lang === 'hi' ? 'hi' : 'en'];
}

function updateMenuStats() {
  const el = $('menuStats');
  if (!el) return;
  const hi = document.documentElement.lang === 'hi';
  if (menuData.items.length) {
    el.textContent = hi
      ? `${menuData.categories.length} श्रेणियाँ · ${menuData.items.length} मेन्यू व्यंजन`
      : `${menuData.categories.length} categories · ${menuData.items.length} menu entries`;
  } else {
    el.textContent = getLangDict().messages.menuUnavailable;
  }
}

function go(viewId, category) {
  const fromHome = $('view-home') && $('view-home').classList.contains('active');
  if (category) {
    selectedCategory = category;
    drawCategories();
    renderMenu();
  } else if (viewId === 'menu' && fromHome && selectedCategory !== 'All') {
    selectedCategory = 'All';
    drawCategories();
    renderMenu();
  }
  document.querySelectorAll('.view').forEach(v => {
    v.classList.toggle('active', v.id === 'view-' + viewId);
  });
  setActiveNav(viewId);
  if (viewId === 'cart') { drawCart(); }
  if (viewId === 'kitchen') { vcRenderKitchen(); vcRenderCompletedBills(); vcRenderTableQrs(); }
  if (typeof window !== 'undefined') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function hydrateHomepageFromMenu() {
  // 1. Update live category dish counts & starting prices on the 12 photographic cards
  document.querySelectorAll('[data-cat-count]').forEach(el => {
    const catName = el.dataset.catCount;
    const summary = getCategorySummary(menuData.items, catName);
    if (summary.count > 0) {
      const fromText = summary.minPrice !== null ? ` · From ${formatMoney(summary.minPrice)}` : '';
      el.textContent = `${summary.count} dishes${fromText}`;
    }
  });

  // 2. Hydrate Today's Special Recommendations strictly from live menu-data.json
  const host = $('specialsGrid');
  if (!host || !menuData.items.length) return;

  const itemMap = new Map(menuData.items.map(item => [item.id, item]));
  const cards = [];

  for (const spec of FEATURED_SPECIALS) {
    const dish = itemMap.get(spec.id);
    if (!dish) continue;
    const card = document.createElement('article');
    card.className = 'special-card';
    card.dataset.dishId = dish.id;

    const media = document.createElement('div');
    media.className = 'special-media';
    const img = document.createElement('img');
    img.src = spec.image;
    img.srcset = `${spec.imageSm} 480w, ${spec.image} 800w`;
    img.sizes = '(max-width:720px) 100vw, 25vw';
    img.width = 800;
    img.height = 600;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.alt = `Illustrative photograph of ${dish.name}`;
    media.append(img);

    const body = document.createElement('div');
    body.className = 'special-body';

    const cat = document.createElement('span');
    cat.className = 'special-cat';
    cat.textContent = dish.category;

    const title = document.createElement('h3');
    title.textContent = dish.name;

    const foot = document.createElement('div');
    foot.className = 'special-foot';

    const price = document.createElement('strong');
    price.className = 'price-tag';
    price.textContent = dish.priceType === 'MRP' ? 'MRP' : formatMoney(dish.price);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gold sm-btn';
    btn.dataset.addDish = dish.id;
    const qtyInCart = cart[dish.id] || 0;
    btn.textContent = qtyInCart ? `Added (${qtyInCart}) +` : 'Add +';
    btn.setAttribute('aria-label', `Add ${dish.name} to cart`);
    btn.addEventListener('click', () => addToCart(dish.id));

    foot.append(price, btn);
    body.append(cat, title, foot);
    card.append(media, body);
    cards.push(card);
  }

  if (cards.length) {
    host.replaceChildren(...cards);
    attachImageFallbacks();
  }
}

function drawCategories() {
  const host = $('categoryChips');
  if (!host) return;
  host.replaceChildren();
  ['All', ...menuData.categories].forEach(cat => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.role = 'tab';
    btn.setAttribute('aria-selected', String(selectedCategory === cat));
    btn.className = 'catbtn' + (selectedCategory === cat ? ' active' : '');
    btn.textContent = cat;
    btn.addEventListener('click', () => {
      selectedCategory = cat;
      drawCategories();
      renderMenu();
    });
    host.append(btn);
  });
}

function renderMenu() {
  const host = $('menuGrid');
  if (!host) return;

  const query = $('searchInput') ? $('searchInput').value : '';
  const sort = $('sortSelect') ? $('sortSelect').value : 'default';
  let list = filterAndSortMenu(menuData.items, { category: selectedCategory, query, sort });

  // Prevent sticky-category trap: when searching with a query yields 0 matches in a single
  // category but matches exist across the full menu, automatically widen the filter to 'All'.
  if (query.trim() && selectedCategory !== 'All' && list.length === 0) {
    const allMatches = filterAndSortMenu(menuData.items, { category: 'All', query, sort });
    if (allMatches.length > 0) {
      selectedCategory = 'All';
      drawCategories();
      list = allMatches;
    }
  }

  host.replaceChildren();
  if ($('emptyMenu')) {
    $('emptyMenu').classList.toggle('hidden', list.length !== 0);
  }

  const frag = document.createDocumentFragment();
  list.forEach(item => {
    const card = document.createElement('article');
    card.className = 'foodcard';

    const photo = getMenuCategoryImage(item.category);
    const media = document.createElement('div');
    media.className = 'food-media';

    const img = document.createElement('img');
    img.src = photo.full;
    img.srcset = `${photo.small} 480w, ${photo.full} 800w`;
    img.sizes = '(max-width:720px) 100vw, (max-width:1080px) 50vw, 33vw';
    img.width = 800;
    img.height = 600;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.alt = `Illustrative ${item.category} food photography`;
    media.append(img);

    const cat = document.createElement('div');
    cat.className = 'category';
    cat.textContent = item.category;

    const h = document.createElement('h3');
    h.textContent = item.name;

    card.append(media, cat, h);

    if (item.verify) {
      const flag = document.createElement('small');
      flag.className = 'tiny';
      flag.textContent = 'Owner verification recommended';
      card.append(flag);
    }

    const foot = document.createElement('div');
    foot.className = 'foodfoot';

    const price = document.createElement('span');
    price.className = 'price';
    price.textContent = item.priceType === 'MRP' ? 'MRP' : formatMoney(item.price);

    const qty = cart[item.id] || 0;
    if (qty > 0) {
      const stepper = document.createElement('div');
      stepper.className = 'inline-qty';

      const dec = document.createElement('button');
      dec.type = 'button';
      dec.textContent = '−';
      dec.setAttribute('aria-label', `Decrease ${item.name}`);
      dec.addEventListener('click', () => changeQty(item.id, -1));

      const num = document.createElement('span');
      num.textContent = String(qty);

      const inc = document.createElement('button');
      inc.type = 'button';
      inc.textContent = '+';
      inc.setAttribute('aria-label', `Increase ${item.name}`);
      inc.addEventListener('click', () => changeQty(item.id, 1));

      stepper.append(dec, num, inc);
      foot.append(price, stepper);
    } else {
      const add = document.createElement('button');
      add.className = 'gold sm-btn';
      add.type = 'button';
      add.textContent = 'Add +';
      add.setAttribute('aria-label', `Add ${item.name} to cart`);
      add.addEventListener('click', () => addToCart(item.id));
      foot.append(price, add);
    }

    card.append(foot);
    frag.append(card);
  });

  host.append(frag);
}

function addToCart(id) {
  cart[id] = (cart[id] || 0) + 1;
  saveJSON('vc360_cart', cart);
  drawCart();
  renderMenu();
  updateSpecialButtons();
  toast(document.documentElement.lang === 'hi' ? 'कार्ट में जोड़ा गया' : 'Added to cart');
}

function changeQty(id, delta) {
  cart[id] = (cart[id] || 0) + delta;
  if (cart[id] <= 0) delete cart[id];
  saveJSON('vc360_cart', cart);
  drawCart();
  renderMenu();
  updateSpecialButtons();
}

function updateSpecialButtons() {
  document.querySelectorAll('[data-add-dish]').forEach(btn => {
    const id = btn.dataset.addDish;
    const qty = cart[id] || 0;
    btn.textContent = qty ? `Added (${qty}) +` : 'Add +';
  });
}

function cleanCart() {
  const { cart: cleaned, changed } = cleanCartEntries(cart, menuData.items);
  cart = cleaned;
  if (changed) saveJSON('vc360_cart', cart);
}

function drawCart() {
  const host = $('cartItems');
  if (!host) return;
  host.replaceChildren();

  const totals = computeCartTotals(cart, menuData.items);

  if (!totals.units) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent =
      document.documentElement.lang === 'hi'
        ? 'आपका कार्ट खाली है। व्यंजन जोड़ने के लिए मेन्यू देखें।'
        : 'Your cart is empty. Browse the menu to add dishes.';
    host.append(empty);
  } else {
    totals.lines.forEach(({ item, qty }) => {
      const row = document.createElement('div');
      row.className = 'cartline';

      const info = document.createElement('div');
      info.className = 'cartline-info';

      const name = document.createElement('strong');
      name.textContent = item.name;

      const sub = document.createElement('small');
      sub.textContent = `${item.priceType === 'MRP' ? 'MRP' : formatMoney(item.price)} × ${qty}`;

      info.append(name, sub);

      const ctr = document.createElement('div');
      ctr.className = 'qty';

      const dec = document.createElement('button');
      dec.type = 'button';
      dec.textContent = '−';
      dec.setAttribute('aria-label', `Decrease ${item.name}`);
      dec.addEventListener('click', () => changeQty(item.id, -1));

      const inc = document.createElement('button');
      inc.type = 'button';
      inc.textContent = '+';
      inc.setAttribute('aria-label', `Increase ${item.name}`);
      inc.addEventListener('click', () => changeQty(item.id, 1));

      ctr.append(dec, inc);
      row.append(info, ctr);
      host.append(row);
    });
  }

  if ($('cartCount')) $('cartCount').textContent = String(totals.units);
  if ($('mobileCount')) $('mobileCount').textContent = String(totals.units);
  if ($('cartUnits')) $('cartUnits').textContent = `(${totals.units} units)`;
  if ($('subtotal')) $('subtotal').textContent = formatMoney(totals.fixedTotal);
  if ($('estimatedTotal')) {
    $('estimatedTotal').textContent =
      formatMoney(totals.fixedTotal) + (totals.mrpUnits ? ' + MRP to be confirmed' : '');
  }
  if ($('mrpCount')) {
    $('mrpCount').textContent = totals.mrpUnits
      ? `${totals.mrpUnits} unit(s) — actual MRP pending`
      : 'None';
  }
}

function toggleAddress() {
  const orderType = $('orderType');
  const addressFields = $('addressFields');
  const custAddress = $('custAddress');
  const tableFields = $('tableFields');
  const tableNumber = $('tableNumber');
  if (!orderType || !addressFields || !custAddress) return;
  const delivery = orderType.value === 'Home Delivery';
  const dineIn = orderType.value === 'Dine-in / Table Service';
  addressFields.classList.toggle('hidden', !delivery);
  if (tableFields) tableFields.classList.toggle('hidden', !dineIn);
  custAddress.required = delivery;
  if (tableNumber) tableNumber.required = dineIn;
}

function saveDraft() {
  const ids = ['custName', 'custPhone', 'orderType', 'tableNumber', 'custAddress', 'landmark', 'instructions'];
  const draft = {};
  ids.forEach(id => {
    const el = $(id);
    if (el) draft[id] = el.value;
  });
  saveJSON('vc360_customer_draft', draft);
}

function restoreDraft() {
  const draft = loadJSON('vc360_customer_draft', {});
  Object.entries(draft).forEach(([id, val]) => {
    const el = $(id);
    if (el && typeof val === 'string') el.value = val;
  });
  toggleAddress();

  const savedTheme = loadJSON('vc360_theme', 'royal-gold');
  const theme = ALLOWED_THEMES.includes(savedTheme) ? savedTheme : 'royal-gold';
  if ($('themeSelect')) $('themeSelect').value = theme;
  document.documentElement.dataset.theme = theme;
  syncThemeColorMeta(theme);

  const savedLang = loadJSON('vc360_lang', 'en');
  document.documentElement.lang = savedLang === 'hi' ? 'hi' : 'en';
}

function syncThemeColorMeta(theme) {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  meta.setAttribute('content', theme === 'ivory-palace' ? '#F8F4EC' : '#0A0908');
}

function renderStatusWithWhatsApp(statusEl, text, waUrl, linkLabel) {
  if (!statusEl) return;
  statusEl.replaceChildren();

  const p = document.createElement('p');
  p.style.margin = '0';
  p.textContent = text;

  const link = document.createElement('a');
  link.className = 'green sm-btn wa-direct';
  link.href = waUrl;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = linkLabel;

  statusEl.append(p, link);
  statusEl.classList.remove('hidden');
}

function submitOrder(e) {
  e.preventDefault();
  const msgs = getLangDict().messages;
  if (!Object.keys(cart).length) {
    toast(msgs.addItemsFirst);
    return;
  }

  const form = $('checkoutForm');
  const phoneVal = $('custPhone').value.trim();
  if (!isValidIndianPhone(phoneVal)) {
    $('custPhone').setCustomValidity('Enter a valid 10-digit Indian mobile number starting with 6-9');
  } else {
    $('custPhone').setCustomValidity('');
  }

  if (!form.reportValidity()) return;

  lastOrder = buildOrderMessage({
    cartObj: cart,
    items: menuData.items,
    customer: {
      name: $('custName').value,
      phone: phoneVal,
      orderType: $('orderType').value,
      tableNumber: $('tableNumber') ? $('tableNumber').value : '',
      address: $('custAddress').value,
      landmark: $('landmark').value,
      instructions: $('instructions').value
    }
  });

  const waUrl = buildWhatsAppUrl(lastOrder);
  renderStatusWithWhatsApp(
    $('orderStatus'),
    msgs.orderStatusText,
    waUrl,
    msgs.openOrderWa
  );
  toast(msgs.orderPrepared);
}

function setPartyDateMinimum() {
  const input = $('partyDate');
  if (!input) return;
  input.min = getTodayISODate();
}

function submitParty(e) {
  e.preventDefault();
  setPartyDateMinimum();
  const msgs = getLangDict().messages;

  const form = $('partyForm');
  const phoneVal = $('partyPhone').value.trim();
  if (!isValidIndianPhone(phoneVal)) {
    $('partyPhone').setCustomValidity('Enter a valid 10-digit Indian mobile number starting with 6-9');
  } else {
    $('partyPhone').setCustomValidity('');
  }

  if (!form.reportValidity()) return;

  const minDate = $('partyDate').min;
  if ($('partyDate').value < minDate) {
    toast(msgs.chooseFutureDate);
    return;
  }

  const msg = buildPartyMessage({
    name: $('partyName').value,
    phone: phoneVal,
    type: $('partyType').value,
    date: $('partyDate').value,
    guests: $('partyGuests').value,
    needs: $('partyNeeds').value
  });

  const waUrl = buildWhatsAppUrl(msg);
  renderStatusWithWhatsApp(
    $('partyStatus'),
    msgs.partyStatusText,
    waUrl,
    msgs.openEnquiryWa
  );
  toast(msgs.partyPrepared);
}

async function copyText(text) {
  const msgs = getLangDict().messages;
  if (!text) {
    toast(msgs.copyFirst);
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    toast(msgs.orderCopied);
  } catch {
    toast(msgs.copyUnavailable);
  }
}

function networkState() {
  const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
  const bar = $('netbar');
  const txt = $('nettext');
  if (bar) {
    bar.classList.toggle('online', online);
    bar.classList.toggle('offline', !online);
  }
  if (txt) {
    const hi = document.documentElement.lang === 'hi';
    if (online) {
      txt.textContent = hi
        ? 'ऑनलाइन मोड — इंटरनेट कनेक्शन सक्रिय है'
        : 'Online — Digital menu synced';
    } else {
      txt.textContent = hi
        ? 'ऑफ़लाइन मोड — सहेजा गया मेन्यू और कार्ट उपलब्ध हैं'
        : 'Offline mode — Cached menu and cart remain available';
    }
  }
}

function applyLanguage() {
  const lang = document.documentElement.lang === 'hi' ? 'hi' : 'en';
  const dict = I18N[lang];

  if ($('langBtn')) {
    $('langBtn').textContent = lang === 'hi' ? 'English' : 'हिंदी';
  }

  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n;
    if (dict[key]) {
      if (key === 'iosSteps') {
        renderMultilineText(el, dict[key]);
      } else {
        el.textContent = dict[key];
      }
    }
  });

  // Update desktop navigation labels while preserving #cartCount span
  document.querySelectorAll('.primary-nav [data-nav]').forEach(btn => {
    const navKey = btn.dataset.nav;
    const countSpan = btn.querySelector('#cartCount');
    if (dict.navDesktop[navKey]) {
      btn.textContent = dict.navDesktop[navKey] + (countSpan ? ' ' : '');
      if (countSpan) btn.append(countSpan);
    }
  });

  // Update form labels by htmlFor
  document.querySelectorAll('label[for]').forEach(label => {
    const target = label.getAttribute('for');
    if (dict.labels[target]) {
      label.textContent = dict.labels[target];
    }
  });

  // Localize <select> option display labels while preserving canonical English values
  const localizeSelect = (selectId, optionMap) => {
    const select = $(selectId);
    if (!select || !optionMap) return;
    Array.from(select.options).forEach(opt => {
      if (optionMap[opt.value]) opt.textContent = optionMap[opt.value];
    });
  };
  localizeSelect('sortSelect', dict.sortOptions);
  localizeSelect('orderType', dict.orderTypeOptions);
  if ($('tableNumber')) Array.from($('tableNumber').options).forEach(opt => { if (opt.value) opt.textContent = lang === 'hi' ? `टेबल ${opt.value}` : `Table ${opt.value}`; });
  localizeSelect('partyType', dict.partyTypeOptions);

  if ($('searchInput')) {
    $('searchInput').placeholder =
      lang === 'hi' ? '181 शाकाहारी व्यंजन खोजें…' : 'Search 181 vegetarian dishes…';
  }

  updateMenuStats();
  networkState();
  drawCart();
}

function toggleLanguage() {
  const next = document.documentElement.lang === 'hi' ? 'en' : 'hi';
  document.documentElement.lang = next;
  saveJSON('vc360_lang', next);
  applyLanguage();
  toast(next === 'hi' ? 'हिंदी इंटरफ़ेस सक्रिय' : 'English interface active');
}

function handleClearCart() {
  const btn = $('clearCart');
  if (!btn) return;
  if (!Object.keys(cart).length) {
    toast(getLangDict().messages.cartEmpty);
    return;
  }

  const lang = document.documentElement.lang === 'hi' ? 'hi' : 'en';
  if (btn.dataset.confirming === '1') {
    cart = {};
    saveJSON('vc360_cart', cart);
    btn.dataset.confirming = '0';
    btn.textContent = I18N[lang].clearCartBtn;
    if (clearConfirmTimer) clearTimeout(clearConfirmTimer);
    drawCart();
    renderMenu();
    updateSpecialButtons();
    toast(lang === 'hi' ? 'कार्ट खाली कर दिया गया' : 'Cart cleared');
  } else {
    btn.dataset.confirming = '1';
    btn.textContent = I18N[lang].clearCartConfirm;
    if (clearConfirmTimer) clearTimeout(clearConfirmTimer);
    clearConfirmTimer = setTimeout(() => {
      btn.dataset.confirming = '0';
      btn.textContent = I18N[document.documentElement.lang === 'hi' ? 'hi' : 'en'].clearCartBtn;
    }, 3500);
  }
}

function setupInstallUi() {
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;

  if (isStandalone) return;

  const isIOS = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  if (isIOS && $('installBtn')) {
    $('installBtn').classList.remove('hidden');
  }

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredInstall = e;
    if ($('installBtn')) $('installBtn').classList.remove('hidden');
  });

  window.addEventListener('appinstalled', () => {
    deferredInstall = null;
    if ($('installBtn')) $('installBtn').classList.add('hidden');
    toast('VANSH CUISINE 360 installed');
  });
}

async function installApp() {
  if (deferredInstall) {
    deferredInstall.prompt();
    await deferredInstall.userChoice;
    deferredInstall = null;
    if ($('installBtn')) $('installBtn').classList.add('hidden');
    return;
  }
  const isIOS = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  if (isIOS && $('iosInstallModal')) {
    $('iosInstallModal').classList.remove('hidden');
    return;
  }
  toast('Use browser menu → Add to Home screen');
}

function bindEvents() {
  document.querySelectorAll('[data-view]').forEach(el => {
    el.addEventListener('click', e => {
      if (el.tagName === 'A') e.preventDefault();
      go(el.dataset.view, el.dataset.category || null);
    });
  });

  document.querySelectorAll('[data-add-dish]').forEach(btn => {
    btn.addEventListener('click', () => addToCart(btn.dataset.addDish));
  });

  if ($('searchInput')) $('searchInput').addEventListener('input', renderMenu);
  if ($('sortSelect')) $('sortSelect').addEventListener('change', renderMenu);

  if ($('resetFiltersBtn')) {
    $('resetFiltersBtn').addEventListener('click', () => {
      selectedCategory = 'All';
      if ($('searchInput')) $('searchInput').value = '';
      if ($('sortSelect')) $('sortSelect').value = 'default';
      drawCategories();
      renderMenu();
    });
  }

  if ($('clearCart')) $('clearCart').addEventListener('click', handleClearCart);

  if ($('placeTableOrderBtn')) $('placeTableOrderBtn').addEventListener('click', vcPlaceTableOrder);
  if ($('vcKdsGrid')) $('vcKdsGrid').addEventListener('click', e=>{const s=e.target.closest('[data-vc-status]');const d=e.target.closest('[data-vc-complete]');if(s)vcSetOrderStatus(s.dataset.vcId,s.dataset.vcStatus);if(d)vcCompleteOrder(d.dataset.vcComplete);});
  if ($('kitchenRefreshBtn')) $('kitchenRefreshBtn').addEventListener('click', vcRenderKitchen);
  if ($('printTableQRBtn')) $('printTableQRBtn').addEventListener('click', vcPrintQrs);
  if ($('checkoutForm')) {
    $('checkoutForm').addEventListener('input', saveDraft);
    $('checkoutForm').addEventListener('change', saveDraft);
    $('checkoutForm').addEventListener('submit', submitOrder);
  }
  if ($('custPhone')) {
    $('custPhone').addEventListener('input', () => $('custPhone').setCustomValidity(''));
  }
  if ($('partyPhone')) {
    $('partyPhone').addEventListener('input', () => $('partyPhone').setCustomValidity(''));
  }

  if ($('partyForm')) $('partyForm').addEventListener('submit', submitParty);
  if ($('orderType')) $('orderType').addEventListener('change', toggleAddress);
  if ($('tableNumber')) $('tableNumber').addEventListener('change', saveDraft);
  if ($('copyOrder')) $('copyOrder').addEventListener('click', () => copyText(lastOrder));

  if ($('themeSelect')) {
    $('themeSelect').addEventListener('change', e => {
      const theme = ALLOWED_THEMES.includes(e.target.value) ? e.target.value : 'royal-gold';
      document.documentElement.dataset.theme = theme;
      saveJSON('vc360_theme', theme);
      syncThemeColorMeta(theme);
    });
  }

  if ($('langBtn')) $('langBtn').addEventListener('click', toggleLanguage);
  if ($('refreshBtn')) $('refreshBtn').addEventListener('click', () => location.reload());
  if ($('installBtn')) $('installBtn').addEventListener('click', installApp);
  const closeIosModal = () => {
    const modal = $('iosInstallModal');
    if (modal && !modal.classList.contains('hidden')) {
      modal.classList.add('hidden');
      if ($('installBtn') && !$('installBtn').classList.contains('hidden')) {
        $('installBtn').focus();
      }
    }
  };
  if ($('iosModalClose')) {
    $('iosModalClose').addEventListener('click', closeIosModal);
  }
  if ($('iosInstallModal')) {
    $('iosInstallModal').addEventListener('click', e => {
      if (e.target === $('iosInstallModal')) closeIosModal();
    });
  }

  const renderQrSvg = (matrix, urlText) => {
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const quiet = 4;
    const dim = matrix.length + quiet * 2;
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${dim} ${dim}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `QR code for ${urlText}`);

    const bg = document.createElementNS(SVG_NS, 'rect');
    bg.setAttribute('width', String(dim));
    bg.setAttribute('height', String(dim));
    bg.setAttribute('fill', '#FFFFFF');
    svg.appendChild(bg);

    const pathParts = [];
    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix.length; c++) {
        if (matrix[r][c]) {
          pathParts.push(`M${c + quiet},${r + quiet}h1v1h-1z`);
        }
      }
    }
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', pathParts.join(''));
    path.setAttribute('fill', '#0A0908');
    svg.appendChild(path);
    return svg;
  };

  let activeQrUrl = '';
  let lastQrTrigger = null;

  const getModalFocusable = modal =>
    Array.from(
      modal.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter(el => el.offsetParent !== null);

  const setBackgroundInert = isInert => {
    const targets = document.querySelectorAll(
      'body > a.skip-link, body > #netbar, body > header.sitehead, body > #main-content, body > footer.sitefoot, body > nav.mobilebar'
    );
    targets.forEach(el => {
      if (isInert) {
        el.setAttribute('aria-hidden', 'true');
        el.inert = true;
      } else {
        el.removeAttribute('aria-hidden');
        el.inert = false;
      }
    });
  };

  const openQrModal = () => {
    const modal = $('qrShareModal');
    const host = $('qrCodeContainer');
    const urlEl = $('qrUrlDisplay');
    const triggerBtn = $('shareQrBtn');
    if (!modal || !host) return;
    lastQrTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : triggerBtn;
    activeQrUrl = getPwaShareUrl();
    const matrix = generateQrMatrix(activeQrUrl);
    host.replaceChildren(renderQrSvg(matrix, activeQrUrl));
    if (urlEl) urlEl.textContent = activeQrUrl;
    modal.classList.remove('hidden');
    if (triggerBtn) triggerBtn.setAttribute('aria-expanded', 'true');
    setBackgroundInert(true);
    const focusables = getModalFocusable(modal);
    const initialTarget = $('qrModalClose') || focusables[0];
    if (initialTarget) initialTarget.focus();
  };

  const closeQrModal = () => {
    const modal = $('qrShareModal');
    const triggerBtn = $('shareQrBtn');
    if (modal && !modal.classList.contains('hidden')) {
      modal.classList.add('hidden');
      if (triggerBtn) triggerBtn.setAttribute('aria-expanded', 'false');
      setBackgroundInert(false);
      const restoreTarget =
        lastQrTrigger && typeof lastQrTrigger.focus === 'function' ? lastQrTrigger : triggerBtn;
      lastQrTrigger = null;
      if (restoreTarget) restoreTarget.focus();
    }
  };

  if ($('shareQrBtn')) {
    $('shareQrBtn').setAttribute('aria-haspopup', 'dialog');
    $('shareQrBtn').setAttribute('aria-controls', 'qrShareModal');
    $('shareQrBtn').setAttribute('aria-expanded', 'false');
    $('shareQrBtn').addEventListener('click', openQrModal);
  }
  if ($('qrModalClose')) $('qrModalClose').addEventListener('click', closeQrModal);
  if ($('qrShareModal')) {
    $('qrShareModal').addEventListener('click', e => {
      if (e.target === $('qrShareModal')) closeQrModal();
    });
  }
  if ($('qrCopyUrlBtn')) {
    $('qrCopyUrlBtn').addEventListener('click', async () => {
      const msgs = getLangDict().messages;
      const urlToCopy = activeQrUrl || getPwaShareUrl();
      try {
        await navigator.clipboard.writeText(urlToCopy);
        toast(msgs.qrLinkCopied);
      } catch {
        toast(msgs.copyUnavailable);
      }
    });
  }

  document.addEventListener('keydown', e => {
    const qrModal = $('qrShareModal');
    if (e.key === 'Tab' && qrModal && !qrModal.classList.contains('hidden')) {
      const focusables = getModalFocusable(qrModal);
      if (focusables.length) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && (document.activeElement === first || !qrModal.contains(document.activeElement))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (document.activeElement === last || !qrModal.contains(document.activeElement))) {
          e.preventDefault();
          first.focus();
        }
      }
      return;
    }
    if (e.key === 'Escape') {
      closeIosModal();
      closeQrModal();
    }
  });

  window.addEventListener('online', networkState);
  window.addEventListener('offline', networkState);
}

async function init() {
  cart = loadJSON('vc360_cart', {});
  restoreDraft();
  const tableFromQr = new URLSearchParams(location.search).get('table');
  if (/^(?:[1-9]|1[0-2])$/.test(tableFromQr || '')) {
    const orderType = $('orderType');
    const tableSelect = $('tableNumber');
    if (orderType) orderType.value = 'Dine-in / Table Service';
    if (tableSelect) tableSelect.value = tableFromQr;
    toggleAddress();
    saveDraft();
  }
  bindEvents();
  attachImageFallbacks();
  networkState();
  setPartyDateMinimum();
  setupInstallUi();

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker
      .register('./service-worker.js', { updateViaCache: 'none' })
      .then(reg => reg.update())
      .catch(() => toast('Offline cache setup could not start.'));
  }

  let menuLoaded = false;
  try {
    const res = await fetch('./menu-data.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('Menu data could not load');
    const raw = await res.json();
    menuData = normalizeMenuData(raw);
    saveJSON('vc360_menu_cache', menuData);
    menuLoaded = true;
  } catch {
    const cached = loadJSON('vc360_menu_cache', null);
    if (cached && Array.isArray(cached.categories) && Array.isArray(cached.items)) {
      menuData = normalizeMenuData(cached);
      menuLoaded = true;
      toast('Showing saved offline menu');
    } else {
      if ($('menuGrid')) {
        $('menuGrid').textContent =
          'Menu unavailable. Check your connection and refresh. Your saved cart and details remain on this device.';
      }
      if ($('menuStats')) $('menuStats').textContent = 'Menu unavailable';
    }
  }

  updateMenuStats();

  hydrateHomepageFromMenu();
  drawCategories();
  renderMenu();
  if (menuLoaded) cleanCart();
  drawCart();
  updateSpecialButtons();
  vcRenderKitchen(); vcRenderCompletedBills(); vcRenderTableQrs();
  applyLanguage();
}

// Export pure logic for Node.js unit tests without breaking static browser loading
const VC360Core = {
  WA_NUMBER,
  WA_BASE_URL,
  ALLOWED_THEMES,
  FEATURED_SPECIALS,
  formatMoney,
  sanitizeText,
  normalizeMenuData,
  filterAndSortMenu,
  cleanCartEntries,
  computeCartTotals,
  isValidIndianPhone,
  getTodayISODate,
  buildOrderMessage,
  buildPartyMessage,
  buildWhatsAppUrl,
  getCategorySummary,
  getPwaShareUrl,
  generateQrMatrix
};

if (typeof globalThis !== 'undefined') {
  globalThis.VC360Core = VC360Core;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = VC360Core;
}

// Read-only bridge for the Firebase customer submission module.
if (typeof window !== 'undefined') {
  window.VC360GetOrderPayload = () => {
    const totals = computeCartTotals(cart, menuData.items);
    return {
      name: $('custName')?.value.trim() || '', phone: $('custPhone')?.value.trim() || '',
      orderType: $('orderType')?.value || '', address: $('custAddress')?.value.trim() || '',
      landmark: $('landmark')?.value.trim() || '', instructions: $('instructions')?.value.trim() || '',
      cart: totals.lines.map(({item,qty,lineTotal})=>({id:item.id,name:item.name,qty,price:item.priceType==='MRP'?null:Number(item.price),priceType:item.priceType,lineTotal})),
      message: lastOrder || '', status: 'new'
    };
  };
  window.VC360GetPartyPayload = () => ({
    name: $('partyName')?.value.trim() || '', phone: $('partyPhone')?.value.trim() || '',
    type: $('partyType')?.value || '', date: $('partyDate')?.value || '',
    guests: String($('partyGuests')?.value || ''), needs: $('partyNeeds')?.value.trim() || '',
    message: buildPartyMessage({name:$('partyName')?.value,phone:$('partyPhone')?.value,type:$('partyType')?.value,date:$('partyDate')?.value,guests:$('partyGuests')?.value,needs:$('partyNeeds')?.value}),
    status: 'new'
  });
}
if (typeof document !== 'undefined') {
  init();
}

/* ==================== TABLE ORDERS + KITCHEN DISPLAY ==================== */
const VC360_ACTIVE_KEY = 'vc360_active_orders';
window.addEventListener('storage', e=>{if(e.key===VC360_ACTIVE_KEY||e.key===VC360_BILLS_KEY){vcActiveOrders=vcLoadOrders(VC360_ACTIVE_KEY);vcCompletedBills=vcLoadOrders(VC360_BILLS_KEY);vcRenderKitchen();vcRenderCompletedBills();}});
const VC360_BILLS_KEY = 'vc360_completed_bills';
function vcLoadOrders(key) { try { const v=JSON.parse(localStorage.getItem(key)||'[]'); return Array.isArray(v)?v:[]; } catch { return []; } }
function vcSaveOrders() {
  try { localStorage.setItem(VC360_ACTIVE_KEY, JSON.stringify(vcActiveOrders)); localStorage.setItem(VC360_BILLS_KEY, JSON.stringify(vcCompletedBills)); }
  catch { toast('Storage is full or unavailable on this device.'); }
}
let vcActiveOrders = vcLoadOrders(VC360_ACTIVE_KEY);
let vcCompletedBills = vcLoadOrders(VC360_BILLS_KEY);
function vcMakeId() { return 'VC-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2,5).toUpperCase(); }
function vcPlaceTableOrder() {
  const totals = computeCartTotals(cart, menuData.items);
  if (!totals.units) { toast('Add dishes before sending an order.'); return; }
  const tableNo = $('tableNumber')?.value || new URLSearchParams(location.search).get('table') || '';
  if (!/^(?:[1-9]|1[0-2])$/.test(String(tableNo))) { toast('Please select Table 1–12.'); $('tableNumber')?.focus(); return; }
  const name = sanitizeText($('custName')?.value || '',80) || 'Table Guest';
  const phone = sanitizeText($('custPhone')?.value || '',20);
  const notes = sanitizeText($('instructions')?.value || '',300);
  const items = totals.lines.map(({item,qty,lineTotal})=>({id:item.id,name:item.name,qty,price:item.priceType==='MRP'?null:Number(item.price),priceType:item.priceType,lineTotal}));
  const amount = totals.fixedTotal;
  const order = {id:vcMakeId(),table:'Table '+tableNo,tableNumber:Number(tableNo),guest:name,phone,notes,items,subtotal:amount,mrpUnits:totals.mrpUnits,total:amount,status:'new',createdAt:Date.now()};
  vcActiveOrders.unshift(order); vcSaveOrders();
  cart={}; saveJSON('vc360_cart',cart); drawCart(); renderMenu(); updateSpecialButtons();
  vcRenderKitchen(); go('kitchen'); toast('Order '+order.id+' sent to kitchen on this device.');
}
function vcSetOrderStatus(id,status) {
  if(!['preparing','ready'].includes(status)) return;
  const order=vcActiveOrders.find(o=>o.id===id); if(!order)return;
  order.status=status; order.updatedAt=Date.now(); vcSaveOrders(); vcRenderKitchen();
}
function vcCompleteOrder(id) {
  const i=vcActiveOrders.findIndex(o=>o.id===id); if(i<0)return;
  const order=vcActiveOrders.splice(i,1)[0];
  vcCompletedBills.unshift({...order,completedAt:Date.now(),paymentStatus:'Pending'});
  vcSaveOrders(); vcRenderKitchen(); vcRenderCompletedBills(); toast('Bill generated for '+order.id+'. Payment is not recorded as received.');
}
function vcMakeElement(tag,className,textValue) {
  const el=document.createElement(tag);
  if(className) el.className=className;
  if(textValue!==undefined) el.textContent=String(textValue);
  return el;
}
function vcRenderKitchen() {
  const map=$('vcTableMap'),grid=$('vcKdsGrid'); if(!map||!grid)return;
  const counts={new:0,preparing:0,ready:0}; vcActiveOrders.forEach(o=>counts[o.status]=(counts[o.status]||0)+1);
  $('kdsNewCount').textContent=counts.new+' New'; $('kdsPreparingCount').textContent=counts.preparing+' Preparing'; $('kdsReadyCount').textContent=counts.ready+' Ready';
  map.replaceChildren();
  for(let n=1;n<=12;n++){
    const o=vcActiveOrders.find(x=>x.tableNumber===n);
    const el=vcMakeElement('div','t-box'+(o?' occupied':''));
    el.append(vcMakeElement('strong','', 'Table '+n));
    el.append(vcMakeElement('span','',o?o.id+' · '+o.status:'Available'));
    map.append(el);
  }
  grid.replaceChildren();
  if(!vcActiveOrders.length){
    grid.append(vcMakeElement('div','panel kitchen-empty','No active orders. New dine-in orders will appear here.'));
    return;
  }
  vcActiveOrders.forEach(o=>{
    const status=['new','preparing','ready'].includes(o.status)?o.status:'new';
    const card=vcMakeElement('article','kds-card status-'+status);
    const top=vcMakeElement('div','kds-top');
    const details=vcMakeElement('div','');
    details.append(vcMakeElement('strong','',o.table));
    details.append(vcMakeElement('div','muted small-note','#'+o.id+' · '+o.guest+' · '+Math.max(0,Math.floor((Date.now()-o.createdAt)/60000))+' min'));
    top.append(details,vcMakeElement('badge','',status.toUpperCase()));
    card.append(top);
    const list=vcMakeElement('ul','kds-items');
    (Array.isArray(o.items)?o.items:[]).forEach(it=>{
      const li=vcMakeElement('li','');
      li.append(vcMakeElement('span','',Number(it.qty||0)+'× '+it.name));
      li.append(vcMakeElement('b','',it.lineTotal===null?'MRP':formatMoney(it.lineTotal)));
      list.append(li);
    });
    card.append(list);
    card.append(vcMakeElement('p','muted small-note',o.notes?'Note: '+o.notes:'No special instructions'));
    const actions=vcMakeElement('div','kds-actions');
    const addAction=(label,className,attrs)=>{
      const button=vcMakeElement('button',className,label);
      Object.entries(attrs).forEach(([key,value])=>button.dataset[key]=String(value));
      actions.append(button);
    };
    if(status==='new') addAction('Start Preparing','gold',{vcStatus:'preparing',vcId:o.id});
    if(status==='preparing') addAction('Mark Ready','gold',{vcStatus:'ready',vcId:o.id});
    addAction('Complete & Generate Bill','green',{vcComplete:o.id});
    card.append(actions);
    grid.append(card);
  });
}
function vcRenderCompletedBills() {
  const host=$('vcCompletedBills');if(!host)return;
  host.replaceChildren();
  if(!vcCompletedBills.length){host.textContent='No completed bills yet.';return;}
  const list=vcMakeElement('div','vc-bill-list');
  vcCompletedBills.slice(0,30).forEach(b=>{
    const row=vcMakeElement('div','billrow');
    const details=vcMakeElement('span','');
    details.append(vcMakeElement('b','',b.table+' · '+b.id));
    details.append(vcMakeElement('small','',b.guest+' · '+new Date(b.completedAt).toLocaleString()));
    row.append(details,vcMakeElement('b','',formatMoney(b.subtotal)));
    list.append(row);
  });
  host.append(list);
}
function vcQrImageUrl(text) {
  // QR Server returns standards-compliant QR image for the exact table URL.
  return 'https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=12&data='+encodeURIComponent(text);
}
function vcRenderTableQrs() {
  const host=$('vcTableQrGrid');if(!host||host.dataset.ready==='1')return;
  const base=new URL('./',location.href);
  for(let n=1;n<=12;n++){
    const url=new URL('./',location.href);url.searchParams.set('table',String(n));
    const card=document.createElement('div');card.className='qr-card';
    const title=document.createElement('strong');title.textContent='TABLE '+n;
    const img=document.createElement('img');img.alt='QR code for Table '+n;img.loading='lazy';img.width=180;img.height=180;img.src=vcQrImageUrl(url.href);
    const link=document.createElement('a');link.href=url.href;link.textContent='Open table link';link.target='_blank';link.rel='noopener';
    card.append(title,img,link);host.append(card);
  }
  host.dataset.ready='1';
}
function vcPrintQrs() { window.print(); }
