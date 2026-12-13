// Duplicate retailer offer retirement runner (policy retailer-duplicate-retire-v1, migration 20261213090000).
// DRY RUN unless APPLY=1. Plans every shared Tesco/Dunnes/SuperValu SKU with src/lib/duplicate-offer-retirement.ts,
// writes the full plan to OUT (default duplicate-retire-plan.json) and prints a summary incl. the records that could
// become comparable. APPLY=1 calls retire_duplicate_retailer_offer for strong-tier 'retire' plans only (STORES, LIMIT);
// review-tier plans need an independent AI assessment and are never applied here. Dunnes/SuperValu are planned before
// Tesco because a Tesco keeper needs its resolved Dunnes/SuperValu offer to be unshared.
// Usage: SB_URL=.. SB_KEY=.. [APPLY=1] [STORES=dunnes,supervalu] [LIMIT=20] [OUT=plan.json] tsx scripts/duplicate-offer-retire.ts
import { writeFileSync } from 'node:fs';
import { planRetirements, RETIRE_POLICY_VERSION, type Observation, type Offer, type PairReview } from '../src/lib/duplicate-offer-retirement';
type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const APPLY = process.env.APPLY === '1';
const STORES = new Set((process.env.STORES ?? 'dunnes,supervalu').split(',').map(s => s.trim()));
const LIMIT = Math.max(1, Math.min(200, Number(process.env.LIMIT ?? 20)));
const H = { apikey: process.env.SB_KEY!, Authorization: `Bearer ${process.env.SB_KEY}`, 'Content-Type': 'application/json' };
const all = async (p: string): Promise<Row[]> => { const out: Row[] = []; for (let f = 0; ; f += 1000) {
  const r = await fetch(`${process.env.SB_URL}/rest/v1/${p}`, { headers: { ...H, Range: `${f}-${f + 999}` } }); const d = await r.json();
  if (!Array.isArray(d)) throw new Error(JSON.stringify(d).slice(0, 200)); out.push(...d); if (d.length < 1000) return out; } };
const log = (o: Record<string, unknown>) => console.log(JSON.stringify(o));
async function main() {
  const offers: Offer[] = (await all('store_products?select=id,product_id,store,store_sku,url_status&store=in.(tesco,dunnes,supervalu)&order=id'))
    .map(r => ({ id: r.id, productId: r.product_id, store: r.store, sku: r.store_sku ? String(r.store_sku) : null, urlStatus: r.url_status }));
  const observations: Observation[] = (await all('retailer_barcode_observations?select=id,gtin,store,tier,outcome,resolved_sku,observed_at,recorded_at,gtin_origin_store_product_id,gtin_origin_sku&order=id'))
    .map(r => ({ id: r.id, gtin: r.gtin, store: r.store, tier: r.tier, outcome: r.outcome, resolvedSku: r.resolved_sku, observedAt: new Date(r.observed_at).toISOString(),
      recordedAt: new Date(r.recorded_at).toISOString(), originOfferId: r.gtin_origin_store_product_id, originSku: String(r.gtin_origin_sku) }));
  const reviews: PairReview[] = (await all('retailer_offer_pair_reviews?select=left_offer_id,right_offer_id,classification,reviewed_at&order=id'))
    .map(r => ({ leftOfferId: r.left_offer_id, rightOfferId: r.right_offer_id, classification: r.classification, reviewedAt: new Date(r.reviewed_at).toISOString() }));
  const live = new Set((await all(`tesco_first_price_approvals?select=store_product_id&consumed_at=is.null&revoked_at=is.null&expires_at=gt.${new Date().toISOString()}`)).map(r => r.store_product_id));
  const plans = planRetirements({ offers, observations, reviews, liveFirstPriceApprovals: live });
  // Which keeper records are priced at all three retailers (an upper bound on comparisons the repair can unblock).
  const lp = await all('latest_prices?select=canonical_product_id,store&store=in.(tesco,dunnes,supervalu)&order=store_product_id');
  const priced = new Map<string, Set<string>>(); for (const l of lp) (priced.get(l.canonical_product_id) ?? priced.set(l.canonical_product_id, new Set()).get(l.canonical_product_id)!).add(l.store);
  const byId = new Map(offers.map(o => [o.id, o]));
  const tally: Record<string, number> = {}; const bump = (k: string) => { tally[k] = (tally[k] ?? 0) + 1; };
  let keeperAll3 = 0;
  for (const p of plans) {
    bump(`${p.store}:${p.outcome}`); for (const r of p.reasons) bump(`${p.store}:refused:${r.split(':')[0]}`);
    const k = p.keeper ? byId.get(p.keeper) : undefined;
    if (p.outcome !== 'refused' && k && (priced.get(k.productId)?.size ?? 0) === 3) keeperAll3++;
  }
  writeFileSync(process.env.OUT ?? 'duplicate-retire-plan.json', JSON.stringify(plans, null, 1));
  log({ event: 'plan_summary', policy: RETIRE_POLICY_VERSION, sharedSkus: plans.length, excessRows: plans.reduce((n, p) => n + p.retire.length, 0),
    keeperRecordsPricedAtAllThree: keeperAll3, tally: Object.fromEntries(Object.entries(tally).sort()) });
  if (!APPLY) return;
  let done = 0;
  for (const p of plans.filter(x => x.outcome === 'retire' && STORES.has(x.store))) {
    for (const r of p.retire) {
      if (done >= LIMIT) break;
      const res = await fetch(`${process.env.SB_URL}/rest/v1/rpc/retire_duplicate_retailer_offer`, { method: 'POST', headers: H, body: JSON.stringify({
        p_policy_version: RETIRE_POLICY_VERSION, p_keep_offer: p.keeper, p_retire_offer: r.offer, p_observation: r.observation, p_model: null,
        p_checks: { planner: 'duplicate-offer-retirement.ts', store: p.store, sku: p.sku, tier: r.tier },
        p_reason: `Policy ${RETIRE_POLICY_VERSION}: ${p.store} SKU ${p.sku} is resolved by current barcode evidence from the keeper record only; retiring the duplicate copy.` }) });
      const body = await res.text();
      log({ event: res.ok ? 'retired' : 'refused', store: p.store, sku: p.sku, keeper: p.keeper, offer: r.offer, detail: body.slice(0, 200) });
      if (res.ok) done++;
    }
  }
  log({ event: 'apply_summary', retired: done, limit: LIMIT, stores: [...STORES] });
}
main().catch(e => { console.error(e); process.exit(1); });
