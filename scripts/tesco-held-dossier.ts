// READ-ONLY evidence dossier for held Tesco first-price candidates (Dec 2026).
// For each held SKU: the canonical record, the held SKU's OWN latest Tesco evidence page (title, brand, pack, GTIN), every
// other offer attached to the same canonical (store, name, brand, fresh price or not) and the recorded hold reason.
// Writes nothing to the database; output is a JSON file for review and classification.
// Usage: SB_URL=... SB_KEY=... tsx scripts/tesco-held-dossier.ts <holds.json: [{sku, reason}]> <out.json>
import { readFileSync, writeFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const sb = createClient(process.env.SB_URL!, process.env.SB_KEY!, { auth: { persistSession: false } });
const FRESH_MS = 7 * 86400_000;

async function main() {
  const [holdsPath, out] = process.argv.slice(2);
  const holds = JSON.parse(readFileSync(holdsPath, 'utf8')) as Array<{ sku: string; reason: string }>;
  const rows: Record<string, unknown>[] = [];
  for (const h of holds) {
    const { data: maps, error } = await sb.from('store_products')
      .select('id,product_id,store_sku,store_url,store_product_name,brand,is_own_brand,gtin').eq('store', 'tesco').eq('store_sku', h.sku);
    if (error) throw new Error(error.message);
    if (!maps || maps.length !== 1) { rows.push({ sku: h.sku, reason: h.reason, status: 'shared_or_missing_sku', owners: maps?.length ?? 0 }); continue; }
    const m = maps[0];
    const { data: page } = await sb.from('tesco_direct_collection_pages').select('id,created_at,body_sha256,parsed')
      .eq('requested_url', `https://www.tesco.ie/shop/en-IE/products/${h.sku}`).eq('outcome', 'ok').eq('http_status', 200)
      .order('created_at', { ascending: false }).limit(1).maybeSingle();
    const item = ((page?.parsed as { products?: Array<Record<string, unknown>> } | null)?.products ?? []).find(p => String(p.sku) === h.sku) ?? null;
    const { data: p } = await sb.from('products').select('id,canonical_name,brand,ean,category').eq('id', m.product_id).single();
    const { data: offers } = await sb.from('store_products')
      .select('id,store,store_sku,store_product_name,brand,is_own_brand,url_status').eq('product_id', m.product_id);
    // Current prices read BY OFFER ID. An embedded latest_prices(...) resource joins the view by product, not by offer,
    // and returns another retailer's row (verified 6 Dec 2026), so it must not be used for per-offer freshness.
    const ids = (offers ?? []).map(o => o.id);
    const { data: lps, error: lpErr } = ids.length ? await sb.from('latest_prices').select('store_product_id,observed_at,price').in('store_product_id', ids) : { data: [], error: null };
    if (lpErr) throw new Error(lpErr.message);
    const priceOf = new Map((lps ?? []).map(l => [String(l.store_product_id), l as { observed_at?: string; price?: number }]));
    const others = (offers ?? []).filter(o => o.id !== m.id).map(o => {
      const lp = priceOf.get(o.id) ?? null;
      const fresh = !!lp?.observed_at && Date.now() - Date.parse(lp.observed_at) < FRESH_MS;
      return { store: o.store, sku: o.store_sku, name: o.store_product_name, brand: o.brand, own_brand: o.is_own_brand, url_status: o.url_status, fresh, price: lp?.price ?? null };
    });
    const freshStores = new Set(others.filter(o => o.fresh && (o.store === 'dunnes' || o.store === 'supervalu')).map(o => o.store));
    rows.push({
      sku: h.sku, reason: h.reason, mapping_id: m.id, canonical_product_id: m.product_id,
      canonical: { name: p?.canonical_name, brand: p?.brand ?? null, ean: p?.ean ?? null, category: p?.category ?? null },
      tesco_mapping: { name: m.store_product_name, brand: m.brand, own_brand: m.is_own_brand, gtin: m.gtin },
      tesco_evidence: item ? { page_id: page!.id, captured_at: page!.created_at, sha256: page!.body_sha256,
        name: item.name ?? null, brand: item.brand_name ?? item.brand ?? null, gtin: item.gtin ?? null,
        pack_size: item.pack_size ?? null, pack_unit: item.pack_size_unit ?? null, net_contents: item.net_contents ?? null,
        price: item.price ?? null } : null,
      peers: others,
      fresh_peer_stores: [...freshStores],
      would_create_three_store: freshStores.size === 2,
    });
  }
  writeFileSync(out, JSON.stringify(rows, null, 1));
  console.log(JSON.stringify({ rows: rows.length, withEvidence: rows.filter(r => r.tesco_evidence).length,
    threeStoreIfPriced: rows.filter(r => r.would_create_three_store).length }));
}
main().catch(e => { console.error(e); process.exit(1); });
