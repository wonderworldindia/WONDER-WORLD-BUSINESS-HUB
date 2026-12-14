import type { ImageGenerationStatus, MenuItem } from '../data/menuCatalog.ts';

export type OrderStatus = 'new' | 'preparing' | 'ready';

export type StaffRole = 'admin' | 'kitchen';

export type LanguageCode = 'en' | 'hi';

export type AppTab = 'order' | 'birthday' | 'admin' | 'tv' | 'business' | 'security';

export interface OrderLineItem {
  id: number;
  name: string;
  hi: string;
  price: number;
  qty: number;
}

export interface ActiveOrder {
  id: string;
  table: string;
  guest: string;
  addr: string;
  cakeNote: string;
  items: OrderLineItem[];
  sub: number;
  cgst: number;
  sgst: number;
  gst: number;
  deliv: number;
  grand: number;
  status: OrderStatus;
  createdAt: number;
  updatedAt: number;
}

export interface CompletedBill extends ActiveOrder {
  completedAt: number;
  completedAtFormatted: string;
  settledByRole: StaffRole;
}

export type AuditSeverity = 'info' | 'warning' | 'critical';

export interface AuditEvent {
  id: string;
  timestamp: number;
  eventType: string;
  severity: AuditSeverity;
  actor: string;
  summary: string;
  ipMasked: string;
}

export interface AuthStatusResponse {
  requiresInitialSetup: boolean;
  envAdminConfigured: boolean;
  envKitchenConfigured: boolean;
  kitchenPinConfigured: boolean;
  authenticated: boolean;
  role: StaffRole | null;
  expiresAt: number | null;
}

export interface TableQrEntry {
  tableNumber: number;
  url: string;
  signature: string;
  keyVersion: number;
}

export interface SecurityPostureSummary {
  serverSidePricing: boolean;
  scryptHashing: boolean;
  hmacSessionTokens: boolean;
  rateLimitingActive: boolean;
  xssSanitizationActive: boolean;
  cspHeadersActive: boolean;
  qrKeyVersion: number;
  kitchenPinConfigured: boolean;
  envAdminOverrideActive: boolean;
  blockedRequestsCount: number;
  sanitizedInputsCount: number;
  failedLoginsCount: number;
}

export interface BusinessSummaryResponse {
  todaySales: number;
  todayOrderCount: number;
  avgOrderValue: number;
  salesTargetProgress: number;
  qrKeyVersion: number;
  tableQrEntries: TableQrEntry[];
  recentBills: CompletedBill[];
}

export interface DuplicateImageGroup {
  img: string;
  productIds: number[];
  productNames: string[];
}

export interface ImageAuditSummary {
  totalProducts: number;
  aiGeneratedCount: number;
  verifiedPhotoCount: number;
  uploadedCount: number;
  pendingCount: number;
  verifiedTotalCount: number;
  missingCount: number;
  brokenCount: number;
  duplicateCount: number;
  duplicateGroups: DuplicateImageGroup[];
  coveragePercent: number;
  missingProductIds: number[];
  brokenProductIds: number[];
}

export interface AdminOrdersResponse {
  activeOrders: ActiveOrder[];
  completedBills: CompletedBill[];
}

export interface CatalogResponse {
  products: MenuItem[];
  imageAudit: ImageAuditSummary;
  brokenImageIds: number[];
  aiImageGenerationSupported: boolean;
}

export interface ProductDraftInput {
  cat: string;
  en: string;
  hi: string;
  price: number;
  star: boolean;
  desc: string;
  img?: string;
  isCelebration: boolean;
  imageStatus?: ImageGenerationStatus;
  imageVerified?: boolean;
}

export interface FirebaseUserSummary {
  uid: string;
  displayName: string;
  email: string;
  emailVerified: boolean;
  photoURL: string | null;
  isAdminEmail: boolean;
}

export interface CustomerOrderRecord {
  orderId: string;
  ownerUid: string;
  table: string;
  guest: string;
  addr?: string;
  cakeNote?: string;
  itemCount: number;
  sub: number;
  gst: number;
  deliv: number;
  grand: number;
  status: OrderStatus | 'completed';
  createdAtMs: number;
}

export interface CartMap {
  [dishId: number]: number;
}
