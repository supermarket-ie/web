#!/usr/bin/env node
/**
 * Imports the owner's official Supermarket.ie brand files WITHOUT modification.
 *
 *   SMIE_BRAND_SOURCE=/path/to/brand node scripts/brand/import-official-logo.mjs
 *
 * Current set: Creative review 02 (v2, 1 Jan 2027), supplied as Supermarket-Kiro-v2.txt and staged verbatim in
 * ~/Developer/smie-creative-review-02/brand. Each source file is checked against the sha256 below and the script
 * stops on any mismatch. SVGs are copied byte-for-byte to public/brand/, and <BrandLogo> renders those files
 * directly at their natural aspect ratio (no inline redraw).
 * Handoff rules: keep the aspect ratio; clear space of at least a quarter of the basket height on each side;
 * primary on light, reversed on forest, mono for single colour; standalone basket where space is tight.
 */
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = process.env.SMIE_BRAND_SOURCE ?? join(process.env.HOME ?? '', 'Developer/smie-creative-review-02/brand');
const FILES = {
  'smie-primary.svg': 'e63a30e7d341140b2a65204d392efb31daf3b497ae36d513883a0da8a0759305',
  'smie-reversed.svg': '0c4d497c1f21384e2c23219098348f0f49d485a77e38abe5b97a85e75adc43dc',
  'smie-mono.svg': 'b7164e42acb2177fdf1aecd1c755dc6412ea1bedf61a7caf6da806fbe88bc141',
  'smie-basket.svg': 'd93ae4226ccf2572f4f2ebff937b65dc62a2b351394e87a826ab0a37fecd9ba8',
  'smie-app-dark.svg': '1de21a62190cef621b6d31f555dc051700cef370b206530cb3eafcfe9383f6c1',
  'smie-app-mint.svg': '04f81887b0c4b3629698d16589049e867d96c6f9f6783b461ec24a4b1217d084',
};
const OUT = join(ROOT, 'public/brand'); mkdirSync(OUT, { recursive: true });
for (const [f, sha] of Object.entries(FILES)) {
  const got = createHash('sha256').update(readFileSync(join(SRC, f))).digest('hex');
  if (got !== sha) { console.error(`checksum mismatch for ${f}: ${got}`); process.exit(1); }
  copyFileSync(join(SRC, f), join(OUT, f));
}
console.log(`imported ${Object.keys(FILES).length} brand files unchanged`);
