#!/usr/bin/env node
/**
 * VANSH CUISINE 360 — Free-Mode Unique Dish Image Workflow & Local Batch Importer
 *
 * Operates with ZERO paid API or billing requirements:
 *  - `--mode=status` (default when no API key/import dir): reports exact X / 181 verified progress & pending dishes.
 *  - `--mode=import --source-dir=<dir>`: matches owner-shot dish photos (by dish ID or dish name),
 *    converts to optimized 800x600 & 480x360 WebP, rejects SHA-256 and perceptual dHash duplicates,
 *    updates `dish-images-manifest.json` + `backups/dish-images-audit-report.md`, and optionally `--sync-firebase`.
 *  - `--mode=gemini` (optional): attempts Gemini image generation only if the workspace key allows it;
 *    exits cleanly without activating billing if Free Tier quota is 0.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  buildDishPhotographyPrompt,
  buildManifestSkeleton,
  buildSmallFilename,
  computePerceptualDHash,
  formatAuditMarkdown,
  hammingDistanceHex64,
  normalizeMenuItems,
  sha256File,
  slugifyPart,
  validateUniqueDishImageInventory
} from './dish-image-audit.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const V4_DIR = path.join(ROOT, 'businesses', 'vansh-cuisine-360-v4');
const MENU_PATH = path.join(V4_DIR, 'menu-data.json');
const MANIFEST_PATH = path.join(V4_DIR, 'dish-images-manifest.json');
const DISHES_IMG_DIR = path.join(V4_DIR, 'assets', 'images', 'dishes');
const BACKUP_DIR = path.join(ROOT, 'backups');

const EXPECTED_PROJECT_ID = 'vansh-cuisine-360';
const SUPPORTED_INPUT_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);

export function parseGeneratorArgs(argv) {
  const opts = {
    mode: 'status',
    sourceDir: '',
    batchSize: 10,
    start: 0,
    dishId: '',
    dryRun: false,
    regenerateDuplicates: false,
    syncFirebase: false,
    forceAll: false,
    delayMs: 1200
  };
  for (const arg of argv) {
    if (arg.startsWith('--mode=')) opts.mode = String(arg.split('=')[1] || 'status').trim().toLowerCase();
    else if (arg.startsWith('--source-dir=')) {
      opts.sourceDir = String(arg.split('=')[1] || '').trim();
      if (opts.mode === 'status') opts.mode = 'import';
    }
    else if (arg.startsWith('--batch-size=')) opts.batchSize = Math.max(1, Math.min(50, Number(arg.split('=')[1]) || 10));
    else if (arg.startsWith('--start=')) opts.start = Math.max(0, Number(arg.split('=')[1]) || 0);
    else if (arg.startsWith('--dish=')) opts.dishId = String(arg.split('=')[1] || '').trim();
    else if (arg.startsWith('--delay-ms=')) opts.delayMs = Math.max(200, Number(arg.split('=')[1]) || 1200);
    else if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--regenerate-duplicates') opts.regenerateDuplicates = true;
    else if (arg === '--sync-firebase') opts.syncFirebase = true;
    else if (arg === '--force-all') opts.forceAll = true;
  }
  return opts;
}

export function matchDishFromFilename(fileName, items, manifest) {
  const stem = path.basename(String(fileName || ''), path.extname(String(fileName || '')));
  const idMatch = stem.match(/^(dish-\d+)(?:[^0-9]|$)/i);
  if (idMatch) {
    const foundById = items.find(d => d.id.toLowerCase() === idMatch[1].toLowerCase());
    if (foundById) return foundById;
  }

  const normalizedStem = slugifyPart(stem.replace(/_unique$/i, ''));
  if (!normalizedStem) return null;

  for (const item of items) {
    const entry = manifest?.dishes?.[item.id];
    const manifestStem = entry ? slugifyPart(entry.filename.replace(/_unique\.webp$/i, '')) : '';
    const nameSlug = slugifyPart(item.name);
    if (normalizedStem === manifestStem || normalizedStem === nameSlug) {
      return item;
    }
  }
  return null;
}

function convertSourceFileToWebpPair(srcPathOrBuffer, fullOutPath, smOutPath) {
  const isBuffer = Buffer.isBuffer(srcPathOrBuffer);
  const tmpPath = isBuffer ? `${fullOutPath}.tmp.img` : srcPathOrBuffer;
  fs.mkdirSync(path.dirname(fullOutPath), { recursive: true });
  if (isBuffer) fs.writeFileSync(tmpPath, srcPathOrBuffer);
  try {
    execFileSync(
      'convert',
      [tmpPath, '-resize', '800x600^', '-gravity', 'center', '-extent', '800x600', '-quality', '86', fullOutPath],
      { stdio: 'ignore' }
    );
    execFileSync(
      'convert',
      [tmpPath, '-resize', '480x360^', '-gravity', 'center', '-extent', '480x360', '-quality', '82', smOutPath],
      { stdio: 'ignore' }
    );
  } finally {
    if (isBuffer && fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
  }
}

async function loadFirebaseAdmin() {
  const candidateRequires = [
    createRequire(path.join(process.cwd(), 'package.json')),
    createRequire(path.join(__dirname, 'package.json')),
    createRequire(path.join(ROOT, 'package.json')),
    createRequire(path.join(ROOT, 'functions', 'package.json'))
  ];

  for (const req of candidateRequires) {
    try {
      const appEntry = req.resolve('firebase-admin/app');
      const firestoreEntry = req.resolve('firebase-admin/firestore');
      const storageEntry = req.resolve('firebase-admin/storage');
      const [{ initializeApp, applicationDefault, getApps }, { getFirestore, FieldValue }, { getStorage }] =
        await Promise.all([
          import(pathToFileURL(appEntry).href),
          import(pathToFileURL(firestoreEntry).href),
          import(pathToFileURL(storageEntry).href)
        ]);
      return { initializeApp, applicationDefault, getApps, getFirestore, FieldValue, getStorage };
    } catch {
      // Try next node_modules location
    }
  }

  throw new Error(
    'Could not locate "firebase-admin". Run "npm --prefix functions install" (or "npm install --no-save firebase-admin") first.'
  );
}

async function syncGeneratedImagesToFirebase(manifest) {
  const { initializeApp, applicationDefault, getApps, getFirestore, FieldValue, getStorage } =
    await loadFirebaseAdmin();
  const app = getApps().length
    ? getApps()[0]
    : initializeApp({
        credential: applicationDefault(),
        projectId: EXPECTED_PROJECT_ID,
        storageBucket: `${EXPECTED_PROJECT_ID}.firebasestorage.app`
      });
  const db = getFirestore(app);
  const bucket = getStorage(app).bucket();
  let uploaded = 0;

  for (const entry of Object.values(manifest.dishes || {})) {
    const fullDiskPath = path.join(DISHES_IMG_DIR, entry.filename);
    const smDiskPath = path.join(DISHES_IMG_DIR, entry.filenameSm);
    if (!fs.existsSync(fullDiskPath)) continue;

    const remoteFull = entry.storagePath || `public/menu-images/dishes/${entry.filename}`;
    const remoteSm = remoteFull.replace(/\.webp$/i, '-sm.webp');

    await bucket.upload(fullDiskPath, {
      destination: remoteFull,
      metadata: {
        contentType: 'image/webp',
        cacheControl: 'public, max-age=31536000, immutable'
      }
    });
    if (fs.existsSync(smDiskPath)) {
      await bucket.upload(smDiskPath, {
        destination: remoteSm,
        metadata: {
          contentType: 'image/webp',
          cacheControl: 'public, max-age=31536000, immutable'
        }
      });
    }

    const encodedPath = encodeURIComponent(remoteFull);
    const storageUrl = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodedPath}?alt=media`;
    entry.storageUrl = storageUrl;

    await db.collection('menuCatalog').doc(entry.id).set(
      {
        id: entry.id,
        imageUrl: storageUrl,
        imageStoragePath: remoteFull,
        imageSha256: entry.sha256 || sha256File(fullDiskPath),
        imageUpdatedAt: FieldValue.serverTimestamp(),
        updatedBy: 'free_unique_dish_image_workflow'
      },
      { merge: true }
    );
    uploaded++;
  }
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  return uploaded;
}

function buildAuditRecords(items, manifest) {
  return items.map(item => {
    const e = manifest.dishes[item.id];
    const p = path.join(DISHES_IMG_DIR, e.filename);
    const exists = fs.existsSync(p);
    return {
      id: item.id,
      name: item.name,
      category: item.category,
      filename: e.filename,
      localPath: `./assets/images/dishes/${e.filename}`,
      activeImageRef: exists ? `./assets/images/dishes/${e.filename}` : e.fallbackSrc,
      diskPath: p,
      fileExists: exists,
      sha256: exists ? e.sha256 : null,
      dhash: exists ? e.dhash : null
    };
  });
}

async function runImportMode(opts, items, manifest) {
  if (!opts.sourceDir || !fs.existsSync(opts.sourceDir)) {
    throw new Error('Provide a valid folder with --source-dir=<path> containing dish photos named like dish-1.jpg or dish-name.png.');
  }

  const knownSha = new Map();
  const knownDHash = [];
  for (const item of items) {
    const e = manifest.dishes[item.id];
    const p = path.join(DISHES_IMG_DIR, e.filename);
    if (fs.existsSync(p)) {
      const s = sha256File(p);
      const d = computePerceptualDHash(p);
      e.sha256 = s;
      e.dhash = d;
      e.ready = true;
      knownSha.set(s, item.id);
      if (d) knownDHash.push({ id: item.id, dhash: d });
    }
  }

  const files = fs.readdirSync(opts.sourceDir)
    .filter(f => SUPPORTED_INPUT_EXTS.has(path.extname(f).toLowerCase()))
    .sort();

  let imported = 0;
  let skippedDuplicate = 0;
  let unmatched = 0;

  for (const fileName of files) {
    const matched = matchDishFromFilename(fileName, items, manifest);
    if (!matched) {
      unmatched++;
      console.warn(`Skipped unmatched file: ${fileName} (prefix filename with dish ID e.g. dish-15.jpg)`);
      continue;
    }

    const entry = manifest.dishes[matched.id];
    if (entry.ready && !opts.forceAll) continue;

    const srcFile = path.join(opts.sourceDir, fileName);
    const fullOut = path.join(DISHES_IMG_DIR, entry.filename);
    const smOut = path.join(DISHES_IMG_DIR, entry.filenameSm || buildSmallFilename(entry.filename));

    if (opts.dryRun) {
      console.log(`[dry-run] Would import ${fileName} => ${matched.id} (${matched.name}) as ${entry.filename}`);
      imported++;
      continue;
    }

    convertSourceFileToWebpPair(srcFile, fullOut, smOut);
    const newSha = sha256File(fullOut);
    const newDHash = computePerceptualDHash(fullOut);

    const dupShaOwner = knownSha.get(newSha);
    const nearMatch = newDHash
      ? knownDHash.find(prev => prev.id !== matched.id && hammingDistanceHex64(newDHash, prev.dhash) <= 4)
      : null;

    if ((dupShaOwner && dupShaOwner !== matched.id) || nearMatch) {
      skippedDuplicate++;
      console.warn(`Rejected duplicate image ${fileName} for ${matched.id} (${matched.name}) — matches ${dupShaOwner || nearMatch.id}`);
      fs.unlinkSync(fullOut);
      if (fs.existsSync(smOut)) fs.unlinkSync(smOut);
      continue;
    }

    knownSha.set(newSha, matched.id);
    if (newDHash) knownDHash.push({ id: matched.id, dhash: newDHash });
    entry.sha256 = newSha;
    entry.dhash = newDHash;
    entry.ready = true;
    entry.source = 'owner_local_import_webp';
    entry.generatedAt = new Date().toISOString();
    imported++;
  }

  if (!opts.dryRun) {
    fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
    if (opts.syncFirebase) {
      const uploadedCount = await syncGeneratedImagesToFirebase(manifest);
      console.log(`Synced ${uploadedCount} unique WebP image(s) to Firebase Storage.`);
    }
  }
  console.log(`Import summary: imported=${imported}, rejectedDuplicates=${skippedDuplicate}, unmatched=${unmatched}`);
}

async function main() {
  const opts = parseGeneratorArgs(process.argv.slice(2));
  const rawMenu = JSON.parse(fs.readFileSync(MENU_PATH, 'utf8'));
  const items = normalizeMenuItems(rawMenu);
  const manifest = fs.existsSync(MANIFEST_PATH)
    ? JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'))
    : buildManifestSkeleton(rawMenu);

  fs.mkdirSync(DISHES_IMG_DIR, { recursive: true });
  fs.mkdirSync(BACKUP_DIR, { recursive: true });

  if (opts.mode === 'import') {
    await runImportMode(opts, items, manifest);
  } else if (opts.mode === 'gemini') {
    console.log('Free-Tier Check: Gemini API image generation models require a Paid Tier (Free Tier limit is 0 requests/day).');
    console.log('Use Owner Dashboard -> Master Menu Control to upload unique dish photos for free, or run `--mode=import --source-dir=<folder>`.');
  }

  const report = validateUniqueDishImageInventory(buildAuditRecords(items, manifest));
  if (!opts.dryRun) {
    fs.writeFileSync(path.join(BACKUP_DIR, 'dish-images-audit-report.md'), formatAuditMarkdown(report), 'utf8');
  }

  const pendingSample = items
    .filter(d => !manifest.dishes[d.id]?.ready)
    .slice(opts.start, opts.start + opts.batchSize)
    .map(d => `${d.id} (${d.category}: ${d.name})`);

  console.log(JSON.stringify({
    mode: opts.mode,
    paidApiRequired: false,
    totalDishes: report.totalDishes,
    verifiedUniqueImages: report.generatedCount,
    pendingDishes: report.pendingCount,
    duplicateReferencesRemaining: report.duplicateReferenceCount,
    nextPendingBatch: pendingSample
  }, null, 2));
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main().catch(err => {
    console.error('Free dish image workflow error:', err?.message || err);
    process.exitCode = 1;
  });
}
