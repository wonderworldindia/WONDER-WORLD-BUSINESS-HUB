import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CloudUpload,
  Edit3,
  ImagePlus,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { CATEGORIES, type MenuItem } from '../data/menuCatalog.ts';
import type {
  ActiveOrder,
  CompletedBill,
  FirebaseUserSummary,
  ImageAuditSummary,
  OrderStatus,
  ProductDraftInput,
} from '../types/vc360.ts';

interface AdminDashboardViewProps {
  products: MenuItem[];
  imageAudit: ImageAuditSummary;
  aiImageGenerationSupported: boolean;
  activeOrders: ActiveOrder[];
  completedBills: CompletedBill[];
  firebaseUser: FirebaseUserSummary | null;
  onRefreshCatalog: () => Promise<void>;
  onCreateProduct: (draft: ProductDraftInput, uploadDataUrl?: string) => Promise<void>;
  onUpdateProduct: (id: number, patch: Partial<ProductDraftInput>) => Promise<void>;
  onDeleteProduct: (id: number) => Promise<void>;
  onUploadProductImage: (id: number, dataUrl: string) => Promise<void>;
  onGenerateAiImage: (id: number) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onCompleteOrder: (orderId: string) => Promise<void>;
  onSyncFirestore: () => Promise<void>;
  onRefreshAdminOrders: () => Promise<void>;
}

type AdminSection = 'images' | 'catalog' | 'orders';
type ImageFilter =
  | 'all'
  | 'pending_ai'
  | 'ai_generated'
  | 'verified_photo'
  | 'uploaded'
  | 'issues';

export function AdminDashboardView({
  products,
  imageAudit,
  aiImageGenerationSupported,
  activeOrders,
  completedBills,
  firebaseUser,
  onRefreshCatalog,
  onCreateProduct,
  onUpdateProduct,
  onDeleteProduct,
  onUploadProductImage,
  onGenerateAiImage,
  onUpdateOrderStatus,
  onCompleteOrder,
  onSyncFirestore,
  onRefreshAdminOrders,
}: AdminDashboardViewProps) {
  const [section, setSection] = useState<AdminSection>('images');
  const [searchTerm, setSearchTerm] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [imageFilter, setImageFilter] = useState<ImageFilter>('all');

  // Product Add/Edit modal state
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [draft, setDraft] = useState<ProductDraftInput>({
    cat: 'cakes',
    en: '',
    hi: '',
    price: 350,
    star: false,
    desc: '',
    img: '',
    isCelebration: true,
  });
  const [newUploadPreview, setNewUploadPreview] = useState<string>('');
  const [savingProduct, setSavingProduct] = useState(false);
  const [productError, setProductError] = useState<string | null>(null);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<MenuItem | null>(null);

  // Image replacement / preview modal state
  const [uploadTarget, setUploadTarget] = useState<MenuItem | null>(null);
  const [uploadPreviewDataUrl, setUploadPreviewDataUrl] = useState<string>('');
  const [busyProductId, setBusyProductId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const duplicateIdSet = useMemo(() => {
    const s = new Set<number>();
    for (const grp of imageAudit.duplicateGroups) {
      for (const pid of grp.productIds) s.add(pid);
    }
    return s;
  }, [imageAudit.duplicateGroups]);

  const brokenOrMissingSet = useMemo(
    () => new Set([...imageAudit.brokenProductIds, ...imageAudit.missingProductIds]),
    [imageAudit.brokenProductIds, imageAudit.missingProductIds]
  );

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((item) => {
      if (catFilter !== 'all' && item.cat !== catFilter) return false;
      if (imageFilter === 'pending_ai' && item.imageStatus !== 'pending_ai') return false;
      if (imageFilter === 'ai_generated' && item.imageStatus !== 'ai_generated') return false;
      if (imageFilter === 'verified_photo' && item.imageStatus !== 'verified_photo') return false;
      if (imageFilter === 'uploaded' && item.imageStatus !== 'uploaded') return false;
      if (
        imageFilter === 'issues' &&
        !duplicateIdSet.has(item.id) &&
        !brokenOrMissingSet.has(item.id)
      ) {
        return false;
      }
      if (q) {
        return (
          item.en.toLowerCase().includes(q) ||
          item.hi.toLowerCase().includes(q) ||
          item.desc.toLowerCase().includes(q) ||
          String(item.id).includes(q)
        );
      }
      return true;
    });
  }, [products, catFilter, imageFilter, searchTerm, duplicateIdSet, brokenOrMissingSet]);

  const openAddModal = () => {
    setProductError(null);
    setNewUploadPreview('');
    setDraft({
      cat: 'cakes',
      en: '',
      hi: '',
      price: 350,
      star: false,
      desc: '',
      img: '',
      isCelebration: true,
    });
    setEditingItem(null);
    setIsAddOpen(true);
  };

  const openEditModal = (item: MenuItem) => {
    setProductError(null);
    setNewUploadPreview('');
    setDraft({
      cat: item.cat,
      en: item.en,
      hi: item.hi,
      price: item.price,
      star: item.star,
      desc: item.desc,
      img: item.img,
      isCelebration: item.isCelebration,
      imageStatus: item.imageStatus,
      imageVerified: item.imageVerified,
    });
    setEditingItem(item);
    setIsAddOpen(true);
  };

  const handleFileRead = (
    e: ChangeEvent<HTMLInputElement>,
    onLoaded: (dataUrl: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setActionError('Selected image must be under 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setActionError(null);
        onLoaded(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    setProductError(null);
    setSavingProduct(true);
    try {
      if (editingItem) {
        await onUpdateProduct(editingItem.id, draft);
      } else {
        await onCreateProduct(draft, newUploadPreview || undefined);
      }
      setIsAddOpen(false);
    } catch (err) {
      setProductError(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handlePublishUpload = async () => {
    if (!uploadTarget || !uploadPreviewDataUrl) return;
    setBusyProductId(uploadTarget.id);
    setActionError(null);
    try {
      await onUploadProductImage(uploadTarget.id, uploadPreviewDataUrl);
      setUploadTarget(null);
      setUploadPreviewDataUrl('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusyProductId(null);
    }
  };

  const handleGenerateAi = async (item: MenuItem) => {
    setBusyProductId(item.id);
    setActionError(null);
    try {
      await onGenerateAiImage(item.id);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'AI image generation failed.');
    } finally {
      setBusyProductId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between dark:border-amber-500/20 dark:bg-[#121a35]">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Admin Portal & Image Management Centre
          </h1>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            Manage 181+ products, upload or AI-generate food photography, detect duplicates, manage live orders, and sync Firestore.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onSyncFirestore}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-200"
          >
            <CloudUpload className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <span>
              {firebaseUser?.isAdminEmail ? 'Sync Catalog to Firestore' : 'Firestore Admin Sync'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onRefreshCatalog();
              onRefreshAdminOrders();
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-200"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Product</span>
          </button>
        </div>
      </section>

      {/* Image Management Centre KPI Strip */}
      <section aria-label="Image audit metrics" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121a35]">
          <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
            Total Products
          </p>
          <p className="font-mono tabular-nums mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {imageAudit.totalProducts}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121a35]">
          <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
            Studio / AI Photos
          </p>
          <p className="font-mono tabular-nums mt-1 text-2xl font-bold text-emerald-700 dark:text-emerald-400">
            {imageAudit.aiGeneratedCount + imageAudit.verifiedPhotoCount + imageAudit.uploadedCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121a35]">
          <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
            Pending AI Gen
          </p>
          <p className="font-mono tabular-nums mt-1 text-2xl font-bold text-amber-700 dark:text-amber-400">
            {imageAudit.pendingCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121a35]">
          <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
            Missing Images
          </p>
          <p className="font-mono tabular-nums mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {imageAudit.missingCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121a35]">
          <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
            Broken Images
          </p>
          <p className="font-mono tabular-nums mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {imageAudit.brokenCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121a35]">
          <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
            Duplicate Assignments
          </p>
          <p className="font-mono tabular-nums mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {imageAudit.duplicateCount}
          </p>
        </div>
      </section>

      {actionError && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-lg border border-red-500/40 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800 dark:bg-red-950/40 dark:text-red-300"
        >
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} aria-label="Dismiss error">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Duplicate / Broken Alerts */}
      {(imageAudit.duplicateCount > 0 || imageAudit.brokenCount > 0 || imageAudit.missingCount > 0) && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-50 p-4 text-xs text-amber-950 dark:bg-amber-950/30 dark:text-amber-200">
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
            <span>Image Integrity Notice</span>
          </div>
          <p className="mt-1">
            Detected {imageAudit.duplicateCount} duplicate path assignments, {imageAudit.brokenCount} broken URLs, and {imageAudit.missingCount} missing images. Use the Upload or AI Generate controls below to resolve them.
          </p>
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        {[
          { id: 'images' as const, label: 'Image Management Centre' },
          { id: 'catalog' as const, label: `Menu & Product Manager (${products.length})` },
          { id: 'orders' as const, label: `Orders Queue (${activeOrders.length} Active · ${completedBills.length} Settled)` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSection(t.id)}
            className={`min-h-[38px] rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
              section === t.id
                ? 'bg-amber-600 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#121a35] dark:text-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Filters shared across Image & Catalog views */}
      {section !== 'orders' && (
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3 dark:border-slate-800 dark:bg-[#121a35]">
          <input
            type="search"
            aria-label="Filter products by name or ID"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by product name, Hindi name, or #ID..."
            className="min-h-[38px] rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-100"
          />

          <select
            aria-label="Filter by category"
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="min-h-[38px] rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-100"
          >
            <option value="all">All Categories ({products.length})</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.en}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by image status"
            value={imageFilter}
            onChange={(e) => setImageFilter(e.target.value as ImageFilter)}
            className="min-h-[38px] rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-100"
          >
            <option value="all">All Image States ({products.length})</option>
            <option value="ai_generated">AI Generated ({imageAudit.aiGeneratedCount})</option>
            <option value="verified_photo">Verified Photos ({imageAudit.verifiedPhotoCount})</option>
            <option value="uploaded">Uploaded Photos ({imageAudit.uploadedCount})</option>
            <option value="pending_ai">Pending AI Generation ({imageAudit.pendingCount})</option>
            <option value="issues">Missing / Broken / Duplicates</option>
          </select>
        </div>
      )}

      {/* VIEW 1: Image Management Centre */}
      {section === 'images' && (
        <section aria-label="Product image management grid" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredProducts.map((item) => {
            const isBusy = busyProductId === item.id;
            const hasIssue = duplicateIdSet.has(item.id) || brokenOrMissingSet.has(item.id);
            const statusText =
              item.imageStatus === 'ai_generated'
                ? 'AI Photo'
                : item.imageStatus === 'verified_photo'
                ? 'Verified Photo'
                : item.imageStatus === 'uploaded'
                ? 'Admin Uploaded'
                : 'Dish Artwork (Pending AI)';

            return (
              <article
                key={item.id}
                className={`flex flex-col justify-between overflow-hidden rounded-xl border bg-white dark:bg-[#121a35] ${
                  hasIssue
                    ? 'border-red-500/60'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div>
                  <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-[#0b1021]">
                    <img
                      src={item.img}
                      alt={item.en}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="space-y-1 p-3.5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono font-bold text-slate-500 dark:text-slate-400">
                        #{item.id} · {item.cat}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          item.imageVerified
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {item.imageVerified && <CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
                        <span>{statusText}</span>
                      </span>
                    </div>
                    <h3 className="truncate text-xs font-bold text-slate-900 dark:text-white">
                      {item.en}
                    </h3>
                    <p className="truncate font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      {item.img}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-slate-200 p-3 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      setUploadTarget(item);
                      setUploadPreviewDataUrl('');
                      setActionError(null);
                    }}
                    className="inline-flex min-h-[34px] items-center justify-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-200"
                  >
                    <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Upload</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy || !aiImageGenerationSupported}
                    title={
                      aiImageGenerationSupported
                        ? 'Generate realistic food photograph using Gemini'
                        : 'Configure GEMINI_API_KEY in Settings -> Secrets to enable AI photo generation'
                    }
                    onClick={() => handleGenerateAi(item)}
                    className="inline-flex min-h-[34px] items-center justify-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isBusy ? 'Working...' : 'AI Generate'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* VIEW 2: Product Catalog CRUD Table */}
      {section === 'catalog' && (
        <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121a35]">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-3 font-semibold">ID</th>
                  <th className="py-2 pr-3 font-semibold">Product</th>
                  <th className="py-2 pr-3 font-semibold">Category</th>
                  <th className="py-2 pr-3 font-semibold">Price</th>
                  <th className="py-2 pr-3 font-semibold">Store</th>
                  <th className="py-2 pr-3 font-semibold">Image Status</th>
                  <th className="py-2 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800 dark:divide-slate-800 dark:text-slate-200">
                {filteredProducts.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-[#0b1021]/60">
                    <td className="font-mono tabular-nums py-2.5 pr-3 font-semibold">
                      #{item.id}
                    </td>
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={item.img}
                          alt={item.en}
                          loading="lazy"
                          className="h-10 w-12 shrink-0 rounded object-cover"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 dark:text-white">{item.en}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.hi}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 font-mono">{item.cat}</td>
                    <td className="font-mono tabular-nums py-2.5 pr-3 font-bold text-amber-700 dark:text-amber-400">
                      ₹{item.price}
                    </td>
                    <td className="py-2.5 pr-3">
                      {item.isCelebration ? 'Menu + Birthday Store' : 'Restaurant Menu'}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px]">{item.imageStatus}</td>
                    <td className="py-2.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          aria-label={`Edit ${item.en}`}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-[11px] font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                        >
                          <Edit3 className="h-3 w-3" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          aria-label={`Delete ${item.en}`}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded border border-red-500/40 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* VIEW 3: Orders Management */}
      {section === 'orders' && (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121a35]">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Active Orders ({activeOrders.length})
            </h2>
            {activeOrders.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">No active tickets right now.</p>
            ) : (
              <div className="mt-3 space-y-3">
                {activeOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-[#0b1021]"
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span>
                        #{ord.id} · {ord.table} · {ord.guest}
                      </span>
                      <span className="font-mono tabular-nums text-amber-700 dark:text-amber-400">
                        ₹{ord.grand}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600 dark:text-slate-400">
                      {ord.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {ord.status === 'new' && (
                        <button
                          type="button"
                          onClick={() => onUpdateOrderStatus(ord.id, 'preparing')}
                          className="rounded bg-amber-600 px-3 py-1 font-semibold text-white hover:bg-amber-700"
                        >
                          Mark Cooking
                        </button>
                      )}
                      {ord.status === 'preparing' && (
                        <button
                          type="button"
                          onClick={() => onUpdateOrderStatus(ord.id, 'ready')}
                          className="rounded bg-blue-600 px-3 py-1 font-semibold text-white hover:bg-blue-700"
                        >
                          Mark Ready
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onCompleteOrder(ord.id)}
                        className="rounded bg-emerald-600 px-3 py-1 font-semibold text-white hover:bg-emerald-700"
                      >
                        Settle & Bill
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121a35]">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Recently Settled Bills ({completedBills.length})
            </h2>
            {completedBills.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">No settled bills yet.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-xs">
                {completedBills.slice(0, 20).map((b) => (
                  <li
                    key={b.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-[#0b1021]"
                  >
                    <div>
                      <p className="font-semibold">
                        #{b.id} · {b.table} · {b.guest}
                      </p>
                      <p className="text-[11px] text-slate-500">{b.completedAtFormatted}</p>
                    </div>
                    <span className="font-mono tabular-nums font-bold text-amber-700 dark:text-amber-400">
                      ₹{b.grand}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* Add / Edit Product Modal */}
      {isAddOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-product-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={handleSaveProduct}
            className="max-h-[90vh] w-full max-w-lg space-y-3.5 overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 text-xs text-slate-900 shadow-2xl dark:border-amber-500/30 dark:bg-[#121a35] dark:text-slate-100"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <h2 id="admin-product-modal-title" className="text-base font-bold">
                {editingItem ? `Edit Product #${editingItem.id}` : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                aria-label="Close modal"
                className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-semibold">English Name</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={draft.en}
                  onChange={(e) => setDraft({ ...draft, en: e.target.value })}
                  className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 dark:border-slate-700 dark:bg-[#0b1021]"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold">Hindi Name</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={draft.hi}
                  onChange={(e) => setDraft({ ...draft, hi: e.target.value })}
                  className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 dark:border-slate-700 dark:bg-[#0b1021]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-semibold">Category</label>
                <select
                  value={draft.cat}
                  onChange={(e) => setDraft({ ...draft, cat: e.target.value })}
                  className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 dark:border-slate-700 dark:bg-[#0b1021]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.en}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-semibold">Price (₹ INR)</label>
                <input
                  type="number"
                  required
                  min={1}
                  max={50000}
                  value={draft.price}
                  onChange={(e) => setDraft({ ...draft, price: Number(e.target.value) })}
                  className="font-mono tabular-nums min-h-[38px] w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 dark:border-slate-700 dark:bg-[#0b1021]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-semibold">Description</label>
              <textarea
                required
                minLength={4}
                maxLength={320}
                rows={2}
                value={draft.desc}
                onChange={(e) => setDraft({ ...draft, desc: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-[#0b1021]"
              />
            </div>

            {!editingItem && (
              <div>
                <label className="mb-1 block font-semibold">
                  Optional Product Photo Upload (Preview before saving)
                </label>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => handleFileRead(e, setNewUploadPreview)}
                  className="block w-full text-xs text-slate-600 dark:text-slate-300"
                />
                {newUploadPreview && (
                  <img
                    src={newUploadPreview}
                    alt="New product preview"
                    className="mt-2 h-32 w-44 rounded-lg border border-slate-200 object-cover"
                  />
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-4 pt-1">
              <label className="inline-flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={draft.star}
                  onChange={(e) => setDraft({ ...draft, star: e.target.checked })}
                />
                <span>Bestseller</span>
              </label>

              <label className="inline-flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={draft.isCelebration}
                  onChange={(e) => setDraft({ ...draft, isCelebration: e.target.checked })}
                />
                <span>Show in Birthday Store</span>
              </label>
            </div>

            {productError && (
              <p className="rounded bg-red-50 px-3 py-2 text-red-700 dark:bg-red-950/40 dark:text-red-300">
                {productError}
              </p>
            )}

            <div className="flex justify-end gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="min-h-[38px] rounded-lg border border-slate-300 px-4 py-1.5 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProduct}
                className="min-h-[38px] rounded-lg bg-amber-600 px-4 py-1.5 font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
              >
                {savingProduct ? 'Saving...' : editingItem ? 'Save Changes' : 'Create Product'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Upload & Preview Image Modal */}
      {uploadTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="upload-image-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-5 text-xs text-slate-900 shadow-2xl dark:border-amber-500/30 dark:bg-[#121a35] dark:text-slate-100">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <h2 id="upload-image-modal-title" className="text-base font-bold">
                Replace Photo: #{uploadTarget.id} {uploadTarget.en}
              </h2>
              <button
                type="button"
                onClick={() => setUploadTarget(null)}
                aria-label="Close upload dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="mb-1 font-semibold text-slate-500">Current Image</p>
                <img
                  src={uploadTarget.img}
                  alt={uploadTarget.en}
                  className="aspect-[4/3] w-full rounded-lg border border-slate-200 object-cover"
                />
              </div>
              <div>
                <p className="mb-1 font-semibold text-amber-600">New Image Preview</p>
                {uploadPreviewDataUrl ? (
                  <img
                    src={uploadPreviewDataUrl}
                    alt="Upload preview"
                    className="aspect-[4/3] w-full rounded-lg border border-amber-500 object-cover"
                  />
                ) : (
                  <div className="flex aspect-[4/3] items-center justify-center rounded-lg border border-dashed border-slate-300 text-center text-[11px] text-slate-500 dark:border-slate-700">
                    Choose PNG, JPG, or WebP file below
                  </div>
                )}
              </div>
            </div>

            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => handleFileRead(e, setUploadPreviewDataUrl)}
              className="block w-full text-xs"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setUploadTarget(null)}
                className="min-h-[36px] rounded-lg border border-slate-300 px-3.5 py-1.5 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!uploadPreviewDataUrl || busyProductId === uploadTarget.id}
                onClick={handlePublishUpload}
                className="min-h-[36px] rounded-lg bg-amber-600 px-4 py-1.5 font-semibold text-white hover:bg-amber-700 disabled:opacity-45"
              >
                {busyProductId === uploadTarget.id ? 'Publishing...' : 'Publish Image'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm space-y-4 rounded-xl border border-red-500/40 bg-white p-5 text-xs text-slate-900 shadow-2xl dark:bg-[#121a35] dark:text-slate-100">
            <h2 id="delete-confirm-title" className="text-base font-bold text-red-700 dark:text-red-400">
              Delete Product #{deleteTarget.id}?
            </h2>
            <p className="text-slate-600 dark:text-slate-300">
              Remove <strong>{deleteTarget.en}</strong> (₹{deleteTarget.price}) from the active restaurant catalog?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="min-h-[36px] rounded-lg border border-slate-300 px-3.5 py-1.5 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const targetId = deleteTarget.id;
                  setDeleteTarget(null);
                  await onDeleteProduct(targetId);
                }}
                className="min-h-[36px] rounded-lg bg-red-600 px-3.5 py-1.5 font-semibold text-white hover:bg-red-700"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
