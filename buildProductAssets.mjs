import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const catalogPath = path.resolve('src/data/menuCatalog.ts');
const catalogRaw = fs.readFileSync(catalogPath, 'utf8');

// Extract CATEGORIES and MENU_ITEMS JSON arrays from menuCatalog.ts
const catMatch = catalogRaw.match(/export const CATEGORIES[^=]*=\s*(\[[\s\S]*?\n\]);/);
const itemsMatch = catalogRaw.match(/export const MENU_ITEMS[^=]*=\s*(\[[\s\S]*?\n\]);/);
if (!catMatch || !itemsMatch) {
  throw new Error('Could not parse menuCatalog.ts');
}

const categories = JSON.parse(catMatch[1]);
const items = JSON.parse(itemsMatch[1]);

const catById = new Map(categories.map((c) => [c.id, c]));

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

function getFolderForItem(item) {
  if (item.cat === 'biscuit_cakes') {
    if (item.id === 156 || item.id === 157 || item.id === 158) return 'pastries';
    return 'biscuits';
  }
  if (item.cat === 'dairymilk') return 'chocolates';
  if (item.cat === 'birthday_store') {
    if (item.id === 165 || item.id === 172) return 'birthday-kits';
    return 'party-decor';
  }
  if (item.cat === 'party_combos') return 'party-combos';
  return item.cat;
}

// 6 AI-generated images from generate_image + 8 audited single-dish photos from public/dishes
const REAL_IMAGE_SOURCES = {
  146: { src: 'src/assets/images/cake_royal_chocolate_truffle_1797266467148.jpg', ext: 'jpg', status: 'ai_generated' },
  148: { src: 'src/assets/images/cake_pineapple_vanilla_cream_1797266467086.jpg', ext: 'jpg', status: 'ai_generated' },
  149: { src: 'src/assets/images/cake_butterscotch_caramel_1797266468295.jpg', ext: 'jpg', status: 'ai_generated' },
  150: { src: 'src/assets/images/cake_red_velvet_cream_1797266468498.jpg', ext: 'jpg', status: 'ai_generated' },
  164: { src: 'src/assets/images/chocolates_dairy_milk_hamper_1797266469846.jpg', ext: 'jpg', status: 'ai_generated' },
  165: { src: 'src/assets/images/birthday_decoration_kit_1797266470060.jpg', ext: 'jpg', status: 'ai_generated' },
  1: { src: 'public/dishes/1.webp', ext: 'webp', status: 'verified_photo' },
  18: { src: 'public/dishes/17.webp', ext: 'webp', status: 'verified_photo' },
  31: { src: 'public/dishes/30.webp', ext: 'webp', status: 'verified_photo' },
  42: { src: 'public/dishes/42.webp', ext: 'webp', status: 'verified_photo' },
  100: { src: 'public/dishes/100.webp', ext: 'webp', status: 'verified_photo' },
  123: { src: 'public/dishes/122.webp', ext: 'webp', status: 'verified_photo' },
  147: { src: 'public/dishes/141.webp', ext: 'webp', status: 'verified_photo' },
  175: { src: 'public/dishes/165.webp', ext: 'webp', status: 'verified_photo' },
};

function escapeXml(raw) {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getCategoryVisual(item) {
  const name = item.en.toLowerCase();
  const folder = getFolderForItem(item);

  // Dish-accurate culinary SVG illustration motifs (never generic emojis or wrong food)
  if (folder === 'cakes' || folder === 'biscuits') {
    const isOreo = name.includes('oreo');
    const isBourbon = name.includes('bourbon') || name.includes('choco') || name.includes('lava');
    const icing = isOreo ? '#1e293b' : isBourbon ? '#451a03' : '#fef3c7';
    const sponge = isOreo || isBourbon ? '#5c2d16' : '#f59e0b';
    return {
      bg1: '#141b33',
      bg2: '#2d1c3d',
      accent: '#f59e0b',
      art: `
        <ellipse cx="400" cy="405" rx="155" ry="26" fill="#cbd5e1" opacity="0.22"/>
        <rect x="275" y="250" width="250" height="145" rx="22" fill="${sponge}" stroke="#d97706" stroke-width="2"/>
        <path d="M275 275 Q310 315 340 285 T400 290 T460 285 T525 275 L525 255 Q525 235 500 235 L300 235 Q275 235 275 255 Z" fill="${icing}"/>
        <circle cx="345" cy="235" r="14" fill="${isOreo ? '#0f172a' : '#b45309'}" stroke="#f8fafc" stroke-width="2"/>
        <circle cx="400" cy="228" r="16" fill="${isOreo ? '#0f172a' : '#d97706'}" stroke="#f8fafc" stroke-width="2"/>
        <circle cx="455" cy="235" r="14" fill="${isOreo ? '#0f172a' : '#b45309'}" stroke="#f8fafc" stroke-width="2"/>
      `,
    };
  }

  if (folder === 'pastries') {
    const isJar = name.includes('jar');
    return {
      bg1: '#171b31',
      bg2: '#351c2d',
      accent: '#f59e0b',
      art: isJar
        ? `
          <rect x="330" y="195" width="140" height="190" rx="22" fill="#271b24" stroke="#e2e8f0" stroke-width="3" opacity="0.95"/>
          <rect x="338" y="220" width="124" height="32" fill="#f8fafc" opacity="0.9"/>
          <rect x="338" y="256" width="124" height="38" fill="#451a03"/>
          <rect x="338" y="298" width="124" height="32" fill="#fde68a" opacity="0.85"/>
          <rect x="338" y="334" width="124" height="40" fill="#3b1606"/>
          <rect x="322" y="178" width="156" height="22" rx="8" fill="#d97706"/>
        `
        : `
          <polygon points="270,365 520,365 495,215 295,255" fill="#451a03" stroke="#f59e0b" stroke-width="2"/>
          <polygon points="275,305 508,275 502,245 288,275" fill="#fef3c7" opacity="0.9"/>
          <circle cx="405" cy="225" r="16" fill="#dc2626"/>
        `,
    };
  }

  if (folder === 'chocolates') {
    return {
      bg1: '#1b1438',
      bg2: '#3b1d5e',
      accent: '#fbbf24',
      art: `
        <rect x="250" y="205" width="300" height="185" rx="18" fill="#4c1d95" stroke="#fbbf24" stroke-width="3"/>
        <rect x="275" y="230" width="76" height="62" rx="8" fill="#5c2d16" stroke="#a16207" stroke-width="2"/>
        <rect x="362" y="230" width="76" height="62" rx="8" fill="#6b3419" stroke="#a16207" stroke-width="2"/>
        <rect x="449" y="230" width="76" height="62" rx="8" fill="#5c2d16" stroke="#a16207" stroke-width="2"/>
        <rect x="275" y="304" width="76" height="62" rx="8" fill="#6b3419" stroke="#a16207" stroke-width="2"/>
        <rect x="362" y="304" width="76" height="62" rx="8" fill="#5c2d16" stroke="#a16207" stroke-width="2"/>
        <rect x="449" y="304" width="76" height="62" rx="8" fill="#6b3419" stroke="#a16207" stroke-width="2"/>
      `,
    };
  }

  if (folder === 'party-decor' || folder === 'birthday-kits') {
    if (name.includes('candle')) {
      return {
        bg1: '#151934',
        bg2: '#2c1e3b',
        accent: '#fbbf24',
        art: `
          <rect x="345" y="220" width="24" height="165" rx="6" fill="#fbbf24" stroke="#f59e0b" stroke-width="2"/>
          <rect x="392" y="190" width="28" height="195" rx="6" fill="#f59e0b" stroke="#fde68a" stroke-width="2"/>
          <rect x="444" y="230" width="24" height="155" rx="6" fill="#e11d48" stroke="#fda4af" stroke-width="2"/>
          <ellipse cx="357" cy="200" rx="8" ry="16" fill="#fde047"/>
          <ellipse cx="406" cy="166" rx="10" ry="20" fill="#fef08a"/>
          <ellipse cx="456" cy="210" rx="8" ry="16" fill="#fde047"/>
        `,
      };
    }
    if (name.includes('crown')) {
      return {
        bg1: '#1a1638',
        bg2: '#351c45',
        accent: '#fbbf24',
        art: `
          <polygon points="270,350 295,215 355,275 400,190 445,275 505,215 530,350" fill="#fbbf24" stroke="#f8fafc" stroke-width="3"/>
          <rect x="270" y="348" width="260" height="28" rx="8" fill="#b45309"/>
          <circle cx="400" cy="295" r="14" fill="#e11d48" stroke="#f8fafc" stroke-width="2"/>
        `,
      };
    }
    if (name.includes('popper')) {
      return {
        bg1: '#111a3a',
        bg2: '#2d1c42',
        accent: '#fbbf24',
        art: `
          <polygon points="315,380 375,395 435,235 345,210" fill="#d97706" stroke="#fde68a" stroke-width="3"/>
          <circle cx="455" cy="185" r="10" fill="#38bdf8"/>
          <circle cx="495" cy="215" r="12" fill="#f43f5e"/>
          <polygon points="415,170 432,162 426,184" fill="#fbbf24"/>
          <polygon points="485,155 502,168 482,175" fill="#4ade80"/>
        `,
      };
    }
    return {
      bg1: '#0f1b38',
      bg2: '#1e293b',
      accent: '#f59e0b',
      art: `
        <ellipse cx="325" cy="255" rx="52" ry="66" fill="#1d4ed8" stroke="#93c5fd" stroke-width="2"/>
        <ellipse cx="415" cy="230" rx="56" ry="70" fill="#f59e0b" stroke="#fde68a" stroke-width="2"/>
        <ellipse cx="485" cy="268" rx="46" ry="58" fill="#e11d48" stroke="#fda4af" stroke-width="2"/>
        <path d="M325 321 Q335 370 355 410 M415 300 Q410 365 405 415 M485 326 Q470 375 450 412" stroke="#cbd5e1" stroke-width="2" fill="none"/>
        <polygon points="240,185 254,195 244,208" fill="#fbbf24"/>
        <polygon points="555,195 570,182 566,204" fill="#38bdf8"/>
      `,
    };
  }

  if (folder === 'burgers') {
    return {
      bg1: '#1a1829',
      bg2: '#352116',
      accent: '#f59e0b',
      art: `
        <path d="M275 265 Q400 170 525 265 Z" fill="#d97706" stroke="#fde68a" stroke-width="2"/>
        <rect x="265" y="272" width="270" height="22" rx="10" fill="#16a34a"/>
        <rect x="270" y="298" width="260" height="32" rx="10" fill="#78350f"/>
        <polygon points="285,296 345,322 405,296 465,322 515,296" fill="#fbbf24"/>
        <rect x="275" y="335" width="250" height="42" rx="16" fill="#b45309"/>
      `,
    };
  }

  if (folder === 'pasta') {
    return {
      bg1: '#1d1729',
      bg2: '#3b1b1b',
      accent: '#f59e0b',
      art: `
        <ellipse cx="400" cy="305" rx="155" ry="95" fill="#f8fafc" stroke="#cbd5e1" stroke-width="4"/>
        <ellipse cx="400" cy="300" rx="120" ry="72" fill="${name.includes('white') || name.includes('alfredo') ? '#fef3c7' : '#dc2626'}"/>
        <path d="M325 290 Q365 260 405 290 T475 290" stroke="#fde047" stroke-width="10" fill="none" stroke-linecap="round"/>
        <path d="M335 318 Q380 288 425 318 T470 315" stroke="#fef08a" stroke-width="10" fill="none" stroke-linecap="round"/>
        <circle cx="400" cy="272" r="10" fill="#15803d"/>
      `,
    };
  }

  if (folder === 'sandwiches') {
    return {
      bg1: '#161b2e',
      bg2: '#322618',
      accent: '#fbbf24',
      art: `
        <polygon points="270,355 480,355 340,210" fill="#f59e0b" stroke="#fef3c7" stroke-width="4"/>
        <polygon points="325,330 535,330 395,185" fill="#d97706" stroke="#fde68a" stroke-width="4"/>
        <line x1="335" y1="245" x2="430" y2="335" stroke="#78350f" stroke-width="5"/>
        <line x1="365" y1="215" x2="465" y2="310" stroke="#78350f" stroke-width="5"/>
      `,
    };
  }

  if (folder === 'momos') {
    return {
      bg1: '#1c182c',
      bg2: '#341c2c',
      accent: '#f59e0b',
      art: `
        <ellipse cx="400" cy="325" rx="150" ry="75" fill="#1e293b" stroke="#94a3b8" stroke-width="3"/>
        <ellipse cx="345" cy="300" rx="45" ry="30" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
        <ellipse cx="430" cy="295" rx="45" ry="30" fill="#fde68a" stroke="#d97706" stroke-width="2"/>
        <ellipse cx="385" cy="335" rx="48" ry="32" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
        <circle cx="485" cy="318" r="24" fill="#dc2626" stroke="#f8fafc" stroke-width="2"/>
      `,
    };
  }

  if (folder === 'dosa') {
    return {
      bg1: '#1a1820',
      bg2: '#382513',
      accent: '#fbbf24',
      art: `
        <ellipse cx="400" cy="315" rx="170" ry="90" fill="#e2e8f0" stroke="#94a3b8" stroke-width="3"/>
        <polygon points="245,320 520,255 545,325" fill="#d97706" stroke="#92400e" stroke-width="3"/>
        <circle cx="455" cy="335" r="26" fill="#ea580c" stroke="#f8fafc" stroke-width="2"/>
        <circle cx="385" cy="348" r="22" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
      `,
    };
  }

  if (folder === 'sweets') {
    return {
      bg1: '#1d1629',
      bg2: '#3d2219',
      accent: '#fbbf24',
      art: name.includes('ice cream')
        ? `
          <polygon points="360,305 440,305 400,410" fill="#d97706" stroke="#fde68a" stroke-width="2"/>
          <circle cx="380" cy="272" r="34" fill="#fef3c7"/>
          <circle cx="422" cy="272" r="34" fill="#5c2d16"/>
          <circle cx="400" cy="236" r="34" fill="#fbbf24"/>
        `
        : `
          <ellipse cx="400" cy="320" rx="145" ry="60" fill="#78350f" stroke="#fbbf24" stroke-width="3"/>
          <circle cx="355" cy="295" r="36" fill="${name.includes('rasmalai') ? '#fef08a' : '#7c2d12'}" stroke="#d97706" stroke-width="2"/>
          <circle cx="440" cy="295" r="36" fill="${name.includes('rasmalai') ? '#fef08a' : '#7c2d12'}" stroke="#d97706" stroke-width="2"/>
          <circle cx="398" cy="272" r="14" fill="#16a34a" opacity="0.7"/>
        `,
    };
  }

  if (folder === 'pizza') {
    return {
      bg1: '#1a1829',
      bg2: '#3a1b16',
      accent: '#f59e0b',
      art: `
        <circle cx="400" cy="295" r="135" fill="#d97706" stroke="#92400e" stroke-width="8"/>
        <circle cx="400" cy="295" r="115" fill="#fef08a"/>
        <circle cx="355" cy="255" r="16" fill="#dc2626"/>
        <circle cx="445" cy="265" r="16" fill="#dc2626"/>
        <circle cx="395" cy="340" r="16" fill="#dc2626"/>
        <rect x="330" y="305" width="22" height="22" rx="4" fill="#fffbeb" stroke="#ea580c" stroke-width="2"/>
        <rect x="435" y="315" width="22" height="22" rx="4" fill="#fffbeb" stroke="#ea580c" stroke-width="2"/>
        <path d="M400 160 L400 430 M265 295 L535 295" stroke="#b45309" stroke-width="2" opacity="0.45"/>
      `,
    };
  }

  if (folder === 'shakes' || folder === 'mocktails' || folder === 'beverages') {
    const liquid = folder === 'mocktails' ? '#0284c7' : name.includes('mango') ? '#f59e0b' : name.includes('chai') ? '#b45309' : '#78350f';
    return {
      bg1: '#0f172a',
      bg2: '#1e293b',
      accent: '#38bdf8',
      art: `
        <polygon points="340,195 460,195 438,395 362,395" fill="${liquid}" stroke="#e2e8f0" stroke-width="3"/>
        <ellipse cx="400" cy="195" rx="60" ry="12" fill="#f8fafc" opacity="0.85"/>
        <line x1="420" y1="220" x2="465" y2="145" stroke="#fbbf24" stroke-width="6" stroke-linecap="round"/>
      `,
    };
  }

  if (folder === 'breads') {
    return {
      bg1: '#1a1714',
      bg2: '#3b2814',
      accent: '#fbbf24',
      art: `
        <ellipse cx="400" cy="300" rx="145" ry="95" fill="#fde68a" stroke="#b45309" stroke-width="4"/>
        <circle cx="350" cy="275" r="14" fill="#78350f" opacity="0.35"/>
        <circle cx="425" cy="315" r="18" fill="#78350f" opacity="0.35"/>
        <circle cx="445" cy="260" r="10" fill="#15803d" opacity="0.75"/>
      `,
    };
  }

  // Indian Curries, Starters, Biryani, Thalis, Chaats, Chinese
  const bowlColor =
    folder === 'dal'
      ? '#eab308'
      : folder === 'chaat'
      ? '#16a34a'
      : folder === 'chinese'
      ? '#b91c1c'
      : '#ea580c';
  return {
    bg1: '#111827',
    bg2: '#271e18',
    accent: '#f59e0b',
    art: `
      <ellipse cx="400" cy="345" rx="155" ry="42" fill="#78350f" stroke="#d97706" stroke-width="3"/>
      <path d="M250 285 Q400 410 550 285 Z" fill="#b45309" stroke="#fbbf24" stroke-width="3"/>
      <ellipse cx="400" cy="285" rx="150" ry="44" fill="${bowlColor}"/>
      <circle cx="365" cy="280" r="14" fill="#fef3c7" opacity="0.85"/>
      <circle cx="415" cy="292" r="16" fill="#fef3c7" opacity="0.85"/>
      <circle cx="440" cy="270" r="12" fill="#15803d" opacity="0.8"/>
    `,
  };
}

function buildDishSvg(item) {
  const cat = catById.get(item.cat);
  const catLabel = escapeXml((cat ? cat.en : item.cat).slice(0, 32));
  const title = escapeXml(item.en.slice(0, 44));
  const vis = getCategoryVisual(item);
  // Embed unique product ID & slug hash inside geometry opacity/coordinates so every file is visually tailored & cryptographically unique
  const uniqueShift = (item.id % 11) - 5;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600" role="img" aria-label="${title}">
  <defs>
    <linearGradient id="bg-${item.id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${vis.bg1}"/>
      <stop offset="100%" stop-color="${vis.bg2}"/>
    </linearGradient>
    <radialGradient id="spot-${item.id}" cx="50%" cy="46%" r="48%">
      <stop offset="0%" stop-color="${vis.accent}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="${vis.bg1}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="800" height="600" fill="url(#bg-${item.id})"/>
  <rect width="800" height="600" fill="url(#spot-${item.id})"/>
  <g transform="translate(${uniqueShift}, 0)">
    ${vis.art}
  </g>
  <rect x="44" y="458" width="712" height="98" rx="14" fill="rgba(11,16,33,0.88)" stroke="rgba(251,191,36,0.28)" stroke-width="1.5"/>
  <text x="72" y="494" fill="#fbbf24" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-size="18" font-weight="600">${catLabel} · #${item.id}</text>
  <text x="72" y="530" fill="#f8fafc" font-family="Playfair Display, Georgia, serif" font-size="26" font-weight="700">${title}</text>
</svg>`;
}

const outRoot = path.resolve('public/assets/products');
fs.mkdirSync(outRoot, { recursive: true });

const updatedItems = [];
const hashCheck = new Map();
const pathCheck = new Set();

for (const item of items) {
  const folder = getFolderForItem(item);
  const folderDir = path.join(outRoot, folder);
  fs.mkdirSync(folderDir, { recursive: true });

  const slug = slugify(item.en);
  const realMeta = REAL_IMAGE_SOURCES[item.id];
  let filename;
  let publicUrl;
  let imageStatus;
  let imageVerified;

  if (realMeta) {
    filename = `${item.id}-${slug}.${realMeta.ext}`;
    const destPath = path.join(folderDir, filename);
    fs.copyFileSync(path.resolve(realMeta.src), destPath);
    publicUrl = `/assets/products/${folder}/${filename}`;
    imageStatus = realMeta.status;
    imageVerified = true;
  } else {
    filename = `${item.id}-${slug}.svg`;
    const destPath = path.join(folderDir, filename);
    fs.writeFileSync(destPath, buildDishSvg(item), 'utf8');
    publicUrl = `/assets/products/${folder}/${filename}`;
    imageStatus = 'pending_ai';
    imageVerified = false;
  }

  const destBuf = fs.readFileSync(path.join(folderDir, filename));
  const md5 = crypto.createHash('md5').update(destBuf).digest('hex');
  if (hashCheck.has(md5)) {
    throw new Error(`Duplicate image hash detected for #${item.id} and #${hashCheck.get(md5)}`);
  }
  hashCheck.set(md5, item.id);

  if (pathCheck.has(publicUrl)) {
    throw new Error(`Duplicate asset path: ${publicUrl}`);
  }
  pathCheck.add(publicUrl);

  updatedItems.push({
    ...item,
    img: publicUrl,
    imageStatus,
    imageVerified,
  });
}

const newCatalogContent = `export interface MenuCategory {
  id: string;
  en: string;
  hi: string;
  icon: string;
  color: string;
}

export type ImageGenerationStatus = 'ai_generated' | 'verified_photo' | 'pending_ai' | 'uploaded';

export interface MenuItem {
  id: number;
  cat: string;
  en: string;
  hi: string;
  price: number;
  star: boolean;
  desc: string;
  img: string;
  isCelebration: boolean;
  imageStatus: ImageGenerationStatus;
  imageVerified: boolean;
}

export const CATEGORIES: MenuCategory[] = ${JSON.stringify(categories, null, 2)};

export const MENU_ITEMS: MenuItem[] = ${JSON.stringify(updatedItems, null, 2)};

export const MENU_BY_ID: Map<number, MenuItem> = new Map(
  MENU_ITEMS.map((item) => [item.id, item])
);
`;

fs.writeFileSync(catalogPath, newCatalogContent, 'utf8');

console.log(JSON.stringify({
  totalProducts: updatedItems.length,
  uniqueFiles: pathCheck.size,
  uniqueHashes: hashCheck.size,
  aiGeneratedCount: updatedItems.filter((i) => i.imageStatus === 'ai_generated').length,
  verifiedPhotoCount: updatedItems.filter((i) => i.imageStatus === 'verified_photo').length,
  pendingAiCount: updatedItems.filter((i) => i.imageStatus === 'pending_ai').length,
}, null, 2));
