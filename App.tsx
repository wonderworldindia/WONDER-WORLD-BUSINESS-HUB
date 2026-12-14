import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MENU_ITEMS, type MenuItem } from './data/menuCatalog.ts';
import type {
  ActiveOrder,
  AdminOrdersResponse,
  AppTab,
  AuditEvent,
  AuthStatusResponse,
  BusinessSummaryResponse,
  CartMap,
  CatalogResponse,
  CompletedBill,
  CustomerOrderRecord,
  FirebaseUserSummary,
  ImageAuditSummary,
  LanguageCode,
  OrderStatus,
  ProductDraftInput,
  SecurityPostureSummary,
  StaffRole,
} from './types/vc360.ts';
import {
  RESTAURANT_ADDRESS,
  RESTAURANT_DISPLAY_PHONE,
  RESTAURANT_EMAIL,
} from './utils/enterpriseLogic.ts';
import { computeImageAudit } from './utils/catalogAudit.ts';
import { playKitchenChime } from './utils/audioChime.ts';
import {
  recordImageAuditRunInFirestore,
  saveOrderToFirestore,
  signInWithGoogleCustomer,
  signOutFirebaseCustomer,
  subscribeCustomerOrders,
  subscribeFirebaseAuth,
  syncCatalogToFirestore,
  testFirestoreConnection,
} from './firebase.ts';
import type { User } from 'firebase/auth';
import { AdminDashboardView } from './components/AdminDashboardView.tsx';
import { BirthdayStoreView } from './components/BirthdayStoreView.tsx';
import { BusinessHubView } from './components/BusinessHubView.tsx';
import { DishPreviewModal } from './components/DishPreviewModal.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { KitchenDisplayView } from './components/KitchenDisplayView.tsx';
import { OrderView } from './components/OrderView.tsx';
import { SecurityConsoleView } from './components/SecurityConsoleView.tsx';
import { StaffAuthGate } from './components/StaffAuthGate.tsx';
import { ThermalBillModal } from './components/ThermalBillModal.tsx';
import { TopBar } from './components/TopBar.tsx';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('order');
  const [lang, setLang] = useState<LanguageCode>('en');
  const [isDark, setIsDark] = useState<boolean>(true);

  // Dynamic Catalog & Image Audit state
  const [products, setProducts] = useState<MenuItem[]>(MENU_ITEMS);
  const [brokenImageIds, setBrokenImageIds] = useState<number[]>([]);
  const [imageAudit, setImageAudit] = useState<ImageAuditSummary>(() =>
    computeImageAudit(MENU_ITEMS, [])
  );
  const [aiImageGenerationSupported, setAiImageGenerationSupported] =
    useState<boolean>(false);

  // Firebase Customer & Cloud Sync state
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUserSummary | null>(null);
  const firebaseRawUserRef = useRef<User | null>(null);
  const [customerOrders, setCustomerOrders] = useState<CustomerOrderRecord[]>([]);

  // Customer ordering state
  const [orderMode, setOrderMode] = useState<string>('Table 1');
  const [guestName, setGuestName] = useState<string>('');
  const [deliveryAddr, setDeliveryAddr] = useState<string>('');
  const [cakeNote, setCakeNote] = useState<string>('');
  const [cart, setCart] = useState<CartMap>({});
  const [previewDish, setPreviewDish] = useState<MenuItem | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState<boolean>(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [lastSubmittedOrder, setLastSubmittedOrder] = useState<{
    order: ActiveOrder;
    receiptToken: string;
  } | null>(null);
  const [qrVerificationNote, setQrVerificationNote] = useState<string | null>(null);

  // In-memory staff authentication (never persisted to localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse>({
    requiresInitialSetup: false,
    envAdminConfigured: false,
    envKitchenConfigured: false,
    kitchenPinConfigured: false,
    authenticated: false,
    role: null,
    expiresAt: null,
  });
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState<boolean>(false);

  // Operations state (KDS, Admin, Business, Security)
  const [publicOrderCount, setPublicOrderCount] = useState<number>(0);
  const [activeOrders, setActiveOrders] = useState<ActiveOrder[]>([]);
  const [completedBills, setCompletedBills] = useState<CompletedBill[]>([]);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [settledBill, setSettledBill] = useState<CompletedBill | null>(null);
  const [businessSummary, setBusinessSummary] = useState<BusinessSummaryResponse | null>(null);
  const [businessLoading, setBusinessLoading] = useState<boolean>(false);
  const [securityPosture, setSecurityPosture] = useState<SecurityPostureSummary | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditEvent[]>([]);
  const [securityLoading, setSecurityLoading] = useState<boolean>(false);

  // Toast feedback
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const knownOrderIdsRef = useRef<Set<string>>(new Set());
  const reportedBrokenRef = useRef<Set<number>>(new Set());

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 5000);
  }, []);

  const productsById = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const totalCartItems = useMemo(
    () => Object.values(cart).reduce((sum, n) => sum + n, 0),
    [cart]
  );

  // Theme sync with <html class="dark">
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  // Fetch authoritative catalog from server
  const fetchCatalog = useCallback(async () => {
    try {
      const res = await fetch('/api/products');
      if (!res.ok) return;
      const data = (await res.json()) as CatalogResponse;
      if (Array.isArray(data.products) && data.products.length > 0) {
        setProducts(data.products);
        setBrokenImageIds(data.brokenImageIds || []);
        setImageAudit(data.imageAudit);
        setAiImageGenerationSupported(Boolean(data.aiImageGenerationSupported));
      }
    } catch {
      // fallback to local seed
    }
  }, []);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);

  // Firebase Auth & connection test
  useEffect(() => {
    testFirestoreConnection().catch(() => {});
    const unsub = subscribeFirebaseAuth((summary, rawUser) => {
      firebaseRawUserRef.current = rawUser;
      setFirebaseUser(summary);
      if (summary && !guestName) {
        setGuestName(summary.displayName);
      }
    });
    return unsub;
  }, [guestName]);

  useEffect(() => {
    if (!firebaseUser) {
      setCustomerOrders([]);
      return;
    }
    const unsub = subscribeCustomerOrders(firebaseUser, setCustomerOrders);
    return unsub;
  }, [firebaseUser]);

  // URL parameter initialization (?table=4&sig=... or ?mode=tv)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tParam = params.get('table');
    const sigParam = params.get('sig');
    if (tParam && Number(tParam) >= 1 && Number(tParam) <= 12) {
      const tableNum = Number(tParam);
      setOrderMode(`Table ${tableNum}`);
      const qs = new URLSearchParams({ table: String(tableNum) });
      if (sigParam) qs.set('sig', sigParam);
      fetch(`/api/public/verify-table?${qs.toString()}`)
        .then(async (res) => {
          const data = (await res.json()) as { valid?: boolean; signed?: boolean; error?: string };
          if (res.ok && data.valid && data.signed) {
            setQrVerificationNote(
              `Verified QR session for Table ${tableNum}. Server-authenticated menu loaded.`
            );
          } else if (!res.ok && data.error) {
            setQrVerificationNote(`Table QR notice: ${data.error}`);
          }
        })
        .catch(() => {});
    }
    if (params.get('mode') === 'tv') {
      setActiveTab('tv');
    }
  }, []);

  const fetchAuthStatus = useCallback(async (token: string | null) => {
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/auth/status', { headers });
      if (!res.ok) return;
      const data = (await res.json()) as AuthStatusResponse;
      setAuthStatus(data);
      if (token && !data.authenticated) {
        setAuthToken(null);
      }
    } catch {
      // ignore transient network errors
    }
  }, []);

  useEffect(() => {
    fetchAuthStatus(authToken);
  }, [authToken, fetchAuthStatus]);

  const fetchPublicSummary = useCallback(async () => {
    try {
      const res = await fetch('/api/public/summary');
      if (!res.ok) return;
      const data = (await res.json()) as { activeOrderCount: number };
      setPublicOrderCount(data.activeOrderCount);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchPublicSummary();
    const id = window.setInterval(fetchPublicSummary, 5000);
    return () => window.clearInterval(id);
  }, [fetchPublicSummary]);

  const fetchKdsOrders = useCallback(
    async (playAlertOnNew = false) => {
      if (!authToken) return;
      try {
        const res = await fetch('/api/kds/orders', {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.status === 401) {
          setAuthToken(null);
          await fetchAuthStatus(null);
          return;
        }
        if (!res.ok) return;
        const data = (await res.json()) as { activeOrders: ActiveOrder[] };
        const incoming = data.activeOrders || [];
        if (playAlertOnNew) {
          const hasNew = incoming.some((o) => !knownOrderIdsRef.current.has(o.id));
          if (hasNew && knownOrderIdsRef.current.size > 0) {
            playKitchenChime();
          }
        }
        knownOrderIdsRef.current = new Set(incoming.map((o) => o.id));
        setActiveOrders(incoming);
        setPublicOrderCount(incoming.length);
      } catch {
        // ignore
      }
    },
    [authToken, fetchAuthStatus]
  );

  const fetchAdminOrders = useCallback(async () => {
    if (!authToken || authStatus.role !== 'admin') return;
    try {
      const res = await fetch('/api/admin/orders', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as AdminOrdersResponse;
      setActiveOrders(data.activeOrders || []);
      setCompletedBills(data.completedBills || []);
    } catch {
      // ignore
    }
  }, [authToken, authStatus.role]);

  useEffect(() => {
    if (!authToken || activeTab !== 'tv') return;
    fetchKdsOrders(false);
    const id = window.setInterval(() => fetchKdsOrders(true), 3000);
    return () => window.clearInterval(id);
  }, [authToken, activeTab, fetchKdsOrders]);

  useEffect(() => {
    if (authToken && authStatus.role === 'admin' && activeTab === 'admin') {
      fetchAdminOrders();
      fetchCatalog();
    }
  }, [authToken, authStatus.role, activeTab, fetchAdminOrders, fetchCatalog]);

  const fetchBusinessSummary = useCallback(async () => {
    if (!authToken) return;
    setBusinessLoading(true);
    try {
      const res = await fetch('/api/business/summary', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401 || res.status === 403) {
        await fetchAuthStatus(authToken);
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as BusinessSummaryResponse;
      setBusinessSummary(data);
    } finally {
      setBusinessLoading(false);
    }
  }, [authToken, fetchAuthStatus]);

  useEffect(() => {
    if (authToken && authStatus.role === 'admin' && activeTab === 'business') {
      fetchBusinessSummary();
    }
  }, [authToken, authStatus.role, activeTab, fetchBusinessSummary]);

  const fetchSecurityAudit = useCallback(async () => {
    if (!authToken) return;
    setSecurityLoading(true);
    try {
      const res = await fetch('/api/security/audit', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401 || res.status === 403) {
        await fetchAuthStatus(authToken);
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as {
        posture: SecurityPostureSummary;
        auditLogs: AuditEvent[];
      };
      setSecurityPosture(data.posture);
      setAuditLogs(data.auditLogs);
    } finally {
      setSecurityLoading(false);
    }
  }, [authToken, fetchAuthStatus]);

  useEffect(() => {
    if (authToken && authStatus.role === 'admin' && activeTab === 'security') {
      fetchSecurityAudit();
    }
  }, [authToken, authStatus.role, activeTab, fetchSecurityAudit]);

  const handleReportBrokenImage = useCallback((id: number) => {
    if (reportedBrokenRef.current.has(id)) return;
    reportedBrokenRef.current.add(id);
    setBrokenImageIds((prev) => {
      const next = prev.includes(id) ? prev : [...prev, id];
      setImageAudit(computeImageAudit(products, next));
      return next;
    });
    fetch('/api/images/report-broken', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: id }),
    }).catch(() => {});
  }, [products]);

  const handleChangeQty = (id: number, delta: number) => {
    setCart((prev) => {
      const next = (prev[id] || 0) + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: Math.min(50, next) };
    });
  };

  const handleSubmitOrder = async () => {
    const items = Object.entries(cart)
      .map(([idStr, qty]) => {
        const item = productsById.get(Number(idStr));
        return item && qty > 0 ? { id: item.id, qty } : null;
      })
      .filter((x): x is { id: number; qty: number } => x !== null);

    if (items.length === 0) {
      setOrderError('Please add at least one dish before placing an order.');
      return;
    }

    setSubmittingOrder(true);
    setOrderError(null);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          table: orderMode,
          guest: guestName,
          addr: orderMode === 'Home Delivery' ? deliveryAddr : '',
          cakeNote,
          items,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        order?: ActiveOrder;
        receiptToken?: string;
      };
      if (!res.ok || !data.order || !data.receiptToken) {
        setOrderError(data.error || 'Could not submit order.');
        return;
      }

      if (firebaseRawUserRef.current) {
        await saveOrderToFirestore(firebaseRawUserRef.current, data.order);
      }

      setLastSubmittedOrder({ order: data.order, receiptToken: data.receiptToken });
      setCart({});
      setGuestName(data.order.guest === 'Walk-in Guest' ? '' : data.order.guest);
      setDeliveryAddr(data.order.addr);
      setCakeNote('');
      playKitchenChime();
      await fetchPublicSummary();
      showToast(`Order ${data.order.id} (${data.order.table}) sent to Kitchen Display.`);
    } catch {
      setOrderError('Network error while submitting order.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleRefreshOrderStatus = async () => {
    if (!lastSubmittedOrder) return;
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(lastSubmittedOrder.order.id)}/status?token=${encodeURIComponent(
          lastSubmittedOrder.receiptToken
        )}`
      );
      if (!res.ok) return;
      const data = (await res.json()) as {
        completed: boolean;
        order?: ActiveOrder;
        bill?: CompletedBill;
      };
      if (data.order) {
        setLastSubmittedOrder((prev) => (prev ? { ...prev, order: data.order! } : null));
      } else if (data.completed && data.bill) {
        setLastSubmittedOrder((prev) =>
          prev ? { ...prev, order: { ...data.bill!, status: 'ready' } } : null
        );
        showToast(`Order #${data.bill.id} is completed & billed (₹${data.bill.grand}).`);
      }
    } catch {
      // ignore
    }
  };

  const handleGoogleAccountToggle = async () => {
    if (firebaseUser) {
      await signOutFirebaseCustomer();
      showToast('Signed out of customer Google account.');
      return;
    }
    try {
      const summary = await signInWithGoogleCustomer();
      showToast(`Signed in with Google as ${summary.displayName}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In cancelled.';
      showToast(msg);
    }
  };

  const handleClaimAdmin = async (adminPasscode: string, kitchenPin: string) => {
    setAuthSubmitting(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminPasscode, kitchenPin }),
      });
      const data = (await res.json()) as {
        error?: string;
        token?: string;
        role?: StaffRole;
      };
      if (!res.ok || !data.token || !data.role) {
        setAuthError(data.error || 'Setup failed.');
        return;
      }
      setAuthToken(data.token);
      await fetchAuthStatus(data.token);
      showToast('Administrator credentials claimed and signed in.');
    } catch {
      setAuthError('Network error during initial setup.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogin = async (role: StaffRole, passcode: string) => {
    setAuthSubmitting(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, passcode }),
      });
      const data = (await res.json()) as {
        error?: string;
        token?: string;
      };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Sign-in failed.');
        return;
      }
      setAuthToken(data.token);
      await fetchAuthStatus(data.token);
      showToast(`Signed in as ${role === 'admin' ? 'Administrator' : 'Kitchen Operator'}.`);
    } catch {
      setAuthError('Network error during sign-in.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    if (authToken) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      }).catch(() => {});
    }
    setAuthToken(null);
    setActiveOrders([]);
    setCompletedBills([]);
    setBusinessSummary(null);
    setAuditLogs([]);
    await fetchAuthStatus(null);
    showToast('Signed out and session token revoked.');
  };

  const handleKdsUpdateStatus = async (orderId: string, status: OrderStatus) => {
    if (!authToken) return;
    setBusyOrderId(orderId);
    try {
      const res = await fetch(`/api/kds/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        await fetchKdsOrders(false);
        await fetchAdminOrders();
      }
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleKdsComplete = async (orderId: string) => {
    if (!authToken) return;
    setBusyOrderId(orderId);
    try {
      const res = await fetch(`/api/kds/orders/${encodeURIComponent(orderId)}/complete`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = (await res.json()) as { bill?: CompletedBill };
      if (res.ok && data.bill) {
        playKitchenChime();
        setSettledBill(data.bill);
        await fetchKdsOrders(false);
        await fetchAdminOrders();
        showToast(`${data.bill.table} Order #${data.bill.id} settled (₹${data.bill.grand}).`);
      }
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleKdsSimulate = async () => {
    if (!authToken) return;
    const res = await fetch('/api/kds/demo', {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const data = (await res.json()) as { order?: ActiveOrder };
    if (res.ok && data.order) {
      playKitchenChime();
      await fetchKdsOrders(false);
      showToast(`Simulated order #${data.order.id} on ${data.order.table}.`);
    }
  };

  // Admin Product CRUD & Image handlers
  const handleCreateProduct = async (
    draft: ProductDraftInput,
    uploadDataUrl?: string
  ) => {
    if (!authToken) return;
    const res = await fetch('/api/admin/products', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ ...draft, uploadDataUrl }),
    });
    const data = (await res.json()) as { error?: string; product?: MenuItem };
    if (!res.ok || !data.product) {
      throw new Error(data.error || 'Failed to add product.');
    }
    await fetchCatalog();
    showToast(`Added product #${data.product.id}: ${data.product.en}.`);
  };

  const handleUpdateProduct = async (
    id: number,
    patch: Partial<ProductDraftInput>
  ) => {
    if (!authToken) return;
    const res = await fetch(`/api/admin/products/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(patch),
    });
    const data = (await res.json()) as { error?: string; product?: MenuItem };
    if (!res.ok || !data.product) {
      throw new Error(data.error || 'Failed to update product.');
    }
    await fetchCatalog();
    showToast(`Updated product #${data.product.id}: ${data.product.en}.`);
  };

  const handleDeleteProduct = async (id: number) => {
    if (!authToken) return;
    const res = await fetch(`/api/admin/products/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      showToast(data.error || 'Could not delete product.');
      return;
    }
    await fetchCatalog();
    showToast(`Deleted product #${id} from catalog.`);
  };

  const handleUploadProductImage = async (id: number, dataUrl: string) => {
    if (!authToken) return;
    const res = await fetch(`/api/admin/products/${id}/upload-image`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ dataUrl }),
    });
    const data = (await res.json()) as { error?: string; product?: MenuItem };
    if (!res.ok || !data.product) {
      throw new Error(data.error || 'Image upload failed.');
    }
    await fetchCatalog();
    showToast(`Published new photo for #${data.product.id} ${data.product.en}.`);
  };

  const handleGenerateAiImage = async (id: number) => {
    if (!authToken) return;
    const res = await fetch(`/api/admin/products/${id}/generate-image`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const data = (await res.json()) as { error?: string; product?: MenuItem };
    if (!res.ok || !data.product) {
      throw new Error(data.error || 'AI image generation failed.');
    }
    await fetchCatalog();
    showToast(`Generated AI photo for #${data.product.id} ${data.product.en}.`);
  };

  const handleSyncFirestore = async () => {
    let rawUser = firebaseRawUserRef.current;
    if (!rawUser) {
      try {
        await signInWithGoogleCustomer();
        rawUser = firebaseRawUserRef.current;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Google Sign-In required.');
        return;
      }
    }
    if (!rawUser) return;
    const res = await syncCatalogToFirestore(rawUser, products);
    if (res.error) {
      showToast(res.error);
      return;
    }
    await recordImageAuditRunInFirestore(rawUser, imageAudit);
    showToast(`Synced ${res.syncedCount} products & image audit run to Firestore.`);
  };

  const handleUpdateAdminPasscode = async (currentPasscode: string, newPasscode: string) => {
    if (!authToken) return;
    const res = await fetch('/api/security/admin-passcode', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ currentPasscode, newPasscode }),
    });
    const data = (await res.json()) as { error?: string; token?: string };
    if (!res.ok || !data.token) {
      throw new Error(data.error || 'Failed to update administrator passcode.');
    }
    setAuthToken(data.token);
    await fetchAuthStatus(data.token);
    showToast('Administrator passcode updated and sessions rotated.');
  };

  const handleUpdateKitchenPin = async (pin: string) => {
    if (!authToken) return;
    const res = await fetch('/api/security/kitchen-pin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ pin }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Failed to update Kitchen PIN.');
    }
    await fetchAuthStatus(authToken);
    await fetchSecurityAudit();
    showToast('Kitchen operator PIN updated.');
  };

  const handleRotateQrKeys = async () => {
    if (!authToken) return;
    const res = await fetch('/api/security/rotate-qr', {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      await fetchSecurityAudit();
      showToast('Table QR HMAC signing keys rotated.');
    }
  };

  const handleRevokeAllSessions = async () => {
    if (!authToken) return;
    const res = await fetch('/api/security/revoke-all-sessions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      setAuthToken(null);
      await fetchAuthStatus(null);
      showToast('All active staff sessions revoked.');
    }
  };

  const isAuthenticated = authStatus.authenticated && Boolean(authToken);
  const hasKdsAccess =
    isAuthenticated && (authStatus.role === 'admin' || authStatus.role === 'kitchen');
  const hasAdminAccess = isAuthenticated && authStatus.role === 'admin';

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-[#090e1c] dark:text-slate-100">
        <TopBar
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setAuthError(null);
            setActiveTab(tab);
          }}
          liveOrderCount={publicOrderCount}
          cartCount={totalCartItems}
          staffRole={isAuthenticated ? authStatus.role : null}
          firebaseUser={firebaseUser}
          onGoogleAuthClick={handleGoogleAccountToggle}
          onAuthAction={() => {
            if (isAuthenticated) {
              handleSignOut();
            } else {
              setAuthError(null);
              setActiveTab('admin');
            }
          }}
        />

        <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
          {activeTab === 'order' && (
            <OrderView
              products={products}
              lang={lang}
              onToggleLang={() => setLang((prev) => (prev === 'en' ? 'hi' : 'en'))}
              isDark={isDark}
              onToggleTheme={() => setIsDark((prev) => !prev)}
              orderMode={orderMode}
              onChangeOrderMode={setOrderMode}
              guestName={guestName}
              onChangeGuestName={setGuestName}
              deliveryAddr={deliveryAddr}
              onChangeDeliveryAddr={setDeliveryAddr}
              cakeNote={cakeNote}
              onChangeCakeNote={setCakeNote}
              cart={cart}
              onChangeQty={handleChangeQty}
              onClearCart={() => setCart({})}
              onPreviewDish={setPreviewDish}
              onReportBrokenImage={handleReportBrokenImage}
              onSubmitOrder={handleSubmitOrder}
              submittingOrder={submittingOrder}
              orderError={orderError}
              lastSubmittedOrder={lastSubmittedOrder}
              onRefreshOrderStatus={handleRefreshOrderStatus}
              qrVerificationNote={qrVerificationNote}
              firebaseUser={firebaseUser}
              customerOrders={customerOrders}
            />
          )}

          {activeTab === 'birthday' && (
            <BirthdayStoreView
              products={products}
              lang={lang}
              cart={cart}
              orderMode={orderMode}
              onChangeOrderMode={setOrderMode}
              guestName={guestName}
              onChangeGuestName={setGuestName}
              deliveryAddr={deliveryAddr}
              onChangeDeliveryAddr={setDeliveryAddr}
              cakeNote={cakeNote}
              onChangeCakeNote={setCakeNote}
              onChangeQty={handleChangeQty}
              onClearCart={() => setCart({})}
              onPreviewDish={setPreviewDish}
              onReportBrokenImage={handleReportBrokenImage}
              onSubmitOrder={handleSubmitOrder}
              submittingOrder={submittingOrder}
              orderError={orderError}
              lastSubmittedOrder={lastSubmittedOrder}
              onGoToCheckout={() => setActiveTab('order')}
            />
          )}

          {activeTab === 'admin' &&
            (hasAdminAccess ? (
              <AdminDashboardView
                products={products}
                imageAudit={imageAudit}
                aiImageGenerationSupported={aiImageGenerationSupported}
                activeOrders={activeOrders}
                completedBills={completedBills}
                firebaseUser={firebaseUser}
                onRefreshCatalog={fetchCatalog}
                onCreateProduct={handleCreateProduct}
                onUpdateProduct={handleUpdateProduct}
                onDeleteProduct={handleDeleteProduct}
                onUploadProductImage={handleUploadProductImage}
                onGenerateAiImage={handleGenerateAiImage}
                onUpdateOrderStatus={handleKdsUpdateStatus}
                onCompleteOrder={handleKdsComplete}
                onSyncFirestore={handleSyncFirestore}
                onRefreshAdminOrders={fetchAdminOrders}
              />
            ) : (
              <StaffAuthGate
                authStatus={authStatus}
                requiredRoles={['admin']}
                sectionTitle="Admin Portal & Image Centre"
                onClaimAdmin={handleClaimAdmin}
                onLogin={handleLogin}
                authError={authError}
                submitting={authSubmitting}
              />
            ))}

          {activeTab === 'tv' &&
            (hasKdsAccess ? (
              <KitchenDisplayView
                activeOrders={activeOrders}
                onRefresh={() => fetchKdsOrders(false)}
                onTestBell={playKitchenChime}
                onSimulateOrder={handleKdsSimulate}
                onUpdateStatus={handleKdsUpdateStatus}
                onCompleteOrder={handleKdsComplete}
                busyOrderId={busyOrderId}
              />
            ) : (
              <StaffAuthGate
                authStatus={authStatus}
                requiredRoles={['admin', 'kitchen']}
                sectionTitle="Kitchen TV Display"
                onClaimAdmin={handleClaimAdmin}
                onLogin={handleLogin}
                authError={authError}
                submitting={authSubmitting}
              />
            ))}

          {activeTab === 'business' &&
            (hasAdminAccess ? (
              <BusinessHubView
                productCount={products.length}
                summary={businessSummary}
                loading={businessLoading}
                onRefresh={fetchBusinessSummary}
                onNotify={showToast}
              />
            ) : (
              <StaffAuthGate
                authStatus={authStatus}
                requiredRoles={['admin']}
                sectionTitle="Business Operations Hub"
                onClaimAdmin={handleClaimAdmin}
                onLogin={handleLogin}
                authError={authError}
                submitting={authSubmitting}
              />
            ))}

          {activeTab === 'security' &&
            (hasAdminAccess ? (
              <SecurityConsoleView
                posture={securityPosture}
                auditLogs={auditLogs}
                loading={securityLoading}
                onRefresh={fetchSecurityAudit}
                onUpdateAdminPasscode={handleUpdateAdminPasscode}
                onUpdateKitchenPin={handleUpdateKitchenPin}
                onRotateQrKeys={handleRotateQrKeys}
                onRevokeAllSessions={handleRevokeAllSessions}
              />
            ) : (
              <StaffAuthGate
                authStatus={authStatus}
                requiredRoles={['admin']}
                sectionTitle="Security Audit Console"
                onClaimAdmin={handleClaimAdmin}
                onLogin={handleLogin}
                authError={authError}
                submitting={authSubmitting}
              />
            ))}
        </main>

        <footer className="no-print mt-12 border-t border-slate-200 bg-white px-4 py-6 text-center text-xs text-slate-600 dark:border-amber-500/15 dark:bg-[#0d1428] dark:text-slate-400">
          <p className="font-semibold text-slate-800 dark:text-amber-300">
            Vansh Cuisine 360 · 100% Pure Vegetarian Family Restaurant & Celebration Store
          </p>
          <p className="mt-1">
            {RESTAURANT_ADDRESS} · Ph {RESTAURANT_DISPLAY_PHONE} · {RESTAURANT_EMAIL}
          </p>
        </footer>

        <DishPreviewModal
          item={previewDish}
          qtyInCart={previewDish ? cart[previewDish.id] || 0 : 0}
          onClose={() => setPreviewDish(null)}
          onAdd={(id, delta = 1) => handleChangeQty(id, delta)}
        />

        <ThermalBillModal bill={settledBill} onClose={() => setSettledBill(null)} />

        {toastMsg && (
          <div
            role="status"
            aria-live="polite"
            className="no-print fixed right-4 bottom-4 z-50 flex max-w-sm items-center gap-3 rounded-xl border border-amber-500/40 bg-[#0d1428] px-4 py-2.5 text-xs font-semibold text-amber-100 shadow-lg"
          >
            <span>{toastMsg}</span>
            <button
              type="button"
              onClick={() => setToastMsg(null)}
              aria-label="Dismiss notification"
              className="shrink-0 rounded px-1.5 py-0.5 text-amber-300 hover:bg-amber-600/30 hover:text-white"
            >
              ×
            </button>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
