import type { MenuCategory, MenuItem } from '../data/menuCatalog.ts';
import type { CompletedBill, OrderLineItem } from '../types/vc360.ts';

export const ALLOWED_ORDER_MODES = [
  'Table 1',
  'Table 2',
  'Table 3',
  'Table 4',
  'Table 5',
  'Table 6',
  'Table 7',
  'Table 8',
  'Table 9',
  'Table 10',
  'Table 11',
  'Table 12',
  'Takeaway',
  'Home Delivery',
] as const;

export const RESTAURANT_PHONE = '918104689152';
export const RESTAURANT_DISPLAY_PHONE = '8104689152';
export const RESTAURANT_UPI_ID = '8104689152@upi';
export const RESTAURANT_EMAIL = 'vanshcuisine360@gmail.com';
export const RESTAURANT_ADDRESS = 'Near Badi Nahar, Katara Market, Malpura, Agra 283102';

export function detectSuspiciousPayload(input: string): boolean {
  if (!input) return false;
  const patterns = [
    /<\s*script\b/i,
    /<\/?\s*[a-z][^>]*>/i,
    /\bon(?:error|load|click|mouseover|focus)\s*=/i,
    /javascript\s*:/i,
    /data\s*:\s*text\/html/i,
    /\{\s*"\$[a-z]+/i,
  ];
  return patterns.some((re) => re.test(input));
}

export function sanitizePlainText(input: unknown, maxLen = 120): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function isSafeExternalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:') {
      return parsed.hostname === 'wa.me' || parsed.hostname === 'api.whatsapp.com';
    }
    if (parsed.protocol === 'upi:') {
      return parsed.pathname === '//pay' || url.startsWith('upi://pay?');
    }
    return false;
  } catch {
    return false;
  }
}

export interface CalculatedTotals {
  sub: number;
  cgst: number;
  sgst: number;
  gst: number;
  deliv: number;
  grand: number;
}

export function calculateOrderTotals(
  items: ReadonlyArray<Pick<OrderLineItem, 'price' | 'qty'>>,
  mode: string
): CalculatedTotals {
  const sub = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const gst = Math.round(sub * 0.05);
  const cgst = Number((gst / 2).toFixed(2));
  const sgst = Number((gst - cgst).toFixed(2));
  const deliv = mode === 'Home Delivery' && sub > 0 ? 30 : 0;
  const grand = sub + gst + deliv;
  return { sub, cgst, sgst, gst, deliv, grand };
}

export interface EventQuoteResult {
  rate: number;
  guests: number;
  total: number;
  advance: number;
}

export function calculateEventQuote(rate: number, guestsInput: number): EventQuoteResult {
  const allowedRates = new Set([249, 349, 499]);
  const safeRate = allowedRates.has(rate) ? rate : 349;
  const safeGuests = Math.min(200, Math.max(15, Math.round(Number.isFinite(guestsInput) ? guestsInput : 35)));
  const total = safeRate * safeGuests;
  const advance = Math.round(total * 0.3);
  return { rate: safeRate, guests: safeGuests, total, advance };
}

export function buildUpiPaymentUri(orderId: string, amount: number): string {
  const safeId = sanitizePlainText(orderId, 24) || 'VC360';
  const safeAmt = Math.max(1, Math.round(amount));
  const params = new URLSearchParams({
    pa: RESTAURANT_UPI_ID,
    pn: 'VANSH CUISINE 360',
    am: String(safeAmt),
    cu: 'INR',
    tn: safeId,
  });
  return `upi://pay?${params.toString()}`;
}

export function buildWhatsAppOrderUrl(params: {
  table: string;
  guest: string;
  addr?: string;
  cakeNote?: string;
  items: OrderLineItem[];
  totals: CalculatedTotals;
  orderId?: string;
}): string {
  const lines = [
    `*VANSH CUISINE 360 — NEW ORDER*`,
    params.orderId ? `Order ID: *${sanitizePlainText(params.orderId, 24)}*` : '',
    `Mode: *${sanitizePlainText(params.table, 32)}*`,
    `Guest: ${sanitizePlainText(params.guest || 'Guest', 60)}`,
    params.addr ? `Address: ${sanitizePlainText(params.addr, 140)}` : '',
    ...params.items.map(
      (it) => `• ${sanitizePlainText(it.name, 60)} x${it.qty} = ₹${it.price * it.qty}`
    ),
    `Subtotal: ₹${params.totals.sub} | GST (5%): ₹${params.totals.gst}${
      params.totals.deliv ? ` | Delivery: ₹${params.totals.deliv}` : ''
    }`,
    `*Grand Total: ₹${params.totals.grand}*`,
    params.cakeNote ? `Cake Note: ${sanitizePlainText(params.cakeNote, 100)}` : '',
  ].filter(Boolean);

  return `https://wa.me/${RESTAURANT_PHONE}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildWhatsAppBillUrl(bill: CompletedBill): string {
  const lines = [
    `*VANSH CUISINE 360 — TAX INVOICE*`,
    `Bill: ${sanitizePlainText(bill.id, 24)} (${sanitizePlainText(bill.table, 32)})`,
    `Guest: ${sanitizePlainText(bill.guest, 60)}`,
    ...bill.items.map(
      (i) => `• ${sanitizePlainText(i.name, 60)} x${i.qty} = ₹${i.price * i.qty}`
    ),
    `Subtotal: ₹${bill.sub} | GST (5%): ₹${bill.gst}${
      bill.deliv ? ` | Delivery: ₹${bill.deliv}` : ''
    }`,
    `*Grand Total Paid: ₹${bill.grand}*`,
    `Thank you for dining at Malpura, Agra!`,
  ];
  return `https://wa.me/${RESTAURANT_PHONE}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildWhatsAppEventUrl(tierLabel: string, quote: EventQuoteResult): string {
  const msg = [
    `*VANSH CUISINE 360 — CELEBRATION / PARTY ENQUIRY*`,
    `Package: ${sanitizePlainText(tierLabel, 60)}`,
    `Estimated Guests: ${quote.guests}`,
    `Estimated Total: ₹${quote.total.toLocaleString('en-IN')} (30% Advance: ₹${quote.advance.toLocaleString('en-IN')})`,
    `Please confirm availability & menu customization.`,
  ].join('\n');
  return `https://wa.me/${RESTAURANT_PHONE}?text=${encodeURIComponent(msg)}`;
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function generateOfflineDishSVG(
  item: Pick<MenuItem, 'id' | 'cat' | 'en' | 'price'>,
  categories: ReadonlyArray<MenuCategory>
): string {
  const catObj = categories.find((c) => c.id === item.cat);
  const icon = catObj ? catObj.icon : '🍛';
  const palette = ['#1e3a8a', '#0f766e', '#b45309', '#6d28d9', '#be123c', '#0369a1'];
  const c1 = palette[item.id % palette.length];
  const c2 = palette[(item.id + 2) % palette.length];
  const safeTitle = escapeXml(item.en.slice(0, 26));
  const safePrice = escapeXml(`₹${item.price}`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260">
    <defs>
      <linearGradient id="g${item.id}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
    </defs>
    <rect width="400" height="260" fill="url(#g${item.id})"/>
    <circle cx="200" cy="112" r="56" fill="rgba(15,23,42,0.38)" stroke="rgba(255,255,255,0.35)" stroke-width="1.5"/>
    <text x="200" y="130" font-size="48" text-anchor="middle">${icon}</text>
    <rect x="296" y="16" width="84" height="28" rx="6" fill="rgba(15,23,42,0.85)"/>
    <text x="338" y="35" fill="#fbbf24" font-family="sans-serif" font-size="13" font-weight="700" text-anchor="middle">${safePrice}</text>
    <rect x="18" y="200" width="364" height="42" rx="8" fill="rgba(15,23,42,0.85)"/>
    <text x="200" y="226" fill="#ffffff" font-family="sans-serif" font-size="13" font-weight="600" text-anchor="middle">${safeTitle}</text>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}
