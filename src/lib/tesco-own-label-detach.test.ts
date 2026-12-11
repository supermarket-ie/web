import { describe, expect, it } from 'vitest';
import { planOwnLabelDetach } from './tesco-own-label-detach';

const raw = { name: 'Tesco Smoked Paprika 48G', brand_name: 'TESCO', gtin: '05000436612345', department: 'Cooking Ingredients', aisle: 'Herbs & Spices' };
const cls = { category: 'tesco_association' as const, proposedCanonical: 'schwartz Smoked Paprika 40g' };

describe('planOwnLabelDetach', () => {
  it('plans a detach for an own-label Tesco offer on a record whose peers state one branded product', () => {
    const p = planOwnLabelDetach({ classification: cls, raw });
    expect(p.reasons).toEqual([]);
    expect(p.detach).toBe(true);
  });
  it('never for a branded Tesco offer, a non-association case, own-label peers, or missing GTIN/identity', () => {
    expect(planOwnLabelDetach({ classification: cls, raw: { ...raw, name: 'Schwartz Smoked Paprika 40g', brand_name: 'Schwartz' } }).reasons).toContain('not_tesco_own_label');
    expect(planOwnLabelDetach({ classification: { ...cls, category: 'non_equivalent' as never }, raw }).detach).toBe(false);
    expect(planOwnLabelDetach({ classification: { ...cls, proposedCanonical: 'dunnes stores Smoked Paprika 45g' }, raw }).reasons).toContain('peers_are_own_label');
    expect(planOwnLabelDetach({ classification: { ...cls, proposedCanonical: null }, raw }).reasons).toContain('peers_product_not_stated');
    expect(planOwnLabelDetach({ classification: cls, raw: { ...raw, gtin: null } }).reasons).toContain('no_gtin');
    expect(planOwnLabelDetach({ classification: cls, raw: null }).detach).toBe(false);
  });
});
