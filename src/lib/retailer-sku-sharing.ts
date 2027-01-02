import { supabaseAdmin } from '@/lib/supabase';
import { withSupabaseRetry } from '@/lib/supabase-resilience';
import { skuKey, type SkuSharingIndex } from './purchase-eligibility';

export { skuKey, type SkuSharingIndex };

/**
 * Reads which catalogue records hold each retailer SKU (read-only). Counts every store_products row with that
 * (store, sku) and a record, whatever its url_status, as the existing shared-SKU guards do.
 */
type Row = { id: string; product_id: string | null; store: string; store_sku: string | null; products: { canonical_name: string } | { canonical_name: string }[] | null };

export async function getSkuSharing(offers: Array<{ store: string; sku: string }>, options: { signal?: AbortSignal } = {}): Promise<SkuSharingIndex> {
  const wanted = new Map<string, { store: string; sku: string }>();
  for (const offer of offers) if (offer.sku?.trim()) wanted.set(skuKey(offer.store, offer.sku), offer);
  const index: SkuSharingIndex = new Map([...wanted.keys()].map(key => [key, []]));
  if (!wanted.size) return index;
  const skus = [...new Set([...wanted.values()].map(o => o.sku))];
  const { data, error } = await withSupabaseRetry('store_products.sku_sharing', () => {
    const query = supabaseAdmin.from('store_products')
      .select('id, product_id, store, store_sku, products(canonical_name)')
      .in('store_sku', skus).order('store').order('store_sku').order('id').range(0, 999);
    return options.signal ? query.abortSignal(options.signal) : query;
  });
  if (error) throw new Error(`store_products sharing query failed: ${error.message ?? 'unknown database error'}`);
  const rows = (data ?? []) as unknown as Row[];
  if (rows.length >= 1000) throw new Error('store_products sharing read was truncated');
  for (const row of rows) {
    if (!row.product_id || !row.store_sku) continue;
    const key = skuKey(row.store, row.store_sku);
    const list = index.get(key);
    if (!list) continue; // same SKU text at a retailer we did not ask about
    const product = Array.isArray(row.products) ? row.products[0] : row.products;
    // A record we cannot name is kept with an empty name; purchaseEligibility always treats it as a conflict.
    list.push({ storeProductId: row.id, productId: row.product_id, canonicalName: product?.canonical_name ?? '' });
  }
  return index;
}
