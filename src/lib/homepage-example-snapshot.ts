import { getLatestPricesForProducts, type ProductPrice } from './price-data';
import { getSkuSharing } from './retailer-sku-sharing';
import type { SkuSharingIndex } from './purchase-eligibility';
import { buildHomepageExample, HOMEPAGE_EXAMPLE_ITEMS, validateHomepageExample, type HomepageShopExample } from './homepage-shop-example';

/**
 * Process-local, stale-while-revalidate store for the validated homepage example.
 *
 * - The example is a pure function of a handful of trusted `latest_prices` rows. It contains no user data.
 * - A published snapshot is an immutable object replaced by a single reference assignment, so a render can
 *   never mix lines from one snapshot with totals from another.
 * - A refresh builds and validates a candidate first. Any failure keeps the previous snapshot.
 * - One refresh at a time per process (single flight), spaced by a failure backoff, so a burst of requests or a
 *   failing database cannot stampede. Each ECS task refreshes independently from the same trusted source; the
 *   input is shared and the derivation deterministic, so instances differ only by refresh timing.
 */
export const HOMEPAGE_EXAMPLE_POLICY = {
  /** A snapshot younger than this is served without refreshing. */
  freshMs: 10 * 60_000,
  /** Beyond this age the page says the prices may be out of date (a refresh has been failing or is late). */
  staleWarningMs: 30 * 60_000,
  /** Hard ceiling: an older snapshot is never displayed. Matches the price reader's last-known-good bound. */
  maxDisplayAgeMs: 2 * 60 * 60_000,
  /** How long a first render (no snapshot) will wait for prices before showing the unavailable state. */
  coldWaitMs: 2_500,
  /** A refresh that has not finished by now is abandoned (and counted as a failure). */
  refreshTimeoutMs: 8_000,
  /** A refresh that is much less complete than the snapshot it would replace must be seen twice, this far apart. */
  confirmDegradedMs: 60_000,
  retryBaseMs: 30_000,
  retryMaxMs: 5 * 60_000,
  /** Refresh times are spread by up to this fraction so instances do not refresh in lockstep. */
  jitter: 0.1,
} as const;
export type HomepageExamplePolicy = { -readonly [K in keyof typeof HOMEPAGE_EXAMPLE_POLICY]: number };

export type HomepageExampleFreshness = 'fresh' | 'stale' | 'unavailable';
export type HomepageExampleView = {
  example: HomepageShopExample;
  freshness: HomepageExampleFreshness;
  /** When the displayed snapshot was built; null when unavailable. */
  generatedAt: number | null;
  ageMs: number | null;
};

export type HomepageExampleInputs = { prices: ProductPrice[]; sharing: SkuSharingIndex };
type Snapshot = { readonly example: HomepageShopExample; readonly generatedAt: number };
type Deps = {
  /** Trusted prices for the example products plus the SKU-sharing facts for those offers, read together. */
  fetchInputs: (signal: AbortSignal) => Promise<HomepageExampleInputs>;
  now: () => number;
  random: () => number;
  policy: HomepageExamplePolicy;
};

export function createHomepageExampleStore(overrides: Partial<Deps> = {}) {
  const deps: Deps = {
    fetchInputs: async signal => {
      const prices = await getLatestPricesForProducts(HOMEPAGE_EXAMPLE_ITEMS.map(item => item.id), { signal });
      // Fails closed: if the sharing read fails, the refresh fails and the previous snapshot is kept.
      const sharing = await getSkuSharing(prices.map(row => ({ store: row.store, sku: row.store_sku })), { signal });
      return { prices, sharing };
    },
    now: Date.now, random: Math.random, policy: HOMEPAGE_EXAMPLE_POLICY, ...overrides,
  };
  const { policy } = deps;
  let snapshot: Snapshot | null = null;
  let inflight: Promise<void> | null = null;
  let inflightStartedAt = 0;
  let failures = 0;
  let nextAttemptAt = 0;
  let refreshStarts = 0;
  let aborted = 0;
  let sequence = 0;            // order in which refreshes began
  let publishedSequence = 0;   // order of the refresh that produced the current snapshot
  let degradedSeenAt: number | null = null;

  /** A snapshot is displayable only while young enough AND every included price is still inside trusted expiry. */
  function displayable(candidate: Snapshot | null, at: number): candidate is Snapshot {
    if (!candidate) return false;
    if (at - candidate.generatedAt > policy.maxDisplayAgeMs || at < candidate.generatedAt) return false;
    return validateHomepageExample(candidate.example, at).length === 0;
  }

  /** Much less complete than what is on display: fewer priced items by at least 25% of the basket (minimum 2). */
  function substantiallyLessComplete(candidate: HomepageShopExample, shown: Snapshot | null, at: number): boolean {
    if (!shown || !displayable(shown, at)) return false;
    const drop = shown.example.pricedCount - candidate.pricedCount;
    return drop >= Math.max(2, Math.ceil(shown.example.requestedCount * 0.25));
  }

  function startRefresh(): Promise<void> {
    if (inflight) return inflight;
    refreshStarts += 1;
    const mySequence = ++sequence;
    const startedAt = deps.now();
    inflightStartedAt = startedAt;
    const controller = new AbortController();
    const work = (async () => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const inputs = await Promise.race([
          deps.fetchInputs(controller.signal),
          new Promise<never>((_, reject) => {
            timer = setTimeout(() => { aborted += 1; controller.abort(); reject(new Error('refresh timed out')); }, policy.refreshTimeoutMs);
          }),
        ]);
        const builtAt = deps.now();
        const candidate = buildHomepageExample(inputs.prices, builtAt, inputs.sharing);
        const problems = validateHomepageExample(candidate, builtAt);
        if (problems.length) throw new Error(`candidate rejected: ${problems.join('; ')}`);
        // Only a refresh that began after the one behind the current snapshot may replace it.
        if (mySequence <= publishedSequence) return;
        if (substantiallyLessComplete(candidate, snapshot, builtAt)) {
          if (degradedSeenAt === null) {
            // Possibly a truncated or partial read: keep the fuller snapshot and look again shortly.
            degradedSeenAt = builtAt;
            nextAttemptAt = startedAt + policy.confirmDegradedMs;
            console.warn('[homepage-example] refresh is much less complete than the snapshot on display; holding for confirmation', {
              shown_priced: snapshot!.example.pricedCount, candidate_priced: candidate.pricedCount,
            });
            return;
          }
          console.warn('[homepage-example] reduced coverage confirmed by a second refresh; publishing', { candidate_priced: candidate.pricedCount });
        }
        snapshot = { example: candidate, generatedAt: builtAt };
        publishedSequence = mySequence;
        degradedSeenAt = null;
        failures = 0;
        nextAttemptAt = 0;
      } catch (error) {
        failures += 1;
        const backoff = Math.min(policy.retryMaxMs, policy.retryBaseMs * 2 ** (failures - 1));
        nextAttemptAt = startedAt + backoff;
        console.warn('[homepage-example] refresh failed; keeping previous snapshot', {
          failures, retry_in_ms: backoff, kept_snapshot: !!snapshot,
          message: error instanceof Error ? error.message : String(error),
        });
      } finally {
        if (timer) clearTimeout(timer);
        inflight = null;
      }
    })();
    inflight = work;
    return work;
  }

  // Read through a function: `snapshot` is reassigned by the refresh closure while get() awaits.
  const current = (): Snapshot | null => snapshot;
  const unavailable = (): HomepageExampleView => ({
    example: buildHomepageExample([], deps.now(), new Map()), freshness: 'unavailable', generatedAt: null, ageMs: null,
  });

  async function get(): Promise<HomepageExampleView> {
    const at = deps.now();
    if (snapshot && !displayable(snapshot, at)) snapshot = null; // expired prices are never shown as current
    if (snapshot) {
      const age = at - snapshot.generatedAt;
      // Jitter spreads when each instance decides to refresh; a failing refresh also waits out its backoff.
      const due = age >= policy.freshMs * (1 + (deps.random() * 2 - 1) * policy.jitter);
      if (due && !inflight && at >= nextAttemptAt) void startRefresh();
      return { example: snapshot.example, freshness: age > policy.staleWarningMs ? 'stale' : 'fresh', generatedAt: snapshot.generatedAt, ageMs: age };
    }
    // Cold: wait a bounded time for the first snapshot, never longer. Requests share the one refresh.
    if (!inflight && at < nextAttemptAt) return unavailable();
    const pending = startRefresh();
    // The wait budget is measured from when the refresh started, so once it is spent later requests do not
    // wait at all while a hanging dependency is still being abandoned.
    const budget = Math.max(0, policy.coldWaitMs - (at - inflightStartedAt));
    let timer: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([pending, new Promise<void>(resolve => { timer = setTimeout(resolve, budget); })]);
    if (timer) clearTimeout(timer);
    const after = deps.now();
    const published = current();
    if (published && displayable(published, after)) {
      return { example: published.example, freshness: 'fresh', generatedAt: published.generatedAt, ageMs: after - published.generatedAt };
    }
    return unavailable();
  }

  return {
    get,
    /** Test hooks. */
    stats: () => ({ refreshStarts, failures, aborted, hasSnapshot: !!snapshot, inflight: !!inflight, holdingDegraded: degradedSeenAt !== null }),
  };
}

let shared: ReturnType<typeof createHomepageExampleStore> | undefined;
/** The process-wide store used by the homepage. */
export function getHomepageExampleView(): Promise<HomepageExampleView> {
  shared ??= createHomepageExampleStore();
  return shared.get();
}
