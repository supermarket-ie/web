import { describe, expect, it } from 'vitest';
import { repeatList, type PriceIndex } from '../repeat';
import { retailerTotals, type BasketItem } from '../basket-model';

const now = Date.parse('2026-12-29T12:00:00Z');
const fresh = new Date(now - 3600_000).toISOString();
const old = (p: Partial<BasketItem>): BasketItem => ({ productId: 'p', slug: 'p', name: 'Milk 2L', pack: '2 L', category: 'dairy', retailer: 'supervalu', retailerName: 'SuperValu',
  storeProductId: 's1', priceCents: 219, observedAt: '2026-12-20T10:00:00Z', quantity: 2, status: 'confirmed', ...p });
const index: PriceIndex = {
  p: { supervalu: { name: 'Milk 2L', pack: '2 L', priceCents: 225, observedAt: fresh, storeProductId: 's1' } },
  q: { supervalu: { name: 'Rice 500g', pack: '500 g', priceCents: 99, observedAt: fresh, storeProductId: 's9' } },
  r: { supervalu: { name: 'Onions', pack: '1 kg', priceCents: 180, observedAt: fresh, storeProductId: 's3' } },
};

describe('repeat a previous list', () => {
  it('reprices every line with today’s offer before showing it, and reports price changes', () => {
    const { items, changes } = repeatList([old({})], index, now);
    expect(items[0]).toMatchObject({ priceCents: 225, observedAt: fresh, status: 'confirmed' });
    expect(changes).toEqual([{ kind: 'price', key: 'supervalu:p', name: 'Milk 2L', fromCents: 219, toCents: 225 }]);
  });
  it('a pack change, a previously accepted alternative and a missing product all go back to the customer', () => {
    const { items, changes } = repeatList([
      old({ productId: 'q', name: 'Rice 1kg', pack: '1 kg', storeProductId: 's2', priceCents: 159 }),
      old({ productId: 'r', name: 'Onions', pack: '1 kg', storeProductId: 's3', priceCents: 180, status: 'accepted', acceptedFingerprint: 'x' }),
      old({ productId: 'gone', name: 'Gone' }),
    ], index, now);
    expect(items.map(i => [i.status, i.priceCents])).toEqual([['needs_approval', 99], ['needs_approval', 180], ['confirmed', null]]);
    expect(changes.map(c => c.kind)).toEqual(['price', 'pack', 'revalidate', 'missing']);
    expect(items.every(i => !i.acceptedFingerprint)).toBe(true);
    const t = retailerTotals(items, 'supervalu', now);
    expect(t).toMatchObject({ confirmed: 0, approvals: 2, unconfirmed: 1, subtotalCents: null, conditionalTotalCents: null });
  });
  it('an old price is never carried over as current, and skipped lines are dropped', () => {
    const expired: PriceIndex = { p: { supervalu: { ...index.p!.supervalu!, observedAt: '2026-12-10T00:00:00Z' } } };
    const { items, changes } = repeatList([old({}), old({ productId: 'q', status: 'skipped' })], expired, now);
    expect(items).toHaveLength(1);
    expect(changes).toEqual([{ kind: 'expired', key: 'supervalu:p', name: 'Milk 2L' }]);
    expect(retailerTotals(items, 'supervalu', now).subtotalCents).toBeNull();
  });
});
