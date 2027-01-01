import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
const calls: string[] = [];
let result: { data: unknown; error: { message: string } | null } = { data: [], error: null };
const builder: Record<string, unknown> = {};
for (const name of ['select', 'in', 'order', 'range', 'abortSignal']) {
  builder[name] = (...args: unknown[]) => { calls.push(`${name}:${args.map(String).join(',')}`); return builder; };
}
builder.then = (resolve: (value: unknown) => unknown) => Promise.resolve(result).then(resolve);
vi.mock('@/lib/supabase', () => ({ supabaseAdmin: { from: (table: string) => { calls.push(`from:${table}`); return builder; } } }));

import { getSkuSharing } from '../retailer-sku-sharing';
import { skuKey } from '../purchase-eligibility';

beforeEach(() => { calls.length = 0; result = { data: [], error: null }; });

describe('retailer SKU sharing read', () => {
  it('groups every record holding each requested (store, sku), and marks unshared SKUs as checked', async () => {
    result = { data: [
      { id: 'a', product_id: 'p1', store: 'supervalu', store_sku: '100', products: { canonical_name: 'Kilmeaden Fully Mature White Cheddar 200g' } },
      { id: 'b', product_id: 'p2', store: 'supervalu', store_sku: '100', products: { canonical_name: 'Kilmeaden Mature White Block Cheddar Cheese 200g' } },
      { id: 'c', product_id: 'p3', store: 'dunnes', store_sku: '100', products: { canonical_name: 'Other' } },   // same text, other retailer
      { id: 'd', product_id: null, store: 'supervalu', store_sku: '100', products: null },                   // no record: ignored
    ], error: null };
    const index = await getSkuSharing([{ store: 'supervalu', sku: '100' }, { store: 'supervalu', sku: '200' }]);
    expect(index.get(skuKey('supervalu', '100'))!.map(s => s.storeProductId)).toEqual(['a', 'b']);
    expect(index.get(skuKey('supervalu', '200'))).toEqual([]);          // checked, not shared
    expect(index.has(skuKey('dunnes', '100'))).toBe(false);              // never asked: stays unchecked
    expect(calls).toContain('from:store_products');
  });

  it('fails closed on an error or a truncated read', async () => {
    result = { data: null, error: { message: 'boom' } };
    await expect(getSkuSharing([{ store: 'supervalu', sku: '1' }])).rejects.toThrow('sharing query failed');
    result = { data: Array.from({ length: 1000 }, (_, i) => ({ id: `${i}`, product_id: 'p', store: 'supervalu', store_sku: '1', products: null })), error: null };
    await expect(getSkuSharing([{ store: 'supervalu', sku: '1' }])).rejects.toThrow('truncated');
  });

  it('keeps an unnamed record so it can never read as agreeing', async () => {
    result = { data: [{ id: 'a', product_id: 'p1', store: 'supervalu', store_sku: '1', products: null }], error: null };
    expect((await getSkuSharing([{ store: 'supervalu', sku: '1' }])).get(skuKey('supervalu', '1'))).toEqual([{ storeProductId: 'a', productId: 'p1', canonicalName: '' }]);
  });
});
