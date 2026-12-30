#!/usr/bin/env tsx
/**
 * Read-only assessment of the unverified `products.image_url` values. Reads a local export only; it makes no
 * network requests and never downloads, copies or publishes an image.
 *
 *   tsx scripts/assets/image-url-assessment.ts --dir <export dir with raw-products.json, raw-store_products.json,
 *       raw-latest_prices.json> [--as-of 2026-11-16] [--out report.md]
 *
 * For each URL it reports the host (retailer distribution), whether the identifier embedded in the URL belongs to
 * the same product (SuperValu CDN id = SuperValu store SKU; Open Food Facts path = barcode), and how recently the
 * associated retailer offer was observed. image_url itself has no capture date and is excluded from change tracking.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { categorySlug } from '../../src/lib/illustrations/match';
type Product = { id: string; canonical_name: string; category: string | null; ean: string | null; image_url: string | null };
type StoreProduct = { id: string; product_id: string; store: string; store_sku: string | null; gtin: string | null; url_status: string | null; url_last_checked_at: string | null };
type Price = { store_product_id: string; observed_at: string };
const args = process.argv.slice(2);
const opt = (k: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const dir = opt('--dir'); if (!dir) throw new Error('--dir required');
const asOf = Date.parse(opt('--as-of') ?? '2026-11-16T22:06:00Z');
const load = <T,>(f: string): T[] => JSON.parse(readFileSync(join(dir, f), 'utf8'));
const products = load<Product>('raw-products.json');
const storeProducts = load<StoreProduct>('raw-store_products.json');
const prices = load<Price>('raw-latest_prices.json');
const bySku = new Map<string, StoreProduct[]>();
for (const s of storeProducts) if (s.store_sku) { const k = `${s.store}:${s.store_sku}`; bySku.set(k, [...(bySku.get(k) ?? []), s]); }
const offersOf = new Map<string, StoreProduct[]>();
for (const s of storeProducts) offersOf.set(s.product_id, [...(offersOf.get(s.product_id) ?? []), s]);
const lastSeen = new Map<string, number>();
for (const p of prices) { const t = Date.parse(p.observed_at); if (!(lastSeen.get(p.store_product_id)! >= t)) lastSeen.set(p.store_product_id, t); }
const digits = (s: string | null | undefined) => (s ?? '').replace(/\D/g, '').replace(/^0+/, '');
const tally = (m: Record<string, number>, k: string) => { m[k] = (m[k] ?? 0) + 1; };
const hosts: Record<string, number> = {}, assoc: Record<string, number> = {}, fresh: Record<string, number> = {}, cats: Record<string, number> = {};
const examples: Record<string, string[]> = {};
const note = (k: string, s: string) => { const list = (examples[k] ??= []); if (list.length < 4) list.push(s); };
let withUrl = 0;
for (const p of products) {
  if (!p.image_url) continue; withUrl++;
  let host = 'invalid'; let url: URL | null = null;
  try { url = new URL(p.image_url); host = url.host; } catch { /* counted as invalid */ }
  tally(hosts, host); tally(cats, categorySlug(p.category) || 'none');
  const offers = offersOf.get(p.id) ?? [];
  let a = 'unknown host';
  if (host === 'images.cdn.shop.supervalu.ie' && url) {
    const id = url.pathname.match(/\/(\d+)_\d+$/)?.[1] ?? null;
    const own = offers.filter(o => o.store === 'supervalu');
    const owners = id ? bySku.get(`supervalu:${id}`) ?? [] : [];
    if (!id) a = 'SuperValu: no id in URL';
    else if (own.some(o => o.store_sku === id)) a = 'SuperValu: id = this product\'s SuperValu SKU';
    else if (owners.length) { a = 'SuperValu: id belongs to a DIFFERENT product'; note(a, `${p.canonical_name} -> ${owners.map(o => o.product_id.slice(0, 8)).join(',')}`); }
    else if (!own.length || own.every(o => !o.store_sku)) { a = 'SuperValu: product has no SuperValu SKU to check'; note(a, p.canonical_name); }
    else { a = 'SuperValu: id differs from this product\'s SKU'; note(a, `${p.canonical_name} (sku ${own.map(o => o.store_sku).join(',')}, url ${id})`); }
    const matched = own.find(o => o.store_sku === id);
    const t = matched ? lastSeen.get(matched.id) : undefined;
    tally(fresh, !matched ? 'no matched SuperValu offer' : t === undefined ? 'matched offer, no price observation' : (asOf - t) / 86400000 <= 7 ? 'offer seen within 7 days' : (asOf - t) / 86400000 <= 30 ? 'offer seen 8-30 days before' : 'offer last seen > 30 days before');
  } else if (/openfoodfacts\./.test(host) && url) {
    const code = digits(url.pathname.match(/\/products\/([\d/]+)\//)?.[1]);
    const eans = new Set([digits(p.ean), ...offers.map(o => digits(o.gtin))].filter(Boolean));
    if (!code) a = 'Open Food Facts: no barcode in URL';
    else if (/^0*10+\d{0,6}$/.test(code) || code.length < 8) { a = 'Open Food Facts: placeholder or short barcode'; note(a, `${p.canonical_name} (${code})`); }
    else if (eans.has(code)) { a = 'Open Food Facts: barcode = product EAN'; note(a, p.canonical_name); }
    else if (!eans.size) { a = 'Open Food Facts: product has no EAN to check'; note(a, p.canonical_name); }
    else { a = 'Open Food Facts: barcode differs from product EAN'; note(a, `${p.canonical_name} (${code})`); }
    tally(fresh, 'not applicable (third-party database)');
  }
  tally(assoc, a);
}
const pct = (n: number) => `${((100 * n) / Math.max(1, withUrl)).toFixed(1)}%`;
const table = (head: string, m: Record<string, number>) => [`| ${head} | Products | Share |`, '|---|---:|---:|', ...Object.entries(m).sort((x, y) => y[1] - x[1]).map(([k, v]) => `| ${k} | ${v} | ${pct(v)} |`)];
const md = [
  '# Unverified product image URLs: read-only assessment', '',
  `Source: ${dir} (export as of ${new Date(asOf).toISOString().slice(0, 10)}). No image was downloaded or displayed.`, '',
  `Products assessed: ${products.length}; with an image URL: ${withUrl}.`, '',
  '## Retailer and source distribution', '', ...table('Host', hosts), '',
  '## Product association', '', ...table('Association check', assoc), '',
  ...Object.entries(examples).flatMap(([k, v]) => [`Examples, ${k}: ${v.join('; ')}.`, '']),
  '## Freshness of the associated retailer offer', '', 'image_url has no capture timestamp and is excluded from change tracking, so image age is unknown. The table uses the associated SuperValu offer\'s latest price observation as a proxy for whether the product is still listed.', '', ...table('Offer freshness', fresh), '',
  '## Category distribution', '', ...table('Catalogue category', cats), '',
];
const out = opt('--out'); if (out) writeFileSync(out, md.join('\n')); else console.log(md.join('\n'));
