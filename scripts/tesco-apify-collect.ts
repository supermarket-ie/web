// Unattended Tesco Apify collection entrypoint for ECS Fargate.
//
// Runs through the service_role PostgREST RPC transport (migration
// 20261108200000). No arbitrary SQL, no human bridge, no reentry approval.
// Env:
//   NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY  — service_role client
//   APIFY_TOKEN                                          — Apify API token
//   APIFY_MODE          = renewal | expansion | evidence | approve (default renewal)
//                         evidence: EVIDENCE-ONLY acquisition (never a price)
//                         approve:  AI-assess recent evidence and record single-use
//                                   first-price approvals (APPROVAL_APPLY=1 to write)
//   APIFY_PRIORITY_QUEUE = recovery queue JSON (default scripts/data/tesco-recovery-queue-20261113.json;
//                          '' disables). Orders work; every entry is rechecked live.
//   APIFY_BATCH_LIMIT   = batch size                     (default 25)
//   APIFY_BUDGET_USD    = campaign budget cap            (default 10)
//   APIFY_PER_REQUEST_USD = marginal cost per request    (default 0.002)
//   APIFY_MAX_BATCHES   = batches this invocation        (default 1)
//   APIFY_REQUIRE_FRESHNESS = '0' to RELAX freshness (default: enforced)
//   APIFY_FIRST_PRICE_SELF_EVIDENCE = '1' to allow Tesco self-evidence first prices (default off)
//   APIFY_TARGET_IDS    = comma-separated Tesco mapping UUIDs: ONLY these are eligible (targeted queue)
//   APIFY_LEASE_WAIT_MINUTES = wait up to N minutes (max 360) for the collector lease instead of failing (default 0)
//   APIFY_RECOVER_LAPSED_DAYS = renewal runs also recover proven prices that lapsed within N days (default 0 = off)
//   APIFY_RECOVER_MAX_BATCHES = batches for that recovery pass (default 20, max 40)
//   APIFY_PAIR_REFRESH_DAYS = renewal runs also capture fresh Tesco evidence for unpriced Tesco offers in approved pairs
//                             whose Tesco evidence is older than N days (default 0 = off; pairs suspend at 14)
//   APIFY_PAIR_REFRESH_MAX_BATCHES = batches per kind for that pass (default 4, max 20)
import { createClient } from '@supabase/supabase-js';
import { collectTescoApify, parseTargetIds, type ApifyCollectionResult } from '../src/lib/tesco-apify-collection';
import { loadLapsedRecovery } from '../src/lib/tesco-lapsed-recovery';
import { loadPairEvidenceTargets } from '../src/lib/tesco-pair-evidence-refresh';
import { readFileSync } from 'node:fs';
import { planRecoveryQueue, type RecoveryPlan } from '../src/lib/tesco-recovery-queue';
import { prepareFirstPriceApprovals } from '../src/lib/tesco-first-price-approval';
import { withApifyLeaseWait } from '../src/lib/tesco-apify-lease-wait';
import { apifyUsageHeadroom, createApifyRunClient, createApifyFetchPage, reconcileCampaignSpendUsd, confirmedTerminalChargeUsd, type ApifyProviderIdentity } from '../src/lib/tesco-apify-fetch';

function env(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (v == null) throw new Error(`${name} is required`);
  return v;
}

async function main() {
  const url = env('NEXT_PUBLIC_SUPABASE_URL');
  const key = env('SUPABASE_SERVICE_ROLE_KEY');
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  const mode = (process.env.APIFY_MODE ?? 'renewal') as 'renewal' | 'expansion' | 'evidence' | 'approve';
  if (!['renewal', 'expansion', 'evidence', 'approve'].includes(mode)) throw new Error(`Unknown APIFY_MODE ${mode}`);
  const queuePath = process.env.APIFY_PRIORITY_QUEUE ?? 'scripts/data/tesco-recovery-queue-20261113.json';
  let plan: RecoveryPlan | null = null;
  if (queuePath) {
    try { plan = planRecoveryQueue(JSON.parse(readFileSync(queuePath, 'utf8'))); }
    catch (e) { console.log(JSON.stringify({ event: 'priority_queue_unavailable', path: queuePath, message: e instanceof Error ? e.message : 'error' })); }
  }
  // APIFY_FIRST_PRICE_SELF_EVIDENCE='1' (owner-approved principle, 19 Nov 2026; default OFF): a first
  // price may rest on Tesco's own source instead of two matching fresh peers. Applies to
  // evidence, approve and expansion modes; the gate, AI and single-use approval still apply.
  const selfEvidence = process.env.APIFY_FIRST_PRICE_SELF_EVIDENCE === '1';
  const targetIds = parseTargetIds(process.env.APIFY_TARGET_IDS);
  if (targetIds) console.log(JSON.stringify({ event: 'targeted_queue', mode, count: targetIds.length }));
  if (selfEvidence) console.log(JSON.stringify({ event: 'first_price_self_evidence_enabled', mode }));
  if (mode === 'approve') {
    // No provider request and no price write: assess retained evidence only.
    const summary = await prepareFirstPriceApprovals(sb, {
      limit: Number(process.env.APPROVAL_LIMIT ?? 50), apply: process.env.APPROVAL_APPLY === '1',
      ttlHours: Number(process.env.APPROVAL_TTL_HOURS ?? 72), priorityIds: plan?.evidencePriority,
      selfEvidence: selfEvidence, targetIds,
      log: (e) => console.log(JSON.stringify(e)),
    });
    console.log(JSON.stringify({ event: 'approval_summary', apply: process.env.APPROVAL_APPLY === '1', ...summary }));
    return;
  }
  const limit = Number(process.env.APIFY_BATCH_LIMIT ?? 25);
  // Owner-approved, SEPARATELY tracked ceilings (15 Nov 2026):
  //   renewal  -> monthly campaign tesco-renewal-YYYY-MM, $20 per calendar month (UTC)
  //   growth (expansion / evidence / first price) -> tesco-apify-20261108, $10
  //   catalogue -> tesco-catalogue-20261115, $50 one-off (scripts/tesco-catalogue-acquire.ts)
  // Each is enforced durably by the reservation ledger; env overrides are explicit.
  const renewalCampaign = `tesco-renewal-${new Date().toISOString().slice(0, 7)}`;
  const budgetUsd = Number(process.env.APIFY_BUDGET_USD ?? (mode === 'renewal' ? 20 : 10));
  const perRequestUsd = Number(process.env.APIFY_PER_REQUEST_USD ?? 0.002);
  const maxBatches = Number(process.env.APIFY_MAX_BATCHES ?? 1);
  // Freshness is ENFORCED by default (fail closed); only '0' relaxes it.
  const requireFreshness = process.env.APIFY_REQUIRE_FRESHNESS !== '0';
  const leaseWaitMinutes = Math.max(0, Math.min(360, Number(process.env.APIFY_LEASE_WAIT_MINUTES ?? 0) || 0));

  // The per-run provider ceiling is the PER-REQUEST RESERVATION amount, passed
  // through on each call (fetchApify(url, maxChargeUsd)). We also set a client
  // default equal to perRequestUsd as a backstop; the effective cap is the
  // smaller of the two, so a run can never exceed what was reserved.
  const client = createApifyRunClient({ maxItems: Math.max(1, limit), maxTotalChargeUsd: perRequestUsd });
  // Campaign start marker for reconciliation (ISO). Defaults to the campaign's
  // creation date so all its runs are counted.
  const campaignSinceISO = process.env.APIFY_CAMPAIGN_SINCE ?? '2026-11-08T00:00:00Z';

  // One Apify run per URL so one request == one run (budget/ledger line up). The
  // reservation's ceiling (maxChargeUsd) is passed through to the actor run.
  const fetchApify = (u: string, maxChargeUsd: number) => new Promise<{ response: Awaited<ReturnType<ReturnType<typeof createApifyFetchPage>>>; provider: ApifyProviderIdentity | null }>((resolve, reject) => {
    let captured: ApifyProviderIdentity | null = null;
    const fetchPage = createApifyFetchPage({
      client,
      onProviderIdentity: (i) => { captured = i; },
      onProviderError: (message) => console.log(JSON.stringify({ event: 'provider_start_failed', url: u, message })),
      requireVerifiedFreshness: requireFreshness,
    });
    fetchPage(u, maxChargeUsd).then((response) => resolve({ response, provider: captured })).catch(reject);
  });

  // The $cap is ENFORCED DURABLY by the DB reservation ledger inside
  // collectTescoApify (apify_reserve_budget): every provider launch reserves
  // first, the reservation is retained while running/uncertain, and is
  // reconciled to the ACTUAL charge on settle — so the cap holds across
  // restarts. Here we additionally log an INDEPENDENT provider-side cross-check
  // of total actual spend across all run statuses, for observability.
  const campaign = process.env.APIFY_CAMPAIGN ?? (mode === 'renewal' ? renewalCampaign : 'tesco-apify-20261108');
  console.log(JSON.stringify({ event: 'budget_campaign', mode, campaign, capUsd: budgetUsd }));
  async function logProviderSpend(label: string) {
    try {
      const r = await reconcileCampaignSpendUsd({ sinceISO: campaignSinceISO });
      console.log(JSON.stringify({ event: 'provider_spend_crosscheck', label, totalUsd: r.totalUsd, runs: r.runs, byStatus: r.byStatus, cap: budgetUsd }));
    } catch (e) { console.log(JSON.stringify({ event: 'provider_spend_crosscheck_failed', message: e instanceof Error ? e.message : 'err' })); }
  }

  // Terminal reconciliation (between batches, NOT per fetch): for each
  // OUTSTANDING reservation linked to a provider run, read that run's CONFIRMED
  // terminal usage and settle the reservation to it. A run that is not yet
  // terminal, or still reports no usage, is left reserved (keeps counting).
  async function reconcileOutstandingReservations(label: string) {
    const { data: rows, error } = await sb.from('tesco_apify_budget_reservations')
      .select('id,provider_run_id').eq('campaign', campaign).eq('state', 'reserved')
      .not('provider_run_id', 'is', null);
    if (error) { console.log(JSON.stringify({ event: 'reconcile_read_failed', label, message: error.message })); return; }
    const apifyToken = env('APIFY_TOKEN');
    let settled = 0;
    for (const r of rows ?? []) {
      try {
        const res = await fetch(`https://api.apify.com/v2/actor-runs/${r.provider_run_id}`, { headers: { Authorization: `Bearer ${apifyToken}` } });
        if (!res.ok) continue;
        const run = (await res.json())?.data;
        // Billing-finality: terminal + valid finishedAt ≥10s old + a real cost.
        // Anything else stays reserved and is retried on a later pass.
        const confirmed = confirmedTerminalChargeUsd(run);
        if (confirmed == null) continue;
        const ok = await sb.rpc('apify_reconcile_reservation', { p_reservation_id: r.id, p_confirmed_usd: confirmed });
        if (!ok.error) settled += 1;
      } catch { /* leave reserved; try again next batch */ }
    }
    console.log(JSON.stringify({ event: 'reservations_reconciled', label, settled, outstanding: (rows ?? []).length }));
  }

  // Coverage snapshot (CloudWatch metric filter -> 7-day fresh-total tracking):
  // the live fresh total and how many prices fall out of the 7-day window in
  // the next 24h / 48h, so losses are visible even when a run adds prices.
  async function logCoverage(label: string) {
    const count = async (olderThanDays?: number) => {
      let q = sb.from('latest_prices').select('store_product_id', { count: 'exact', head: true }).eq('store', 'tesco');
      if (olderThanDays != null) q = q.lt('observed_at', new Date(Date.now() - olderThanDays * 86400_000).toISOString());
      const { count: n, error } = await q;
      if (error) throw new Error(error.message);
      return n ?? 0;
    };
    try {
      console.log(JSON.stringify({ event: 'coverage_snapshot', label, mode, freshTotal: await count(),
        expiring24h: await count(6), expiring48h: await count(5) }));
    } catch (e) { console.log(JSON.stringify({ event: 'coverage_snapshot_failed', label, message: e instanceof Error ? e.message : 'err' })); }
  }

  // ACCOUNT-LEVEL preflight: when Apify's monthly hard limit leaves less than one
  // full batch of headroom, stop BEFORE reserving budget, recording a page (which
  // would exclude the URL for 24h) or starting a run.
  async function providerHeadroomOk(label: string): Promise<boolean> {
    const need = Math.max(0.05, perRequestUsd * limit);
    try {
      const h = await apifyUsageHeadroom();
      const ok = h.headroomUsd >= need;
      console.log(JSON.stringify({ event: ok ? 'provider_headroom' : 'provider_usage_limit', label, ...h, needUsd: need }));
      return ok;
    } catch (e) {
      console.log(JSON.stringify({ event: 'provider_headroom_unknown', label, message: e instanceof Error ? e.message : 'err' }));
      return false;
    }
  }

  await logCoverage('start');
  if (!(await providerHeadroomOk('start'))) {
    console.log(JSON.stringify({ event: 'campaign_summary', mode, batches: 0, requested: 0, accepted: 0, held: 0, unavailable: 0, evidenceRecorded: 0, stopped: 'provider_usage_limit' }));
    process.exitCode = 3;
    return;
  }
  await logProviderSpend('start');
  await reconcileOutstandingReservations('start');

  const batches: ApifyCollectionResult[] = [];
  for (let b = 0; b < maxBatches; b += 1) {
    if (b > 0) { await logProviderSpend(`before_batch_${b}`); await reconcileOutstandingReservations(`before_batch_${b}`);
      if (!(await providerHeadroomOk(`before_batch_${b}`))) break; }
    // APIFY_LEASE_WAIT_MINUTES (default 0 = fail fast as before): a timed run waits for the single collector lease
    // instead of losing its tranche; only the begin-run refusal is retried (no request precedes it).
    const result = await withApifyLeaseWait(() => collectTescoApify(mode, limit, {
      sb, fetchApify, campaign, budgetUsd, perRequestUsd,
      // APIFY_ALLOW_FIRST_PRICE='1' admits unproven expansion mappings with both
      // fresh peers to the first-price path (needs the 20261113090000 migration
      // + its reserve-RPC param, else reserve raises mapping_not_resolved_or_unproven).
      allowFirstPrice: process.env.APIFY_ALLOW_FIRST_PRICE === '1',
      selfEvidenceFirstPrice: selfEvidence,
      selection: targetIds ? { targetIds } : plan ? {
        priorityIds: mode === 'evidence' ? plan.evidencePriority : mode === 'expansion' ? plan.expansionPriority : undefined,
        repairTargets: mode === 'evidence' ? plan.repairEvidenceTargets : undefined,
      } : undefined,
      log: (e) => console.log(JSON.stringify(e)),
    }), { waitMs: leaseWaitMinutes * 60_000, log: (e) => console.log(JSON.stringify({ ...e, batch: b })) });
    batches.push(result);
    console.log(JSON.stringify({ event: 'batch_done', batch: b, runId: result.runId,
      requested: result.requested, accepted: result.accepted, held: result.held,
      unavailable: result.unavailable, evidenceRecorded: result.evidenceRecorded, stopped: result.stopped, spentUsd: result.spentUsd }));
    if (result.stopped === 'no_eligible_products') break;
    if (result.stopped === 'budget_exhausted') break;
    // A lost lease ends only that batch: the next batch begins a new run with a fresh lease.
    if (result.stopped === 'lease_lost') continue;
    // A transport stop paused the gate; do not start another batch this run.
    if (result.stopped && !['complete'].includes(result.stopped)) break;
  }

  // LAPSED RECOVERY (APIFY_RECOVER_LAPSED_DAYS, renewal runs only; default off): PROVEN Tesco mappings whose last success
  // receipt is within (7 + N) days but which have NO current observation (the price passed the 7-day cutoff, so the
  // database no longer allows renewal). Collected in EXPANSION mode under the RENEWAL campaign budget, with the same
  // unchanged-verification reuse as renewal (deps.lapsedRecovery). Ordered: records with fresh Dunnes AND SuperValu prices
  // first (they restore three-store comparisons). Legacy long-lapsed holds are outside the window, so they are not retried.
  const recoverDays = Math.max(0, Math.min(30, Number(process.env.APIFY_RECOVER_LAPSED_DAYS ?? 0) || 0));
  if (mode === 'renewal' && recoverDays > 0) {
    const { ids: ordered, withBothPeers } = await loadLapsedRecovery(sb, recoverDays);
    console.log(JSON.stringify({ event: 'lapsed_recovery_selected', days: recoverDays, lapsed: ordered.length, withBothPeers }));
    const recoverMax = Math.max(1, Math.min(40, Number(process.env.APIFY_RECOVER_MAX_BATCHES ?? 20)));
    for (let b = 0; b < recoverMax && ordered.length; b += 1) {
      await reconcileOutstandingReservations(`recover_batch_${b}`);
      if (!(await providerHeadroomOk(`recover_batch_${b}`))) break;
      const result = await withApifyLeaseWait(() => collectTescoApify('expansion', limit, {
        sb, fetchApify, campaign, budgetUsd, perRequestUsd, allowFirstPrice: false, lapsedRecovery: true,
        selection: { targetIds: ordered }, log: (e) => console.log(JSON.stringify(e)),
      }), { waitMs: leaseWaitMinutes * 60_000, log: (e) => console.log(JSON.stringify({ ...e, batch: `recover_${b}` })) });
      batches.push(result);
      console.log(JSON.stringify({ event: 'batch_done', batch: `recover_${b}`, runId: result.runId, requested: result.requested, accepted: result.accepted,
        held: result.held, unavailable: result.unavailable, evidenceRecorded: result.evidenceRecorded, stopped: result.stopped, spentUsd: result.spentUsd }));
      if (result.stopped === 'lease_lost') continue;
      if (result.stopped) break;
    }
  }

  // PAIR-EVIDENCE REFRESH (APIFY_PAIR_REFRESH_DAYS, renewal runs only; default off): a Tesco offer in an approved exact
  // pair but WITHOUT a current price is never renewed, so its evidence ages past 14 days and the pair is suspended. One
  // fresh page each: PROVEN offers through ordinary targeted expansion (full identity path; a price is written only if it
  // passes), UNPROVEN offers through evidence-only capture (selector rules unchanged: both fresh peers, no price write).
  // The pair status function then decides from the new evidence; identity/SKU changes stay suspended (sticky).
  const refreshDays = Math.max(0, Math.min(13, Number(process.env.APIFY_PAIR_REFRESH_DAYS ?? 0) || 0));
  if (mode === 'renewal' && refreshDays > 0) {
    const t = await loadPairEvidenceTargets(sb, refreshDays);
    console.log(JSON.stringify({ event: 'pair_evidence_refresh_selected', days: refreshDays, pairs: t.pairs, proven: t.proven.length, unproven: t.unproven.length }));
    const refreshMax = Math.max(1, Math.min(20, Number(process.env.APIFY_PAIR_REFRESH_MAX_BATCHES ?? 4)));
    for (const [kind, ids, refreshMode] of [['proven', t.proven, 'expansion'], ['unproven', t.unproven, 'evidence']] as const) {
      for (let b = 0; b < refreshMax && ids.length; b += 1) {
        await reconcileOutstandingReservations(`pair_refresh_${kind}_${b}`);
        if (!(await providerHeadroomOk(`pair_refresh_${kind}_${b}`))) break;
        const result = await withApifyLeaseWait(() => collectTescoApify(refreshMode, limit, {
          sb, fetchApify, campaign, budgetUsd, perRequestUsd, allowFirstPrice: false,
          selection: { targetIds: ids }, log: (e) => console.log(JSON.stringify(e)),
        }), { waitMs: leaseWaitMinutes * 60_000, log: (e) => console.log(JSON.stringify({ ...e, batch: `pair_refresh_${kind}_${b}` })) });
        batches.push(result);
        console.log(JSON.stringify({ event: 'batch_done', batch: `pair_refresh_${kind}_${b}`, runId: result.runId, requested: result.requested,
          accepted: result.accepted, held: result.held, unavailable: result.unavailable, evidenceRecorded: result.evidenceRecorded,
          stopped: result.stopped, spentUsd: result.spentUsd }));
        if (result.stopped === 'lease_lost') continue;
        if (result.stopped) break;
      }
    }
  }

  const totals = batches.reduce((a, r) => ({
    requested: a.requested + r.requested, accepted: a.accepted + r.accepted,
    held: a.held + r.held, unavailable: a.unavailable + r.unavailable, evidenceRecorded: a.evidenceRecorded + r.evidenceRecorded,
  }), { requested: 0, accepted: 0, held: 0, unavailable: 0, evidenceRecorded: 0 });
  await logProviderSpend('end');
  await reconcileOutstandingReservations('end');
  await logCoverage('end');
  // Campaign spend straight from the durable ledger (apify_campaign_committed_usd: settled actual + outstanding reserved),
  // for the CloudWatch usage alarms. Observability only: the cap itself is enforced by apify_reserve_budget. NOTE the
  // per-batch `spentUsd` field in batch_done is the ledger's REMAINING amount, not spend (2 Dec 2026).
  async function logBudgetStatus() {
    try {
      const { data, error } = await sb.rpc('apify_campaign_committed_usd', { p_campaign: campaign });
      if (error) throw new Error(error.message);
      const committedUsd = Number(data);
      console.log(JSON.stringify({ event: 'budget_status', mode, campaign, committedUsd, capUsd: budgetUsd,
        pctOfCap: budgetUsd > 0 ? Math.round((committedUsd / budgetUsd) * 1000) / 10 : null }));
    } catch (e) { console.log(JSON.stringify({ event: 'budget_status_failed', campaign, message: e instanceof Error ? e.message : 'err' })); }
  }
  await logBudgetStatus();
  console.log(JSON.stringify({ event: 'campaign_summary', mode, batches: batches.length, ...totals }));
}

main().catch((e) => { console.error(JSON.stringify({ event: 'fatal', message: e instanceof Error ? e.message : 'error' })); process.exitCode = 1; });
