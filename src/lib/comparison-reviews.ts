import { supabaseAdmin } from '@/lib/supabase';
import { validPairReview, type PairReview } from './comparison-policy';
import { readPairStatusRows } from './pair-status-read';

const HORIZON_MS = 14 * 86400000;
/** Reviews change only through the protected postgres insert, so a short process-local cache is safe. */
const CACHE_TTL_MS = 60_000;
/** Page size of the durable status read; equals PostgREST's server row cap (max_rows). */
export const DURABLE_PAGE = 1000;
let cached: { at: number; reviews: PairReview[] } | null = null;
// Concurrent renders on a cache miss share ONE read instead of each running the status function.
let inflight: Promise<PairReview[]> | null = null;
let warned = false;

/**
 * A separate read-only, evidence-bound relationship ledger. This never changes
 * latest_prices, store_products, trusted collection receipts or mapping status.
 * Until its protected migration is installed (or when evidence is missing),
 * all multi-retailer groups remain unverified. Reads are cached for 60s and
 * limited in SQL to the 14-day evidence horizon; failure returns [] (fail closed).
 */
type DurableStatusRow = {
  left_offer_id: string; right_offer_id: string; classification: PairReview['classification'];
  left_source_hash: string; right_source_hash: string; left_evidence_at: string | null; right_evidence_at: string | null;
  reviewed_at: string; rationale: string; reviewer: string; status: string;
};

// Egress (2 Dec 2026): the active status JSON is ~1.6 MB and every web task re-read it every 60 s (~2.3 GB/day per task;
// the project hit its Supabase egress quota). current_pair_review_status_digest (migration 20261203090000) returns an MD5 of
// EXACTLY the active rows the JSON returns, computed in the database after the same side-cache refresh. The check still runs
// every 60 s, so a revocation, SKU change, identity change or evidence expiry changes the digest and is picked up as quickly
// as before; only an UNCHANGED status skips the download. The digest is read BEFORE the rows, so a change in between leaves
// the stored digest older than the rows and forces one extra download next time (never a missed change).
let durableCache: { digest: string; rows: PairReview[] } | null = null;
const isMissingFunction = (error: { code?: string } | null) => !!error && (error.code === 'PGRST202' || error.code === '42883');

/** Durable approvals: only pairs the database reports ACTIVE (unchanged SKU + identity, evidence <= 14 days). */
async function readDurable(): Promise<PairReview[] | null> {
  const dg = await supabaseAdmin.rpc('current_pair_review_status_digest', { p_active_only: true });
  if (dg.error && !isMissingFunction(dg.error)) throw dg.error; // fail closed, as for the status read itself
  const digest = !dg.error && typeof dg.data === 'string' && dg.data.length > 0 ? dg.data : null;
  if (digest && durableCache?.digest === digest) return durableCache.rows;
  // ACTIVE rows only. Paged fallback (pre-20261125090000): each page re-runs the status function and paging stops at
  // the first SHORT page (PAGE = server cap, Supabase max_rows = 1000), so no approval is silently dropped.
  // One execution via current_pair_review_status_json (20261125090000); paged fallback until it is applied.
  const rows = await readPairStatusRows<DurableStatusRow>(supabaseAdmin, true);
  if (rows === null) return null; // migration not applied yet: use the 14-day ledger read
  const reviews = mapDurable(rows);
  durableCache = digest ? { digest, rows: reviews } : null;
  console.info('[comparison] pair status downloaded', { rows: rows.length, digest: digest ?? 'unavailable' });
  return reviews;
}
function mapDurable(rows: DurableStatusRow[]): PairReview[] {
  return rows
    .filter(row => row.status === 'active' && row.left_evidence_at && row.right_evidence_at)
    .map(row => ({ left_offer_id: row.left_offer_id, right_offer_id: row.right_offer_id, classification: row.classification,
      left_source_hash: row.left_source_hash, right_source_hash: row.right_source_hash,
      left_captured_at: row.left_evidence_at!, right_captured_at: row.right_evidence_at!,
      reviewed_at: row.reviewed_at, rationale: row.rationale, reviewer: row.reviewer, monitored: true }));
}

/** A negative decision counts only when it is the LATEST review of its pair (a newer review supersedes it). */
function latestNegatives(rows: PairReview[]): PairReview[] {
  const latest = new Map<string, PairReview>();
  for (const r of rows) {
    const key = [r.left_offer_id, r.right_offer_id].sort().join(':');
    const old = latest.get(key);
    if (!old || Date.parse(r.reviewed_at) > Date.parse(old.reviewed_at)) latest.set(key, r);
  }
  return [...latest.values()].filter(r => r.classification === 'not_comparable');
}

const LEDGER_COLUMNS = 'id,left_offer_id,right_offer_id,classification,left_source_hash,right_source_hash,left_captured_at,right_captured_at,reviewed_at,rationale,reviewer';

/**
 * The same result as latestNegatives(readLedger(now)) without downloading every positive review (2 Dec 2026: 1,920 rows,
 * 1.57 MB per minute per web task, for 0 negatives). Reads the recent NEGATIVE reviews, then every recent review touching
 * an offer in those pairs, so a newer review of the same pair (either orientation) still supersedes the negative.
 * Pairs without any negative can never produce one, so skipping their rows changes nothing.
 */
async function readRecentNegatives(now: number): Promise<PairReview[]> {
  const since = new Date(now - HORIZON_MS).toISOString();
  const negatives: (PairReview & { id?: string })[] = [];
  for (let from = 0; ;) {
    const { data, error } = await supabaseAdmin.from('retailer_offer_pair_reviews').select(LEDGER_COLUMNS)
      .eq('classification', 'not_comparable').gte('reviewed_at', since)
      .order('reviewed_at', { ascending: false }).order('id').range(from, from + 499);
    if (error) throw error;
    if (!data?.length) break;
    negatives.push(...data as PairReview[]);
    from += data.length;
  }
  if (!negatives.length) return [];
  const offers = [...new Set(negatives.flatMap(r => [r.left_offer_id, r.right_offer_id]))].sort();
  const byId = new Map<string, PairReview>();
  const key = (r: PairReview & { id?: string }) => r.id ?? `${r.left_offer_id}|${r.right_offer_id}|${r.reviewed_at}|${r.classification}`;
  for (const r of negatives) byId.set(key(r), r);
  for (let i = 0; i < offers.length; i += 50) {
    const list = offers.slice(i, i + 50).join(',');
    for (let from = 0; ;) {
      const { data, error } = await supabaseAdmin.from('retailer_offer_pair_reviews').select(LEDGER_COLUMNS)
        .or(`left_offer_id.in.(${list}),right_offer_id.in.(${list})`).gte('reviewed_at', since)
        .order('reviewed_at', { ascending: false }).order('id').range(from, from + 499);
      if (error) throw error;
      if (!data?.length) break;
      for (const r of data as (PairReview & { id?: string })[]) byId.set(key(r), r);
      from += data.length;
    }
  }
  // Drop the id column again: the policy sees exactly the fields readLedger returned before.
  return latestNegatives([...byId.values()].map(r => { const copy: PairReview & { id?: string } = { ...r }; delete copy.id; return copy; }));
}

async function readLedger(now: number): Promise<PairReview[]> {
  const all: PairReview[] = [];
  const since = new Date(now - HORIZON_MS).toISOString();
  for (let from = 0; ;) {
    const { data, error } = await supabaseAdmin.from('retailer_offer_pair_reviews')
      .select('left_offer_id,right_offer_id,classification,left_source_hash,right_source_hash,left_captured_at,right_captured_at,reviewed_at,rationale,reviewer')
      .gte('reviewed_at', since)
      .order('reviewed_at', { ascending: false }).order('left_offer_id').order('right_offer_id').range(from, from + 499);
    if (error) throw error;
    if (!data?.length) break;
    all.push(...data as PairReview[]);
    from += data.length;
  }
  return all;
}

/**
 * A separate read-only, evidence-bound relationship ledger. This never changes latest_prices, store_products,
 * trusted collection receipts or mapping status. With the durable-approval migration, approvals persist while
 * the database confirms both identities unchanged; otherwise the 14-day ledger rule applies. Reads are cached
 * for 60s; failure returns [] (fail closed: everything Unverified).
 */
export async function getCurrentPairReviews(now = Date.now()): Promise<PairReview[]> {
  if (cached && now - cached.at < CACHE_TTL_MS) return cached.reviews.filter(review => validPairReview(review, now));
  if (!inflight) inflight = loadReviews(now).finally(() => { inflight = null; });
  return (await inflight).filter(review => validPairReview(review, now));
}
async function loadReviews(now: number): Promise<PairReview[]> {
  try {
    const durable = await readDurable();
    // Durable positives (monitored) PLUS recent negative decisions from the ledger exactly as before, so a
    // "different product" review still blocks and taints groups. Without the migration: the ledger alone.
    const reviews = durable ? [...durable, ...await readRecentNegatives(now)] : await readLedger(now);
    cached = { at: now, reviews };
    warned = false;
    return reviews;
  } catch (error) {
    // Price availability is separate from pairwise equivalence. Failure must
    // not invent approved edges, and must never downgrade latest_prices.
    // The failure is cached for the same 60s, so a failing read is not retried on every request.
    cached = { at: now, reviews: [] };
    if (!warned) {
      warned = true;
      console.warn('[comparison] review ledger unavailable; comparisons unverified', {
        message: error instanceof Error ? error.message : (error as { message?: string })?.message ?? 'unknown',
      });
    }
    return [];
  }
}
/** Test hook: clear the process-local cache. */
export function resetPairReviewCache() { cached = null; warned = false; inflight = null; durableCache = null; }
