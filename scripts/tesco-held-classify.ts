// READ-ONLY: classify held Tesco first-price candidates by root cause (src/lib/tesco-held-classify.ts).
// Input: the dossier from scripts/tesco-held-dossier.ts and retained Tesco catalogue JSONL (private store).
// For each replacement Tesco SKU found in the catalogue, reports who owns that SKU in production today.
// Writes nothing to the database. Usage:
//   SB_URL=... SB_KEY=... tsx scripts/tesco-held-classify.ts <dossier.json> <out.json> <catalogue.jsonl>...
import { readFileSync, writeFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { classifyHeld, setBrandLexicon, type CatalogueItem } from '../src/lib/tesco-held-classify';

type Peer = { store: string; sku: string | null; name: string; brand: string | null; fresh: boolean };
type Row = { sku: string; reason: string; mapping_id: string; canonical_product_id: string;
  canonical: { name: string; brand: string | null }; tesco_evidence: { name: string; brand: string | null } | null; peers: Peer[] };

const sb = createClient(process.env.SB_URL!, process.env.SB_KEY!, { auth: { persistSession: false } });

async function main() {
  const [dossierPath, out, ...cataloguePaths] = process.argv.slice(2);
  const rows = JSON.parse(readFileSync(dossierPath, 'utf8')) as Row[];
  const catalogue = new Map<string, CatalogueItem>();
  for (const p of cataloguePaths) for (const line of readFileSync(p, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const { item, capturedAt } = JSON.parse(line) as { item: Record<string, unknown>; capturedAt: string };
    const sku = String(item.product_id ?? '');
    if (sku) catalogue.set(sku, { sku, name: String(item.name ?? ''), brand: (item.brand_name as string) ?? null,
      gtin: (item.gtin as string) ?? null, capturedAt });
  }
  const items = [...catalogue.values()];
  // Brand lexicon: every brand recorded on a canonical product or a retailer offer, plus catalogue brands.
  const brands = new Set<string>(items.map(i => i.brand ?? '').filter(Boolean));
  for (const [table, col] of [['products', 'brand'], ['store_products', 'brand']] as const) {
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb.from(table).select(col).not(col, 'is', null).order('id').range(from, from + 999);
      if (error) throw new Error(error.message);
      for (const r of (data ?? []) as unknown as Record<string, string>[]) if (r[col]) brands.add(r[col]);
      if ((data ?? []).length < 1000) break;
    }
  }
  setBrandLexicon(brands);
  const results = [];
  for (const r of rows) {
    if (!r.tesco_evidence) { results.push({ sku: r.sku, category: 'insufficient_evidence', detail: 'no Tesco evidence page' }); continue; }
    // Fresh offers only: a stale peer cannot support a first price.
    const peers = (store: string) => r.peers.filter(p => p.store === store && p.fresh)
      .filter((p, i, a) => a.findIndex(q => q.sku === p.sku) === i).map(p => ({ name: p.name, brand: p.brand, sku: p.sku }));
    const c = classifyHeld({ sku: r.sku, reason: r.reason, canonicalName: r.canonical.name, canonicalBrand: r.canonical.brand,
      tesco: { name: r.tesco_evidence.name, brand: r.tesco_evidence.brand }, dunnes: peers('dunnes'), supervalu: peers('supervalu') }, items);
    let replacementOwner: unknown = null;
    if (c.replacement) {
      const { data, error } = await sb.from('store_products').select('id,product_id,url_status,products(canonical_name),latest_prices(observed_at)')
        .eq('store', 'tesco').eq('store_sku', c.replacement.sku);
      if (error) throw new Error(error.message);
      replacementOwner = (data ?? []).map(o => ({ id: o.id, product_id: o.product_id, url_status: o.url_status,
        canonical: (Array.isArray(o.products) ? o.products[0] : o.products as { canonical_name?: string } | null)?.canonical_name ?? null,
        fresh: !!(Array.isArray(o.latest_prices) ? o.latest_prices[0] : o.latest_prices) }));
    }
    results.push({ ...c, mapping_id: r.mapping_id, canonical_product_id: r.canonical_product_id, canonical: r.canonical.name,
      tesco_title: r.tesco_evidence.name, reason: r.reason, replacementOwner });
  }
  writeFileSync(out, JSON.stringify(results, null, 1));
  const tally: Record<string, number> = {};
  for (const x of results) tally[x.category] = (tally[x.category] ?? 0) + 1;
  const withReplacement = results.filter(x => 'replacement' in x && x.replacement);
  console.log(JSON.stringify({ classified: results.length, tally, catalogueItems: items.length,
    tescoAssociationWithCatalogueSku: withReplacement.length }));
}
main().catch(e => { console.error(e); process.exit(1); });
