import { describe, expect, it } from 'vitest';
import { planRetirements, type Observation, type Offer } from './duplicate-offer-retirement';
const now = Date.parse('2026-12-13T12:00:00Z');
const day = (d: number) => new Date(now - d * 864e5).toISOString();
const offer = (id: string, productId: string, store: Offer['store'], sku: string | null, urlStatus = 'resolved'): Offer => ({ id, productId, store, sku, urlStatus });
const obs = (id: string, o: Partial<Observation>): Observation => ({ id, gtin: '5011417566725', store: 'supervalu', tier: 'strong', outcome: 'identity_consistent',
  resolvedSku: '1457073000', observedAt: day(1), recordedAt: day(1), originOfferId: 'tK', originSku: '289879442', ...o });
const base = [offer('tK', 'K', 'tesco', '289879442'), offer('sK', 'K', 'supervalu', '1457073000'), offer('tW', 'W', 'tesco', '315859809'), offer('sW', 'W', 'supervalu', '1457073000')];
const plan = (offers: Offer[], observations: Observation[], extra: Partial<Parameters<typeof planRetirements>[0]> = {}) =>
  planRetirements({ offers, observations, reviews: [], liveFirstPriceApprovals: new Set(), now, ...extra });
describe('duplicate offer retirement planner', () => {
  it('retires the copy on the record the barcode does not resolve from', () => {
    expect(plan(base, [obs('o1', {})])).toEqual([{ store: 'supervalu', sku: '1457073000', keeper: 'sK', retire: [{ offer: 'sW', observation: 'o1', tier: 'strong' }], outcome: 'retire', reasons: [] }]);
  });
  it('review-tier evidence is not accepted by policy v1', () => {
    expect(plan(base, [obs('o1', { tier: 'review' })])[0]).toMatchObject({ outcome: 'refused', reasons: ['review_tier_not_accepted'], retire: [] });
  });
  it('refuses when no record, or both records, claim the SKU, or evidence is stale or superseded', () => {
    expect(plan(base, [])[0].reasons).toEqual(['no_barcode_claim']);
    expect(plan(base, [obs('o1', {}), obs('o2', { gtin: '5000000000001', originOfferId: 'tW', originSku: '315859809' })])[0].reasons).toEqual(['multiple_records_claim_sku']);
    expect(plan(base, [obs('o1', { observedAt: day(15), recordedAt: day(15) })])[0].reasons).toEqual(['claim_evidence_stale_or_origin_inactive']);
    expect(plan(base, [obs('o1', { observedAt: day(2) }), obs('o2', { outcome: 'not_found', tier: null, resolvedSku: null })])[0].reasons).toEqual(['no_barcode_claim']);
  });
  it('refuses when the origin Tesco SKU is shared, or a positive pair decision involves the duplicate', () => {
    expect(plan([...base, offer('tX', 'X', 'tesco', '289879442')], [obs('o1', {})]).find(p => p.store === 'supervalu')!.reasons).toEqual(['origin_tesco_sku_shared']);
    expect(plan(base, [obs('o1', {})], { reviews: [{ leftOfferId: 'sW', rightOfferId: 'tW', classification: 'exact_product', reviewedAt: day(3) }] })[0].reasons)
      .toEqual(['positive_pair_on_duplicate:sW']);
    // A later negative review supersedes the positive one.
    expect(plan(base, [obs('o1', {})], { reviews: [{ leftOfferId: 'sW', rightOfferId: 'tW', classification: 'exact_product', reviewedAt: day(3) },
      { leftOfferId: 'sW', rightOfferId: 'tW', classification: 'not_comparable', reviewedAt: day(2) }] })[0].outcome).toBe('retire');
  });
  it('Tesco: keeper is the copy whose GTIN resolves onto its own record; refuses while the resolved offer is shared', () => {
    const offers = [offer('tK', 'K', 'tesco', '289879442'), offer('sK', 'K', 'supervalu', '1457073000'), offer('tX', 'X', 'tesco', '289879442'), offer('dX', 'X', 'dunnes', '100999001')];
    expect(plan(offers, [obs('o1', {})])).toEqual([{ store: 'tesco', sku: '289879442', keeper: 'tK', retire: [{ offer: 'tX', observation: 'o1', tier: 'strong' }], outcome: 'retire', reasons: [] }]);
    expect(plan(offers, [obs('o1', {})], { liveFirstPriceApprovals: new Set(['tX']) })[0].reasons).toEqual(['first_price_approval_on_duplicate:tX']);
    expect(plan(offers, [obs('o1', {}), obs('o2', { store: 'dunnes', resolvedSku: '100999001' })])[0].reasons).toEqual(['multiple_records_claim_sku']);
    const sharedSv = [...offers, offer('sW', 'W', 'supervalu', '1457073000')];
    expect(plan(sharedSv, [obs('o1', {})]).find(p => p.store === 'tesco')!.reasons).toEqual(['resolved_offer_shared']);
  });
  it('ignores already-retired rows', () => {
    expect(plan([...base.slice(0, 3), offer('sW', 'W', 'supervalu', null, 'retired')], [obs('o1', {})])).toEqual([]);
  });
});
