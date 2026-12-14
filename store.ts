import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { MENU_ITEMS, type MenuItem } from '../src/data/menuCatalog.ts';
import type { ActiveOrder, AuditEvent, AuditSeverity, CompletedBill } from '../src/types/vc360.ts';

export interface EnterpriseStoreState {
  adminCredentialHash: string | null;
  kitchenPinHash: string | null;
  qrSecretSeed: string;
  qrKeyVersion: number;
  sessionEpoch: number;
  revokedTokenIds: string[];
  blockedRequestsCount: number;
  sanitizedInputsCount: number;
  failedLoginsCount: number;
  products: MenuItem[];
  brokenImageIds: number[];
  activeOrders: ActiveOrder[];
  completedBills: CompletedBill[];
  auditLogs: AuditEvent[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.resolve(DATA_DIR, 'vc360-store.json');

if (!STORE_FILE.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid store path configuration.');
}

function cloneDefaultCatalog(): MenuItem[] {
  return MENU_ITEMS.map((item) => ({ ...item }));
}

function createInitialStore(): EnterpriseStoreState {
  return {
    adminCredentialHash: null,
    kitchenPinHash: null,
    qrSecretSeed: crypto.randomBytes(32).toString('hex'),
    qrKeyVersion: 1,
    sessionEpoch: 1,
    revokedTokenIds: [],
    blockedRequestsCount: 0,
    sanitizedInputsCount: 0,
    failedLoginsCount: 0,
    products: cloneDefaultCatalog(),
    brokenImageIds: [],
    activeOrders: [],
    completedBills: [],
    auditLogs: [
      {
        id: `AUD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
        timestamp: Date.now(),
        eventType: 'SYSTEM_BOOT',
        severity: 'info',
        actor: 'system',
        summary: 'Enterprise API, dynamic product catalog, pricing engine, and audit ledger initialized.',
        ipMasked: '127.0.x.x',
      },
    ],
  };
}

export class EnterpriseStore {
  private state: EnterpriseStoreState;

  constructor() {
    this.state = this.load();
  }

  private load(): EnterpriseStoreState {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (!fs.existsSync(STORE_FILE)) {
        const initial = createInitialStore();
        this.persist(initial);
        return initial;
      }
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<EnterpriseStoreState>;
      const initial = createInitialStore();

      // Merge seeded catalog improvements (e.g., upgraded image paths) if products were not yet stored
      const products =
        Array.isArray(parsed.products) && parsed.products.length > 0
          ? parsed.products
          : initial.products;

      return {
        ...initial,
        ...parsed,
        products,
        brokenImageIds: Array.isArray(parsed.brokenImageIds)
          ? parsed.brokenImageIds.filter((n) => Number.isInteger(n))
          : [],
        revokedTokenIds: Array.isArray(parsed.revokedTokenIds) ? parsed.revokedTokenIds.slice(0, 200) : [],
        activeOrders: Array.isArray(parsed.activeOrders) ? parsed.activeOrders : [],
        completedBills: Array.isArray(parsed.completedBills) ? parsed.completedBills : [],
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs.slice(0, 500) : initial.auditLogs,
      };
    } catch {
      return createInitialStore();
    }
  }

  private persist(target: EnterpriseStoreState = this.state): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const tmpPath = path.resolve(DATA_DIR, `vc360-store.${process.pid}.tmp`);
      if (!tmpPath.startsWith(DATA_DIR + path.sep)) return;
      fs.writeFileSync(tmpPath, JSON.stringify(target, null, 2), 'utf8');
      fs.renameSync(tmpPath, STORE_FILE);
    } catch (err) {
      console.error('Failed to persist store:', err);
    }
  }

  getState(): EnterpriseStoreState {
    return this.state;
  }

  getProducts(): MenuItem[] {
    return this.state.products;
  }

  getMenuById(): Map<number, MenuItem> {
    return new Map(this.state.products.map((item) => [item.id, item]));
  }

  getNextProductId(): number {
    const maxId = this.state.products.reduce((max, item) => Math.max(max, item.id), 181);
    return maxId + 1;
  }

  upsertProduct(item: MenuItem): MenuItem {
    const idx = this.state.products.findIndex((p) => p.id === item.id);
    if (idx === -1) {
      this.state.products.push(item);
    } else {
      this.state.products[idx] = item;
    }
    this.state.brokenImageIds = this.state.brokenImageIds.filter((bid) => bid !== item.id);
    this.save();
    return item;
  }

  deleteProduct(id: number): MenuItem | null {
    const idx = this.state.products.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    const [removed] = this.state.products.splice(idx, 1);
    this.state.brokenImageIds = this.state.brokenImageIds.filter((bid) => bid !== id);
    this.save();
    return removed;
  }

  markBrokenImage(id: number): void {
    if (!Number.isInteger(id)) return;
    if (!this.state.products.some((p) => p.id === id)) return;
    if (!this.state.brokenImageIds.includes(id)) {
      this.state.brokenImageIds.push(id);
      this.save();
    }
  }

  clearBrokenImage(id: number): void {
    if (this.state.brokenImageIds.includes(id)) {
      this.state.brokenImageIds = this.state.brokenImageIds.filter((bid) => bid !== id);
      this.save();
    }
  }

  save(): void {
    this.persist(this.state);
  }

  appendAudit(params: {
    eventType: string;
    severity: AuditSeverity;
    actor: string;
    summary: string;
    ipMasked: string;
  }): AuditEvent {
    const evt: AuditEvent = {
      id: `AUD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      timestamp: Date.now(),
      eventType: params.eventType,
      severity: params.severity,
      actor: params.actor,
      summary: params.summary,
      ipMasked: params.ipMasked,
    };
    this.state.auditLogs.unshift(evt);
    if (this.state.auditLogs.length > 500) {
      this.state.auditLogs = this.state.auditLogs.slice(0, 500);
    }
    this.save();
    return evt;
  }
}
