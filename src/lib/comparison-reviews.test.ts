import { beforeEach, describe, expect, it, vi } from 'vitest';

// Fake query builder: records the reviewed_at lower bound and returns the queued result.
const calls = vi.hoisted(() => ({ since: [] as string[], result: { data: [] as unknown[] | null, error: null as unknown },
  // Default: the durable-approval migration is not applied yet (PostgREST: function not found).
  rpc: { data: null as unknown[] | null, error: { code: 'PGRST202', message: 'Could not find the function public.current_pair_review_status' } as unknown },
  cap: 1000 /* server max-rows */, rpcCalls: 0,
  // Single-read wrapper (20261125090000); default: not applied yet, so the paged read is used.
  json: { data: null as unknown, error: { code: 'PGRST202', message: 'Could not find the function public.current_pair_review_status_json' } as unknown }, jsonCalls: 0 }));
// Digest RPC (20261203090000); default: not applied yet, so every check downloads the rows as before.
const digest = vi.hoisted(() => ({ result: { data: null as unknown, error: { code: 'PGRST202', message: 'Could not find the function public.current_pair_review_status_digest' } as unknown },
  calls: 0, ledgerQueries: [] as string[] }));
vi.mock('@/lib/supabase', () => {
  // Each from() is a fresh query: eq / or(in) filters are applied to the queued ledger rows like PostgREST would.
  const from = () => {
    const filters: ((r: Record<string, unknown>) => boolean)[] = [];
    let desc = 'all';
    const builder = {
      select: () => builder,
      eq: (col: string, value: unknown) => { filters.push(r => r[col] === value); desc = `${col}=${value}`; return builder; },
      or: (expr: string) => {
        const m = [...expr.matchAll(/(\w+)\.in\.\(([^)]*)\)/g)].map(x => ({ col: x[1], vals: new Set(x[2].split(',')) }));
        filters.push(r => m.some(({ col, vals }) => vals.has(String(r[col])))); desc = 'or'; return builder;
      },
      gte: (_col: string, value: string) => { calls.since.push(value); return builder; },
      order: () => builder,
      range: async (lo: number, to: number) => {
        if (lo === 0) digest.ledgerQueries.push(desc);
        if (calls.result.error) return calls.result;
        const rows = (calls.result.data ?? []) as Record<string, unknown>[];
        return { data: rows.filter(r => filters.every(f => f(r))).slice(lo, Math.min(to + 1, lo + calls.cap)), error: null };
      },
    };
    return builder;
  };
  return { supabaseAdmin: { from, rpc: (fn: string) => fn === 'current_pair_review_status_digest'
    ? (digest.calls++, Promise.resolve(digest.result))
    : fn === 'current_pair_review_status_json'
    ? (calls.jsonCalls++, Promise.resolve(calls.json)) : ({ range: async (from: number, to: number) => { calls.rpcCalls++; return calls.rpc.error ? calls.rpc
    : { data: (calls.rpc.data ?? []).slice(from, Math.min(to + 1, from + calls.cap)), error: null }; } }) } };
});
import { getCurrentPairReviews, resetPairReviewCache } from './comparison-reviews';

const now = Date.parse('2026-11-17T12:00:00Z');
const at = '2026-11-17T10:00:00Z';
const row = { left_offer_id: 'a', right_offer_id: 'b', classification: 'exact_product', left_source_hash: 'a'.repeat(64),
  right_source_hash: 'b'.repeat(64), left_captured_at: at, right_captured_at: at, reviewed_at: at, rationale: 'r', reviewer: 'owner' };

describe('getCurrentPairReviews', () => {
  beforeEach(() => { resetPairReviewCache(); calls.since.length = 0; calls.result = { data: [row], error: null };
    calls.rpc = { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.current_pair_review_status' } }; calls.cap = 1000; calls.rpcCalls = 0;
    calls.json = { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.current_pair_review_status_json' } }; calls.jsonCalls = 0;
    digest.result = { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.current_pair_review_status_digest' } };
    digest.calls = 0; digest.ledgerQueries.length = 0;
    vi.spyOn(console, 'info').mockImplementation(() => {}); });
  const active = { left_offer_id: 'a', right_offer_id: 'b', classification: 'exact_product', left_source_hash: 'a'.repeat(64), right_source_hash: 'b'.repeat(64),
    left_evidence_at: at, right_evidence_at: at, reviewed_at: at, rationale: 'r', reviewer: 'owner', status: 'active' };
  it('EGRESS: an unchanged digest skips the status download; the check still runs every 60 s', async () => {
    calls.json = { data: [active], error: null };
    digest.result = { data: 'd1', error: null };
    expect(await getCurrentPairReviews(now)).toHaveLength(1);
    expect(calls.jsonCalls).toBe(1);
    expect(await getCurrentPairReviews(now + 61_000)).toHaveLength(1);
    expect(digest.calls).toBe(2);
    expect(calls.jsonCalls).toBe(1);           // unchanged: no second 1.6 MB download
  });
  it('EGRESS: a REVOCATION changes the digest and is applied at the next 60 s check (window unchanged)', async () => {
    calls.json = { data: [active], error: null };
    digest.result = { data: 'd1', error: null };
    expect(await getCurrentPairReviews(now)).toHaveLength(1);
    calls.json = { data: [], error: null };    // the pair was suspended / revoked
    digest.result = { data: 'd2', error: null };
    expect(await getCurrentPairReviews(now + 30_000)).toHaveLength(1);  // still inside the existing 60 s cache
    expect(await getCurrentPairReviews(now + 61_000)).toHaveLength(0);  // revoked at the next check
    expect(calls.jsonCalls).toBe(2);
  });
  it('EGRESS: a digest read error fails closed (no stale approvals are served)', async () => {
    calls.json = { data: [active], error: null };
    digest.result = { data: 'd1', error: null };
    expect(await getCurrentPairReviews(now)).toHaveLength(1);
    digest.result = { data: null, error: { code: '57014', message: 'statement timeout' } };
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await getCurrentPairReviews(now + 61_000)).toEqual([]);
    warn.mockRestore();
  });
  it('EGRESS: without the digest migration every check downloads, exactly as before', async () => {
    calls.json = { data: [active], error: null };
    await getCurrentPairReviews(now);
    await getCurrentPairReviews(now + 61_000);
    expect(calls.jsonCalls).toBe(2);
  });
  it('EGRESS: beside durable approvals only NEGATIVE ledger rows are read; positives are never downloaded', async () => {
    calls.json = { data: [active], error: null };
    calls.result = { data: Array.from({ length: 50 }, (_, i) => ({ ...row, id: `p${i}`, left_offer_id: `x${i}` })), error: null };
    expect((await getCurrentPairReviews(now)).filter(r => !r.monitored)).toEqual([]);
    expect(digest.ledgerQueries).toEqual(['classification=not_comparable']);  // no pair-row follow-up when there are no negatives
  });
  it('EGRESS: a negative is still superseded by a newer review of the same pair in the REVERSE orientation', async () => {
    calls.json = { data: [], error: null };
    const later = '2026-11-17T11:00:00Z';
    calls.result = { data: [
      { ...row, id: 'n1', classification: 'not_comparable' },
      { ...row, id: 'p1', left_offer_id: 'b', right_offer_id: 'a', reviewed_at: later, left_captured_at: later, right_captured_at: later },
      { ...row, id: 'n2', left_offer_id: 'c', right_offer_id: 'd', classification: 'not_comparable' },
    ], error: null };
    const reviews = await getCurrentPairReviews(now);
    expect(reviews.map(r => `${r.left_offer_id}${r.right_offer_id}:${r.classification}`)).toEqual(['cd:not_comparable']);
  });
  it('single read: with the jsonb wrapper applied, every row comes from ONE execution (no paged calls)', async () => {
    const base = { left_offer_id: 'a', right_offer_id: 'b', classification: 'exact_product', left_source_hash: 'a'.repeat(64), right_source_hash: 'b'.repeat(64),
      left_evidence_at: at, right_evidence_at: at, reviewed_at: at, rationale: 'r', reviewer: 'owner', status: 'active' };
    calls.json = { data: Array.from({ length: 2500 }, (_, i) => ({ ...base, left_offer_id: `a${i}` })), error: null };
    const reviews = await getCurrentPairReviews(now);
    expect(reviews.filter(r => r.monitored)).toHaveLength(2500);
    expect(calls.jsonCalls).toBe(1);
    expect(calls.rpcCalls).toBe(0);
  });
  it('single read errors other than a missing function fail closed (no silent fallback)', async () => {
    calls.json = { data: null, error: { code: '57014', message: 'statement timeout' } };
    calls.rpc = { data: [], error: null };
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await getCurrentPairReviews(now)).toEqual([]);
    expect(calls.rpcCalls).toBe(0);
    warn.mockRestore();
  });
  it('limits the read to the 14-day horizon in SQL', async () => {
    expect(await getCurrentPairReviews(now)).toHaveLength(1);
    expect([...new Set(calls.since)]).toEqual(['2026-11-03T12:00:00.000Z']);
  });
  it('serves repeat reads within 60s from cache and refetches after', async () => {
    await getCurrentPairReviews(now);
    await getCurrentPairReviews(now + 30_000);
    expect(new Set(calls.since).size).toBe(1);
    await getCurrentPairReviews(now + 61_000);
    expect(new Set(calls.since).size).toBe(2);
  });
  it('re-validates cached rows, so a review that ages out is dropped', async () => {
    // Evidence that is 30s short of the 14-day horizon is valid now, and expired 59s later (still cached).
    const edge = new Date(now - 14 * 86400000 + 30_000).toISOString();
    calls.result = { data: [{ ...row, left_captured_at: edge, right_captured_at: edge, reviewed_at: edge }], error: null };
    expect(await getCurrentPairReviews(now)).toHaveLength(1);
    expect(await getCurrentPairReviews(now + 59_000)).toHaveLength(0);
    expect(new Set(calls.since).size).toBe(1);
  });
  it('fails closed with no reviews when the ledger is unavailable', async () => {
    calls.result = { data: null, error: new Error('relation does not exist') };
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await getCurrentPairReviews(now)).toEqual([]);
    expect(await getCurrentPairReviews(now + 61_000)).toEqual([]);
    expect(warn).toHaveBeenCalledTimes(1);
    // The failure itself is cached for 60s: no new read within the window.
    const before = calls.since.length;
    await getCurrentPairReviews(now + 62_000);
    expect(calls.since.length).toBe(before);
    warn.mockRestore();
  });
  it('durable approvals: only ACTIVE pairs are used, monitored, and may be older than 14 days', async () => {
    const old = '2026-08-01T10:00:00Z';
    const base = { left_offer_id: 'a', right_offer_id: 'b', classification: 'exact_product', left_source_hash: 'a'.repeat(64), right_source_hash: 'b'.repeat(64),
      left_evidence_at: at, right_evidence_at: at, reviewed_at: old, rationale: 'r', reviewer: 'owner' };
    // The function is called with p_active_only, but a suspended row is still never trusted if returned.
    calls.rpc = { data: [{ ...base, status: 'active' }, { ...base, left_offer_id: 'c', status: 'suspended_identity_changed' }], error: null };
    const reviews = await getCurrentPairReviews(now);
    // The ledger row in this fixture is positive: only NEGATIVE ledger decisions are added beside durable approvals.
    expect(reviews).toEqual([expect.objectContaining({ left_offer_id: 'a', monitored: true, left_captured_at: at, reviewed_at: old })]);
  });
  it('durable read errors other than a missing function fail closed', async () => {
    calls.rpc = { data: null, error: { code: '57014', message: 'statement timeout in current_pair_review_status' } };
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await getCurrentPairReviews(now)).toEqual([]);
    warn.mockRestore();
  });
  it('recent negative decisions still reach the policy alongside durable approvals', async () => {
    calls.rpc = { data: [], error: null };
    calls.result = { data: [{ ...row, classification: 'not_comparable' }, row], error: null };
    const reviews = await getCurrentPairReviews(now);
    expect(reviews.map(r => r.classification)).toEqual(['not_comparable']);
  });
  const base = { left_offer_id: 'a', right_offer_id: 'b', classification: 'exact_product', left_source_hash: 'a'.repeat(64), right_source_hash: 'b'.repeat(64),
    left_evidence_at: at, right_evidence_at: at, reviewed_at: at, rationale: 'r', reviewer: 'owner', status: 'active' };
  it('runs the status function ONCE when every active approval fits one page', async () => {
    calls.rpc = { data: Array.from({ length: 350 }, (_, i) => ({ ...base, left_offer_id: `a${i}` })), error: null };
    calls.result = { data: [], error: null };
    expect(await getCurrentPairReviews(now)).toHaveLength(350);
    expect(calls.rpcCalls).toBe(1);
  });
  it('pages past full pages (PostgREST cap = page size) without dropping any approval', async () => {
    calls.rpc = { data: Array.from({ length: 2500 }, (_, i) => ({ ...base, left_offer_id: `a${i}` })), error: null };
    calls.result = { data: [], error: null };
    expect(await getCurrentPairReviews(now)).toHaveLength(2500);
    expect(calls.rpcCalls).toBe(3);
    resetPairReviewCache(); calls.rpcCalls = 0;
    calls.rpc = { data: Array.from({ length: 2000 }, (_, i) => ({ ...base, left_offer_id: `a${i}` })), error: null };
    expect(await getCurrentPairReviews(now)).toHaveLength(2000);
    expect(calls.rpcCalls).toBe(3);   // an exact multiple ends with one empty page
  });
  it('concurrent callers on a cache miss share one read', async () => {
    calls.rpc = { data: [base], error: null };
    calls.result = { data: [], error: null };
    const all = await Promise.all(Array.from({ length: 8 }, () => getCurrentPairReviews(now)));
    expect(all.every(r => r.length === 1)).toBe(true);
    expect(calls.rpcCalls).toBe(1);
  });
  it('a negative superseded by a newer (e.g. suspended) positive review does not resurface', async () => {
    calls.rpc = { data: [], error: null };
    const later = '2026-11-17T11:00:00Z';
    calls.result = { data: [{ ...row, classification: 'not_comparable' }, { ...row, reviewed_at: later, left_captured_at: later, right_captured_at: later }], error: null };
    expect(await getCurrentPairReviews(now)).toEqual([]);
  });
});

