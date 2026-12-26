import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// price-data imports the server-only Supabase client; these tests inject their own price reader.
vi.mock('server-only', () => ({}));
vi.mock('../price-data', () => ({ getLatestPricesForProducts: vi.fn() }));
import { createHomepageExampleStore, HOMEPAGE_EXAMPLE_POLICY, type HomepageExamplePolicy } from '../homepage-example-snapshot';
import { HOMEPAGE_EXAMPLE_ITEMS, validateHomepageExample } from '../homepage-shop-example';
import type { ProductPrice } from '../price-data';

const T0 = Date.parse('2026-12-18T12:00:00Z');
const MIN = 60_000;
let clock = T0;
const prices = (price: number, observedAt = '2026-12-18T10:00:00Z'): ProductPrice[] => HOMEPAGE_EXAMPLE_ITEMS.map((item, i) => ({
  store_product_id: `sv-${i}`, canonical_product_id: item.id, canonical_name: item.name, category: 'Household', store: 'supervalu',
  price, was_price: null, on_promotion: false, store_product_name: item.name, store_sku: String(i), store_url: null,
  observed_at: observedAt, source: 'direct', relationship_type: 'exact', freshness_state: 'fresh',
}));
const make = (fetchPrices: () => Promise<ProductPrice[]>, policy: Partial<HomepageExamplePolicy> = {}) =>
  createHomepageExampleStore({ fetchPrices, now: () => clock, random: () => 0.5, policy: { ...HOMEPAGE_EXAMPLE_POLICY, ...policy } });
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

  it('holds no user-specific data', async () => {
    const view = await make(async () => prices(1)).get();
    expect(JSON.stringify(view)).not.toMatch(/@|session|token|household_id|user/i);
  });
});
