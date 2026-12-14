import { useMemo, useState } from 'react';
import { Globe, Moon, RotateCcw, Search, ShieldCheck, Sun } from 'lucide-react';
import { CATEGORIES, type MenuItem } from '../data/menuCatalog.ts';
import type {
  ActiveOrder,
  CartMap,
  CustomerOrderRecord,
  FirebaseUserSummary,
  LanguageCode,
} from '../types/vc360.ts';
import {
  ALLOWED_ORDER_MODES,
  buildWhatsAppOrderUrl,
  calculateOrderTotals,
  isSafeExternalUrl,
  RESTAURANT_ADDRESS,
  RESTAURANT_DISPLAY_PHONE,
} from '../utils/enterpriseLogic.ts';
import { DishCard } from './DishCard.tsx';

interface OrderViewProps {
  products: MenuItem[];
  lang: LanguageCode;
  onToggleLang: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  orderMode: string;
  onChangeOrderMode: (mode: string) => void;
  guestName: string;
  onChangeGuestName: (val: string) => void;
  deliveryAddr: string;
  onChangeDeliveryAddr: (val: string) => void;
  cakeNote: string;
  onChangeCakeNote: (val: string) => void;
  cart: CartMap;
  onChangeQty: (id: number, delta: number) => void;
  onClearCart: () => void;
  onPreviewDish: (item: MenuItem) => void;
  onReportBrokenImage: (id: number) => void;
  onSubmitOrder: () => Promise<void>;
  submittingOrder: boolean;
  orderError: string | null;
  lastSubmittedOrder: { order: ActiveOrder; receiptToken: string } | null;
  onRefreshOrderStatus: () => Promise<void>;
  qrVerificationNote: string | null;
  firebaseUser: FirebaseUserSummary | null;
  customerOrders: CustomerOrderRecord[];
}

export function OrderView({
  products,
  lang,
  onToggleLang,
  isDark,
  onToggleTheme,
  orderMode,
  onChangeOrderMode,
  guestName,
  onChangeGuestName,
  deliveryAddr,
  onChangeDeliveryAddr,
  cakeNote,
  onChangeCakeNote,
  cart,
  onChangeQty,
  onClearCart,
  onPreviewDish,
  onReportBrokenImage,
  onSubmitOrder,
  submittingOrder,
  orderError,
  lastSubmittedOrder,
  onRefreshOrderStatus,
  qrVerificationNote,
  firebaseUser,
  customerOrders,
}: OrderViewProps) {
  const [activeCat, setActiveCat] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [bestsellersOnly, setBestsellersOnly] = useState<boolean>(false);

  const productsById = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of products) {
      counts.set(item.cat, (counts.get(item.cat) || 0) + 1);
    }
    return counts;
  }, [products]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      if (activeCat !== 'all' && item.cat !== activeCat) return false;
      if (bestsellersOnly && !item.star) return false;
      if (q) {
        const matchEn = item.en.toLowerCase().includes(q);
        const matchHi = item.hi.toLowerCase().includes(q);
        const matchDesc = item.desc.toLowerCase().includes(q);
        if (!matchEn && !matchHi && !matchDesc) return false;
      }
      return true;
    });
  }, [products, activeCat, bestsellersOnly, searchQuery]);

  const cartEntries = useMemo(() => {
    return Object.entries(cart)
      .map(([idStr, qty]) => {
        const item = productsById.get(Number(idStr));
        return item && qty > 0 ? { item, qty } : null;
      })
      .filter((entry): entry is { item: MenuItem; qty: number } => entry !== null);
  }, [cart, productsById]);

  const hasCelebrationItem = useMemo(
    () => cartEntries.some((e) => e.item.isCelebration),
    [cartEntries]
  );

  const totals = useMemo(() => {
    return calculateOrderTotals(
      cartEntries.map((e) => ({ price: e.item.price, qty: e.qty })),
      orderMode
    );
  }, [cartEntries, orderMode]);

  const whatsAppUrl = useMemo(() => {
    if (cartEntries.length === 0) return '';
    const candidate = buildWhatsAppOrderUrl({
      table: orderMode,
      guest: guestName || 'Guest',
      addr: orderMode === 'Home Delivery' ? deliveryAddr : undefined,
      cakeNote: hasCelebrationItem ? cakeNote : undefined,
      items: cartEntries.map((e) => ({
        id: e.item.id,
        name: e.item.en,
        hi: e.item.hi,
        price: e.item.price,
        qty: e.qty,
      })),
      totals,
    });
    return isSafeExternalUrl(candidate) ? candidate : '';
  }, [cartEntries, orderMode, guestName, deliveryAddr, hasCelebrationItem, cakeNote, totals]);

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="rounded-xl border border-slate-200 bg-gradient-to-br from-white via-amber-50/40 to-white p-5 sm:p-6 dark:border-amber-500/20 dark:from-[#0d1428] dark:via-[#121a35] dark:to-[#1b1929]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              100% Pure Vegetarian · {RESTAURANT_ADDRESS} · Ph {RESTAURANT_DISPLAY_PHONE}
            </p>
            <h1 className="font-display text-balance text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-amber-50">
              Royal Taste. Timeless Experience.
            </h1>
            <p className="max-w-2xl text-sm text-slate-600 dark:text-slate-300">
              Explore {CATEGORIES.length} culinary categories and {products.length} pure-vegetarian dishes, artisan eggless cakes, and celebration packs with server-verified GST pricing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleLang}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Globe className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <span>{lang === 'en' ? 'EN / हिंदी' : 'हिंदी / EN'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {isDark ? (
                <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-[#121a35]" aria-hidden="true" />
              )}
              <span>{isDark ? 'Light Theme' : 'Royal Dark'}</span>
            </button>
          </div>
        </div>

        {qrVerificationNote && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{qrVerificationNote}</span>
          </div>
        )}
      </section>

      {/* Order configuration & Search bar */}
      <section
        aria-label="Order configuration and search"
        className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-[#121a35]"
      >
        <div>
          <label
            htmlFor="order-mode-select"
            className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Order Mode / Table
          </label>
          <select
            id="order-mode-select"
            value={orderMode}
            onChange={(e) => onChangeOrderMode(e.target.value)}
            className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-100"
          >
            {ALLOWED_ORDER_MODES.map((mode) => (
              <option key={mode} value={mode}>
                {mode === 'Takeaway'
                  ? 'Takeaway Counter Pickup'
                  : mode === 'Home Delivery'
                  ? 'Home Delivery (3–5 km)'
                  : `${mode} (Dine-In)`}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="guest-name-input"
            className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Guest Name & Mobile
          </label>
          <input
            id="guest-name-input"
            type="text"
            maxLength={60}
            value={guestName}
            onChange={(e) => onChangeGuestName(e.target.value)}
            placeholder="e.g. Rajesh Sharma · 98370XXXXX"
            className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-100"
          />
        </div>

        {orderMode === 'Home Delivery' && (
          <div>
            <label
              htmlFor="delivery-address-input"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Delivery Address (Malpura / Agra)
            </label>
            <input
              id="delivery-address-input"
              type="text"
              maxLength={160}
              value={deliveryAddr}
              onChange={(e) => onChangeDeliveryAddr(e.target.value)}
              placeholder="House/Shop No., Landmark near Katara Market"
              className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-100"
            />
          </div>
        )}

        <div className={orderMode === 'Home Delivery' ? '' : 'lg:col-span-2'}>
          <label
            htmlFor="dish-search-input"
            className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Search {products.length} Dishes (English / हिंदी)
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="dish-search-input"
              type="search"
              maxLength={80}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Paneer, Pizza, Thali, Dairy Milk, Cake..."
              className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-100"
            />
          </div>
        </div>
      </section>

      {/* Category segmented filter bar */}
      <div
        role="tablist"
        aria-label="Menu categories"
        className="flex gap-2 overflow-x-auto pb-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeCat === 'all'}
          onClick={() => setActiveCat('all')}
          className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            activeCat === 'all'
              ? 'border-amber-600 bg-amber-600 text-white'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#121a35] dark:text-slate-200 dark:hover:bg-slate-800'
          }`}
        >
          {lang === 'en' ? `All Categories (${products.length})` : `सभी श्रेणियाँ (${products.length})`}
        </button>

        {CATEGORIES.map((cat) => {
          const isSelected = activeCat === cat.id;
          const count = categoryCounts.get(cat.id) || 0;
          if (count === 0) return null;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveCat(cat.id)}
              className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                isSelected
                  ? 'border-amber-600 bg-amber-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#121a35] dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {lang === 'en' ? cat.en : cat.hi} ({count})
            </button>
          );
        })}
      </div>

      {/* Main 2-column Menu + Cart */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Showing <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">{filteredItems.length}</span> of{' '}
              <span className="font-mono tabular-nums">{products.length}</span> pure-veg dishes
            </p>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={bestsellersOnly}
                onChange={(e) => setBestsellersOnly(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
              />
              <span>Top bestsellers only</span>
            </label>
          </div>

          {filteredItems.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-[#121a35]">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                No matching dishes found
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Try clearing your search term or switching back to all categories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveCat('all');
                  setSearchQuery('');
                  setBestsellersOnly(false);
                }}
                className="mt-4 min-h-[40px] rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredItems.map((item) => (
                <DishCard
                  key={item.id}
                  item={item}
                  lang={lang}
                  qty={cart[item.id] || 0}
                  onChangeQty={onChangeQty}
                  onPreview={onPreviewDish}
                  onReportBrokenImage={onReportBrokenImage}
                />
              ))}
            </div>
          )}
        </div>

        {/* Sticky Checkout Panel */}
        <aside
          aria-label="Current order cart"
          className="space-y-4 lg:sticky lg:top-20"
        >
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-amber-500/20 dark:bg-[#121a35]">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Current Order
                </h2>
                <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                  {orderMode}
                </p>
              </div>

              {cartEntries.length > 0 && (
                <button
                  type="button"
                  onClick={onClearCart}
                  className="min-h-[34px] rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Clear Cart
                </button>
              )}
            </div>

            {cartEntries.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                Your order is empty. Select + Add on any dish or Birthday Store item.
              </p>
            ) : (
              <ul className="my-3 max-h-72 space-y-2.5 overflow-y-auto pr-1">
                {cartEntries.map(({ item, qty }) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-[#0b1021]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {item.en}
                      </p>
                      <p className="font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400">
                        ₹{item.price} × {qty} ={' '}
                        <span className="font-semibold text-slate-900 dark:text-amber-400">
                          ₹{item.price * qty}
                        </span>
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onChangeQty(item.id, -1)}
                        aria-label={`Remove one ${item.en} from cart`}
                        className="flex h-7 w-7 items-center justify-center rounded bg-amber-600 text-xs font-bold text-white hover:bg-amber-700"
                      >
                        −
                      </button>
                      <span className="font-mono tabular-nums min-w-[18px] text-center text-xs font-semibold">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onChangeQty(item.id, 1)}
                        aria-label={`Add one more ${item.en} to cart`}
                        className="flex h-7 w-7 items-center justify-center rounded bg-amber-600 text-xs font-bold text-white hover:bg-amber-700"
                      >
                        +
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {hasCelebrationItem && (
              <div className="mb-3">
                <label
                  htmlFor="cake-note-input"
                  className="mb-1 block text-xs font-semibold text-amber-700 dark:text-amber-400"
                >
                  Name on Birthday Cake / Celebration Note
                </label>
                <input
                  id="cake-note-input"
                  type="text"
                  maxLength={100}
                  value={cakeNote}
                  onChange={(e) => onChangeCakeNote(e.target.value)}
                  placeholder="e.g. Happy Birthday Aarav!"
                  className="min-h-[38px] w-full rounded-lg border border-amber-500/50 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 focus:border-amber-500 focus:outline-none dark:bg-[#0b1021] dark:text-slate-100"
                />
              </div>
            )}

            <div className="space-y-1.5 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">₹{totals.sub}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>CGST (2.5%) + SGST (2.5%)</span>
                <span className="font-mono tabular-nums">₹{totals.gst}</span>
              </div>
              {totals.deliv > 0 && (
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Delivery Charge (3–5 km)</span>
                  <span className="font-mono tabular-nums">₹{totals.deliv}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900 dark:border-slate-800 dark:text-white">
                <span>Grand Total</span>
                <span className="font-mono tabular-nums text-amber-700 dark:text-amber-400">
                  ₹{totals.grand}
                </span>
              </div>
            </div>

            {orderError && (
              <div
                role="alert"
                className="mt-3 rounded-lg border border-red-500/40 bg-red-50 px-3 py-2 text-xs font-medium text-red-800 dark:bg-red-950/40 dark:text-red-300"
              >
                {orderError}
              </div>
            )}

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                disabled={cartEntries.length === 0 || submittingOrder}
                onClick={onSubmitOrder}
                className="min-h-[42px] w-full rounded-lg bg-[#0d1428] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-amber-600 dark:hover:bg-amber-500"
              >
                {submittingOrder ? 'Verifying & Sending...' : 'Send Order to Kitchen'}
              </button>

              {whatsAppUrl ? (
                <a
                  href={whatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[40px] w-full items-center justify-center rounded-lg border border-emerald-600 bg-emerald-600/10 px-4 py-2 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-600/20 dark:text-emerald-300"
                >
                  Send Copy via WhatsApp ({RESTAURANT_DISPLAY_PHONE})
                </a>
              ) : (
                <span className="block text-center text-xs text-slate-400">
                  Verified server pricing · GST included on checkout
                </span>
              )}
            </div>
          </div>

          {lastSubmittedOrder && (
            <div
              aria-live="polite"
              className="rounded-xl border border-emerald-500/40 bg-emerald-50 p-4 text-xs text-emerald-950 dark:bg-emerald-950/30 dark:text-emerald-100"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold">
                  Order #{lastSubmittedOrder.order.id} Confirmed
                </span>
                <button
                  type="button"
                  onClick={onRefreshOrderStatus}
                  aria-label="Refresh submitted order status"
                  className="inline-flex items-center gap-1 rounded border border-emerald-600/30 px-2 py-1 text-[11px] font-semibold hover:bg-emerald-500/10"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>Check Status</span>
                </button>
              </div>
              <p className="mt-1 text-emerald-800 dark:text-emerald-300">
                {lastSubmittedOrder.order.table} · Verified Total:{' '}
                <span className="font-mono tabular-nums font-bold">
                  ₹{lastSubmittedOrder.order.grand}
                </span>
              </p>
              <p className="mt-1 font-semibold">
                Status:{' '}
                {lastSubmittedOrder.order.status === 'new'
                  ? 'Queued in Kitchen'
                  : lastSubmittedOrder.order.status === 'preparing'
                  ? 'Cooking Now'
                  : 'Ready to Serve'}
              </p>
            </div>
          )}

          {firebaseUser && customerOrders.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-[#121a35]">
              <h3 className="font-bold text-slate-900 dark:text-white">
                Your Recent Orders ({customerOrders.length})
              </h3>
              <ul className="mt-2 max-h-40 space-y-1.5 overflow-y-auto">
                {customerOrders.slice(0, 5).map((ord) => (
                  <li
                    key={ord.orderId}
                    className="flex items-center justify-between rounded-md bg-slate-50 px-2.5 py-1.5 dark:bg-[#0b1021]"
                  >
                    <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                      #{ord.orderId} · {ord.table}
                    </span>
                    <span className="font-mono tabular-nums font-bold text-amber-700 dark:text-amber-400">
                      ₹{ord.grand}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
