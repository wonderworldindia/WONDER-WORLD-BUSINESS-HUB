import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { CATEGORIES, type MenuItem } from './src/data/menuCatalog.ts';
import type { CompletedBill, StaffRole } from './src/types/vc360.ts';
import {
  getFolderForProduct,
  slugifyProductName,
  validateProductDraft,
} from './src/utils/blueprintValidation.ts';
import { buildServerProductSvg, computeImageAudit } from './src/utils/catalogAudit.ts';
import { calculateOrderTotals, sanitizePlainText } from './src/utils/enterpriseLogic.ts';
import { generateProductFoodPhoto } from './server/geminiImageService.ts';
import {
  hashPasscode,
  maskIpAddress,
  type ReceiptClaims,
  resolveSafeProductAssetPath,
  type SessionClaims,
  signTableQrToken,
  signToken,
  SlidingWindowLimiter,
  timingSafeStringEqual,
  transitionOrderStatus,
  validateAdminPasscodeChange,
  validateAndBuildOrder,
  validateImageUploadPayload,
  verifyPasscode,
  verifyTableQrToken,
  verifyToken,
} from './server/securityEngine.ts';
import { EnterpriseStore } from './server/store.ts';

dotenv.config();

const PORT = 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

const store = new EnterpriseStore();
const authLimiter = new SlidingWindowLimiter(10, 5 * 60 * 1000);
const orderLimiter = new SlidingWindowLimiter(25, 60 * 1000);
const imageReportLimiter = new SlidingWindowLimiter(60, 60 * 1000);

interface AuthedRequest extends Request {
  session?: SessionClaims;
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || '127.0.0.1';
}

function isOriginAllowed(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const parsedOrigin = new URL(origin);
    const reqHost = req.headers['x-forwarded-host'] || req.headers.host;
    if (typeof reqHost === 'string' && parsedOrigin.host === reqHost) {
      return true;
    }
    if (process.env.APP_URL) {
      try {
        const appUrl = new URL(process.env.APP_URL);
        if (parsedOrigin.origin === appUrl.origin) return true;
      } catch {
        // ignore invalid APP_URL
      }
    }
    if (parsedOrigin.hostname === 'localhost' || parsedOrigin.hostname === '127.0.0.1') {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function getAuthSession(req: Request): SessionClaims | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const rawToken = authHeader.slice(7).trim();
  const claims = verifyToken<SessionClaims>(rawToken, SESSION_SECRET);
  if (!claims) return null;
  const st = store.getState();
  if (claims.epoch !== st.sessionEpoch) return null;
  if (st.revokedTokenIds.includes(claims.jti)) return null;
  return claims;
}

function requireRole(allowedRoles: StaffRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    const session = getAuthSession(req);
    if (!session) {
      const st = store.getState();
      st.blockedRequestsCount += 1;
      store.appendAudit({
        eventType: 'UNAUTHORIZED_ACCESS_BLOCKED',
        severity: 'warning',
        actor: 'anonymous',
        summary: `Blocked unauthenticated request to ${req.method} ${req.path}`,
        ipMasked: maskIpAddress(getClientIp(req)),
      });
      res.status(401).json({ error: 'Staff authentication required.' });
      return;
    }
    if (!allowedRoles.includes(session.role)) {
      const st = store.getState();
      st.blockedRequestsCount += 1;
      store.appendAudit({
        eventType: 'FORBIDDEN_ROLE_BLOCKED',
        severity: 'warning',
        actor: session.role,
        summary: `Role '${session.role}' attempted restricted action ${req.method} ${req.path}`,
        ipMasked: maskIpAddress(getClientIp(req)),
      });
      res.status(403).json({ error: 'Administrator privileges required for this operation.' });
      return;
    }
    req.session = session;
    next();
  };
}

function getConfiguredEnvAdmin(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function getConfiguredEnvKitchen(): string {
  return (process.env.KITCHEN_PIN || '').trim();
}

function createSignedSession(role: StaffRole): { token: string; expiresAt: number } {
  const st = store.getState();
  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;
  const claims: SessionClaims = {
    sub: role === 'admin' ? 'vc360-admin' : 'vc360-kitchen',
    role,
    jti: crypto.randomBytes(12).toString('hex'),
    iat: now,
    exp: expiresAt,
    epoch: st.sessionEpoch,
  };
  return {
    token: signToken(claims, SESSION_SECRET),
    expiresAt,
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);

  // Strict security headers on all responses (supporting Firebase Auth/Firestore endpoints)
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    const firebaseConnect =
      'https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com';
    const connectSrc =
      process.env.NODE_ENV !== 'production'
        ? `connect-src 'self' ws://localhost:* ${firebaseConnect}`
        : `connect-src 'self' ${firebaseConnect}`;
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' https://apis.google.com",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "img-src 'self' data: blob: https://*.googleusercontent.com",
        "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com",
        connectSrc,
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; ')
    );

    if (req.path.startsWith('/api/')) {
      if (!isOriginAllowed(req)) {
        res.status(403).json({ error: 'Cross-origin request rejected by security policy.' });
        return;
      }
      res.setHeader('Cache-Control', 'no-store');
    }
    next();
  });

  // Route-specific 3MB parser strictly for Admin product/image uploads
  const imageUploadJsonParser = express.json({ limit: '3mb' });
  app.post('/api/admin/products', imageUploadJsonParser);
  app.post('/api/admin/products/:id/upload-image', imageUploadJsonParser);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'vansh-cuisine-360' });
  });

  // Public Dynamic Catalog & Image Coverage Summary
  app.get('/api/products', (_req, res) => {
    const st = store.getState();
    const products = store.getProducts();
    const imageAudit = computeImageAudit(products, st.brokenImageIds);
    res.json({
      products,
      imageAudit,
      brokenImageIds: st.brokenImageIds,
      aiImageGenerationSupported: Boolean((process.env.GEMINI_API_KEY || '').trim()),
    });
  });

  // Client-side broken image detector telemetry
  app.post('/api/images/report-broken', (req, res) => {
    const ip = getClientIp(req);
    const rate = imageReportLimiter.check(`img:${ip}`);
    if (!rate.allowed) {
      res.status(429).json({ error: 'Too many image error reports.' });
      return;
    }
    const productId = Number((req.body as Record<string, unknown>)?.productId);
    if (!Number.isInteger(productId) || productId < 1) {
      res.status(400).json({ error: 'Invalid productId.' });
      return;
    }
    store.markBrokenImage(productId);
    res.json({ ok: true });
  });

  // Public minimal table occupancy + count (no PII, no financials)
  app.get('/api/public/summary', (_req, res) => {
    const st = store.getState();
    const occupiedTables: Record<string, { status: string; orderId: string }> = {};
    for (const ord of st.activeOrders) {
      if (ord.table.startsWith('Table ')) {
        occupiedTables[ord.table] = { status: ord.status, orderId: ord.id };
      }
    }
    res.json({
      activeOrderCount: st.activeOrders.length,
      occupiedTables,
      serverTime: Date.now(),
    });
  });

  // Verify signed table QR query parameter if provided
  app.get('/api/public/verify-table', (req, res) => {
    const tableNum = Number(req.query.table);
    const sig = typeof req.query.sig === 'string' ? req.query.sig : '';
    const st = store.getState();
    if (!Number.isInteger(tableNum) || tableNum < 1 || tableNum > 12) {
      res.status(400).json({ valid: false, signed: false, error: 'Invalid table number.' });
      return;
    }
    if (!sig) {
      res.json({ valid: true, signed: false, table: `Table ${tableNum}` });
      return;
    }
    const verified = verifyTableQrToken(tableNum, sig, st.qrSecretSeed, st.qrKeyVersion);
    if (!verified) {
      st.blockedRequestsCount += 1;
      store.appendAudit({
        eventType: 'QR_SIGNATURE_MISMATCH',
        severity: 'warning',
        actor: 'customer-qr',
        summary: `Invalid or rotated QR signature detected for Table ${tableNum}.`,
        ipMasked: maskIpAddress(getClientIp(req)),
      });
      res.status(403).json({ valid: false, signed: true, error: 'Table QR signature is invalid or expired.' });
      return;
    }
    res.json({ valid: true, signed: true, table: `Table ${tableNum}` });
  });

  // Public Order Creation — strictly server-priced from dynamic catalog and sanitized
  app.post('/api/orders', (req, res) => {
    const ip = getClientIp(req);
    const rate = orderLimiter.check(`order:${ip}`);
    const st = store.getState();

    if (!rate.allowed) {
      st.blockedRequestsCount += 1;
      store.appendAudit({
        eventType: 'RATE_LIMIT_TRIGGERED',
        severity: 'warning',
        actor: 'customer',
        summary: 'Order submission rate limit exceeded; request throttled.',
        ipMasked: maskIpAddress(ip),
      });
      res.status(429).json({ error: 'Too many orders submitted rapidly. Please wait a moment.' });
      return;
    }

    const result = validateAndBuildOrder(req.body, store.getMenuById());
    if (result.suspiciousInputDetected) {
      st.sanitizedInputsCount += 1;
      store.appendAudit({
        eventType: 'XSS_INPUT_SANITIZED',
        severity: 'warning',
        actor: 'customer',
        summary: 'Suspicious markup or script pattern stripped from order fields.',
        ipMasked: maskIpAddress(ip),
      });
    }
    if (result.priceTamperAttempted) {
      st.blockedRequestsCount += 1;
      store.appendAudit({
        eventType: 'PRICE_TAMPER_BLOCKED',
        severity: 'critical',
        actor: 'customer',
        summary: 'Client price mismatch detected; server enforced authoritative catalog pricing.',
        ipMasked: maskIpAddress(ip),
      });
    }

    if (!result.ok || !result.order) {
      store.save();
      res.status(400).json({ error: result.error || 'Invalid order request.' });
      return;
    }

    st.activeOrders.unshift(result.order);
    store.appendAudit({
      eventType: 'ORDER_CREATED',
      severity: 'info',
      actor: result.order.table,
      summary: `Order ${result.order.id} placed for ${result.order.table} (₹${result.order.grand}, ${result.order.items.length} line items).`,
      ipMasked: maskIpAddress(ip),
    });

    const receiptClaims: ReceiptClaims = {
      orderId: result.order.id,
      exp: Date.now() + 24 * 60 * 60 * 1000,
    };
    const receiptToken = signToken(receiptClaims, SESSION_SECRET);

    res.status(201).json({
      order: result.order,
      receiptToken,
      priceCorrectionApplied: result.priceTamperAttempted,
    });
  });

  // Customer self-service order status lookup via signed receipt token
  app.get('/api/orders/:id/status', (req, res) => {
    const token = typeof req.query.token === 'string' ? req.query.token : '';
    const claims = verifyToken<ReceiptClaims>(token, SESSION_SECRET);
    const id = sanitizePlainText(req.params.id, 24);
    if (!claims || claims.orderId !== id) {
      res.status(401).json({ error: 'Valid receipt token required.' });
      return;
    }
    const st = store.getState();
    const active = st.activeOrders.find((o) => o.id === id);
    if (active) {
      res.json({ status: active.status, completed: false, order: active });
      return;
    }
    const bill = st.completedBills.find((b) => b.id === id);
    if (bill) {
      res.json({ status: 'completed', completed: true, bill });
      return;
    }
    res.status(404).json({ error: 'Order not found.' });
  });

  // Authentication status & first-run claim state
  app.get('/api/auth/status', (req, res) => {
    const st = store.getState();
    const envAdmin = getConfiguredEnvAdmin();
    const envKitchen = getConfiguredEnvKitchen();
    const session = getAuthSession(req);
    const requiresInitialSetup = !envAdmin && !st.adminCredentialHash;

    res.json({
      requiresInitialSetup,
      envAdminConfigured: Boolean(envAdmin),
      envKitchenConfigured: Boolean(envKitchen),
      kitchenPinConfigured: Boolean(envKitchen || st.kitchenPinHash),
      authenticated: Boolean(session),
      role: session ? session.role : null,
      expiresAt: session ? session.exp : null,
    });
  });

  // One-time first-run Admin credential claim when ADMIN_PASSCODE env is unset
  app.post('/api/auth/setup', (req, res) => {
    const ip = getClientIp(req);
    const st = store.getState();
    const envAdmin = getConfiguredEnvAdmin();

    if (envAdmin || st.adminCredentialHash) {
      res.status(409).json({ error: 'Administrator credentials are already configured.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const adminPasscode = typeof body?.adminPasscode === 'string' ? body.adminPasscode : '';
    const kitchenPin = typeof body?.kitchenPin === 'string' ? body.kitchenPin.trim() : '';

    if (adminPasscode.length < 8 || adminPasscode.length > 128) {
      res.status(400).json({ error: 'Administrator passcode must be between 8 and 128 characters.' });
      return;
    }
    if (kitchenPin && (kitchenPin.length < 4 || kitchenPin.length > 32)) {
      res.status(400).json({ error: 'Optional Kitchen PIN must be between 4 and 32 characters.' });
      return;
    }

    st.adminCredentialHash = hashPasscode(adminPasscode);
    if (kitchenPin) {
      st.kitchenPinHash = hashPasscode(kitchenPin);
    }

    store.appendAudit({
      eventType: 'ADMIN_CLAIMED',
      severity: 'info',
      actor: 'admin',
      summary: 'Initial administrator credentials claimed and hashed with scrypt.',
      ipMasked: maskIpAddress(ip),
    });

    const session = createSignedSession('admin');
    res.status(201).json({
      token: session.token,
      role: 'admin' as StaffRole,
      expiresAt: session.expiresAt,
    });
  });

  // Staff / Admin Login (rate-limited, timing-safe)
  app.post('/api/auth/login', (req, res) => {
    const ip = getClientIp(req);
    const rate = authLimiter.check(`auth:${ip}`);
    const st = store.getState();

    if (!rate.allowed) {
      st.blockedRequestsCount += 1;
      store.appendAudit({
        eventType: 'RATE_LIMIT_TRIGGERED',
        severity: 'critical',
        actor: 'anonymous',
        summary: 'Login brute-force protection triggered; authentication temporarily throttled.',
        ipMasked: maskIpAddress(ip),
      });
      res.status(429).json({ error: 'Too many sign-in attempts. Please wait 5 minutes before trying again.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const requestedRole: StaffRole = body?.role === 'kitchen' ? 'kitchen' : 'admin';
    const passcode = typeof body?.passcode === 'string' ? body.passcode : '';

    if (!passcode) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }

    const envAdmin = getConfiguredEnvAdmin();
    const envKitchen = getConfiguredEnvKitchen();

    let authenticated = false;
    if (requestedRole === 'admin') {
      if (envAdmin) {
        authenticated = timingSafeStringEqual(passcode, envAdmin);
      } else if (st.adminCredentialHash) {
        authenticated = verifyPasscode(passcode, st.adminCredentialHash);
      }
    } else {
      if (envKitchen) {
        authenticated = timingSafeStringEqual(passcode, envKitchen);
      } else if (st.kitchenPinHash) {
        authenticated = verifyPasscode(passcode, st.kitchenPinHash);
      }
    }

    if (!authenticated) {
      st.failedLoginsCount += 1;
      store.appendAudit({
        eventType: 'AUTH_FAILURE',
        severity: 'warning',
        actor: requestedRole,
        summary: `Failed ${requestedRole} sign-in attempt rejected.`,
        ipMasked: maskIpAddress(ip),
      });
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }

    store.appendAudit({
      eventType: 'AUTH_SUCCESS',
      severity: 'info',
      actor: requestedRole,
      summary: `Authenticated session issued for role '${requestedRole}'.`,
      ipMasked: maskIpAddress(ip),
    });

    const session = createSignedSession(requestedRole);
    res.json({
      token: session.token,
      role: requestedRole,
      expiresAt: session.expiresAt,
    });
  });

  app.post('/api/auth/logout', requireRole(['admin', 'kitchen']), (req: AuthedRequest, res) => {
    const st = store.getState();
    if (req.session) {
      st.revokedTokenIds.unshift(req.session.jti);
      if (st.revokedTokenIds.length > 200) {
        st.revokedTokenIds = st.revokedTokenIds.slice(0, 200);
      }
      store.appendAudit({
        eventType: 'AUTH_LOGOUT',
        severity: 'info',
        actor: req.session.role,
        summary: `Session token revoked on sign-out (${req.session.role}).`,
        ipMasked: maskIpAddress(getClientIp(req)),
      });
    }
    res.json({ ok: true });
  });

  // Admin Product CRUD & Image Management Routes
  app.get('/api/admin/orders', requireRole(['admin']), (_req, res) => {
    const st = store.getState();
    res.json({
      activeOrders: st.activeOrders,
      completedBills: st.completedBills.slice(0, 100),
    });
  });

  app.post('/api/admin/products', requireRole(['admin']), (req: AuthedRequest, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const validation = validateProductDraft(body, { requireImg: false });
    if (!validation.ok || !validation.sanitized) {
      res.status(400).json({ error: validation.errors.join(' ') });
      return;
    }

    const newId = store.getNextProductId();
    const draft = validation.sanitized;
    const folder = getFolderForProduct({ id: newId, cat: draft.cat, en: draft.en });
    const slug = slugifyProductName(draft.en);

    let finalImg = draft.img || '';
    let imageStatus = draft.imageStatus || 'pending_ai';
    let imageVerified = Boolean(draft.imageVerified);

    if (typeof body.uploadDataUrl === 'string' && body.uploadDataUrl.length > 0) {
      const upload = validateImageUploadPayload(body.uploadDataUrl);
      if (!upload.ok || !upload.buffer || !upload.ext) {
        res.status(400).json({ error: upload.error || 'Invalid uploaded image.' });
        return;
      }
      const target = resolveSafeProductAssetPath(folder, `${newId}-${slug}.${upload.ext}`);
      if (!target) {
        res.status(400).json({ error: 'Invalid image path.' });
        return;
      }
      fs.mkdirSync(path.dirname(target.absolutePath), { recursive: true });
      fs.writeFileSync(target.absolutePath, upload.buffer);
      finalImg = target.publicPath;
      imageStatus = 'uploaded';
      imageVerified = true;
    } else if (!finalImg) {
      const target = resolveSafeProductAssetPath(folder, `${newId}-${slug}.svg`);
      if (!target) {
        res.status(400).json({ error: 'Invalid asset destination path.' });
        return;
      }
      fs.mkdirSync(path.dirname(target.absolutePath), { recursive: true });
      fs.writeFileSync(
        target.absolutePath,
        buildServerProductSvg({ id: newId, cat: draft.cat, en: draft.en }, CATEGORIES),
        'utf8'
      );
      finalImg = target.publicPath;
      imageStatus = 'pending_ai';
      imageVerified = false;
    }

    const created: MenuItem = {
      id: newId,
      cat: draft.cat,
      en: draft.en,
      hi: draft.hi,
      price: draft.price,
      star: draft.star,
      desc: draft.desc,
      img: finalImg,
      isCelebration: draft.isCelebration,
      imageStatus,
      imageVerified,
    };

    store.upsertProduct(created);
    store.appendAudit({
      eventType: 'PRODUCT_CREATED',
      severity: 'info',
      actor: req.session?.role || 'admin',
      summary: `Created product #${created.id}: ${created.en} (₹${created.price}).`,
      ipMasked: maskIpAddress(getClientIp(req)),
    });

    res.status(201).json({ product: created });
  });

  app.patch('/api/admin/products/:id', requireRole(['admin']), (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const existing = store.getMenuById().get(id);
    if (!existing) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const merged = {
      cat: body.cat ?? existing.cat,
      en: body.en ?? existing.en,
      hi: body.hi ?? existing.hi,
      price: body.price ?? existing.price,
      star: body.star ?? existing.star,
      desc: body.desc ?? existing.desc,
      img: body.img ?? existing.img,
      isCelebration: body.isCelebration ?? existing.isCelebration,
      imageStatus: body.imageStatus ?? existing.imageStatus,
      imageVerified: body.imageVerified ?? existing.imageVerified,
    };

    const validation = validateProductDraft(merged, { requireImg: true });
    if (!validation.ok || !validation.sanitized) {
      res.status(400).json({ error: validation.errors.join(' ') });
      return;
    }

    const updated: MenuItem = {
      id: existing.id,
      cat: validation.sanitized.cat,
      en: validation.sanitized.en,
      hi: validation.sanitized.hi,
      price: validation.sanitized.price,
      star: validation.sanitized.star,
      desc: validation.sanitized.desc,
      img: validation.sanitized.img || existing.img,
      isCelebration: validation.sanitized.isCelebration,
      imageStatus: validation.sanitized.imageStatus || existing.imageStatus,
      imageVerified: Boolean(validation.sanitized.imageVerified),
    };

    store.upsertProduct(updated);
    store.appendAudit({
      eventType: 'PRODUCT_UPDATED',
      severity: 'info',
      actor: req.session?.role || 'admin',
      summary: `Updated product #${updated.id}: ${updated.en} (₹${updated.price}).`,
      ipMasked: maskIpAddress(getClientIp(req)),
    });

    res.json({ product: updated });
  });

  app.delete('/api/admin/products/:id', requireRole(['admin']), (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const removed = store.deleteProduct(id);
    if (!removed) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    store.appendAudit({
      eventType: 'PRODUCT_DELETED',
      severity: 'warning',
      actor: req.session?.role || 'admin',
      summary: `Deleted product #${removed.id}: ${removed.en}.`,
      ipMasked: maskIpAddress(getClientIp(req)),
    });
    res.json({ ok: true, deletedId: id });
  });

  app.post('/api/admin/products/:id/upload-image', requireRole(['admin']), (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const existing = store.getMenuById().get(id);
    if (!existing) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const check = validateImageUploadPayload((req.body as Record<string, unknown>)?.dataUrl);
    if (!check.ok || !check.buffer || !check.ext) {
      res.status(400).json({ error: check.error || 'Invalid image file.' });
      return;
    }

    const folder = getFolderForProduct(existing);
    const slug = slugifyProductName(existing.en);
    const filename = `${existing.id}-${slug}-upload-${Date.now()}.${check.ext}`;
    const target = resolveSafeProductAssetPath(folder, filename);
    if (!target) {
      res.status(400).json({ error: 'Unsafe destination asset path.' });
      return;
    }

    fs.mkdirSync(path.dirname(target.absolutePath), { recursive: true });
    fs.writeFileSync(target.absolutePath, check.buffer);

    const updated: MenuItem = {
      ...existing,
      img: target.publicPath,
      imageStatus: 'uploaded',
      imageVerified: true,
    };
    store.upsertProduct(updated);
    store.appendAudit({
      eventType: 'PRODUCT_IMAGE_UPLOADED',
      severity: 'info',
      actor: req.session?.role || 'admin',
      summary: `Uploaded verified photo for #${updated.id} (${updated.en}).`,
      ipMasked: maskIpAddress(getClientIp(req)),
    });

    res.json({ product: updated });
  });

  app.post('/api/admin/products/:id/generate-image', requireRole(['admin']), async (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const existing = store.getMenuById().get(id);
    if (!existing) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const gen = await generateProductFoodPhoto(existing);
    if (!gen.ok || !gen.publicPath) {
      res.status(gen.statusCode || 500).json({ error: gen.error || 'AI generation failed.' });
      return;
    }

    const updated: MenuItem = {
      ...existing,
      img: gen.publicPath,
      imageStatus: 'ai_generated',
      imageVerified: true,
    };
    store.upsertProduct(updated);
    store.appendAudit({
      eventType: 'PRODUCT_IMAGE_AI_GENERATED',
      severity: 'info',
      actor: req.session?.role || 'admin',
      summary: `Generated AI studio food photo for #${updated.id} (${updated.en}).`,
      ipMasked: maskIpAddress(getClientIp(req)),
    });

    res.json({ product: updated });
  });

  // Protected Kitchen Display System (KDS) Endpoints
  app.get('/api/kds/orders', requireRole(['admin', 'kitchen']), (_req, res) => {
    const st = store.getState();
    res.json({
      activeOrders: st.activeOrders,
      completedCount: st.completedBills.length,
    });
  });

  app.patch('/api/kds/orders/:id/status', requireRole(['admin', 'kitchen']), (req: AuthedRequest, res) => {
    const st = store.getState();
    const id = sanitizePlainText(req.params.id, 24);
    const ord = st.activeOrders.find((o) => o.id === id);
    if (!ord) {
      res.status(404).json({ error: 'Active order not found.' });
      return;
    }

    const next = (req.body as Record<string, unknown>)?.status;
    const transition = transitionOrderStatus(ord.status, next);
    if (!transition.ok || !transition.status) {
      res.status(400).json({ error: transition.error });
      return;
    }

    ord.status = transition.status;
    ord.updatedAt = Date.now();
    store.appendAudit({
      eventType: 'KDS_STATUS_CHANGED',
      severity: 'info',
      actor: req.session?.role || 'staff',
      summary: `Order ${ord.id} (${ord.table}) marked '${ord.status}'.`,
      ipMasked: maskIpAddress(getClientIp(req)),
    });

    res.json({ order: ord });
  });

  app.post('/api/kds/orders/:id/complete', requireRole(['admin', 'kitchen']), (req: AuthedRequest, res) => {
    const st = store.getState();
    const id = sanitizePlainText(req.params.id, 24);
    const idx = st.activeOrders.findIndex((o) => o.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Active order not found.' });
      return;
    }

    const ord = st.activeOrders[idx];
    st.activeOrders.splice(idx, 1);

    const now = Date.now();
    const bill: CompletedBill = {
      ...ord,
      completedAt: now,
      completedAtFormatted: new Date(now).toLocaleString('en-IN'),
      settledByRole: req.session?.role || 'kitchen',
    };
    st.completedBills.unshift(bill);

    store.appendAudit({
      eventType: 'BILL_COMPLETED',
      severity: 'info',
      actor: req.session?.role || 'staff',
      summary: `Order ${bill.id} (${bill.table}) settled for ₹${bill.grand} and table cleared.`,
      ipMasked: maskIpAddress(getClientIp(req)),
    });

    res.json({ bill });
  });

  app.post('/api/kds/demo', requireRole(['admin', 'kitchen']), (req: AuthedRequest, res) => {
    const st = store.getState();
    const products = store.getProducts();
    const menuById = store.getMenuById();
    const occupied = new Set(st.activeOrders.map((o) => o.table));
    let chosenTable = 'Table 1';
    for (let t = 1; t <= 12; t++) {
      if (!occupied.has(`Table ${t}`)) {
        chosenTable = `Table ${t}`;
        break;
      }
    }

    const poolIds = [1, 9, 17, 108, 127, 146, 162];
    const pick1 = menuById.get(poolIds[crypto.randomInt(0, poolIds.length)]) || products[0];
    const pick2 = menuById.get(84) || products[1] || products[0];
    const items = [
      { id: pick1.id, name: pick1.en, hi: pick1.hi, price: pick1.price, qty: 1 },
      { id: pick2.id, name: pick2.en, hi: pick2.hi, price: pick2.price, qty: 2 },
    ];
    const totals = calculateOrderTotals(items, chosenTable);
    const now = Date.now();
    const ord = {
      id: `VC-${crypto.randomInt(1000, 9999)}`,
      table: chosenTable,
      guest: `Demo Family (${chosenTable})`,
      addr: '',
      cakeNote: '',
      items,
      ...totals,
      status: 'new' as const,
      createdAt: now,
      updatedAt: now,
    };

    st.activeOrders.unshift(ord);
    store.appendAudit({
      eventType: 'DEMO_ORDER_SIMULATED',
      severity: 'info',
      actor: req.session?.role || 'staff',
      summary: `Simulated kitchen test order ${ord.id} on ${ord.table} (₹${ord.grand}).`,
      ipMasked: maskIpAddress(getClientIp(req)),
    });

    res.status(201).json({ order: ord });
  });

  // Admin-Only Business & Revenue Hub
  app.get('/api/business/summary', requireRole(['admin']), (req, res) => {
    const st = store.getState();
    const todaySales = st.completedBills.reduce((s, b) => s + b.grand, 0);
    const todayOrderCount = st.completedBills.length;
    const avgOrderValue = todayOrderCount > 0 ? Math.round(todaySales / todayOrderCount) : 0;
    const salesTargetProgress = Math.min(100, Math.round((todaySales / 20000) * 100));

    const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000';
    const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
    const baseUrl = process.env.APP_URL || `${proto}://${host}`;

    const tableQrEntries = Array.from({ length: 12 }, (_, idx) => {
      const tableNumber = idx + 1;
      const signature = signTableQrToken(tableNumber, st.qrSecretSeed, st.qrKeyVersion);
      return {
        tableNumber,
        url: `${baseUrl.replace(/\/$/, '')}/?table=${tableNumber}&sig=${signature}`,
        signature,
        keyVersion: st.qrKeyVersion,
      };
    });

    res.json({
      todaySales,
      todayOrderCount,
      avgOrderValue,
      salesTargetProgress,
      qrKeyVersion: st.qrKeyVersion,
      tableQrEntries,
      recentBills: st.completedBills.slice(0, 50),
    });
  });

  // Admin-Only Security Audit & Protocol Console
  app.get('/api/security/audit', requireRole(['admin']), (_req, res) => {
    const st = store.getState();
    res.json({
      posture: {
        serverSidePricing: true,
        scryptHashing: true,
        hmacSessionTokens: true,
        rateLimitingActive: true,
        xssSanitizationActive: true,
        cspHeadersActive: true,
        qrKeyVersion: st.qrKeyVersion,
        kitchenPinConfigured: Boolean(getConfiguredEnvKitchen() || st.kitchenPinHash),
        envAdminOverrideActive: Boolean(getConfiguredEnvAdmin()),
        blockedRequestsCount: st.blockedRequestsCount,
        sanitizedInputsCount: st.sanitizedInputsCount,
        failedLoginsCount: st.failedLoginsCount,
      },
      auditLogs: st.auditLogs.slice(0, 120),
    });
  });

  app.post('/api/security/admin-passcode', requireRole(['admin']), (req: AuthedRequest, res) => {
    const ip = getClientIp(req);
    if (getConfiguredEnvAdmin()) {
      res.status(409).json({
        error:
          'Administrator passcode is managed by the ADMIN_PASSCODE environment secret. Update it in Settings -> Secrets.',
      });
      return;
    }

    const st = store.getState();
    const body = req.body as Record<string, unknown>;
    const currentPasscode = typeof body?.currentPasscode === 'string' ? body.currentPasscode : '';
    const newPasscode = typeof body?.newPasscode === 'string' ? body.newPasscode : '';

    const check = validateAdminPasscodeChange(currentPasscode, newPasscode, st.adminCredentialHash);
    if (!check.ok) {
      if (check.code === 401) {
        st.failedLoginsCount += 1;
        store.appendAudit({
          eventType: 'AUTH_FAILURE',
          severity: 'warning',
          actor: req.session?.role || 'admin',
          summary: 'Rejected administrator passcode rotation due to incorrect current passcode.',
          ipMasked: maskIpAddress(ip),
        });
      }
      res.status(check.code || 400).json({ error: check.error });
      return;
    }

    st.adminCredentialHash = hashPasscode(newPasscode);
    st.sessionEpoch += 1;
    st.revokedTokenIds = [];
    store.appendAudit({
      eventType: 'ADMIN_PASSCODE_UPDATED',
      severity: 'info',
      actor: req.session?.role || 'admin',
      summary: 'Administrator passcode rotated (scrypt) and prior staff sessions invalidated.',
      ipMasked: maskIpAddress(ip),
    });

    const session = createSignedSession('admin');
    res.json({
      ok: true,
      token: session.token,
      role: 'admin' as StaffRole,
      expiresAt: session.expiresAt,
    });
  });

  app.post('/api/security/kitchen-pin', requireRole(['admin']), (req: AuthedRequest, res) => {
    const body = req.body as Record<string, unknown>;
    const pin = typeof body?.pin === 'string' ? body.pin.trim() : '';
    if (pin.length < 4 || pin.length > 32) {
      res.status(400).json({ error: 'Kitchen PIN must be between 4 and 32 characters.' });
      return;
    }
    const st = store.getState();
    st.kitchenPinHash = hashPasscode(pin);
    store.appendAudit({
      eventType: 'KITCHEN_PIN_UPDATED',
      severity: 'info',
      actor: req.session?.role || 'admin',
      summary: 'Kitchen operator PIN updated and hashed with scrypt.',
      ipMasked: maskIpAddress(getClientIp(req)),
    });
    res.json({ ok: true });
  });

  app.post('/api/security/rotate-qr', requireRole(['admin']), (req: AuthedRequest, res) => {
    const st = store.getState();
    st.qrSecretSeed = crypto.randomBytes(32).toString('hex');
    st.qrKeyVersion += 1;
    store.appendAudit({
      eventType: 'QR_KEYS_ROTATED',
      severity: 'info',
      actor: req.session?.role || 'admin',
      summary: `Table QR HMAC signing seed rotated to Key Version v${st.qrKeyVersion}.`,
      ipMasked: maskIpAddress(getClientIp(req)),
    });
    res.json({ ok: true, qrKeyVersion: st.qrKeyVersion });
  });

  app.post('/api/security/revoke-all-sessions', requireRole(['admin']), (req: AuthedRequest, res) => {
    const st = store.getState();
    st.sessionEpoch += 1;
    st.revokedTokenIds = [];
    store.appendAudit({
      eventType: 'SESSIONS_REVOKED',
      severity: 'warning',
      actor: req.session?.role || 'admin',
      summary: 'Administrator terminated all active staff sessions globally.',
      ipMasked: maskIpAddress(getClientIp(req)),
    });
    res.json({ ok: true });
  });

  // Frontend mounting: Vite dev middleware in dev, dist/ static in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vansh Cuisine 360 Enterprise Server listening on http://localhost:${PORT}`);
  });
}

startServer();
