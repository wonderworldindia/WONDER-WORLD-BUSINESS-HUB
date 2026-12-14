import type { MenuCategory, MenuItem } from '../data/menuCatalog.ts';
import type { DuplicateImageGroup, ImageAuditSummary } from '../types/vc360.ts';
import { isSafeImagePath } from './blueprintValidation.ts';

export type BirthdayFilterGroup =
  | 'all'
  | 'cakes'
  | 'chocolate_cakes'
  | 'black_forest'
  | 'vanilla_pineapple'
  | 'pastries'
  | 'biscuits_chocolates'
  | 'dairymilk_gifts'
  | 'party_kits'
  | 'birthday_accessories';

export const BIRTHDAY_FILTER_TABS: ReadonlyArray<{
  id: BirthdayFilterGroup;
  label: string;
}> = [
  { id: 'all', label: 'All Celebration Items' },
  { id: 'cakes', label: 'Eggless Birthday Cakes' },
  { id: 'chocolate_cakes', label: 'Chocolate Cakes' },
  { id: 'black_forest', label: 'Black Forest' },
  { id: 'vanilla_pineapple', label: 'Pineapple & Cream' },
  { id: 'pastries', label: 'Pastries & Jar Cakes' },
  { id: 'biscuits_chocolates', label: 'Biscuit Cakes & Chocolates' },
  { id: 'dairymilk_gifts', label: 'Dairy Milk & Gifts' },
  { id: 'party_kits', label: 'Party Decoration Kits' },
  { id: 'birthday_accessories', label: 'Birthday Accessories' },
];

export function isCelebrationCatalogItem(item: MenuItem): boolean {
  return (
    item.isCelebration ||
    item.cat === 'cakes' ||
    item.cat === 'biscuit_cakes' ||
    item.cat === 'dairymilk' ||
    item.cat === 'birthday_store'
  );
}

export function filterBirthdayStoreItems(
  items: ReadonlyArray<MenuItem>,
  group: BirthdayFilterGroup,
  searchQuery = ''
): MenuItem[] {
  const q = searchQuery.trim().toLowerCase();

  return items.filter((item) => {
    if (!isCelebrationCatalogItem(item)) return false;

    const lower = item.en.toLowerCase();
    const descLower = item.desc.toLowerCase();

    if (group === 'cakes') {
      if (item.cat !== 'cakes') return false;
    } else if (group === 'chocolate_cakes') {
      const isChocoCake =
        (item.cat === 'cakes' || item.cat === 'biscuit_cakes') &&
        (lower.includes('chocolate') ||
          lower.includes('choco') ||
          lower.includes('black forest') ||
          lower.includes('oreo') ||
          lower.includes('bourbon'));
      if (!isChocoCake) return false;
    } else if (group === 'black_forest') {
      if (!lower.includes('black forest')) return false;
    } else if (group === 'vanilla_pineapple') {
      const isLightCreamCake =
        item.cat === 'cakes' &&
        (lower.includes('pineapple') ||
          lower.includes('vanilla') ||
          lower.includes('butterscotch') ||
          lower.includes('red velvet') ||
          lower.includes('tier'));
      if (!isLightCreamCake) return false;
    } else if (group === 'pastries') {
      const isPastry =
        lower.includes('pastry') || lower.includes('jar cake') || lower.includes('lava');
      if (!isPastry) return false;
    } else if (group === 'biscuits_chocolates') {
      const isBiscuitOrChoco =
        item.cat === 'biscuit_cakes' || item.cat === 'dairymilk';
      if (!isBiscuitOrChoco) return false;
    } else if (group === 'dairymilk_gifts') {
      if (item.cat !== 'dairymilk') return false;
    } else if (group === 'party_kits') {
      const isKit =
        lower.includes('combo kit') ||
        lower.includes('mega box') ||
        lower.includes('complete pack') ||
        lower.includes('surprise combo');
      if (!isKit) return false;
    } else if (group === 'birthday_accessories') {
      const isAccessory =
        item.cat === 'birthday_store' &&
        !lower.includes('combo kit') &&
        !lower.includes('mega box');
      if (!isAccessory) return false;
    }

    if (q) {
      return (
        lower.includes(q) ||
        item.hi.toLowerCase().includes(q) ||
        descLower.includes(q)
      );
    }

    return true;
  });
}

export function computeImageAudit(
  items: ReadonlyArray<MenuItem>,
  brokenProductIds: ReadonlyArray<number> = []
): ImageAuditSummary {
  const brokenSet = new Set(brokenProductIds);
  const pathMap = new Map<string, MenuItem[]>();
  const missingProductIds: number[] = [];

  let aiGeneratedCount = 0;
  let verifiedPhotoCount = 0;
  let uploadedCount = 0;
  let pendingCount = 0;
  let verifiedTotalCount = 0;

  for (const item of items) {
    if (!isSafeImagePath(item.img)) {
      missingProductIds.push(item.id);
    } else {
      const existing = pathMap.get(item.img) || [];
      existing.push(item);
      pathMap.set(item.img, existing);
    }

    if (item.imageStatus === 'ai_generated') aiGeneratedCount += 1;
    else if (item.imageStatus === 'verified_photo') verifiedPhotoCount += 1;
    else if (item.imageStatus === 'uploaded') uploadedCount += 1;
    else pendingCount += 1;

    if (item.imageVerified) verifiedTotalCount += 1;
  }

  const duplicateGroups: DuplicateImageGroup[] = [];
  let duplicateCount = 0;
  for (const [img, group] of pathMap.entries()) {
    if (group.length > 1) {
      duplicateCount += group.length - 1;
      duplicateGroups.push({
        img,
        productIds: group.map((g) => g.id),
        productNames: group.map((g) => g.en),
      });
    }
  }

  const totalProducts = items.length;
  const activeBroken = items.filter((it) => brokenSet.has(it.id)).map((it) => it.id);
  const coveragePercent =
    totalProducts > 0
      ? Math.round((verifiedTotalCount / totalProducts) * 100)
      : 0;

  return {
    totalProducts,
    aiGeneratedCount,
    verifiedPhotoCount,
    uploadedCount,
    pendingCount,
    verifiedTotalCount,
    missingCount: missingProductIds.length,
    brokenCount: activeBroken.length,
    duplicateCount,
    duplicateGroups,
    coveragePercent,
    missingProductIds,
    brokenProductIds: activeBroken,
  };
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildServerProductSvg(
  item: Pick<MenuItem, 'id' | 'cat' | 'en'>,
  categories: ReadonlyArray<MenuCategory>
): string {
  const cat = categories.find((c) => c.id === item.cat);
  const catLabel = escapeXml((cat ? cat.en : item.cat).slice(0, 32));
  const title = escapeXml(item.en.slice(0, 44));
  const shift = (item.id % 11) - 5;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600" role="img" aria-label="${title}">
  <defs>
    <linearGradient id="bg-${item.id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#1e293b"/>
    </linearGradient>
    <radialGradient id="spot-${item.id}" cx="50%" cy="46%" r="48%">
      <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#0f172a" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="800" height="600" fill="url(#bg-${item.id})"/>
  <rect width="800" height="600" fill="url(#spot-${item.id})"/>
  <g transform="translate(${shift}, 0)">
    <ellipse cx="400" cy="345" rx="155" ry="42" fill="#78350f" stroke="#d97706" stroke-width="3"/>
    <path d="M250 285 Q400 410 550 285 Z" fill="#b45309" stroke="#fbbf24" stroke-width="3"/>
    <ellipse cx="400" cy="285" rx="150" ry="44" fill="#ea580c"/>
  </g>
  <rect x="44" y="458" width="712" height="98" rx="14" fill="rgba(11,16,33,0.88)" stroke="rgba(251,191,36,0.28)" stroke-width="1.5"/>
  <text x="72" y="494" fill="#fbbf24" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-size="18" font-weight="600">${catLabel} · #${item.id}</text>
  <text x="72" y="530" fill="#f8fafc" font-family="Playfair Display, Georgia, serif" font-size="26" font-weight="700">${title}</text>
</svg>`;
}
