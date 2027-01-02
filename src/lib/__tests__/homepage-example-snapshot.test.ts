import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// price-data imports the server-only Supabase client; these tests inject their own price reader.
vi.mock('server-only', () => ({}));
vi.mock('../price-data', () => ({ getLatestPricesForProducts: vi.fn() }));
vi.mock('../retailer-sku-sharing', () => ({ getSkuSharing: vi.fn() }));
import { createHomepageExampleStore, HOMEPAGE_EXAMPLE_POLICY, type HomepageExamplePolicy } from '../homepage-example-snapshot';
import { HOMEPAGE_EXAMPLE_ITEMS, validateHomepageExample } from '../homepage-shop-example';
import type { ProductPrice } from '../price-data';
import { skuKey } from '../purchase-eligibility';

const T0 = Date.parse('2026-12-18T12:00:00Z');
const MIN = 60_000;
let clock = T0;
const prices = (price: number, observedAt = '2026-12-18T10:00:00Z'): ProductPrice[] => HOMEPAGE_EXAMPLE_ITEMS.map((item, i) => ({
  store_product_id: `sv-${i}`, canonical_product_id: item.id, canonical_name: item.name, category: 'Household', store: 'supervalu',
  price, was_price: null, on_promotion: false, store_product_name: item.name, store_sku: String(i), store_url: null,
  observed_at: observedAt, source: 'direct', relationship_type: 'exact', freshness_state: 'fresh',
}));
// Every fetched offer's SKU is checked and held by its own record only (no sharing).
const unshared = (rows: ProductPrice[]) => new Map(rows.map(r => [skuKey(r.store, r.store_sku), [{ storeProductId: r.store_product_id!, productId: r.canonical_product_id, canonicalName: r.canonical_name }]]));
const make = (fetchPrices: (signal: AbortSignal) => Promise<ProductPrice[]>, policy: Partial<HomepageExamplePolicy> = {}) =>
  createHomepageExampleStore({ fetchInputs: async signal => { const prices = await fetchPrices(signal); return { prices, sharing: unshared(prices) }; },
    now: () => clock, random: () => 0.5, policy: { ...HOMEPAGE_EXAMPLE_POLICY, ...policy } });
const settled = (store: ReturnType<typeof make>) => vi.waitFor(() => expect(store.stats().inflight).toBe(false));

beforeEach(() => { clock = T0; vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => vi.restoreAllMocks());

describe('homepage example snapshot store', () => {
  it('serves a validated priced example from the first request and reuses it without another read', async () => {
    const fetchPrices = vi.fn(async () => prices(1));
    const store = make(fetchPrices);
    const first = await store.get();
    expect(first.freshness).toBe('fresh');
    expect(first.example.pricedCount).toBe(12);
    clock += 5 * MIN;
    const second = await store.get();
    expect(second.example).toBe(first.example);
    expect(fetchPrices).toHaveBeenCalledTimes(1);
  });

  it('refreshes in the background: the old snapshot is served while a replacement is built, then replaced atomically', async () => {
    let price = 1;
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    let slow = false;
    const fetchPrices = vi.fn(async () => { if (slow) await gate; return prices(price); });
    const store = make(fetchPrices);
    const v1 = await store.get();
    price = 2; slow = true; clock += 11 * MIN;
    const during = await store.get();
    expect(during.example).toBe(v1.example);         // old snapshot, request not blocked
    expect(store.stats().inflight).toBe(true);
    release();
    await settled(store);
    const v2 = (await store.get()).example;
    expect(v2).not.toBe(v1.example);
    // lines, subtotal and counts all come from the new snapshot
    expect(v2.lines[1].offer?.priceCents).toBe(200);
    expect(v2.subtotalCents).toBe(v2.lines.reduce((s, l) => s + (l.lineCents ?? 0), 0));
    expect(v2.subtotalCents).not.toBe(v1.example.subtotalCents);
    expect(validateHomepageExample(v2, clock)).toEqual([]);
  });

  it('keeps the valid snapshot when a refresh fails, warns once stale, and backs off instead of retrying every request', async () => {
    let fail = false;
    const fetchPrices = vi.fn(async () => { if (fail) throw new Error('database down'); return prices(1); });
    const store = make(fetchPrices);
    const v1 = await store.get();
    fail = true; clock += 11 * MIN;
    expect((await store.get()).example).toBe(v1.example);
    await settled(store);
    expect(store.stats().failures).toBe(1);
    for (let k = 0; k < 5; k++) { clock += 5_000; expect((await store.get()).example).toBe(v1.example); }
    expect(fetchPrices).toHaveBeenCalledTimes(2);     // initial + one failed refresh, none inside the backoff
    clock += 25 * MIN;                                 // 36+ minutes old
    const stale = await store.get();
    expect(stale.freshness).toBe('stale');
    expect(stale.example).toBe(v1.example);
  });

  it('never replaces a valid snapshot with an empty or invalid candidate', async () => {
    let rows: ProductPrice[] = prices(1);
    const store = make(async () => rows);
    const v1 = await store.get();
    rows = [];
    clock += 11 * MIN; await store.get(); await settled(store);
    expect((await store.get()).example).toBe(v1.example);
    rows = prices(1, '2026-12-01T10:00:00Z');          // all expired
    clock += 31 * MIN; await store.get(); await settled(store);
    expect((await store.get()).example).toBe(v1.example);
  });

  it('shows a bounded unavailable state when there is no snapshot and the refresh fails, without re-reading on every request', async () => {
    const fetchPrices = vi.fn(async (): Promise<ProductPrice[]> => { throw new Error('database down'); });
    const store = make(fetchPrices);
    const view = await store.get();
    expect(view.freshness).toBe('unavailable');
    expect(view.example.store).toBeNull();
    expect(view.example.lines.every(l => l.lineTotal === null)).toBe(true);
    for (let k = 0; k < 4; k++) expect((await store.get()).freshness).toBe('unavailable');
    expect(fetchPrices).toHaveBeenCalledTimes(1);
    clock += 31_000;                                   // backoff elapsed: one more attempt is allowed
    await store.get();
    expect(fetchPrices).toHaveBeenCalledTimes(2);
  });

  it('does not wait longer than the cold-start bound for a slow price dependency, and still publishes when it completes', async () => {
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    const store = make(async () => { await gate; return prices(1); }, { coldWaitMs: 20 });
    const started = Date.now();
    const view = await store.get();
    expect(Date.now() - started).toBeLessThan(500);
    expect(view.freshness).toBe('unavailable');
    release();
    await settled(store);
    expect((await store.get()).freshness).toBe('fresh');
  });

  it('does not make every later request wait while a slow refresh is still running', async () => {
    const store = make(() => new Promise<ProductPrice[]>(() => {}), { coldWaitMs: 40, refreshTimeoutMs: 5_000 });
    expect((await store.get()).freshness).toBe('unavailable');
    clock += 100;                                       // the wait budget measured from refresh start is spent
    const started = Date.now();
    expect((await store.get()).freshness).toBe('unavailable');
    expect(Date.now() - started).toBeLessThan(20);
    expect(store.stats().inflight).toBe(true);
  });

  it('abandons a refresh that never completes', async () => {
    const store = make(() => new Promise<ProductPrice[]>(() => {}), { coldWaitMs: 10, refreshTimeoutMs: 30 });
    expect((await store.get()).freshness).toBe('unavailable');
    await settled(store);
    expect(store.stats().failures).toBe(1);
  });

  it('shares ONE refresh between simultaneous requests', async () => {
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    const fetchPrices = vi.fn(async () => { await gate; return prices(1); });
    const store = make(fetchPrices);
    const pending = Array.from({ length: 25 }, () => store.get());
    release();
    const views = await Promise.all(pending);
    expect(fetchPrices).toHaveBeenCalledTimes(1);
    expect(views.every(v => v.example === views[0].example)).toBe(true);
    // and a burst while a background refresh is running starts no second read
    clock += 11 * MIN;
    await Promise.all(Array.from({ length: 25 }, () => store.get()));
    expect(fetchPrices).toHaveBeenCalledTimes(2);
  });

  it('never displays an example older than the maximum age', async () => {
    let fail = false;
    const store = make(async () => { if (fail) throw new Error('down'); return prices(1); });
    await store.get();
    fail = true;
    clock += HOMEPAGE_EXAMPLE_POLICY.maxDisplayAgeMs - MIN;
    expect((await store.get()).freshness).toBe('stale');
    clock += 2 * MIN;
    expect((await store.get()).freshness).toBe('unavailable');
  });

  it('never presents expired prices as current, even inside the display window', async () => {
    // Observed 6 days 23.5 hours before the first request: valid now, expired 40 minutes later.
    const store = make(async () => prices(1, '2026-12-11T12:30:00Z'));
    expect((await store.get()).freshness).toBe('fresh');
    clock += 40 * MIN;
    const later = await store.get();
    expect(later.freshness).toBe('unavailable');
    expect(later.example.lines.every(l => l.lineTotal === null)).toBe(true);
  });

  it('recovers on a later request after a cold-start timeout once the dependency answers', async () => {
    let healthy = false;
    const fetchPrices = vi.fn(async () => { if (!healthy) return new Promise<ProductPrice[]>(() => {}); return prices(1); });
    const store = make(fetchPrices, { coldWaitMs: 10, refreshTimeoutMs: 30 });
    expect((await store.get()).freshness).toBe('unavailable');
    await settled(store);                               // timed out and abandoned
    healthy = true;
    expect((await store.get()).freshness).toBe('unavailable');   // still inside the backoff: no new read
    expect(fetchPrices).toHaveBeenCalledTimes(1);
    clock += 31_000;
    const view = await store.get();
    expect(view.freshness).toBe('fresh');
    expect(view.example.pricedCount).toBe(12);
  });

  it('cancels a timed-out request and never has more than one read in flight', async () => {
    let active = 0, maxActive = 0, cancelled = 0;
    const fetchPrices = vi.fn((signal: AbortSignal) => new Promise<ProductPrice[]>((_, reject) => {
      active += 1; maxActive = Math.max(maxActive, active);
      signal.addEventListener('abort', () => { active -= 1; cancelled += 1; reject(new Error('aborted')); });
    }));
    const store = make(fetchPrices, { coldWaitMs: 5, refreshTimeoutMs: 20 });
    for (let round = 0; round < 3; round++) {
      await Promise.all(Array.from({ length: 10 }, () => store.get()));
      await settled(store);
      clock += 6 * MIN;                                  // beyond any backoff
    }
    expect(fetchPrices).toHaveBeenCalledTimes(3);       // one read per allowed attempt, never one per request
    expect(cancelled).toBe(3);
    expect(active).toBe(0);                             // nothing left running
    expect(maxActive).toBe(1);
    expect(store.stats().aborted).toBe(3);
  });

  it('a late answer from an abandoned refresh cannot publish over a newer snapshot', async () => {
    const releases: Array<() => void> = [];
    let call = 0;
    const fetchPrices = vi.fn(() => {
      call += 1;
      const price = call === 1 ? 9 : 2;                  // the abandoned first read carries the OLD price
      return new Promise<ProductPrice[]>(resolve => { releases.push(() => resolve(prices(price))); });
    });
    const store = make(fetchPrices, { coldWaitMs: 5, refreshTimeoutMs: 20 });
    await store.get(); await settled(store);             // first read abandoned by timeout
    clock += 31_000;
    const second = store.get();
    releases[1]();                                       // newer read completes
    const newer = (await second).example;
    expect(newer.lines[1].offer?.priceCents).toBe(200);
    releases[0]();                                       // old read answers late
    await new Promise(r => setTimeout(r, 10));
    expect((await store.get()).example).toBe(newer);
  });

  it('holds a much less complete refresh for confirmation instead of silently replacing a fuller snapshot', async () => {
    let rows = prices(1);
    const store = make(async () => rows);
    const full = (await store.get()).example;
    expect(full.pricedCount).toBe(12);
    rows = prices(1).slice(0, 5);                        // a truncated read: 5 of 12 priced
    clock += 11 * MIN; await store.get(); await settled(store);
    expect((await store.get()).example).toBe(full);      // fuller snapshot still shown
    expect(store.stats().holdingDegraded).toBe(true);
    clock += 30_000; await store.get(); await settled(store);
    expect((await store.get()).example).toBe(full);      // inside the confirmation delay: no extra read
    clock += 31_000; await store.get(); await settled(store);
    const confirmed = (await store.get()).example;       // the same reduced coverage seen twice: now published
    expect(confirmed.pricedCount).toBe(5);
    expect(store.stats().holdingDegraded).toBe(false);
  });

  it('drops the hold when the next refresh is complete again, and accepts a small coverage change at once', async () => {
    let rows = prices(1);
    const store = make(async () => rows);
    const full = (await store.get()).example;
    rows = prices(1).slice(0, 4);
    clock += 11 * MIN; await store.get(); await settled(store);
    rows = prices(2);                                    // recovered
    clock += 61_000; await store.get(); await settled(store);
    const recovered = (await store.get()).example;
    expect(recovered).not.toBe(full);
    expect(recovered.pricedCount).toBe(12);
    expect(store.stats().holdingDegraded).toBe(false);
    rows = prices(2).slice(0, 11);                       // one item lost: ordinary change
    clock += 11 * MIN; await store.get(); await settled(store);
    expect((await store.get()).example.pricedCount).toBe(11);
  });

  it('holds no user-specific data', async () => {
    const view = await make(async () => prices(1)).get();
    expect(JSON.stringify(view)).not.toMatch(/@|session|token|household_id|user/i);
  });
});

// The default fetchInputs (real prices read, then the real SKU-sharing read) with the two readers mocked, so the
// production failure paths are exercised rather than an injected fetchInputs.
import { getLatestPricesForProducts } from '../price-data';
import { getSkuSharing } from '../retailer-sku-sharing';
describe('homepage example snapshot: real fetchInputs failure paths', () => {
  const realStore = (policy: Partial<HomepageExamplePolicy> = {}) => createHomepageExampleStore({ now: () => clock, random: () => 0.5, policy: { ...HOMEPAGE_EXAMPLE_POLICY, ...policy } });
  const pricesMock = vi.mocked(getLatestPricesForProducts), sharingMock = vi.mocked(getSkuSharing);
  beforeEach(() => { pricesMock.mockReset(); sharingMock.mockReset(); });

  it('cold start: a failed sharing read shows the unavailable state, never unconfirmed prices', async () => {
    pricesMock.mockResolvedValue(prices(1));
    sharingMock.mockRejectedValue(new Error('store_products sharing query failed: timeout'));
    const store = realStore();
    const view = await store.get();
    expect(view.freshness).toBe('unavailable');
    expect(view.example.pricedCount).toBe(0);
    expect(view.example.subtotalCents ?? 0).toBe(0);
    expect(pricesMock).toHaveBeenCalledWith(HOMEPAGE_EXAMPLE_ITEMS.map(i => i.id), expect.objectContaining({ signal: expect.any(AbortSignal) }));
    expect(sharingMock).toHaveBeenCalledWith(prices(1).map(r => ({ store: r.store, sku: r.store_sku })), expect.objectContaining({ signal: expect.any(AbortSignal) }));
    await settled(store);
    expect(store.stats().failures).toBe(1);
  });

  it('cold start: a failed price read shows the unavailable state and does not attempt the sharing read', async () => {
    pricesMock.mockRejectedValue(new Error('latest_prices query failed'));
    const store = realStore();
    expect((await store.get()).freshness).toBe('unavailable');
    await settled(store);
    expect(sharingMock).not.toHaveBeenCalled();
  });

  it('warm: a failed sharing read on refresh keeps the valid snapshot, then recovers after the backoff', async () => {
    pricesMock.mockResolvedValue(prices(1));
    sharingMock.mockImplementation(async offers => unshared(prices(1).filter(r => offers.some(o => o.sku === r.store_sku))));
    const store = realStore();
    const v1 = await store.get();
    expect(v1.example.pricedCount).toBe(12);
    sharingMock.mockRejectedValue(new Error('store_products sharing read was truncated'));
    clock += 11 * MIN;
    expect((await store.get()).example).toBe(v1.example);
    await settled(store);
    expect(store.stats().failures).toBe(1);
    expect((await store.get()).example).toBe(v1.example);
    // recovery: the next allowed refresh succeeds and replaces the snapshot
    pricesMock.mockResolvedValue(prices(2));
    sharingMock.mockImplementation(async () => unshared(prices(2)));
    clock += HOMEPAGE_EXAMPLE_POLICY.retryMaxMs + MIN;
    await store.get();
    await settled(store);
    const v2 = (await store.get()).example;
    expect(v2).not.toBe(v1.example);
    expect(v2.pricedCount).toBe(12);
  });

  it('a degraded sharing read (SKUs left unchecked) can never show more priced items than the snapshot on display', async () => {
    pricesMock.mockResolvedValue(prices(1));
    sharingMock.mockImplementation(async () => unshared(prices(1)));
    const store = realStore();
    const v1 = await store.get();
    // The read "succeeds" but covers no SKUs: every line is sku_sharing_unchecked, so nothing can be priced.
    sharingMock.mockResolvedValue(new Map());
    clock += 11 * MIN;
    await store.get(); await settled(store);
    const shown = (await store.get()).example;
    expect(shown.pricedCount).toBeLessThanOrEqual(v1.example.pricedCount);
    expect(shown).toBe(v1.example); // the much-less-complete candidate is held for confirmation, not published
  });

  it('cold start with a degraded sharing read prices nothing rather than guessing', async () => {
    pricesMock.mockResolvedValue(prices(1));
    sharingMock.mockResolvedValue(new Map());
    const view = await realStore().get();
    expect(view.example.pricedCount).toBe(0);
  });
});
