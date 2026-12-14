import { useMemo, useState } from 'react';
import { Cake, Search, ShoppingBag, Trash2 } from 'lucide-react';
import type { MenuItem } from '../data/menuCatalog.ts';
import type { ActiveOrder, CartMap, LanguageCode } from '../types/vc360.ts';
import {
  ALLOWED_ORDER_MODES,
  calculateOrderTotals,
} from '../utils/enterpriseLogic.ts';
import {
  BIRTHDAY_FILTER_TABS,
  type BirthdayFilterGroup,
  filterBirthdayStoreItems,
} from '../utils/catalogAudit.ts';
import { DishCard } from './DishCard.tsx';

interface BirthdayStoreViewProps {
  products: MenuItem[];
  lang: LanguageCode;
  cart: CartMap;
  orderMode: string;
  onChangeOrderMode: (mode: string) => void;
  guestName: string;
  onChangeGuestName: (val: string) => void;
  deliveryAddr: string;
  onChangeDeliveryAddr: (val: string) => void;
  cakeNote: string;
  onChangeCakeNote: (val: string) => void;
  onChangeQty: (id: number, delta: number) => void;
  onClearCart: () => void;
  onPreviewDish: (item: MenuItem) => void;
  onReportBrokenImage: (id: number) => void;
  onSubmitOrder: () => Promise<void>;
  submittingOrder: boolean;
  orderError: string | null;
  lastSubmittedOrder: { order: ActiveOrder; receiptToken: string } | null;
  onGoToCheckout: () => void;
}

export function BirthdayStoreView({
  products,
  lang,
  cart,
  orderMode,
  onChangeOrderMode,
  guestName,
  onChangeGuestName,
  deliveryAddr,
  onChangeDeliveryAddr,
  cakeNote,
  onChangeCakeNote,
  onChangeQty,
  onClearCart,
  onPreviewDish,
  onReportBrokenImage,
  onSubmitOrder,
  submittingOrder,
  orderError,
  lastSubmittedOrder,
  onGoToCheckout,
}: BirthdayStoreViewProps) {
  const [group, setGroup] = useState<BirthdayFilterGroup>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const storeItems = useMemo(
    () => filterBirthdayStoreItems(products, group, searchQuery),
    [products, group, searchQuery]
  );

  const productsById = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const cartEntries = useMemo(() => {
    return Object.entries(cart)
      .map(([idStr, qty]) => {
        const item = productsById.get(Number(idStr));
        return item && qty > 0 ? { item, qty } : null;
      })
      .filter((entry): entry is { item: MenuItem; qty: number } => entry !== null);
  }, [cart, productsById]);

  const totalCartCount = useMemo(
    () => cartEntries.reduce((sum, e) => sum + e.qty, 0),
    [cartEntries]
  );

  const totals = useMemo(
    () =>
      calculateOrderTotals(
        cartEntries.map((e) => ({ price: e.item.price, qty: e.qty })),
        orderMode
      ),
    [cartEntries, orderMode]
  );

  return (
    <div className="space-y-6">
      {/* Bakery & Celebration Header */}
      <section className="rounded-xl border border-slate-200 bg-gradient-to-br from-white via-amber-50/50 to-white p-5 sm:p-6 dark:border-amber-500/25 dark:from-[#0d1428] dark:via-[#151c38] dark:to-[#24192b]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
              <Cake className="h-4 w-4" aria-hidden="true" />
              <span>100% Eggless Bakery & Party Boutique · Malpura, Agra</span>
            </p>
            <h1 className="font-display text-balance text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
              Birthday Cakes, Pastries, Dairy Milk & Party Store
            </h1>
            <p className="max-w-2xl text-sm text-slate-600 dark:text-slate-300">
              Freshly baked eggless truffle, Black Forest, pineapple, butterscotch & red velvet cakes, Oreo biscuit cakes, Cadbury Dairy Milk hampers, and 60-piece decoration kits.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onGoToCheckout}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-amber-600/40 bg-amber-600/10 px-4 py-2 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-600/20 dark:text-amber-300"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>Full Menu Checkout ({totalCartCount})</span>
            </button>
          </div>
        </div>

        {/* Search + Sub-category Filter Tabs */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search Birthday Store products"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chocolate cake, Oreo, Dairy Milk, candle..."
              className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-100"
            />
          </div>

          <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Showing <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-amber-400">{storeItems.length}</span> celebration items
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Birthday Store categories"
          className="mt-4 flex flex-wrap gap-2"
        >
          {BIRTHDAY_FILTER_TABS.map((tab) => {
            const isSelected = group === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setGroup(tab.id)}
                className={`min-h-[36px] whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isSelected
                    ? 'border-amber-600 bg-amber-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Store Grid + Embedded Cart & Checkout */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_350px]">
        <div>
          {storeItems.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-[#121a35]">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                No matching celebration items
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Try clearing your search or selecting All Celebration Items.
              </p>
              <button
                type="button"
                onClick={() => {
                  setGroup('all');
                  setSearchQuery('');
                }}
                className="mt-4 min-h-[38px] rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
              >
                Show All Celebration Items
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {storeItems.map((item) => (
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

        {/* Sticky Celebration Cart & Instant Checkout */}
        <aside
          aria-label="Birthday Store cart and checkout"
          className="space-y-4 lg:sticky lg:top-20"
        >
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-amber-500/25 dark:bg-[#121a35]">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Celebration Bag
                </h2>
                <p className="text-xs text-amber-700 dark:text-amber-400">
                  Direct Cake & Party Checkout
                </p>
              </div>
              {cartEntries.length > 0 && (
                <button
                  type="button"
                  onClick={onClearCart}
                  className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              )}
            </div>

            <div className="mt-3 space-y-2.5">
              <div>
                <label
                  htmlFor="bday-mode-select"
                  className="mb-1 block text-[11px] font-semibold text-slate-700 dark:text-slate-300"
                >
                  Pickup / Delivery Mode
                </label>
                <select
                  id="bday-mode-select"
                  value={orderMode}
                  onChange={(e) => onChangeOrderMode(e.target.value)}
                  className="min-h-[36px] w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-100"
                >
                  {ALLOWED_ORDER_MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="bday-guest-input"
                  className="mb-1 block text-[11px] font-semibold text-slate-700 dark:text-slate-300"
                >
                  Name & Mobile
                </label>
                <input
                  id="bday-guest-input"
                  type="text"
                  maxLength={60}
                  value={guestName}
                  onChange={(e) => onChangeGuestName(e.target.value)}
                  placeholder="Guest Name & Phone"
                  className="min-h-[36px] w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-100"
                />
              </div>

              {orderMode === 'Home Delivery' && (
                <div>
                  <label
                    htmlFor="bday-addr-input"
                    className="mb-1 block text-[11px] font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Delivery Address
                  </label>
                  <input
                    id="bday-addr-input"
                    type="text"
                    maxLength={160}
                    value={deliveryAddr}
                    onChange={(e) => onChangeDeliveryAddr(e.target.value)}
                    placeholder="Address near Katara Market, Malpura"
                    className="min-h-[36px] w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-100"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="bday-cake-note"
                  className="mb-1 block text-[11px] font-semibold text-amber-700 dark:text-amber-400"
                >
                  Name on Cake / Custom Note
                </label>
                <input
                  id="bday-cake-note"
                  type="text"
                  maxLength={100}
                  value={cakeNote}
                  onChange={(e) => onChangeCakeNote(e.target.value)}
                  placeholder="e.g. Happy Birthday Ananya!"
                  className="min-h-[36px] w-full rounded-lg border border-amber-500/40 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 dark:bg-[#0b1021] dark:text-slate-100"
                />
              </div>
            </div>

            {cartEntries.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Add any cake, chocolates, or party kit to place your celebration order.
              </p>
            ) : (
              <ul className="my-3 max-h-56 space-y-2 overflow-y-auto pr-1">
                {cartEntries.map(({ item, qty }) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2 dark:border-slate-800 dark:bg-[#0b1021]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {item.en}
                      </p>
                      <p className="font-mono tabular-nums text-[11px] text-slate-600 dark:text-slate-400">
                        ₹{item.price} × {qty} = ₹{item.price * qty}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onChangeQty(item.id, -1)}
                        aria-label={`Remove one ${item.en}`}
                        className="flex h-6 w-6 items-center justify-center rounded bg-amber-600 text-xs font-bold text-white"
                      >
                        −
                      </button>
                      <span className="font-mono tabular-nums min-w-[18px] text-center text-xs font-bold">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onChangeQty(item.id, 1)}
                        aria-label={`Add one ${item.en}`}
                        className="flex h-6 w-6 items-center justify-center rounded bg-amber-600 text-xs font-bold text-white"
                      >
                        +
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="space-y-1 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">₹{totals.sub}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>GST (5%)</span>
                <span className="font-mono tabular-nums">₹{totals.gst}</span>
              </div>
              {totals.deliv > 0 && (
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>Delivery</span>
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
                className="mt-3 rounded-lg border border-red-500/40 bg-red-50 px-3 py-2 text-xs text-red-800 dark:bg-red-950/40 dark:text-red-300"
              >
                {orderError}
              </div>
            )}

            <button
              type="button"
              disabled={cartEntries.length === 0 || submittingOrder}
              onClick={onSubmitOrder}
              className="mt-4 min-h-[42px] w-full rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submittingOrder ? 'Placing Celebration Order...' : 'Place Celebration Order'}
            </button>

            {lastSubmittedOrder && (
              <p className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                Order #{lastSubmittedOrder.order.id} confirmed (₹{lastSubmittedOrder.order.grand}).
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
