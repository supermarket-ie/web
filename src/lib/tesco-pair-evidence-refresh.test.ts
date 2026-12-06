import { describe, expect, it } from 'vitest';
import { selectPairEvidenceTargets, type PairStatusRow } from './tesco-pair-evidence-refresh';

const now = Date.parse('2026-12-06T12:00:00Z');
const daysAgo = (d: number) => new Date(now - d * 86400_000).toISOString();
const row = (l: string, r: string, status: string, la: string | null, ra: string | null): PairStatusRow =>
  ({ left_offer_id: l, right_offer_id: r, status, left_evidence_at: la, right_evidence_at: ra });
const opts = (over: Partial<Parameters<typeof selectPairEvidenceTargets>[1]> = {}) => ({
  tescoOffers: new Set(['t1', 't2', 't3', 't4', 't5']), currentTescoPrices: new Set(['t4']), provenTesco: new Set(['t1']),
  refreshDays: 10, now, ...over });

describe('selectPairEvidenceTargets', () => {
  it('picks unpriced Tesco sides of active or evidence-suspended pairs with evidence older than the refresh age, oldest first', () => {
    const rows = [
      row('t1', 'd1', 'active', daysAgo(11), daysAgo(1)),                        // proven, due
      row('s1', 't2', 'suspended_no_recent_evidence', daysAgo(1), daysAgo(20)),  // unproven, already suspended
      row('t3', 'd3', 'active', daysAgo(3), daysAgo(1)),                         // recent evidence: not due
      row('t4', 'd4', 'active', daysAgo(12), daysAgo(1)),                        // has a current price: renewal covers it
    ];
    expect(selectPairEvidenceTargets(rows, opts())).toEqual({ proven: ['t1'], unproven: ['t2'] });
  });

  it('never targets pairs suspended for identity or SKU changes (sticky: a refresh must not be used to revive them)', () => {
    const rows = [row('t1', 'd1', 'suspended_identity_changed', daysAgo(30), daysAgo(1)), row('t2', 'd2', 'suspended_sku_changed', null, daysAgo(1))];
    expect(selectPairEvidenceTargets(rows, opts())).toEqual({ proven: [], unproven: [] });
  });

  it('ignores non-Tesco sides and lists each Tesco offer once', () => {
    const rows = [row('t5', 'd1', 'active', daysAgo(15), daysAgo(30)), row('s1', 't5', 'active', daysAgo(30), daysAgo(12))];
    expect(selectPairEvidenceTargets(rows, opts())).toEqual({ proven: [], unproven: ['t5'] });
  });
});
