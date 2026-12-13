// Planner for duplicate retailer offer retirement (policy retailer-duplicate-retire-v1, migration 20261213090000).
// Pure: mirrors the database function's rules so a dry run can be reviewed before anything is written. The database
// re-derives every check; this planner can only be MORE conservative than it, never less.
export const RETIRE_POLICY_VERSION = 'retailer-duplicate-retire-v1';
export const EVIDENCE_MAX_AGE_DAYS = 14;
export type Offer = { id: string; productId: string; store: 'tesco' | 'dunnes' | 'supervalu'; sku: string | null; urlStatus: string | null };
export type Observation = { id: string; gtin: string; store: 'dunnes' | 'supervalu'; tier: string | null; outcome: string; resolvedSku: string | null;
  observedAt: string; recordedAt: string; originOfferId: string | null; originSku: string };
export type PairReview = { leftOfferId: string; rightOfferId: string; classification: string; reviewedAt: string };
export type Plan = { store: Offer['store']; sku: string; keeper: string | null; retire: Array<{ offer: string; observation: string; tier: string }>;
  outcome: 'retire' | 'refused'; reasons: string[] };
export type Inputs = { offers: Offer[]; observations: Observation[]; reviews: PairReview[]; liveFirstPriceApprovals: Set<string>; now?: number };
const POSITIVE = new Set(['exact_product', 'comparable_alternative']);
const norm = (g: string) => g.replace(/^0+/, '');
/** Latest observation per (gtin, store), ordered exactly as the database (observed_at desc, recorded_at desc). */
export function latestObservations(obs: Observation[]): Map<string, Observation> {
  const out = new Map<string, Observation>();
  for (const o of obs) {
    const k = `${norm(o.gtin)}|${o.store}`; const c = out.get(k);
    if (!c || o.observedAt > c.observedAt || (o.observedAt === c.observedAt && o.recordedAt > c.recordedAt)) out.set(k, o);
  }
  return out;
}
/** Offers whose latest pair review (per pair) is positive. */
export function positiveOffers(reviews: PairReview[]): Set<string> {
  const latest = new Map<string, PairReview>();
  for (const r of reviews) { const k = [r.leftOfferId, r.rightOfferId].sort().join('|'); const c = latest.get(k); if (!c || r.reviewedAt > c.reviewedAt) latest.set(k, r); }
  const out = new Set<string>(); for (const r of latest.values()) if (POSITIVE.has(r.classification)) { out.add(r.leftOfferId); out.add(r.rightOfferId); }
  return out;
}
export function planRetirements(i: Inputs): Plan[] {
  const now = i.now ?? Date.now(); const fresh = (o: Observation) => Date.parse(o.observedAt) >= now - EVIDENCE_MAX_AGE_DAYS * 864e5;
  const active = i.offers.filter(o => o.urlStatus !== 'retired' && o.sku);
  const bySku = new Map<string, Offer[]>(); for (const o of active) { const k = `${o.store}|${o.sku}`; (bySku.get(k) ?? bySku.set(k, []).get(k)!).push(o); }
  const byId = new Map(i.offers.map(o => [o.id, o]));
  const holders = (store: string, sku: string | null) => (sku ? bySku.get(`${store}|${sku}`) ?? [] : []);
  const latest = [...latestObservations(i.observations).values()].filter(o => o.outcome === 'identity_consistent' && o.resolvedSku);
  const positive = positiveOffers(i.reviews);
  const plans: Plan[] = [];
  for (const [key, copies] of bySku) {
    if (copies.length < 2) continue;
    const [store, sku] = key.split('|') as [Offer['store'], string];
    const reasons: string[] = [];
    let keeper: Offer | null = null; let evidence: Observation | null = null;
    if (store !== 'tesco') {
      // Claims: current resolutions of this SKU whose Tesco origin sits on a copy's record.
      const claims = latest.filter(o => o.store === store && o.resolvedSku === sku).map(o => ({ o, origin: o.originOfferId ? byId.get(o.originOfferId) : undefined }))
        .filter(c => c.origin && copies.some(x => x.productId === c.origin!.productId));
      const claimed = new Set(claims.map(c => c.origin!.productId));
      if (claimed.size === 0) reasons.push('no_barcode_claim');
      else if (claimed.size > 1) reasons.push('multiple_records_claim_sku');
      else {
        keeper = copies.find(x => x.productId === [...claimed][0]) ?? null;
        const ok = claims.filter(c => fresh(c.o) && c.origin!.urlStatus === 'resolved' && ['strong', 'review'].includes(String(c.o.tier)));
        if (!ok.length) reasons.push('claim_evidence_stale_or_origin_inactive');
        else if (ok.every(c => holders('tesco', c.origin!.sku).length !== 1)) reasons.push('origin_tesco_sku_shared');
        else evidence = ok.filter(c => holders('tesco', c.origin!.sku).length === 1).sort((a, b) => (a.o.tier === 'strong' ? -1 : 1) - (b.o.tier === 'strong' ? -1 : 1))[0].o;
      }
    } else {
      // Claims: current resolutions of this Tesco SKU's GTIN that land on a copy's record.
      const claims = latest.filter(o => o.originSku === sku).map(o => ({ o, hit: holders(o.store, o.resolvedSku) }))
        .map(c => ({ ...c, rec: c.hit.length === 1 ? c.hit[0].productId : null, ambiguous: c.hit.length > 1 }))
        .filter(c => c.ambiguous || (c.rec && copies.some(x => x.productId === c.rec)));
      const claimed = new Set(claims.filter(c => c.rec).map(c => c.rec!));
      if (claims.some(c => c.ambiguous)) reasons.push('resolved_offer_shared');
      if (claimed.size === 0 && !reasons.length) reasons.push('no_barcode_claim');
      else if (claimed.size > 1) reasons.push('multiple_records_claim_sku');
      else if (claimed.size === 1 && !reasons.length) {
        keeper = copies.find(x => x.productId === [...claimed][0]) ?? null;
        const ok = claims.filter(c => c.rec === keeper!.productId && c.o.tier === 'strong' && fresh(c.o));
        if (!ok.length) reasons.push('claim_evidence_stale_or_not_strong'); else evidence = ok[0].o;
      }
    }
    if (keeper && keeper.urlStatus !== 'resolved') reasons.push('keeper_not_active');
    const dups = keeper ? copies.filter(x => x.id !== keeper!.id) : [];
    for (const d of dups) {
      if (positive.has(d.id)) reasons.push(`positive_pair_on_duplicate:${d.id}`);
      if (store === 'tesco' && i.liveFirstPriceApprovals.has(d.id)) reasons.push(`first_price_approval_on_duplicate:${d.id}`);
    }
    if (reasons.length || !keeper || !evidence) { plans.push({ store, sku, keeper: keeper?.id ?? null, retire: [], outcome: 'refused', reasons: [...new Set(reasons)] }); continue; }
    // Policy v1 accepts STRONG-tier evidence only; review-tier claims are reported, never planned for retirement.
    if (evidence.tier !== 'strong') { plans.push({ store, sku, keeper: keeper.id, retire: [], outcome: 'refused', reasons: ['review_tier_not_accepted'] }); continue; }
    plans.push({ store, sku, keeper: keeper.id, retire: dups.map(d => ({ offer: d.id, observation: evidence!.id, tier: 'strong' })), outcome: 'retire', reasons: [] });
  }
  return plans;
}
