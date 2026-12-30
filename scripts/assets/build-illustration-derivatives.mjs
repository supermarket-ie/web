#!/usr/bin/env node
/**
 * Regenerates the committed WebP derivatives of the product illustrations from the original masters.
 *
 *   SMIE_ASSET_LIBRARY=/path/to/product-illustrations node scripts/assets/build-illustration-derivatives.mjs
 *
 * The masters are NOT in this repository (see scripts/assets/README-illustrations.md). Every master is checked
 * against the sha256 in src/lib/illustrations/manifest.json and the script stops on any mismatch, so a changed or
 * substituted master can never silently replace approved artwork.
 *
 * Processing is limited to: removing fully transparent margin, re-padding every image to the same square margin
 * (so artwork sits consistently in cards), resizing and WebP encoding with alpha preserved. Pixels are never
 * edited, recoloured or regenerated.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const manifest = JSON.parse(readFileSync(join(ROOT, 'src/lib/illustrations/manifest.json'), 'utf8'));
const LIB = process.env.SMIE_ASSET_LIBRARY
  ?? join(process.env.HOME ?? '', 'Library/CloudStorage/Dropbox/supermarket-ie-asset-library/product-illustrations');
const OUT = join(ROOT, 'public/illustrations/products');
const CATALOGUE_WIDTH = 480; // card frame is at most ~240 CSS px wide; 480 covers 2x displays.
const BUDGET = 60 * 1024; // owner target for the catalogue image.
const MARGIN = 0.06; // transparent margin added on each side after trimming.
const MIN_QUALITY = 74; // never trade below this to meet the budget; report instead.

mkdirSync(OUT, { recursive: true });
const report = { generatedFrom: 'masters verified by sha256', margin: MARGIN, catalogueWidth: CATALOGUE_WIDTH, budgetBytes: BUDGET, items: [] };
let failed = false;

for (const it of manifest.illustrations) {
  const masterPath = join(LIB, 'masters', it.master);
  if (!existsSync(masterPath)) { console.error(`missing master: ${masterPath}`); failed = true; continue; }
  const buf = readFileSync(masterPath);
  const sha = createHash('sha256').update(buf).digest('hex');
  if (sha !== it.sha256) { console.error(`checksum mismatch for ${it.master}: ${sha}`); failed = true; continue; }

  const meta = await sharp(buf).metadata();
  if (!meta.hasAlpha) { console.error(`${it.master} has no alpha channel`); failed = true; continue; }
  // Trim only fully transparent margin, then pad to a square with an even transparent margin.
  const trimmed = await sharp(buf).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 1 }).png().toBuffer({ resolveWithObject: true });
  const side = Math.round(Math.max(trimmed.info.width, trimmed.info.height) / (1 - 2 * MARGIN));
  const padX = side - trimmed.info.width, padY = side - trimmed.info.height;
  const square = await sharp(trimmed.data).extend({ left: Math.floor(padX / 2), right: Math.ceil(padX / 2), top: Math.floor(padY / 2), bottom: Math.ceil(padY / 2),
    background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();

  const sizes = {};
  for (const w of manifest.derivativeWidths) {
    let quality = 86;
    let out;
    for (;;) {
      out = await sharp(square).resize(w, w, { kernel: 'lanczos3' })
        .webp({ quality, alphaQuality: 90, effort: 6, smartSubsample: true }).toBuffer();
      if (w !== CATALOGUE_WIDTH || out.length <= BUDGET) break;
      if (quality <= MIN_QUALITY) {
        // Budget not reachable without visible loss: keep the full-quality encode and report the exception.
        quality = 86;
        out = await sharp(square).resize(w, w, { kernel: 'lanczos3' }).webp({ quality, alphaQuality: 90, effort: 6, smartSubsample: true }).toBuffer();
        break;
      }
      quality -= 2;
    }
    writeFileSync(join(OUT, `${it.id}-${w}.webp`), out);
    sizes[w] = { bytes: out.length, quality };
  }
  const cat = sizes[CATALOGUE_WIDTH];
  report.items.push({ id: it.id, master: it.master, masterPx: `${meta.width}x${meta.height}`, trimmedPx: `${trimmed.info.width}x${trimmed.info.height}`,
    sizes, catalogueWithinBudget: cat.bytes <= BUDGET });
  console.log(`${it.id.padEnd(18)} ${CATALOGUE_WIDTH}w ${(cat.bytes / 1024).toFixed(1)}KB q${cat.quality}${cat.bytes <= BUDGET ? '' : '  OVER BUDGET'}`);
}

writeFileSync(join(ROOT, 'scripts/assets/illustration-derivatives-report.json'), JSON.stringify(report, null, 2) + '\n');
if (failed) { console.error('Derivative build failed; nothing should be committed from this run.'); process.exit(1); }
