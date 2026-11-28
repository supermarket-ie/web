// READ-ONLY proposer for canonical PACK enrichment (28 Nov 2026). Never writes the database.
// A canonical record whose name states NO pack (declaredPack(name).total == null) is proposed for "<name> <pack>" only when
// ALL independent evidence agrees:
//   * the record has exactly one Dunnes and one SuperValu offer, plus an unpriced resolved Tesco offer;
//   * the Tesco offer's own latest retained provider item states a pack total;
//   * the Dunnes and SuperValu offer titles state the SAME pack total, and the same unit count when any side states one;
//   * the Tesco brand agrees with both retailers' brands (structured brand, else title) and with the record's brand;
//   * no variant qualifier conflicts between the canonical name and any of the three titles.
// Output: JSON proposals plus ready-to-paste CANONICAL_NAME_CORRECTIONS entries (the old URL then redirects). Applying a
// proposal = add the entry by PR, deploy, run scripts/catalogue-name-quality.ts APPLY=1.
// Usage: SB_URL=.. SB_KEY=.. tsx scripts/canonical-pack-enrichment.ts <out.json>
import { writeFileSync } from 'node:fs';
import { canonicalVariantConflict, declaredPack, sameBrand } from '../src/lib/tesco-hold-reentry';

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const H = { apikey: process.env.SB_KEY!, Authorization: `Bearer ${process.env.SB_KEY}` };
const get = async (p: string): Promise<Row[]> => { const o: Row[] = []; for (let f = 0; ; f += 1000) {
  const r = await fetch(`${process.env.SB_URL}/rest/v1/${p}`, { headers: { ...H, Range: `${f}-${f + 999}` } }); const d = await r.json();
  if (!Array.isArray(d)) throw new Error(JSON.stringify(d).slice(0, 200)); o.push(...d); if (d.length < 1000) return o; } };
const fmt = (t: string) => { const [u, v] = t.split(':'); const n = Number(v); return u === 'g' && n >= 1000 ? `${n / 1000}kg` : u === 'ml' && n >= 1000 ? `${n / 1000}L` : `${v}${u}`; };

async function main() {
  const since = new Date(Date.now() - 7 * 864e5).toISOString();
  const fresh = new Set((await get(`latest_prices?select=store_product_id&store=eq.tesco&observed_at=gte.${since}&freshness_state=eq.fresh`)).map(r => r.store_product_id));
  const tesco = (await get('store_products?select=id,product_id,store_sku&store=eq.tesco&url_status=eq.resolved&order=id')).filter(t => !fresh.has(t.id) && t.product_id);
  const products = new Map<string, Row>(); const pids = [...new Set(tesco.map(t => String(t.product_id)))];
  for (let i = 0; i < pids.length; i += 80) for (const p of await get(`products?select=id,canonical_name,brand&id=in.(${pids.slice(i, i + 80).join(',')})`)) products.set(p.id, p);
  const noPack = tesco.filter(t => declaredPack(String(products.get(t.product_id)?.canonical_name ?? '')).total == null);
  const peers = new Map<string, Row[]>(); const np = [...new Set(noPack.map(t => String(t.product_id)))];
  for (let i = 0; i < np.length; i += 80) for (const o of await get(`store_products?select=product_id,store,store_product_name,brand&product_id=in.(${np.slice(i, i + 80).join(',')})&store=in.(dunnes,supervalu)`))
    peers.set(o.product_id, [...(peers.get(o.product_id) ?? []), o]);
  const tally: Record<string, number> = {}; const bump = (k: string) => { tally[k] = (tally[k] ?? 0) + 1; }; const out: Row[] = [];
  for (const m of noPack) {
    const c = products.get(m.product_id)!; const ps = peers.get(m.product_id) ?? [];
    const d = ps.filter(p => p.store === 'dunnes'), s = ps.filter(p => p.store === 'supervalu');
    if (d.length !== 1 || s.length !== 1) { bump(`peers:${d.length}d${s.length}s`); continue; }
    const [ev] = await get(`tesco_apify_provider_evidence?select=id,name:raw_item->>name,brand:raw_item->>brand_name&store_product_id=eq.${m.id}&sku=eq.${m.store_sku}&order=captured_at.desc&limit=1`);
    if (!ev?.name) { bump('no_tesco_evidence'); continue; }
    const tp = declaredPack(ev.name), dp = declaredPack(String(d[0].store_product_name ?? '')), sp = declaredPack(String(s[0].store_product_name ?? ''));
    if (!tp.total) { bump('tesco_page_no_pack'); continue; }
    if (!dp.total || !sp.total) { bump('peer_pack_not_stated'); continue; }
    if (dp.total !== tp.total || sp.total !== tp.total) { bump('peer_pack_disagrees'); continue; }
    if ((tp.countExplicit || dp.countExplicit || sp.countExplicit) && !(tp.units === dp.units && dp.units === sp.units)) { bump('count_disagrees'); continue; }
    const brand = String(ev.brand ?? '');
    if (!brand || !sameBrand(brand, String(d[0].brand || d[0].store_product_name)) || !sameBrand(brand, String(s[0].brand || s[0].store_product_name))) { bump('brand_not_agreed'); continue; }
    if (c.brand && !sameBrand(String(c.brand), brand)) { bump('canonical_brand_conflict'); continue; }
    if ([ev.name, d[0].store_product_name, s[0].store_product_name].some(t => canonicalVariantConflict(String(c.canonical_name), String(t)))) { bump('variant_conflict'); continue; }
    bump('proposal');
    out.push({ productId: c.id, from: c.canonical_name, to: `${c.canonical_name} ${fmt(tp.total)}`, evidenceId: ev.id, tesco: ev.name, dunnes: d[0].store_product_name, supervalu: s[0].store_product_name });
  }
  writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ unpricedResolvedTesco: tesco.length, canonicalNoPack: noPack.length, tally }));
}
main().catch(e => { console.error(e); process.exit(1); });
