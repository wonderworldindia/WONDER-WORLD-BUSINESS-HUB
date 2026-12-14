import type { ImageGenerationStatus, MenuItem } from '../data/menuCatalog.ts';
import type { ProductDraftInput } from '../types/vc360.ts';
import { sanitizePlainText } from './enterpriseLogic.ts';

// Keep in exact sync with firebase-blueprint.json & firestore.rules
export const PRODUCT_BLUEPRINT_LIMITS = {
  idMin: 1,
  idMax: 100000,
  catMin: 2,
  catMax: 40,
  catPattern: /^[a-z0-9_]+$/,
  enMin: 2,
  enMax: 120,
  hiMin: 1,
  hiMax: 120,
  priceMin: 1,
  priceMax: 50000,
  descMin: 4,
  descMax: 320,
  imgMin: 5,
  imgMax: 260,
  imgPattern: /^(\/assets\/|\/dishes\/|\/src\/assets\/|https:\/\/)/,
} as const;

export const ORDER_BLUEPRINT_LIMITS = {
  orderIdMin: 4,
  orderIdMax: 32,
  orderIdPattern: /^[a-zA-Z0-9_-]+$/,
  tableMin: 3,
  tableMax: 32,
  guestMin: 1,
  guestMax: 60,
  addrMax: 160,
  cakeNoteMax: 100,
  itemCountMin: 1,
  itemCountMax: 60,
} as const;

export const VALID_IMAGE_STATUSES: ReadonlyArray<ImageGenerationStatus> = [
  'ai_generated',
  'verified_photo',
  'pending_ai',
  'uploaded',
];

export function slugifyProductName(str: string): string {
  const cleaned = str
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || 'product-item';
}

export function getFolderForProduct(item: Pick<MenuItem, 'id' | 'cat' | 'en'>): string {
  if (item.cat === 'biscuit_cakes') {
    const lower = item.en.toLowerCase();
    if (
      item.id === 156 ||
      item.id === 157 ||
      item.id === 158 ||
      lower.includes('pastry') ||
      lower.includes('jar cake')
    ) {
      return 'pastries';
    }
    return 'biscuits';
  }
  if (item.cat === 'dairymilk') return 'chocolates';
  if (item.cat === 'birthday_store') {
    const lower = item.en.toLowerCase();
    if (
      item.id === 165 ||
      item.id === 172 ||
      lower.includes('combo kit') ||
      lower.includes('mega box')
    ) {
      return 'birthday-kits';
    }
    return 'party-decor';
  }
  if (item.cat === 'party_combos') return 'party-combos';
  return slugifyProductName(item.cat).replace(/-/g, '_') || 'signature';
}

export function isSafeImagePath(imgPath: string): boolean {
  if (typeof imgPath !== 'string') return false;
  const trimmed = imgPath.trim();
  if (
    trimmed.length < PRODUCT_BLUEPRINT_LIMITS.imgMin ||
    trimmed.length > PRODUCT_BLUEPRINT_LIMITS.imgMax
  ) {
    return false;
  }
  if (trimmed.includes('..') || /[\u0000-\u001F\u007F]/.test(trimmed)) {
    return false;
  }
  return PRODUCT_BLUEPRINT_LIMITS.imgPattern.test(trimmed);
}

export function validateProductDraft(
  raw: Partial<ProductDraftInput> | Record<string, unknown>,
  options: { requireImg?: boolean } = {}
): { ok: boolean; errors: string[]; sanitized?: ProductDraftInput } {
  const errors: string[] = [];

  const cat = sanitizePlainText(raw.cat, PRODUCT_BLUEPRINT_LIMITS.catMax)
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_');
  if (
    cat.length < PRODUCT_BLUEPRINT_LIMITS.catMin ||
    !PRODUCT_BLUEPRINT_LIMITS.catPattern.test(cat)
  ) {
    errors.push('Category identifier must be 2–40 lowercase letters, numbers, or underscores.');
  }

  const en = sanitizePlainText(raw.en, PRODUCT_BLUEPRINT_LIMITS.enMax);
  if (en.length < PRODUCT_BLUEPRINT_LIMITS.enMin) {
    errors.push('English product name must be at least 2 characters.');
  }

  const hiRaw = sanitizePlainText(raw.hi, PRODUCT_BLUEPRINT_LIMITS.hiMax);
  const hi = hiRaw || en;
  if (hi.length < PRODUCT_BLUEPRINT_LIMITS.hiMin) {
    errors.push('Hindi product name is required.');
  }

  const price = Number(raw.price);
  if (
    !Number.isFinite(price) ||
    price < PRODUCT_BLUEPRINT_LIMITS.priceMin ||
    price > PRODUCT_BLUEPRINT_LIMITS.priceMax
  ) {
    errors.push('Price must be between ₹1 and ₹50,000.');
  }

  const desc = sanitizePlainText(raw.desc, PRODUCT_BLUEPRINT_LIMITS.descMax);
  if (desc.length < PRODUCT_BLUEPRINT_LIMITS.descMin) {
    errors.push('Product description must be at least 4 characters.');
  }

  let img: string | undefined;
  if (typeof raw.img === 'string' && raw.img.trim().length > 0) {
    const candidate = raw.img.trim();
    if (!isSafeImagePath(candidate)) {
      errors.push('Image URL/path must start with /assets/, /dishes/, /src/assets/, or https://.');
    } else {
      img = candidate;
    }
  } else if (options.requireImg) {
    errors.push('Product image path is required.');
  }

  const imageStatus: ImageGenerationStatus =
    typeof raw.imageStatus === 'string' &&
    (VALID_IMAGE_STATUSES as ReadonlyArray<string>).includes(raw.imageStatus)
      ? (raw.imageStatus as ImageGenerationStatus)
      : 'pending_ai';

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: [],
    sanitized: {
      cat,
      en,
      hi,
      price: Math.round(price),
      star: Boolean(raw.star),
      desc,
      img,
      isCelebration: Boolean(raw.isCelebration),
      imageStatus,
      imageVerified: Boolean(raw.imageVerified),
    },
  };
}
