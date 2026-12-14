import { useEffect, useState } from 'react';
import { CATEGORIES, type MenuItem } from '../data/menuCatalog.ts';
import type { LanguageCode } from '../types/vc360.ts';
import { generateOfflineDishSVG } from '../utils/enterpriseLogic.ts';

interface DishCardProps {
  item: MenuItem;
  lang: LanguageCode;
  qty: number;
  onChangeQty: (id: number, delta: number) => void;
  onPreview: (item: MenuItem) => void;
  onReportBrokenImage?: (id: number) => void;
}

export function DishCard({
  item,
  lang,
  qty,
  onChangeQty,
  onPreview,
  onReportBrokenImage,
}: DishCardProps) {
  const [imgSrc, setImgSrc] = useState(item.img);
  const [didFallback, setDidFallback] = useState(false);
  const title = lang === 'en' ? item.en : item.hi;
  const secondaryTitle = lang === 'en' ? item.hi : item.en;

  useEffect(() => {
    setImgSrc(item.img);
    setDidFallback(false);
  }, [item.img]);

  const handleImageError = () => {
    if (!didFallback) {
      setDidFallback(true);
      onReportBrokenImage?.(item.id);
    }
    const fallback = generateOfflineDishSVG(item, CATEGORIES);
    if (imgSrc !== fallback) {
      setImgSrc(fallback);
    }
  };

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-500/50 hover:shadow-md dark:border-slate-800 dark:bg-[#121a35] dark:hover:border-amber-500/40">
      <button
        type="button"
        onClick={() => onPreview(item)}
        aria-label={`Inspect details for ${item.en}`}
        className="group relative block aspect-[4/3] w-full overflow-hidden bg-slate-100 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:bg-[#0b1021]"
      >
        <img
          src={imgSrc}
          alt={`${item.en} — Vansh Cuisine 360`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={handleImageError}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </button>

      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center border border-emerald-600 dark:border-emerald-500"
              >
                <span className="h-1.5 w-1.5 bg-emerald-600 dark:bg-emerald-500" />
              </span>
              <span>{item.isCelebration ? '100% Eggless' : 'Pure Veg'}</span>
              {item.star && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-amber-700 dark:text-amber-400">
                    Bestseller
                  </span>
                </>
              )}
            </div>

            {item.imageStatus === 'ai_generated' || item.imageStatus === 'verified_photo' || item.imageStatus === 'uploaded' ? (
              <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                Studio Photo
              </span>
            ) : null}
          </div>

          <h3 className="text-sm font-semibold leading-snug text-slate-900 dark:text-slate-50">
            {title}
          </h3>
          <p className="text-xs font-medium text-amber-700 dark:text-amber-400/90">
            {secondaryTitle}
          </p>
          <p className="line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {item.desc}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
          <span className="font-mono tabular-nums text-base font-bold text-slate-900 dark:text-amber-400">
            ₹{item.price}
          </span>

          {qty === 0 ? (
            <button
              type="button"
              onClick={() => onChangeQty(item.id, 1)}
              aria-label={`Add ${item.en}`}
              className="min-h-[38px] shrink-0 whitespace-nowrap rounded-lg bg-[#0d1428] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-amber-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:bg-amber-600 dark:hover:bg-amber-500"
            >
              + Add
            </button>
          ) : (
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-[#0b1021]">
              <button
                type="button"
                onClick={() => onChangeQty(item.id, -1)}
                aria-label={`Decrease quantity of ${item.en}`}
                className="flex h-7 w-7 items-center justify-center rounded-md bg-amber-600 text-sm font-bold text-white hover:bg-amber-700 focus-visible:outline-2 focus-visible:outline-amber-500"
              >
                −
              </button>
              <span className="font-mono tabular-nums min-w-[20px] text-center text-xs font-bold text-slate-900 dark:text-slate-100">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => onChangeQty(item.id, 1)}
                aria-label={`Increase quantity of ${item.en}`}
                className="flex h-7 w-7 items-center justify-center rounded-md bg-amber-600 text-sm font-bold text-white hover:bg-amber-700 focus-visible:outline-2 focus-visible:outline-amber-500"
              >
                +
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
