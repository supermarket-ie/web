import { describe, expect, it } from 'vitest';
import { basketTotals, decide, effectiveStatus, fingerprint, lineKey, listAsText, parseStored, replaceLine, retailerTotals, serialise, upsert, type BasketItem } from '../basket-model';
import { fixtureA, fixtureB, fixtureC, fixtureD } from '../example-basket';
import { viewToItems, requestToItems } from '../seed';
import { buildProductCatalogue } from '@/lib/product-catalogue';

const now = Date.parse('2026-12-29T12:00:00Z');
const fresh = new Date(now - 3600_000).toISOString();
const item = (p: Partial<BasketItem> = {}): BasketItem => ({ productId: 'p1', slug: 'p1', name: 'Milk', pack: '2 L', category: 'dairy', retailer: 'supervalu', retailerName: 'SuperValu',
  storeProductId: 'sp1', priceCents: 225, observedAt: fresh, quantity: 2, ...p });
const T = (items: BasketItem[]) => retailerTotals(items, 'supervalu', now);

describe('basket model: totals in integer cents', () => {
  it('fixtures A-D seed the basket with exactly the reconciled figures', () => {
    // A is the 18 Dec data through the merged #476 builder: it has no shared-SKU conflict, so it matches C.
    expect({ ...T(viewToItems(fixtureA(now))), oldestCheck: null }).toEqual({ ...T(viewToItems(fixtureC(now))), oldestCheck: null });
    expect(T(viewToItems(fixtureB(now)))).toMatchObject({ confirmed: 9, approvals: 2, unconfirmed: 1, subtotalCents: 2905, conditionalTotalCents: null });
    expect(T(viewToItems(fixtureC(now)))).toMatchObject({ confirmed: 10, approvals: 2, subtotalCents: 3280, conditionalTotalCents: 3635 });
    expect(T(viewToItems(fixtureD(now)))).toMatchObject({ confirmed: 12, subtotalCents: 3635, complete: true });
  });
  it('accepting both alternatives in C gives D; skipping one removes it from the requested count', () => {
    let items = viewToItems(fixtureC(now));
    const pending = items.filter(i => i.status === 'needs_approval').map(lineKey);
    items = decide(items, pending[0], 'accept');
    expect(T(items)).toMatchObject({ confirmed: 11, subtotalCents: 3460, conditionalTotalCents: 3635 });
    items = decide(items, pending[1], 'accept');
    expect(T(items)).toMatchObject({ confirmed: 12, subtotalCents: 3635, complete: true });
    const skipped = decide(viewToItems(fixtureC(now)), pending[1], 'skip');
    expect(T(skipped)).toMatchObject({ requested: 11, confirmed: 10, approvals: 1, subtotalCents: 3280, conditionalTotalCents: 3460 });
    expect(T(decide(skipped, pending[1], 'unskip'))).toMatchObject({ requested: 12, approvals: 2 });
  });
  it('acceptance applies to the actual product and pack: a changed pack must be checked again', () => {
    const accepted = decide([item({ status: 'needs_approval' })], 'supervalu:p1', 'accept');
    expect(effectiveStatus(accepted[0], now)).toBe('accepted');
    expect(effectiveStatus({ ...accepted[0], pack: '1 L' }, now)).toBe('revalidate');
    expect(effectiveStatus({ ...accepted[0], packs: 2 }, now)).toBe('revalidate');
    expect(T([{ ...accepted[0], pack: '1 L' }]).subtotalCents).toBeNull();
    // decide never accepts a line that was not offered for approval
    expect(decide([item({ status: 'unresolved' })], 'supervalu:p1', 'accept')[0].status).toBe('unresolved');
  });
  it('multiple quantities and whole packs: 2 x 1 L for a 2 L request, quantity 2', () => {
    const carton = item({ name: 'Milk 1 L', pack: '1 L', priceCents: 130, packs: 2, quantity: 2, status: 'needs_approval' });
    const t = T(decide([carton], lineKey(carton), 'accept'));
    expect(t.subtotalCents).toBe(520);
  });
  it('a missing or expired price is never counted and never zero', () => {
    expect(T([item({ priceCents: null }), item({ productId: 'p2' })])).toMatchObject({ confirmed: 1, unconfirmed: 1, subtotalCents: 450 });
    expect(effectiveStatus(item({ observedAt: '2026-12-20T00:00:00Z' }), now)).toBe('expired');
    expect(T([item({ priceCents: null })]).subtotalCents).toBeNull();
  });
  it('never mixes supermarkets into one total', () => {
    const t = basketTotals([item(), item({ productId: 'p2' }), item({ productId: 'p3', retailer: 'tesco', retailerName: 'Tesco', priceCents: 100 })], now);
    expect(t.mixed).toBe(true);
    expect(t.subtotalCents).toBe(900);                       // SuperValu only
    expect(t.byRetailer.map(r => [r.retailer, r.subtotalCents])).toEqual([['supervalu', 900], ['tesco', 200]]);
  });
  it('quantity changes keep decisions; replacing a line confirms the chosen offer and keeps the quantity', () => {
    const accepted = decide([item({ status: 'needs_approval', quantity: 1 })], 'supervalu:p1', 'accept');
    expect(upsert(accepted, { ...accepted[0], quantity: 3 })[0]).toMatchObject({ status: 'accepted', quantity: 3 });
    expect(upsert(accepted, { ...accepted[0], quantity: 0 })).toEqual([]);
    const r = replaceLine([item({ status: 'unresolved', quantity: 3 })], 'supervalu:p1', item({ productId: 'p9', name: 'Other milk', quantity: 1 }));
    expect(r).toHaveLength(1); expect(r[0]).toMatchObject({ productId: 'p9', status: 'confirmed', quantity: 3, requested: 'Milk' });
  });
  it('persistence: versioned, survives reload, drops corrupt lines and says so', () => {
    const items = viewToItems(fixtureB(now));
    expect(parseStored(serialise(items))).toEqual({ items, recovered: false });
    expect(parseStored('{nonsense')).toEqual({ items: [], recovered: true });
    const bad = JSON.stringify({ v: 2, items: [item(), { ...item({ productId: 'x' }), quantity: 99 }, { foo: 1 }] });
    expect(parseStored(bad)).toMatchObject({ recovered: true, items: [expect.objectContaining({ productId: 'p1' })] });
    expect(parseStored(JSON.stringify([item()])).items).toHaveLength(1);    // version 1 (plain array) still reads
  });
  it('copy text states confirmed vs not confirmed and per-supermarket totals', () => {
    const text = listAsText(viewToItems(fixtureB(now)), now);
    expect(text).toContain('€29.05 confirmed subtotal (9 of 12 products)');
    expect(text).toContain('(not confirmed)');
    expect(text).toContain('Prices may vary by store.');
  });
  it('fingerprint covers offer, name, pack and pack count', () => {
    expect(fingerprint(item())).not.toBe(fingerprint(item({ pack: '1 L' })));
  });
});

describe('typed request seeding', () => {
  const products = buildProductCatalogue([
    { id: 'a', canonical_name: 'Basmati Rice 1kg', category: 'pasta-and-rice', description: null, image_url: null, brand: null, created_at: '2026-01-01' },
    { id: 'b', canonical_name: 'Fresh Whole Milk 2L', category: 'dairy', description: null, image_url: null, brand: null, created_at: '2026-01-02' },
  ], [
    { store_product_id: 's1', canonical_product_id: 'a', canonical_name: 'Basmati Rice 1kg', category: 'pasta-and-rice', store: 'supervalu', price: 1.59, was_price: null, on_promotion: false, store_product_name: 'SuperValu Basmati Rice (1 kg)', store_sku: '1', store_url: null, observed_at: fresh, source: 't', relationship_type: 'exact', freshness_state: 'fresh' },
    { store_product_id: 's2', canonical_product_id: 'b', canonical_name: 'Fresh Whole Milk 2L', category: 'dairy', store: 'supervalu', price: 2.25, was_price: null, on_promotion: false, store_product_name: 'SuperValu Fresh Irish Whole Milk (2 L)', store_sku: '2', store_url: null, observed_at: fresh, source: 't', relationship_type: 'exact', freshness_state: 'fresh' },
  ], now);
  it('suggestions need approval unless exact; nothing found is unresolved with no price', () => {
    const items = requestToItems('2 x milk, Basmati Rice 1kg, unicorn food', products, 'supervalu');
    expect(items.map(i => [i.status, i.quantity, i.priceCents])).toEqual([['needs_approval', 2, 225], ['confirmed', 1, 159], ['unresolved', 1, null]]);
    expect(T(items)).toMatchObject({ confirmed: 1, approvals: 1, unconfirmed: 1, subtotalCents: 159, conditionalTotalCents: null });
  });
});
