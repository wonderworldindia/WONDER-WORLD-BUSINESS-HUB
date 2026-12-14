import { useEffect, useState } from 'react';
import { Bell, Maximize2, RefreshCw } from 'lucide-react';
import type { ActiveOrder, OrderStatus } from '../types/vc360.ts';

interface KitchenDisplayViewProps {
  activeOrders: ActiveOrder[];
  onRefresh: () => Promise<void>;
  onTestBell: () => void;
  onSimulateOrder: () => Promise<void>;
  onUpdateStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onCompleteOrder: (orderId: string) => Promise<void>;
  busyOrderId: string | null;
}

export function KitchenDisplayView({
  activeOrders,
  onRefresh,
  onTestBell,
  onSimulateOrder,
  onUpdateStatus,
  onCompleteOrder,
  busyOrderId,
}: KitchenDisplayViewProps) {
  const [clockText, setClockText] = useState(() => new Date().toLocaleTimeString('en-IN'));

  useEffect(() => {
    const timer = setInterval(() => {
      setClockText(new Date().toLocaleTimeString('en-IN'));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-[#121a35]">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900 sm:text-2xl dark:text-white">
            Live Kitchen Display System (KDS)
          </h1>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            Real-time 12-table floor map, forward order state workflow, and GST invoice settlement.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-mono tabular-nums rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-100">
            {clockText}
          </span>
          <button
            type="button"
            onClick={onTestBell}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-200"
          >
            <Bell className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Test Bell</span>
          </button>
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-200"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sync</span>
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-200"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Fullscreen</span>
          </button>
          <button
            type="button"
            onClick={onSimulateOrder}
            className="min-h-[38px] rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
          >
            Simulate Table Order
          </button>
        </div>
      </section>

      {/* 12-Table Dining Floor Map */}
      <section aria-label="12-Table dining floor status" className="space-y-2.5">
        <h2 className="text-xs font-semibold tracking-wide text-slate-600 dark:text-slate-400">
          Live 12-Table Dining Floor
        </h2>
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-12">
          {Array.from({ length: 12 }, (_, idx) => {
            const tableNum = idx + 1;
            const tableLabel = `Table ${tableNum}`;
            const order = activeOrders.find((o) => o.table === tableLabel);
            const stateClass = !order
              ? 'border-slate-200 bg-white dark:border-slate-800 dark:bg-[#121a35]'
              : order.status === 'ready'
              ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30'
              : 'border-amber-500 bg-amber-50 dark:bg-amber-950/30';

            return (
              <div
                key={tableNum}
                className={`rounded-xl border p-3 text-center ${stateClass}`}
              >
                <p className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                  T-{tableNum}
                </p>
                <p className="mt-0.5 truncate text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  {order ? `${order.id}` : 'Available'}
                </p>
                {order && (
                  <p className="font-mono tabular-nums text-[11px] font-bold text-amber-700 dark:text-amber-400">
                    ₹{order.grand}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Active KDS Tickets */}
      <section aria-label="Active kitchen tickets" className="space-y-3">
        <h2 className="text-xs font-semibold tracking-wide text-slate-600 dark:text-slate-400">
          Active Kitchen & Counter Tickets ({activeOrders.length})
        </h2>

        {activeOrders.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-[#121a35]">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              All Tables Clear — Kitchen Ready for New Orders
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              New customer orders appear automatically here. Use Simulate Table Order above to test the workflow and thermal GST receipt.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {activeOrders.map((ord) => {
              const mins = Math.max(0, Math.floor((Date.now() - ord.createdAt) / 60000));
              const statusLabel =
                ord.status === 'new'
                  ? 'New Order'
                  : ord.status === 'preparing'
                  ? 'Cooking'
                  : 'Ready to Serve';
              const borderClass =
                ord.status === 'ready'
                  ? 'border-emerald-500'
                  : ord.status === 'preparing'
                  ? 'border-amber-500'
                  : 'border-blue-500';
              const isBusy = busyOrderId === ord.id;

              return (
                <article
                  key={ord.id}
                  className={`flex flex-col justify-between gap-4 rounded-xl border-2 bg-white p-4 dark:bg-[#121a35] ${borderClass}`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
                      <div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                          {ord.table}
                        </h3>
                        <p className="font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400">
                          #{ord.id} · {ord.guest} · {mins}m ago
                        </p>
                      </div>
                      <span className="text-xs font-bold text-blue-700 dark:text-amber-400">
                        {statusLabel}
                      </span>
                    </div>

                    {ord.cakeNote && (
                      <div className="rounded-lg border border-amber-500/30 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
                        Cake Note: {ord.cakeNote}
                      </div>
                    )}

                    {ord.addr && (
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        Delivery: {ord.addr}
                      </p>
                    )}

                    <ul className="space-y-1.5 text-xs">
                      {ord.items.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-2 rounded-md bg-slate-50 px-2.5 py-1.5 dark:bg-[#0b1021]"
                        >
                          <span className="font-medium text-slate-900 dark:text-slate-100">
                            <strong className="font-mono tabular-nums">{item.qty}×</strong> {item.name}
                          </span>
                          <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                            ₹{item.price * item.qty}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-3 border-t border-slate-200 pt-3 dark:border-slate-800">
                    <div className="flex items-center justify-between text-sm font-bold">
                      <span className="text-slate-700 dark:text-slate-300">
                        Total (incl. 5% GST)
                      </span>
                      <span className="font-mono tabular-nums text-amber-700 dark:text-amber-400">
                        ₹{ord.grand}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {ord.status === 'new' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onUpdateStatus(ord.id, 'preparing')}
                          className="min-h-[40px] rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                        >
                          Start Cooking
                        </button>
                      )}
                      {ord.status === 'preparing' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onUpdateStatus(ord.id, 'ready')}
                          className="min-h-[40px] rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                          Mark Ready
                        </button>
                      )}
                      {ord.status === 'ready' && (
                        <span className="flex min-h-[40px] items-center justify-center rounded-lg border border-emerald-500/40 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          Ready
                        </span>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onCompleteOrder(ord.id)}
                        className="min-h-[40px] rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        Complete & Bill
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
