// LAPSED RECOVERY selection (2 Dec 2026).
//
// A PROVEN Tesco price that passes the 7-day freshness cutoff disappears from
// latest_prices, and the database then refuses to RENEW it (renewal needs a
// current observation). It can only be collected again in EXPANSION mode.
// This module picks those offers: a resolved Tesco mapping with a SUCCESS
// receipt inside (7 + days) days and NO current Tesco observation. Long-lapsed
// legacy holds fall outside the window, so they are never blanket-retried.
//
// Order: offers whose canonical product has fresh Dunnes AND SuperValu prices
// first (recovering them restores fully verified three-store comparisons),
// then the rest; stable by id within each group.
//
// Selection only. Every recovered price still passes the collector's full
// identity path (deps.lapsedRecovery reuses an unchanged verification exactly
// as renewal does; anything else is reassessed or held).
import type { SupabaseClient } from '@supabase/supabase-js';

export type LapsedRecoveryInput = {
  tescoMappings: { id: string; product_id: string }[];
  currentTescoIds: Set<string>;
  recentSuccessIds: Set<string>;
  peerStoresByProduct: Map<string, Set<string>>;
};

export function orderLapsedRecovery(input: LapsedRecoveryInput): { ids: string[]; withBothPeers: number } {
  const lapsed = input.tescoMappings
    .filter(m => input.recentSuccessIds.has(m.id) && !input.currentTescoIds.has(m.id))
    .sort((a, b) => a.id.localeCompare(b.id));
  const both = (m: { product_id: string }) => {
    const s = input.peerStoresByProduct.get(m.product_id);
    return !!s && s.has('dunnes') && s.has('supervalu');
  };
  const first = lapsed.filter(both);
  const rest = lapsed.filter(m => !both(m));
  return { ids: [...first, ...rest].map(m => m.id), withBothPeers: first.length };
}

type Row = Record<string, unknown>;
async function paged(q: (from: number) => PromiseLike<{ data: Row[] | null; error: { message: string } | null }>): Promise<Row[]> {
  const out: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await q(from);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if (!data || data.length < 1000) return out;
  }
}

// Reads only what it needs: Tesco mappings and current Tesco/peer observations,
// then success receipts for the Tesco ids WITHOUT a current price (chunked), so
// Dunnes/SuperValu receipts are never downloaded.
export async function loadLapsedRecovery(sb: SupabaseClient, days: number, now = Date.now()): Promise<{ ids: string[]; withBothPeers: number }> {
  const tescoMappings = (await paged(f => sb.from('store_products').select('id,product_id')
    .eq('store', 'tesco').eq('url_status', 'resolved').order('id').range(f, f + 999)))
    .map(r => ({ id: String(r.id), product_id: String(r.product_id) }));
  const currentTescoIds = new Set((await paged(f => sb.from('latest_prices').select('store_product_id')
    .eq('store', 'tesco').order('store_product_id').range(f, f + 999))).map(r => String(r.store_product_id)));
  const since = new Date(now - (7 + days) * 86400_000).toISOString();
  const missing = tescoMappings.map(m => m.id).filter(id => !currentTescoIds.has(id));
  const recentSuccessIds = new Set<string>();
  for (let i = 0; i < missing.length; i += 100) {
    const chunk = missing.slice(i, i + 100);
    for (const r of await paged(f => sb.from('scrape_product_receipts').select('store_product_id')
      .eq('outcome', 'success').gte('created_at', since).in('store_product_id', chunk)
      .order('store_product_id').range(f, f + 999))) recentSuccessIds.add(String(r.store_product_id));
  }
  const peerStoresByProduct = new Map<string, Set<string>>();
  for (const r of await paged(f => sb.from('latest_prices').select('canonical_product_id,store')
    .in('store', ['dunnes', 'supervalu']).order('store_product_id').range(f, f + 999))) {
    const k = String(r.canonical_product_id);
    const s = peerStoresByProduct.get(k) ?? new Set<string>();
    s.add(String(r.store));
    peerStoresByProduct.set(k, s);
  }
  return orderLapsedRecovery({ tescoMappings, currentTescoIds, recentSuccessIds, peerStoresByProduct });
}
