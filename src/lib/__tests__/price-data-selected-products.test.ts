import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
const calls: string[] = [];
let result: { data: unknown; error: { message: string } | null } = { data: [], error: null };
const builder: Record<string, unknown> = {};
for (const name of ['select', 'in', 'order', 'range', 'abortSignal']) {
  builder[name] = (...args: unknown[]) => { calls.push(`${name}:${args.map(String).join(',')}`); return builder; };
}
builder.then = (resolve: (value: unknown) => unknown) => Promise.resolve(result).then(resolve);
vi.mock('@/lib/supabase', () => ({ supabaseAdmin: { from: () => builder } }));

import { dropAmbiguousOffers, getLatestPricesForProducts, type ProductPrice } from '../price-data';

const offer = (patch: Partial<ProductPrice> = {}): ProductPrice => ({
  store_product_id: 'sp-1', canonical_product_id: 'milk', canonical_name: 'Fresh Whole Milk 2L', category: 'Dairy', store: 'supervalu',
  price: 2.25, was_price: null, on_promotion: false, store_product_name: 'SuperValu Fresh Irish Whole Milk (2 L)', store_sku: '1',
  store_url: null, observed_at: '2026-12-26T08:00:00Z', source: 'direct', relationship_type: 'exact', freshness_state: 'fresh', ...patch,
});

beforeEach(() => { calls.length = 0; result = { data: [], error: null }; vi.spyOn(console, 'warn').mockImplementation(() => {}); });

describe('selected-products price read', () => {
  it('keeps the single offer per product and retailer, and one per retailer for the same product', () => {
    const rows = [offer(), offer({ store: 'tesco', store_product_id: 'sp-2' }), offer({ canonical_product_id: 'rice', store_product_id: 'sp-3' })];
    expect(dropAmbiguousOffers(rows)).toEqual(rows);
  });

  it('never picks arbitrarily between two offers for one product and retailer (different pack, variant or SKU)', () => {
    const rows = [
      offer({ store_product_id: 'sp-a', store_product_name: 'SuperValu Fresh Irish Whole Milk (2 L)', store_sku: '1' }),
      offer({ store_product_id: 'sp-b', store_product_name: 'SuperValu Fresh Irish Whole Milk (1 L)', store_sku: '2', price: 1.3 }),
      offer({ store: 'tesco', store_product_id: 'sp-t' }),
    ];
    const kept = dropAmbiguousOffers(rows);
    expect(kept.map(r => r.store_product_id)).toEqual(['sp-t']);          // both SuperValu rows dropped, Tesco untouched
    // The result must not depend on the order the database returned them.
    expect(dropAmbiguousOffers([...rows].reverse()).map(r => r.store_product_id)).toEqual(['sp-t']);
    expect(console.warn).toHaveBeenCalled();
  });

  it('reads through latest_prices in a fully deterministic order and returns only unambiguous rows', async () => {
    result = { data: [offer({ store_product_id: 'sp-a' }), offer({ store_product_id: 'sp-b', store_sku: '2' }), offer({ canonical_product_id: 'rice', store_product_id: 'sp-r' })], error: null };
    const rows = await getLatestPricesForProducts(['milk', 'rice', 'milk']);
    expect(rows.map(r => r.store_product_id)).toEqual(['sp-r']);
    expect(calls).toContain('in:canonical_product_id,milk,rice');
    expect(calls.filter(c => c.startsWith('order:'))).toEqual(['order:canonical_product_id', 'order:store', 'order:store_product_id']);
  });

  it('fails closed on a database error or a possibly truncated read', async () => {
    result = { data: null, error: { message: 'boom' } };
    await expect(getLatestPricesForProducts(['milk'])).rejects.toThrow('latest_prices query failed');
    result = { data: Array.from({ length: 1000 }, (_, i) => offer({ canonical_product_id: `p${i}`, store_product_id: `s${i}` })), error: null };
    await expect(getLatestPricesForProducts(['milk'])).rejects.toThrow('truncated');
  });
});
