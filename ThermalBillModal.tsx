import { Printer, X } from 'lucide-react';
import type { CompletedBill } from '../types/vc360.ts';
import {
  buildUpiPaymentUri,
  buildWhatsAppBillUrl,
  isSafeExternalUrl,
  RESTAURANT_ADDRESS,
  RESTAURANT_DISPLAY_PHONE,
  RESTAURANT_EMAIL,
  RESTAURANT_UPI_ID,
} from '../utils/enterpriseLogic.ts';
import { QrCodeCanvas } from './QrCodeCanvas.tsx';

interface ThermalBillModalProps {
  bill: CompletedBill | null;
  onClose: () => void;
}

export function ThermalBillModal({ bill, onClose }: ThermalBillModalProps) {
  if (!bill) return null;

  const upiUri = buildUpiPaymentUri(bill.id, bill.grand);
  const waUrl = buildWhatsAppBillUrl(bill);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="thermal-bill-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
    >
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-[#121a35]">
        <div className="no-print mb-3 flex items-center justify-between">
          <h2 id="thermal-bill-title" className="text-sm font-bold text-slate-900 dark:text-white">
            GST Tax Invoice · {bill.id}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close invoice modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div
          id="thermal-bill-print"
          className="font-mono rounded-lg border border-dashed border-slate-400 bg-white p-4 text-xs text-slate-900"
        >
          <div className="text-center leading-relaxed">
            <p className="text-sm font-bold tracking-wide">VANSH CUISINE 360</p>
            <p>Royal Taste. Timeless Experience.</p>
            <p>100% Pure Vegetarian Family Restaurant</p>
            <p>{RESTAURANT_ADDRESS}</p>
            <p>
              Ph: {RESTAURANT_DISPLAY_PHONE} | {RESTAURANT_EMAIL}
            </p>
          </div>

          <hr className="my-2.5 border-dashed border-slate-400" />

          <div className="flex justify-between">
            <span>
              Bill No: <strong>{bill.id}</strong>
            </span>
            <strong>{bill.table}</strong>
          </div>
          <div className="mt-0.5 flex justify-between gap-2">
            <span className="truncate">Guest: {bill.guest}</span>
            <span className="shrink-0">{bill.completedAtFormatted}</span>
          </div>
          {bill.cakeNote && (
            <p className="mt-1 font-semibold">Cake Note: {bill.cakeNote}</p>
          )}

          <hr className="my-2.5 border-dashed border-slate-400" />

          <div className="space-y-1">
            {bill.items.map((item) => (
              <div key={item.id} className="flex justify-between gap-2">
                <span>
                  {item.name} ×{item.qty}
                </span>
                <span className="tabular-nums shrink-0">
                  ₹{(item.price * item.qty).toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <hr className="my-2.5 border-dashed border-slate-400" />

          <div className="space-y-1">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="tabular-nums">₹{bill.sub.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>CGST @ 2.5%</span>
              <span className="tabular-nums">₹{bill.cgst.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>SGST @ 2.5%</span>
              <span className="tabular-nums">₹{bill.sgst.toFixed(2)}</span>
            </div>
            {bill.deliv > 0 && (
              <div className="flex justify-between">
                <span>Delivery Charge</span>
                <span className="tabular-nums">₹{bill.deliv.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-dashed border-slate-400 pt-1.5 text-sm font-bold">
              <span>GRAND TOTAL</span>
              <span className="tabular-nums">₹{bill.grand.toFixed(2)}</span>
            </div>
          </div>

          <hr className="my-2.5 border-dashed border-slate-400" />

          <div className="text-center">
            <p className="mb-1.5 font-bold">Scan & Pay via UPI (₹{bill.grand})</p>
            <QrCodeCanvas value={upiUri} size={108} label={`UPI payment QR for ${bill.id}`} />
            <p className="mt-1.5 text-[10px]">
              UPI: {RESTAURANT_UPI_ID} · Status: PAID / CLEARED
            </p>
            <p className="mt-1 font-bold">Thank You! Visit Again</p>
          </div>
        </div>

        <div className="no-print mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Print Bill</span>
          </button>

          {isSafeExternalUrl(waUrl) && (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Share Bill WhatsApp
            </a>
          )}

          <button
            type="button"
            onClick={onClose}
            className="col-span-2 min-h-[40px] rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Done & Return to Kitchen Display
          </button>
        </div>
      </div>
    </div>
  );
}
