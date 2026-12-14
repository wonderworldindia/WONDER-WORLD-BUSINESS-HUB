import { useMemo, useState } from 'react';
import { Copy, Download, RefreshCw } from 'lucide-react';
import type { BusinessSummaryResponse } from '../types/vc360.ts';
import {
  buildWhatsAppEventUrl,
  calculateEventQuote,
  isSafeExternalUrl,
  RESTAURANT_DISPLAY_PHONE,
} from '../utils/enterpriseLogic.ts';
import { QrCodeCanvas } from './QrCodeCanvas.tsx';

interface BusinessHubViewProps {
  productCount: number;
  summary: BusinessSummaryResponse | null;
  loading: boolean;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

const EVENT_TIERS = [
  { rate: 249, label: 'Basic Celebration (₹249/plate)' },
  { rate: 349, label: 'Classic Royal Party (₹349/plate)' },
  { rate: 499, label: 'Premium Ring Ceremony (₹499/plate)' },
] as const;

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function BusinessHubView({
  productCount,
  summary,
  loading,
  onRefresh,
  onNotify,
}: BusinessHubViewProps) {
  const [eventRate, setEventRate] = useState<number>(349);
  const [eventGuests, setEventGuests] = useState<number>(35);

  const quote = useMemo(
    () => calculateEventQuote(eventRate, eventGuests),
    [eventRate, eventGuests]
  );

  const selectedTierLabel =
    EVENT_TIERS.find((t) => t.rate === quote.rate)?.label || EVENT_TIERS[1].label;

  const eventWaUrl = useMemo(() => {
    const candidate = buildWhatsAppEventUrl(selectedTierLabel, quote);
    return isSafeExternalUrl(candidate) ? candidate : '';
  }, [selectedTierLabel, quote]);

  const handleExportCsv = () => {
    if (!summary || summary.recentBills.length === 0) return;
    const header = [
      'Bill ID',
      'Mode/Table',
      'Guest',
      'Subtotal',
      'GST (5%)',
      'Delivery',
      'Grand Total',
      'Settled By',
      'Completed At',
    ].join(',');
    const rows = summary.recentBills.map((b) =>
      [
        escapeCsvCell(b.id),
        escapeCsvCell(b.table),
        escapeCsvCell(b.guest),
        escapeCsvCell(b.sub),
        escapeCsvCell(b.gst),
        escapeCsvCell(b.deliv),
        escapeCsvCell(b.grand),
        escapeCsvCell(b.settledByRole),
        escapeCsvCell(b.completedAtFormatted),
      ].join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `vc360-settled-bills-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onNotify('Exported settled GST bills CSV.');
  };

  const handleCopyQrUrl = async (tableNum: number, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      onNotify(`Copied signed ordering link for Table ${tableNum}.`);
    } catch {
      onNotify(`Table ${tableNum} URL: ${url}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Business Operations & Revenue Hub
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Daily sales benchmarks, party package estimator, settled GST ledger, and signed Table QR provisioning.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#121a35] dark:text-slate-200"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{loading ? 'Refreshing...' : 'Refresh Metrics'}</span>
        </button>
      </div>

      {/* 4-Column KPI Strip */}
      <section aria-label="Key business metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121a35]">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Today&apos;s Completed Sales (Target ₹20,000)
          </p>
          <p className="font-mono tabular-nums mt-1.5 text-2xl font-bold text-amber-700 dark:text-amber-400">
            ₹{(summary?.todaySales ?? 0).toLocaleString('en-IN')}
          </p>
          <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-[#0b1021]">
            <div
              className="h-full bg-blue-600 transition-all duration-200"
              style={{ width: `${summary?.salesTargetProgress ?? 0}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121a35]">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Completed Bills Today (Target 80)
          </p>
          <p className="font-mono tabular-nums mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">
            {summary?.todayOrderCount ?? 0} Bills
          </p>
          <p className="font-mono tabular-nums mt-1 text-xs text-slate-600 dark:text-slate-400">
            Avg Order Value: ₹{summary?.avgOrderValue ?? 0} (Target ₹250)
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121a35]">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Monthly Break-Even Benchmark
          </p>
          <p className="font-mono tabular-nums mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">
            ₹4.17 Lakh
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            60% Contribution Margin · ₹6.0L Base Target
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121a35]">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Master Catalogue & Channels
          </p>
          <p className="font-mono tabular-nums mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">
            27 Cats · {productCount} Items
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Dine-In · Takeaway · 3–5 km Delivery · Events
          </p>
        </div>
      </section>

      {/* Calculator & Revenue Mix */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121a35]">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Party, Kitty & Ring Ceremony Calculator
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="event-tier-select"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Event Tier
              </label>
              <select
                id="event-tier-select"
                value={eventRate}
                onChange={(e) => setEventRate(Number(e.target.value))}
                className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-100"
              >
                {EVENT_TIERS.map((t) => (
                  <option key={t.rate} value={t.rate}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="event-guests-input"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Guest Count (15–200)
              </label>
              <input
                id="event-guests-input"
                type="number"
                min={15}
                max={200}
                value={eventGuests}
                onChange={(e) => setEventGuests(Number(e.target.value))}
                className="font-mono tabular-nums min-h-[40px] w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900 dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-100"
              />
            </div>
          </div>

          <div className="mt-4 space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-[#0b1021]">
            <p className="text-slate-700 dark:text-slate-300">
              Per-Plate Rate:{' '}
              <strong className="font-mono tabular-nums">₹{quote.rate}</strong> ×{' '}
              <strong className="font-mono tabular-nums">{quote.guests} Guests</strong>
            </p>
            <p className="text-slate-700 dark:text-slate-300">
              Estimated Event Total:{' '}
              <strong className="font-mono tabular-nums text-sm text-amber-700 dark:text-amber-400">
                ₹{quote.total.toLocaleString('en-IN')}
              </strong>{' '}
              (excl. custom decor)
            </p>
            <p className="text-slate-700 dark:text-slate-300">
              Required Booking Advance (30%):{' '}
              <strong className="font-mono tabular-nums">
                ₹{quote.advance.toLocaleString('en-IN')}
              </strong>
            </p>
          </div>

          {eventWaUrl && (
            <a
              href={eventWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex min-h-[40px] w-full items-center justify-center rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Book Event on WhatsApp ({RESTAURANT_DISPLAY_PHONE})
            </a>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121a35]">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Business Plan Financial & Revenue Mix Guide
          </h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-3 font-semibold">Channel / Metric</th>
                  <th className="py-2 pr-3 font-semibold">Target Share</th>
                  <th className="py-2 font-semibold">Operational Control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800 dark:divide-slate-800 dark:text-slate-200">
                <tr>
                  <td className="py-2.5 pr-3 font-medium">Dine-In Family Dining</td>
                  <td className="font-mono tabular-nums py-2.5 pr-3">40% – 50%</td>
                  <td className="py-2.5 text-slate-600 dark:text-slate-400">
                    Table turns, service timer, AOV ₹250+
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium">Takeaway & Direct Orders</td>
                  <td className="font-mono tabular-nums py-2.5 pr-3">20% – 25%</td>
                  <td className="py-2.5 text-slate-600 dark:text-slate-400">
                    Spill-safe packing & dispatch check
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium">Direct Home Delivery</td>
                  <td className="font-mono tabular-nums py-2.5 pr-3">15% – 20%</td>
                  <td className="py-2.5 text-slate-600 dark:text-slate-400">
                    3–5 km Malpura radius, min order
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium">Party / Functions / Cakes</td>
                  <td className="font-mono tabular-nums py-2.5 pr-3">15% – 20%</td>
                  <td className="py-2.5 text-slate-600 dark:text-slate-400">
                    30% advance deposit, per-event P&amp;L
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium">Food & Beverage Cost</td>
                  <td className="font-mono tabular-nums py-2.5 pr-3">35% of Net</td>
                  <td className="py-2.5 text-slate-600 dark:text-slate-400">
                    Standard gram/ml recipe cards
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Settled Bills Ledger */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121a35]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Settled GST Invoices Ledger
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Server-persisted completed bills with formula-safe CSV export.
            </p>
          </div>
          <button
            type="button"
            disabled={!summary || summary.recentBills.length === 0}
            onClick={handleExportCsv}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download CSV</span>
          </button>
        </div>

        {!summary || summary.recentBills.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
            No completed bills recorded yet. Settle an active ticket in Kitchen TV to populate the ledger.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-3 font-semibold">Bill No</th>
                  <th className="py-2 pr-3 font-semibold">Table / Mode</th>
                  <th className="py-2 pr-3 font-semibold">Guest</th>
                  <th className="py-2 pr-3 font-semibold">Settled By</th>
                  <th className="py-2 pr-3 font-semibold">Time</th>
                  <th className="py-2 text-right font-semibold">Grand Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800 dark:divide-slate-800 dark:text-slate-200">
                {summary.recentBills.map((bill) => (
                  <tr key={bill.id} className="hover:bg-slate-50 dark:hover:bg-[#0b1021]/60">
                    <td className="font-mono tabular-nums py-2 pr-3 font-semibold">{bill.id}</td>
                    <td className="py-2 pr-3">{bill.table}</td>
                    <td className="py-2 pr-3">{bill.guest}</td>
                    <td className="py-2 pr-3 capitalize">{bill.settledByRole}</td>
                    <td className="font-mono tabular-nums py-2 pr-3 text-slate-600 dark:text-slate-400">
                      {bill.completedAtFormatted}
                    </td>
                    <td className="font-mono tabular-nums py-2 text-right font-bold text-amber-700 dark:text-amber-400">
                      ₹{bill.grand.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Signed Table QR Grid */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121a35]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Signed Table QR Codes (Tables 1–12)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Scannable QR codes signed with HMAC Key Version v{summary?.qrKeyVersion ?? 1} to prevent table spoofing.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {(summary?.tableQrEntries || []).map((entry) => (
            <div
              key={entry.tableNumber}
              className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-3 text-center text-slate-900"
            >
              <p className="font-mono text-xs font-bold">TABLE {entry.tableNumber}</p>
              <div className="my-2">
                <QrCodeCanvas
                  value={entry.url}
                  size={100}
                  label={`QR code for Table ${entry.tableNumber}`}
                />
              </div>
              <p className="font-mono text-[10px] text-slate-500">
                Sig v{entry.keyVersion} · {entry.signature.slice(0, 8)}
              </p>
              <button
                type="button"
                onClick={() => handleCopyQrUrl(entry.tableNumber, entry.url)}
                aria-label={`Copy signed URL for Table ${entry.tableNumber}`}
                className="mt-2 inline-flex min-h-[30px] items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Copy className="h-3 w-3" aria-hidden="true" />
                <span>Copy Link</span>
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
