import crypto from 'node:crypto';
import path from 'node:path';
import type { MenuItem } from '../src/data/menuCatalog.ts';
import type { ActiveOrder, OrderLineItem, OrderStatus, StaffRole } from '../src/types/vc360.ts';
import {
  ALLOWED_ORDER_MODES,
  calculateOrderTotals,
  detectSuspiciousPayload,
  sanitizePlainText,
} from '../src/utils/enterpriseLogic.ts';

export interface SessionClaims {
  sub: string;
  role: StaffRole;
  jti: string;
  iat: number;
  exp: number;
  epoch: number;
}

export interface ReceiptClaims {
  orderId: string;
  exp: number;
}

export function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasscode(passcode: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hashHex] = parts;
  if (!salt || !hashHex) return false;
  try {
    const expectedBuf = Buffer.from(hashHex, 'hex');
    const derivedBuf = crypto.scryptSync(passcode, salt, 64);
    if (expectedBuf.length !== derivedBuf.length) return false;
    return crypto.timingSafeEqual(expectedBuf, derivedBuf);
  } catch {
    return false;
  }
}

export function validateAdminPasscodeChange(
  currentPasscode: string,
  newPasscode: string,
  storedHash: string | null
): { ok: boolean; error?: string; code?: 400 | 401 } {
  if (!currentPasscode) {
    return { ok: false, error: 'Current administrator passcode is required.', code: 400 };
  }
  if (!storedHash || !verifyPasscode(currentPasscode, storedHash)) {
    return { ok: false, error: 'Current administrator passcode is incorrect.', code: 401 };
  }
  if (newPasscode.length < 8 || newPasscode.length > 128) {
    return {
      ok: false,
      error: 'New administrator passcode must be between 8 and 128 characters.',
      code: 400,
    };
  }
  if (timingSafeStringEqual(currentPasscode, newPasscode)) {
    return {
      ok: false,
      error: 'New administrator passcode must differ from the current passcode.',
      code: 400,
    };
  }
  return { ok: true };
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function encodeBase64Url(str: string): string {
  return Buffer.from(str, 'utf8').toString('base64url');
}

function decodeBase64Url(str: string): string {
  return Buffer.from(str, 'base64url').toString('utf8');
}

export function signToken<T extends object>(payload: T, secret: string): string {
  const body = encodeBase64Url(JSON.stringify(payload));
  const sig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyToken<T extends { exp?: number }>(token: string, secret: string): T | null {
  if (!token || typeof token !== 'string') return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const body = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!body || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(decodeBase64Url(body)) as T;
    if (typeof parsed.exp === 'number' && Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function signTableQrToken(tableNumber: number, seed: string, keyVersion: number): string {
  const msg = `table:${tableNumber}:v${keyVersion}`;
  return crypto.createHmac('sha256', seed).update(msg).digest('hex').slice(0, 16);
}

export function verifyTableQrToken(
  tableNumber: number,
  sig: string,
  seed: string,
  keyVersion: number
): boolean {
  if (!sig || typeof sig !== 'string' || !Number.isInteger(tableNumber) || tableNumber < 1 || tableNumber > 12) {
    return false;
  }
  const expected = signTableQrToken(tableNumber, seed, keyVersion);
  return timingSafeStringEqual(sig, expected);
}

export class SlidingWindowLimiter {
  private buckets = new Map<string, number[]>();
  private maxRequests: number;
  private windowMs: number;

  constructor(maxRequests: number, windowMs: number) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  check(key: string, now = Date.now()): { allowed: boolean; remaining: number; resetAt: number } {
    const cutoff = now - this.windowMs;
    const prev = this.buckets.get(key) || [];
    const active = prev.filter((ts) => ts > cutoff);
    if (active.length >= this.maxRequests) {
      this.buckets.set(key, active);
      return {
        allowed: false,
        remaining: 0,
        resetAt: active[0] + this.windowMs,
      };
    }
    active.push(now);
    this.buckets.set(key, active);
    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - active.length),
      resetAt: now + this.windowMs,
    };
  }
}

export interface OrderBuildResult {
  ok: boolean;
  error?: string;
  order?: ActiveOrder;
  suspiciousInputDetected: boolean;
  priceTamperAttempted: boolean;
}

export function validateAndBuildOrder(
  rawBody: unknown,
  menuById: ReadonlyMap<number, MenuItem>,
  now = Date.now()
): OrderBuildResult {
  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    return { ok: false, error: 'Invalid order payload.', suspiciousInputDetected: false, priceTamperAttempted: false };
  }
  const body = rawBody as Record<string, unknown>;

  const rawTable = typeof body.table === 'string' ? body.table.trim() : '';
  if (!(ALLOWED_ORDER_MODES as readonly string[]).includes(rawTable)) {
    return { ok: false, error: 'Invalid table or order mode selected.', suspiciousInputDetected: false, priceTamperAttempted: false };
  }

  const rawGuest = typeof body.guest === 'string' ? body.guest : '';
  const rawAddr = typeof body.addr === 'string' ? body.addr : '';
  const rawCakeNote = typeof body.cakeNote === 'string' ? body.cakeNote : '';

  const suspiciousInputDetected =
    detectSuspiciousPayload(rawGuest) ||
    detectSuspiciousPayload(rawAddr) ||
    detectSuspiciousPayload(rawCakeNote);

  const guest = sanitizePlainText(rawGuest, 60) || 'Walk-in Guest';
  const addr = sanitizePlainText(rawAddr, 160);
  const cakeNote = sanitizePlainText(rawCakeNote, 100);

  if (rawTable === 'Home Delivery' && addr.length < 5) {
    return {
      ok: false,
      error: 'Delivery address (minimum 5 characters) is required for Home Delivery.',
      suspiciousInputDetected,
      priceTamperAttempted: false,
    };
  }

  if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 60) {
    return {
      ok: false,
      error: 'Order must contain between 1 and 60 distinct menu items.',
      suspiciousInputDetected,
      priceTamperAttempted: false,
    };
  }

  let priceTamperAttempted = false;
  const mergedQty = new Map<number, number>();

  for (const entry of body.items) {
    if (!entry || typeof entry !== 'object') {
      return { ok: false, error: 'Malformed item entry.', suspiciousInputDetected, priceTamperAttempted };
    }
    const itemRec = entry as Record<string, unknown>;
    const id = Number(itemRec.id);
    const qty = Number(itemRec.qty);
    if (!Number.isInteger(id) || !Number.isInteger(qty) || qty < 1 || qty > 50) {
      return {
        ok: false,
        error: 'Each item must have a valid menu ID and quantity between 1 and 50.',
        suspiciousInputDetected,
        priceTamperAttempted,
      };
    }
    const catalogItem = menuById.get(id);
    if (!catalogItem) {
      return {
        ok: false,
        error: `Menu item #${id} does not exist in authoritative catalog.`,
        suspiciousInputDetected,
        priceTamperAttempted,
      };
    }
    if (typeof itemRec.price === 'number' && itemRec.price !== catalogItem.price) {
      priceTamperAttempted = true;
    }
    mergedQty.set(id, Math.min(50, (mergedQty.get(id) || 0) + qty));
  }

  const authoritativeItems: OrderLineItem[] = [];
  for (const [id, qty] of mergedQty.entries()) {
    const catalogItem = menuById.get(id)!;
    authoritativeItems.push({
      id: catalogItem.id,
      name: catalogItem.en,
      hi: catalogItem.hi,
      price: catalogItem.price,
      qty,
    });
  }

  const totals = calculateOrderTotals(authoritativeItems, rawTable);

  if (typeof body.clientGrandTotal === 'number' && body.clientGrandTotal !== totals.grand) {
    priceTamperAttempted = true;
  }

  const suffix = crypto.randomInt(1000, 9999);
  const order: ActiveOrder = {
    id: `VC-${suffix}`,
    table: rawTable,
    guest,
    addr,
    cakeNote,
    items: authoritativeItems,
    sub: totals.sub,
    cgst: totals.cgst,
    sgst: totals.sgst,
    gst: totals.gst,
    deliv: totals.deliv,
    grand: totals.grand,
    status: 'new',
    createdAt: now,
    updatedAt: now,
  };

  return { ok: true, order, suspiciousInputDetected, priceTamperAttempted };
}

export function transitionOrderStatus(
  current: OrderStatus,
  next: unknown
): { ok: boolean; status?: OrderStatus; error?: string } {
  if (next !== 'new' && next !== 'preparing' && next !== 'ready') {
    return { ok: false, error: 'Invalid target order status.' };
  }
  const allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
    new: ['preparing'],
    preparing: ['ready'],
    ready: [],
  };
  if (!allowedTransitions[current].includes(next)) {
    return {
      ok: false,
      error: `Cannot transition order from '${current}' to '${next}'.`,
    };
  }
  return { ok: true, status: next };
}

export function maskIpAddress(ip: string): string {
  const clean = sanitizePlainText(ip, 64);
  if (!clean) return 'local';
  if (clean.includes('.')) {
    const parts = clean.split('.');
    if (parts.length === 4) {
      return `${parts[0]}.${parts[1]}.x.x`;
    }
  }
  if (clean.includes(':')) {
    return `${clean.split(':').slice(0, 2).join(':')}::xxxx`;
  }
  return clean;
}

const PRODUCT_ASSETS_ROOT = path.resolve(process.cwd(), 'public', 'assets', 'products');

export function resolveSafeProductAssetPath(
  folder: string,
  filename: string
): { absolutePath: string; publicPath: string } | null {
  if (!/^[a-z0-9_-]{2,40}$/.test(folder)) return null;
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]{1,100}\.(png|jpe?g|webp|svg)$/i.test(filename)) {
    return null;
  }
  if (filename.includes('..') || folder.includes('..')) return null;

  const targetDir = path.resolve(PRODUCT_ASSETS_ROOT, folder);
  if (!targetDir.startsWith(PRODUCT_ASSETS_ROOT + path.sep)) return null;

  const absolutePath = path.resolve(targetDir, filename);
  if (!absolutePath.startsWith(targetDir + path.sep)) return null;

  return {
    absolutePath,
    publicPath: `/assets/products/${folder}/${filename}`,
  };
}

export function validateImageUploadPayload(dataUrl: unknown): {
  ok: boolean;
  ext?: 'png' | 'jpg' | 'webp';
  buffer?: Buffer;
  error?: string;
} {
  if (typeof dataUrl !== 'string') {
    return { ok: false, error: 'Image data URL string is required.' };
  }
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    return { ok: false, error: 'Only PNG, JPEG, or WebP base64 image payloads are supported.' };
  }
  const declaredType = match[1].toLowerCase();
  const base64Body = match[2];
  if (base64Body.length > 3_000_000) {
    return { ok: false, error: 'Image exceeds maximum 2 MB upload limit.' };
  }

  const buffer = Buffer.from(base64Body, 'base64');
  if (buffer.length < 32 || buffer.length > 2 * 1024 * 1024) {
    return { ok: false, error: 'Image size must be between 32 bytes and 2 MB.' };
  }

  // Magic-byte signature check
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isJpg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  if (declaredType === 'png' && !isPng) {
    return { ok: false, error: 'Uploaded PNG signature is invalid.' };
  }
  if ((declaredType === 'jpeg' || declaredType === 'jpg') && !isJpg) {
    return { ok: false, error: 'Uploaded JPEG signature is invalid.' };
  }
  if (declaredType === 'webp' && !isWebp) {
    return { ok: false, error: 'Uploaded WebP signature is invalid.' };
  }

  return {
    ok: true,
    ext: declaredType === 'png' ? 'png' : declaredType === 'webp' ? 'webp' : 'jpg',
    buffer,
  };
}
