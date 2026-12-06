// PAIR-EVIDENCE REFRESH selection (6 Dec 2026).
//
// A machine-approved exact pair stays ACTIVE only while BOTH sides have usable identity evidence from the last 14 days
// (current_pair_review_status). A Tesco offer that is in an approved pair but has NO current price is never collected
// by renewal (renewal needs a current observation) or lapsed recovery (7-day window), so its Tesco evidence ages out and
// the pair is suspended (`suspended_no_recent_evidence`): 71 pairs on 6 Dec 2026, all on the Tesco side.
//
// This module picks those Tesco offers BEFORE (or soon after) the 14-day cutoff so one fresh Tesco page can be captured.
// It never changes a pair: the database status function still decides from the new evidence, and an identity or SKU
// change found by the new capture still suspends the pair permanently (sticky). Offers with a current Tesco price are
// skipped (renewal captures them).
import type { SupabaseClient } from '@supabase/supabase-js';
import { readPairStatusRows } from './pair-status-read';

export type PairStatusRow = { left_offer_id: string; right_offer_id: string; status: string;
  left_evidence_at: string | null; right_evidence_at: string | null };
export type PairRefreshTargets = { proven: string[]; unproven: string[] };

/**
 * Tesco sides of pairs that are active or suspended ONLY for evidence age, whose Tesco evidence is older than
 * `refreshDays` (or missing), and which have no current Tesco price. Oldest evidence first; each offer once.
 */
export function selectPairEvidenceTargets(rows: PairStatusRow[], opts: {
  tescoOffers: Set<string>; currentTescoPrices: Set<string>; provenTesco: Set<string>; refreshDays: number; now?: number;
}): PairRefreshTargets {
  const cutoff = (opts.now ?? Date.now()) - opts.refreshDays * 86400_000;
  const age = new Map<string, number>();
  for (const r of rows) {
    if (r.status !== 'active' && r.status !== 'suspended_no_recent_evidence') continue;
    for (const [id, at] of [[r.left_offer_id, r.left_evidence_at], [r.right_offer_id, r.right_evidence_at]] as const) {
      if (!opts.tescoOffers.has(id) || opts.currentTescoPrices.has(id)) continue;
      const t = at ? Date.parse(at) : 0;
      if (t > cutoff) continue;
      age.set(id, Math.min(age.get(id) ?? Infinity, t));
    }
  }
  const ordered = [...age.entries()].sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0])).map(([id]) => id);
  return { proven: ordered.filter(id => opts.provenTesco.has(id)), unproven: ordered.filter(id => !opts.provenTesco.has(id)) };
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

export async function loadPairEvidenceTargets(sb: SupabaseClient, refreshDays: number): Promise<PairRefreshTargets & { pairs: number }> {
  const rows = await readPairStatusRows<PairStatusRow>(sb, false);
  if (rows === null) return { proven: [], unproven: [], pairs: 0 };
  const tescoOffers = new Set((await paged(f => sb.from('store_products').select('id').eq('store', 'tesco').order('id').range(f, f + 999))).map(r => String(r.id)));
  const currentTescoPrices = new Set((await paged(f => sb.from('latest_prices').select('store_product_id').eq('store', 'tesco')
    .order('store_product_id').range(f, f + 999))).map(r => String(r.store_product_id)));
  const candidates = [...new Set(rows.flatMap(r => [r.left_offer_id, r.right_offer_id]))].filter(id => tescoOffers.has(id) && !currentTescoPrices.has(id));
  const provenTesco = new Set<string>();
  for (let i = 0; i < candidates.length; i += 100) {
    const chunk = candidates.slice(i, i + 100);
    for (const r of await paged(f => sb.from('scrape_product_receipts').select('store_product_id').eq('outcome', 'success')
      .in('store_product_id', chunk).order('store_product_id').range(f, f + 999))) provenTesco.add(String(r.store_product_id));
  }
  return { ...selectPairEvidenceTargets(rows, { tescoOffers, currentTescoPrices, provenTesco, refreshDays }), pairs: rows.length };
}
