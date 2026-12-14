import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { CATEGORIES, type MenuItem } from '../data/menuCatalog.ts';
import { generateOfflineDishSVG } from '../utils/enterpriseLogic.ts';

interface DishPreviewModalProps {
  item: MenuItem | null;
  qtyInCart?: number;
  onClose: () => void;
  onAdd: (id: number, delta?: number) => void;
}

export function DishPreviewModal({
  item,
  qtyInCart = 0,
  onClose,
  onAdd,
}: DishPreviewModalProps) {
  const [imgSrc, setImgSrc] = useState('');
  const [qtyToAdd, setQtyToAdd] = useState(1);

  useEffect(() => {
    if (item) {
      setImgSrc(item.img);
      setQtyToAdd(1);
    }
  }, [item]);

  if (!item) return null;

  const categoryLabel =
    CATEGORIES.find((c) => c.id === item.cat)?.en || item.cat;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dish-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl dark:border-amber-500/25 dark:bg-[#121a35] dark:text-slate-100">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            <span>{item.isCelebration ? '100% Eggless Bakery' : '100% Pure Vegetarian'}</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-500 dark:text-slate-400">{categoryLabel}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dish preview"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 aspect-[4/3] w-full overflow-hidden rounded-lg bg-slate-100 dark:bg-[#0b1021]">
          <img
            src={imgSrc || item.img}
            alt={item.en}
            referrerPolicy="no-referrer"
            onError={() => setImgSrc(generateOfflineDishSVG(item, CATEGORIES))}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="mb-2 flex items-baseline justify-between gap-4">
          <h2 id="dish-modal-title" className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {item.en}
          </h2>
          <span className="font-mono tabular-nums shrink-0 text-xl font-bold text-amber-700 dark:text-amber-400">
            ₹{item.price}
          </span>
        </div>

        <p className="mb-2 text-sm font-medium text-amber-700 dark:text-amber-400/90">
          {item.hi}
        </p>
        <p className="mb-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {item.desc}
        </p>

        {qtyInCart > 0 && (
          <p className="mb-3 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            Currently in cart: <span className="font-mono tabular-nums font-bold">{qtyInCart}</span>
          </p>
        )}

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-[#0b1021]">
            <button
              type="button"
              onClick={() => setQtyToAdd((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity to add"
              className="flex h-8 w-8 items-center justify-center rounded-md text-sm font-bold text-slate-700 hover:bg-slate-200 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              −
            </button>
            <span className="font-mono tabular-nums min-w-[24px] text-center text-xs font-bold">
              {qtyToAdd}
            </span>
            <button
              type="button"
              onClick={() => setQtyToAdd((q) => Math.min(20, q + 1))}
              aria-label="Increase quantity to add"
              className="flex h-8 w-8 items-center justify-center rounded-md text-sm font-bold text-slate-700 hover:bg-slate-200 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onAdd(item.id, qtyToAdd);
              onClose();
            }}
            className="min-h-[42px] flex-1 rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
          >
            Add {qtyToAdd} to Order · ₹{item.price * qtyToAdd}
          </button>
        </div>
      </div>
    </div>
  );
}
