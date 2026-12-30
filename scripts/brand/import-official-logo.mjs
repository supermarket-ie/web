#!/usr/bin/env node
/**
 * Imports the owner's official Supermarket.ie logo files (handoff of 29 Dec 2026) WITHOUT modification.
 *
 *   SMIE_BRAND_SOURCE=/path/to/Supermarket-ie-logos node scripts/brand/import-official-logo.mjs
 *
 * Each source file is checked against the sha256 below and the script stops on any mismatch. SVGs are copied
 * byte-for-byte to public/brand/. Path data from the primary and basket SVGs is extracted verbatim into
 * src/components/ui-v1/brand/official-logo.json so <BrandLogo> draws exactly the same geometry inline.
 * Handoff rules: keep the aspect ratio; clear space of at least a quarter of the basket height on each side;
 * primary on light, reversed on forest, mono for single colour; standalone basket where space is tight.
 */
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = process.env.SMIE_BRAND_SOURCE ?? join(process.env.HOME ?? '', 'Downloads/Supermarket-ie-logos');
const FILES = {
  'smie-primary.svg': '1ac8f50cca2279fbc119022fc4bea85aaae9d86fdfdac8bd93879272b67b4498',
  'smie-reversed.svg': '6a868ef5728078663382fe30446930f3e478f8067247dc34e2e9e7ef1176de44',
  'smie-mono.svg': '0b8ebe0396a88fb60f0c632f0415e1518cec97a808ddf339b5374a224eee61d9',
  'smie-basket.svg': '7839825837a53af3ed1dffade6701005ad1afa747d7c95585d251ed9895c9ec4',
  'smie-app-dark.svg': 'b5fb9194c09371ddfca1c63076733b263f890ecbd14ea82f35135f15a86c752d',
  'smie-app-mint.svg': '4ba64f54720479061e095f810ed442d63f72aed770eeee879c611d67544315ae',
};
const OUT = join(ROOT, 'public/brand'); mkdirSync(OUT, { recursive: true });
for (const [f, sha] of Object.entries(FILES)) {
  const buf = readFileSync(join(SRC, f));
  const got = createHash('sha256').update(buf).digest('hex');
  if (got !== sha) { console.error(`checksum mismatch for ${f}: ${got}`); process.exit(1); }
  copyFileSync(join(SRC, f), join(OUT, f));
}
const primary = readFileSync(join(SRC, 'smie-primary.svg'), 'utf8');
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1] ?? null;
const viewBox = attr(primary.match(/<svg[^>]*>/)[0], 'viewBox').split(' ').map(Number);
const group = primary.match(/<g [^>]*>([\s\S]*?)<\/g>/)[1];
const groupPaths = [...group.matchAll(/<path[^>]*\/>/g)].map(m => m[0]);
const basket = attr(groupPaths[0], 'd');
const leaves = attr(groupPaths[1], 'd');
const after = primary.slice(primary.indexOf('</g>') + 4);
const letters = [...after.matchAll(/<path[^>]*\/>/g)].map(m => {
  const t = attr(m[0], 'transform').match(/translate\(([-\d.]+) ([-\d.]+)\)/);
  return { d: attr(m[0], 'd'), x: Number(t[1]), y: Number(t[2]), accent: attr(m[0], 'fill') === '#72D000' };
});
const basketSvg = readFileSync(join(SRC, 'smie-basket.svg'), 'utf8');
const symbolViewBox = attr(basketSvg.match(/<svg[^>]*>/)[0], 'viewBox').split(' ').map(Number);
const geometry = { source: 'Owner handoff 2026-12-29 (Supermarket-ie-logos), imported verbatim', sha256: FILES,
  colours: { forest: '#003B10', lime: '#72D000', mint: '#E0FFD9', white: '#FFFFFF', black: '#000000' },
  viewBox, symbolViewBox, basket, leaves, letters };
writeFileSync(join(ROOT, 'src/components/ui-v1/brand/official-logo.json'), JSON.stringify(geometry, null, 1) + '\n');
console.log(`imported ${Object.keys(FILES).length} files; ${letters.length} letters (${letters.filter(l => l.accent).length} accent)`);
