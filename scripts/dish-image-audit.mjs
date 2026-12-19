#!/usr/bin/env node
/**
 * VANSH CUISINE 360 — 181-Dish Unique Food Image Audit & Duplicate Prevention Engine
 *
 * Inspects all 27 categories and 181 dishes, generates deterministic unique filenames,
 * builds ingredient-accurate photography prompts, detects duplicate references,
 * SHA-256 file clones, and perceptual dHash near-duplicates, and writes backups/reports.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const V4_DIR = path.join(ROOT, 'businesses', 'vansh-cuisine-360-v4');
const MENU_PATH = path.join(V4_DIR, 'menu-data.json');
const MANIFEST_PATH = path.join(V4_DIR, 'dish-images-manifest.json');
const BACKUP_DIR = path.join(ROOT, 'backups');

const CATEGORY_SLUG_MAP = {
  Burger: 'burger',
  Pizza: 'pizza',
  Pasta: 'pasta',
  Sides: 'sides',
  'Veg. Hot Dog': 'hotdog',
  'Between the Breads': 'breads_toast',
  Sandwich: 'sandwich',
  Soup: 'soup',
  Starters: 'starter',
  'Pav Bhaji': 'pav_bhaji',
  Dosa: 'dosa',
  'Main Course': 'main_course',
  'Wholesome Meals': 'wholesome_meal',
  Coffee: 'coffee',
  'Milk Shakes': 'milkshake',
  Mocktails: 'mocktail',
  'Special Kulhad Lassi': 'kulhad_lassi',
  Juice: 'juice',
  'Cakes Without Egg': 'eggless_cake',
  'Naan Plate': 'naan_plate',
  Thali: 'thali',
  'Papad & Sides': 'papad_sides',
  Momos: 'momos',
  'Indian Food': 'indian_food',
  Breads: 'bread',
  'Rice & Biryani': 'rice_biryani',
  Beverages: 'beverage'
};

export function normalizeMenuItems(rawMenu) {
  if (!rawMenu || !Array.isArray(rawMenu.items) || !Array.isArray(rawMenu.categories)) {
    throw new Error('Invalid menu-data.json structure');
  }
  return rawMenu.items.map(entry => {
    if (Array.isArray(entry)) {
      const [id, category, name, price, priceType, sourcePage, verify] = entry;
      return { id, category, name, price, priceType, sourcePage, verify: Boolean(verify) };
    }
    return {
      id: entry.id,
      category: entry.category,
      name: entry.name,
      price: entry.price,
      priceType: entry.priceType,
      sourcePage: entry.sourcePage,
      verify: Boolean(entry.verify)
    };
  });
}

export function slugifyPart(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_+/g, '_');
}

export function buildUniqueDishImageFilename(dish) {
  const catSlug = CATEGORY_SLUG_MAP[dish.category] || slugifyPart(dish.category) || 'dish';
  let dishSlug = slugifyPart(dish.name);
  if (dishSlug.length > 52) {
    dishSlug = dishSlug.slice(0, 52).replace(/_+$/g, '');
  }
  const base = dishSlug.startsWith(catSlug + '_') ? dishSlug : `${catSlug}_${dishSlug}`;
  return `${base}_unique.webp`;
}

export function buildSmallFilename(filename) {
  return String(filename || '').replace(/\.webp$/i, '-sm.webp');
}

export function buildDishPhotographyPrompt(dish, variationNote = '') {
  const name = String(dish.name || '').trim();
  const cat = String(dish.category || '').trim();
  const lower = name.toLowerCase();

  const platingByCategory = {
    Burger: 'served on a dark slate board with a rustic brioche or sesame bun showing crisp golden vegetable/paneer patty layers',
    Pizza: 'freshly stone-baked 8-inch artisan pure-vegetarian pizza on a dark matte wooden pizza peel with bubbling melted mozzarella cheese pull and crisp golden crust',
    Pasta: 'served in a dark matte ceramic pasta bowl with glossy sauce coating al-dente penne pasta, herbs, and grated vegetarian cheese',
    Sides: 'served warm on a dark stoneware platter with herb butter glaze and toasted golden edges',
    'Veg. Hot Dog': 'served in a split warm toasted bun on a matte dark tray with vibrant drizzle and crunchy toppings',
    'Between the Breads': 'cut diagonally on a dark slate board showing crisp golden grill marks and rich melted filling inside',
    Sandwich: 'stacked triangle grilled sandwich layers showing melted cheese, crisp vegetables, and mint chutney dip on black ceramic plate',
    Soup: 'steaming hot in a deep dark stoneware soup bowl with natural swirl garnish and soup spoon on the side',
    Starters: 'plated appetizingly on a dark matte platter with fresh mint-coriander chutney and red onion rings',
    'Pav Bhaji': 'rich butter-topped spiced bhaji in a hammered copper/dark bowl beside two golden Amul-butter toasted pav buns, chopped onion, and lemon wedge',
    Dosa: 'crisp golden-brown South Indian crepe rolled/folded on a traditional dark platter with steaming sambar bowl and coconut-tomato chutneys',
    'Main Course': 'served in a dark ceramic wok bowl garnished with spring onions, toasted sesame, and natural glossy Indo-Chinese sauce',
    'Wholesome Meals': 'dramatic sizzling cast-iron platter or bowl with gentle steam rising and crisp roasted aromatics',
    Coffee: 'served in an artisanal mug or tall glass with rich coffee crema/foam, cocoa dust, and roasted coffee bean accents on a dark cafe counter',
    'Milk Shakes': 'poured thick in a chilled tall clear mason/crystal glass with authentic flavor garnish, whipped cream swirl, and zero alcohol',
    Mocktails: 'crystal clear tall glass filled with crushed ice, fresh fruit slices, mint sprigs, and sparkling citrus highlights (strictly zero-alcohol mocktail)',
    'Special Kulhad Lassi': 'traditional thick creamy churned lassi served in a handcrafted earthen clay kulhad topped with crushed pistachios, saffron strands, and malai',
    Juice: 'freshly pressed vibrant fruit juice in a clear chilled glass with fresh fruit wedge garnish and subtle condensation droplets',
    'Cakes Without Egg': '100% pure-vegetarian eggless celebration cake on a dark matte pedestal stand with realistic sponge crumb/icing texture matching exact flavor and weight',
    'Naan Plate': 'curated single-person Indian thali/platter with two crisp tandoori flatbreads, creamy paneer gravy bowl, raita, salad, and pickle',
    Thali: 'traditional royal North Indian brass/steel thali platter arranged neatly with separate katori bowls of curries, dal, steamed rice, raita, rotis, salad, and papad',
    'Papad & Sides': 'authentic Indian table accompaniment served in a small dark stoneware dish or basket with crisp texture and fresh spices',
    Momos: 'hand-pleated vegetarian dumplings arranged on a dark bamboo/stoneware platter with fiery red garlic chilli chutney and mayo dip',
    'Indian Food': 'served in a traditional hammered brass/copper handi on a dark slate table with authentic gravy color, spice tempering, and fresh coriander',
    Breads: 'freshly pulled from a clay tandoor with golden blistered char spots, brushed butter sheen, arranged in a lined cane/brass basket',
    'Rice & Biryani': 'fluffy long-grain basmati rice with visible saffron/herb grains in an earthen/brass handi garnished with caramelized onions, cashews, and mint raita',
    Beverages: 'authentic Indian cafe refreshment or sealed bottled beverage presented cleanly on a dark coaster'
  };

  let ingredientHint = '';
  if (/palak/.test(lower)) ingredientHint = 'vibrant velvety emerald-green spinach puree studded with golden paneer cubes and cream swirl';
  else if (/shahi paneer/.test(lower)) ingredientHint = 'rich creamy saffron-cashew golden-orange gravy with soft paneer triangles and slivered almonds';
  else if (/kadai paneer/.test(lower)) ingredientHint = 'chunky roasted bell peppers, onions, crushed coriander seeds, and paneer tossed in thick spiced tomato masala';
  else if (/paneer butter/.test(lower)) ingredientHint = 'silky rich tomato-makhani orange-red gravy topped with melting yellow butter cube, cream swirl, and julienned ginger';
  else if (/matar paneer/.test(lower)) ingredientHint = 'bright green peas and soft paneer cubes simmered in spiced homestyle onion-tomato gravy';
  else if (/dal makhani/.test(lower)) ingredientHint = 'slow-simmered dark creamy black urad lentils with butter and white cream swirl garnish';
  else if (/dal tadka/.test(lower)) ingredientHint = 'golden yellow lentils topped with sizzling red-chilli, cumin, and garlic ghee tadka';
  else if (/bhindi/.test(lower)) ingredientHint = 'dry stir-fried tender green okra sautéed with caramelized onions, turmeric, and mango powder';
  else if (/aloo gobi/.test(lower)) ingredientHint = 'golden turmeric-roasted cauliflower florets and diced potatoes garnished with fresh cilantro';
  else if (/aloo jeera/.test(lower)) ingredientHint = 'pan-roasted golden baby potato cubes coated in toasted cumin seeds, green chilli, and coriander';
  else if (/chole bhature/.test(lower)) ingredientHint = 'two puffy golden-fried bhature beside dark spiced Punjabi chickpeas, pickled onions, and green chilli';
  else if (/rajma chawal/.test(lower)) ingredientHint = 'homestyle red kidney bean curry paired beside fluffy white steamed basmati rice and onion rings';
  else if (/kadhi chawal/.test(lower)) ingredientHint = 'tangy golden gram-flour yogurt curry with soft pakoras and red chilli tadka beside steamed rice';
  else if (/black forest/.test(lower)) ingredientHint = 'dark chocolate sponge layered with whipped white cream, dark chocolate curls, and glossy red maraschino cherries';
  else if (/pine apple/.test(lower)) ingredientHint = 'fluffy golden vanilla sponge frosted with white whipped cream, caramelized pineapple slices, and cherry';
  else if (/strawberry/.test(lower)) ingredientHint = 'soft pink-and-white strawberry cream cake topped with fresh sliced red strawberries and whipped cream rosettes';
  else if (/tutti fruti/.test(lower)) ingredientHint = 'vanilla celebration sponge studded with colorful candied tutti-frutti bits, white buttercream frosting, and cherry';
  else if (/butter scotch/.test(lower)) ingredientHint = 'golden caramel butterscotch drip cake topped with crunchy praline brittle bits and caramel swirls';
  else if (/chocolate cake/.test(lower)) ingredientHint = 'decadent dark Belgian chocolate truffle ganache cake with glossy mirror glaze and chocolate shavings';
  else if (/french fries/.test(lower)) ingredientHint = 'crisp golden hand-cut potato fries dusted lightly with seasoning in a dark wire/ceramic basket with ketchup dip';
  else if (/mineral water/.test(lower)) ingredientHint = 'chilled clear sealed mineral water bottle with crisp water condensation droplets and two clear tumblers with ice on a dark marble table';
  else if (/soft drinks/.test(lower)) ingredientHint = 'chilled carbonated soda glasses over ice cubes with fresh lemon slices on a dark cafe bar counter';

  const plating = platingByCategory[cat] || 'beautifully plated on dark matte stoneware with warm directional lighting';
  const extra = variationNote ? ` Composition variation: ${variationNote}.` : '';

  return [
    `Professional commercial restaurant food photograph of "${name}" (${cat}), 100% pure vegetarian.`,
    ingredientHint ? `Key visual details: ${ingredientHint}.` : '',
    `Presentation: ${plating}.`,
    'Environment: VANSH CUISINE 360 luxury dark slate and warm wood tabletop, subtle ambient candlelight bokeh in deep background, warm cinematic studio rim lighting, sharp realistic food textures and natural garnishing.',
    'Strict rule: NO text, NO labels, NO menus, NO watermarks, NO logos, NO human hands/faces blocking the dish, NO meat/egg.',
    extra
  ]
    .filter(Boolean)
    .join(' ');
}

export function sha256File(filePath) {
  const buf = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(buf).digest('hex');
}

/**
 * Computes a 64-bit perceptual difference hash (dHash) using ImageMagick convert -> 9x8 gray raw bytes.
 * Returns null gracefully if ImageMagick is unavailable.
 */
export function computePerceptualDHash(filePath) {
  try {
    const raw = execFileSync(
      'convert',
      [filePath, '-colorspace', 'Gray', '-resize', '9x8!', '-depth', '8', 'gray:-'],
      { stdio: ['ignore', 'pipe', 'ignore'] }
    );
    if (!raw || raw.length < 72) return null;
    let bits = '';
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const left = raw[row * 9 + col];
        const right = raw[row * 9 + col + 1];
        bits += left > right ? '1' : '0';
      }
    }
    return BigInt('0b' + bits).toString(16).padStart(16, '0');
  } catch {
    return null;
  }
}

export function hammingDistanceHex64(hexA, hexB) {
  if (!hexA || !hexB || hexA.length !== 16 || hexB.length !== 16) return 64;
  const xor = BigInt('0x' + hexA) ^ BigInt('0x' + hexB);
  let v = xor;
  let dist = 0;
  while (v > 0n) {
    dist += Number(v & 1n);
    v >>= 1n;
  }
  return dist;
}

export function buildManifestSkeleton(rawMenu, getFallbackVisual) {
  const items = normalizeMenuItems(rawMenu);
  const seenFilenames = new Set();
  const entries = {};

  for (const item of items) {
    let filename = buildUniqueDishImageFilename(item);
    if (seenFilenames.has(filename)) {
      filename = filename.replace(/_unique\.webp$/, `_${item.id.replace(/[^a-z0-9]+/gi, '_')}_unique.webp`);
    }
    seenFilenames.add(filename);
    const filenameSm = buildSmallFilename(filename);
    const fallback = typeof getFallbackVisual === 'function'
      ? getFallbackVisual(item)
      : { src: './assets/images/cat-indian-feast.webp', srcSm: './assets/images/cat-indian-feast-sm.webp' };

    entries[item.id] = {
      id: item.id,
      name: item.name,
      category: item.category,
      filename,
      filenameSm,
      localPath: `./assets/images/dishes/${filename}`,
      localPathSm: `./assets/images/dishes/${filenameSm}`,
      storagePath: `public/menu-images/dishes/${filename}`,
      fallbackSrc: fallback.src,
      fallbackSrcSm: fallback.srcSm,
      ready: false,
      sha256: null,
      dhash: null,
      storageUrl: null,
      prompt: buildDishPhotographyPrompt(item)
    };
  }

  return {
    version: '2026-12-17-v1',
    restaurant: rawMenu.restaurant || 'VANSH CUISINE 360',
    totalCategories: rawMenu.categories.length,
    totalDishes: items.length,
    uniqueFilenameCount: seenFilenames.size,
    dishes: entries
  };
}

/**
 * Validates that every dish has a unique filename, zero reused references, zero SHA-256 duplicates,
 * and zero perceptually identical images (dHash distance <= threshold).
 */
export function validateUniqueDishImageInventory(records, options = {}) {
  const nearDuplicateMaxHamming = Number.isFinite(options.nearDuplicateMaxHamming)
    ? options.nearDuplicateMaxHamming
    : 4;
  const filenameMap = new Map();
  const refMap = new Map();
  const shaMap = new Map();
  const dhashList = [];

  const duplicateFilenames = [];
  const duplicateReferences = [];
  const duplicateHashes = [];
  const nearDuplicateVisuals = [];
  const missingFiles = [];

  const rows = records.map(rec => {
    if (filenameMap.has(rec.filename)) {
      duplicateFilenames.push({ dishId: rec.id, otherDishId: filenameMap.get(rec.filename), filename: rec.filename });
    } else {
      filenameMap.set(rec.filename, rec.id);
    }

    const activeRef = rec.activeImageRef || rec.localPath;
    if (refMap.has(activeRef)) {
      duplicateReferences.push({ dishId: rec.id, otherDishId: refMap.get(activeRef), ref: activeRef });
    } else {
      refMap.set(activeRef, rec.id);
    }

    let fileExists = Boolean(rec.fileExists);
    let sha = rec.sha256 || null;
    let dhash = rec.dhash || null;

    if (rec.diskPath && fs.existsSync(rec.diskPath)) {
      fileExists = true;
      if (!sha) sha = sha256File(rec.diskPath);
      if (!dhash) dhash = computePerceptualDHash(rec.diskPath);
    } else if (!rec.fileExists) {
      missingFiles.push(rec.id);
    }

    let uniqueStatus = 'UNIQUE_OK';
    if (!fileExists) {
      uniqueStatus = 'PENDING_GENERATION';
    } else if (sha && shaMap.has(sha)) {
      duplicateHashes.push({ dishId: rec.id, otherDishId: shaMap.get(sha), sha256: sha });
      uniqueStatus = 'DUPLICATE_HASH';
    } else if (sha) {
      shaMap.set(sha, rec.id);
    }

    if (fileExists && dhash && uniqueStatus === 'UNIQUE_OK') {
      for (const prev of dhashList) {
        const dist = hammingDistanceHex64(dhash, prev.dhash);
        if (dist <= nearDuplicateMaxHamming) {
          nearDuplicateVisuals.push({ dishId: rec.id, otherDishId: prev.dishId, hamming: dist });
          uniqueStatus = 'NEAR_DUPLICATE_VISUAL';
          break;
        }
      }
      dhashList.push({ dishId: rec.id, dhash });
    }

    const displayStatus = fileExists ? 'UNIQUE_ASSET_LOADED' : 'FALLBACK_ACTIVE';
    return {
      id: rec.id,
      name: rec.name,
      category: rec.category,
      filename: rec.filename,
      activeImageRef: activeRef,
      uniqueStatus,
      displayStatus
    };
  });

  const complete =
    records.length === 181 &&
    duplicateFilenames.length === 0 &&
    duplicateReferences.length === 0 &&
    duplicateHashes.length === 0 &&
    nearDuplicateVisuals.length === 0 &&
    missingFiles.length === 0;

  return {
    totalDishes: records.length,
    uniqueFilenames: filenameMap.size,
    generatedCount: records.length - missingFiles.length,
    pendingCount: missingFiles.length,
    duplicateFilenameCount: duplicateFilenames.length,
    duplicateReferenceCount: duplicateReferences.length,
    duplicateHashCount: duplicateHashes.length,
    nearDuplicateVisualCount: nearDuplicateVisuals.length,
    complete,
    duplicateFilenames,
    duplicateReferences,
    duplicateHashes,
    nearDuplicateVisuals,
    missingFiles,
    rows
  };
}

export function formatAuditMarkdown(report) {
  const lines = [
    '# VANSH CUISINE 360 — 181-Dish Unique Image Audit Report',
    '',
    `- Total Dishes Checked: **${report.totalDishes}**`,
    `- Unique Assigned Filenames: **${report.uniqueFilenames}**`,
    `- Unique Generated Images Verified on Disk: **${report.generatedCount}**`,
    `- Pending AI Generation: **${report.pendingCount}**`,
    `- Duplicate Filenames: **${report.duplicateFilenameCount}**`,
    `- Duplicate Active Image References: **${report.duplicateReferenceCount}**`,
    `- Duplicate Image File Hashes (SHA-256): **${report.duplicateHashCount}**`,
    `- Visually Similar Near-Duplicates (dHash): **${report.nearDuplicateVisualCount}**`,
    `- Completion Status: **${report.complete ? 'COMPLETE (181/181 UNIQUE VERIFIED)' : 'INCOMPLETE — PENDING GENERATION'}**`,
    '',
    '| Dish ID | Dish Name | Category | Image Filename | Unique Status | Display Status |',
    '| --- | --- | --- | --- | --- | --- |'
  ];
  for (const r of report.rows) {
    lines.push(`| ${r.id} | ${r.name} | ${r.category} | ${r.filename} | ${r.uniqueStatus} | ${r.displayStatus} |`);
  }
  return lines.join('\n') + '\n';
}

function runCli() {
  const args = process.argv.slice(2);
  const rawMenu = JSON.parse(fs.readFileSync(MENU_PATH, 'utf8'));
  const items = normalizeMenuItems(rawMenu);
  const manifest = fs.existsSync(MANIFEST_PATH)
    ? JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'))
    : buildManifestSkeleton(rawMenu);

  const records = items.map(item => {
    const entry = manifest.dishes?.[item.id] || {};
    const filename = entry.filename || buildUniqueDishImageFilename(item);
    const diskPath = path.join(V4_DIR, 'assets', 'images', 'dishes', filename);
    const exists = fs.existsSync(diskPath);
    return {
      id: item.id,
      name: item.name,
      category: item.category,
      filename,
      localPath: `./assets/images/dishes/${filename}`,
      activeImageRef: exists ? `./assets/images/dishes/${filename}` : (entry.fallbackSrc || `./assets/images/dishes/${filename}`),
      diskPath,
      fileExists: exists,
      sha256: exists ? entry.sha256 || null : null,
      dhash: exists ? entry.dhash || null : null
    };
  });

  const report = validateUniqueDishImageInventory(records);
  if (args.includes('--report')) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    const mdPath = path.join(BACKUP_DIR, 'dish-images-audit-report.md');
    fs.writeFileSync(mdPath, formatAuditMarkdown(report), 'utf8');
    console.log(`Audit report written: ${mdPath}`);
  }
  console.log(
    JSON.stringify(
      {
        totalDishes: report.totalDishes,
        uniqueFilenames: report.uniqueFilenames,
        generatedCount: report.generatedCount,
        pendingCount: report.pendingCount,
        duplicateFilenameCount: report.duplicateFilenameCount,
        duplicateReferenceCount: report.duplicateReferenceCount,
        duplicateHashCount: report.duplicateHashCount,
        nearDuplicateVisualCount: report.nearDuplicateVisualCount,
        complete: report.complete
      },
      null,
      2
    )
  );
  if (args.includes('--strict') && !report.complete) {
    process.exitCode = 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  runCli();
}
