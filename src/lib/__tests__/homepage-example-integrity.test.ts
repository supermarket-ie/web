import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { buildHomepageExample, HOMEPAGE_EXAMPLE_ITEMS, validateHomepageExample } from '../homepage-shop-example';
import { summariseExample } from '../homepage-example-summary';
import { buildShopCatalogue } from '../shop-builder-catalogue';
import { weeklyShopTotals, type WeeklyItem } from '../weekly-shop';
import type { PairReview } from '../comparison-policy';
import type { ProductPrice } from '../price-data';
import { ProductProofContent } from '@/components/homepage/ProductProofContent';

const now = Date.parse('2026-12-18T12:00:00Z');
const observed = '2026-12-18T08:00:00Z';
const itemName = (i: number) => HOMEPAGE_EXAMPLE_ITEMS[i].name;
const row = (i: number, patch: Partial<ProductPrice> = {}): ProductPrice => {
  const store = patch.store ?? 'supervalu';
  return {
    store_product_id: `${store}-${i}`, canonical_product_id: HOMEPAGE_EXAMPLE_ITEMS[i].id, canonical_name: itemName(i),
    category: 'Household', store, price: 2.25, was_price: null, on_promotion: false,
    store_product_name: itemName(i), store_sku: `${store}${i}`, store_url: null, observed_at: observed,
    source: 'direct', relationship_type: 'exact', freshness_state: 'fresh', ...patch,
  };
};
const all = (patch: Partial<ProductPrice> = {}) => HOMEPAGE_EXAMPLE_ITEMS.map((_, i) => row(i, patch));
/** All twelve SuperValu rows, with one product's row replaced. */
const replace = (i: number, patch: Partial<ProductPrice>) => HOMEPAGE_EXAMPLE_ITEMS.map((_, k) => row(k, k === i ? patch : {}));
const hash = (c: string) => c.repeat(64);
const review = (left: string, right: string, classification: PairReview['classification']): PairReview => ({
  left_offer_id: left, right_offer_id: right, classification, left_source_hash: hash('a'), right_source_hash: hash('b'),
  left_captured_at: '2026-12-17T08:00:00Z', right_captured_at: '2026-12-17T08:00:00Z', reviewed_at: '2026-12-17T09:00:00Z',
  rationale: 'fixture', reviewer: 'fixture',
});
const lineSum = (example: ReturnType<typeof buildHomepageExample>) => example.lines.reduce((sum, l) => sum + (l.lineCents ?? 0), 0);

describe('homepage example: eligibility and reconciliation', () => {
  it('fully priced single-retailer basket reconciles to the cent', () => {
    const example = buildHomepageExample(all({ price: 1.11 }), now);
    expect(example.store).toBe('supervalu');
    expect(example.pricedCount).toBe(12);
    expect(example.excludedCount + example.unpricedCount).toBe(0);
    expect(example.total).toBe(15.54);
    expect(example.subtotalCents).toBe(lineSum(example));
    expect(validateHomepageExample(example, now)).toEqual([]);
  });

  it('partially priced basket gives a subtotal, never a complete total, and counts the gap', () => {
    const example = buildHomepageExample(all().slice(0, 9), now);
    expect(example.pricedCount).toBe(9);
    expect(example.unpricedCount).toBe(3);
    expect(example.total).toBeNull();
    expect(example.subtotalCents).toBe(lineSum(example));
    const summary = summariseExample(example, 'fresh', 0);
    expect(summary.coverage).toBe('9 of 12 items priced');
    expect(summary.exclusion).toContain('3 items excluded from subtotal');
    expect(summary.totalLabel).toBe('Priced items subtotal');
    expect(example.lines.filter(l => l.status === 'unpriced').every(l => l.lineTotal === null && l.lineCents === null)).toBe(true);
  });

  it('excludes a reviewed different-pack offer from the line amount and the subtotal', () => {
    // The canonical "Broccoli" names no pack, so a retailer's "(350 g)" offer is a different pack by the pack policy.
    const rows = [...replace(10, { store_product_name: 'Broccoli (350 g)', price: 1.75 }), row(10, { store: 'tesco', price: 1.5 })];
    const example = buildHomepageExample(rows, now, [review('supervalu-10', 'tesco-10', 'comparable_alternative')]);
    const broccoli = example.lines[10];
    expect(broccoli.status).toBe('excluded');
    expect(broccoli.exclusion).toBe('different_pack');
    expect(broccoli.lineTotal).toBeNull();
    expect(broccoli.offer?.name).toBe('Broccoli (350 g)');
    expect(example.pricedCount).toBe(11);
    expect(example.total).toBeNull();
    expect(example.subtotalCents).toBe(lineSum(example));
  });

  it('excludes an incompatible own-label offer and shows no amount for it', () => {
    const rows = [...replace(1, { store_product_name: 'SuperValu Carrots 1kg' }), row(1, { store: 'tesco', store_product_name: 'Tesco Carrots 1kg' })];
    const example = buildHomepageExample(rows, now);
    const carrots = example.lines[1];
    expect(carrots.status).toBe('excluded');
    expect(carrots.exclusion).toBe('not_comparable');
    expect(carrots.lineTotal).toBeNull();
    expect(carrots.offer?.name).toBe('SuperValu Carrots 1kg');
    expect(example.pricedCount).toBe(11);
  });

  it('keeps an unverified multi-retailer offer, labelled unverified, and counts it', () => {
    const example = buildHomepageExample([...all(), row(3, { store: 'tesco', price: 9 })], now);
    expect(example.lines[3].status).toBe('included');
    expect(example.lines[3].basis).toBe('unverified');
    expect(example.basisCounts.unverified).toBe(1);
    expect(example.basisCounts.singleRetailer).toBe(11);
    expect(summariseExample(example, 'fresh', 0).verification).toContain('1 price is not yet verified');
  });

  it('keeps a same-pack comparable alternative, labelled as similar', () => {
    const rows = [...all(), row(3, { store: 'tesco', price: 9 })];
    const example = buildHomepageExample(rows, now, [review('supervalu-3', 'tesco-3', 'comparable_alternative')]);
    expect(example.lines[3].status).toBe('included');
    expect(example.lines[3].basis).toBe('alternative');
    expect(example.basisCounts.alternative).toBe(1);
  });

  it('prices multiple quantities in integer cents', () => {
    const example = buildHomepageExample(all({ price: 0.29 }), now);
    const milk = example.lines[0];
    expect(milk.quantity).toBe(2);
    expect(milk.lineCents).toBe(58);
    expect(milk.lineTotal).toBe(0.58);
    expect(example.lines[11].lineCents).toBe(58);
  });

  it('avoids floating-point drift: exact cent reconciliation for awkward prices', () => {
    const prices = [0.1, 0.2, 0.29, 1.15, 4.35, 0.07, 19.99, 2.675, 3.3, 0.57, 1.1, 0.33];
    const example = buildHomepageExample(HOMEPAGE_EXAMPLE_ITEMS.map((_, i) => row(i, { price: Math.round(prices[i] * 100) / 100 })), now);
    expect(Number.isInteger(example.subtotalCents)).toBe(true);
    expect(example.subtotalCents).toBe(lineSum(example));
    expect(example.subtotal).toBe(example.subtotalCents! / 100);
    expect(example.lines.every(l => l.lineCents === null || Number.isInteger(l.lineCents))).toBe(true);
  });

  it('shows no prices and no zero when nothing is available', () => {
    const example = buildHomepageExample([], now);
    expect(example.store).toBeNull();
    expect(example.subtotal).toBeNull();
    expect(example.total).toBeNull();
    expect(example.lines.every(l => l.status === 'unpriced' && l.lineTotal === null)).toBe(true);
    expect(summariseExample(example, 'unavailable', null).coverage).toBeNull();
  });

  it('ignores expired and future price observations', () => {
    const expired = buildHomepageExample(all({ observed_at: '2026-12-10T08:00:00Z' }), now);
    expect(expired.store).toBeNull();
    const future = buildHomepageExample(all({ observed_at: '2026-12-19T08:00:00Z' }), now);
    expect(future.store).toBeNull();
  });

  it('uses the oldest included observation, not the newest and not an excluded one', () => {
    const rows = all().map((r, i) => i === 4 ? { ...r, observed_at: '2026-12-16T09:00:00Z' } : r);
    const example = buildHomepageExample(rows, now);
    expect(example.oldestCheck).toBe('2026-12-16T09:00:00Z');
    expect(example.newestCheck).toBe(observed);
    expect(summariseExample(example, 'fresh', 0).checked).toBe('Oldest price checked 16 December');
    // An excluded line's older date must not become the basket date.
    const own = [...replace(1, { store_product_name: 'SuperValu Carrots 1kg', observed_at: '2026-12-13T09:00:00Z' }), row(1, { store: 'tesco', store_product_name: 'Tesco Carrots 1kg' })];
    expect(buildHomepageExample(own, now).oldestCheck).toBe(observed);
    expect(summariseExample(buildHomepageExample(all(), now), 'fresh', 0).checked).toBe('Prices checked 18 December');
  });

  it('never mixes retailers: all included lines come from the one chosen store', () => {
    const tescoPartial = HOMEPAGE_EXAMPLE_ITEMS.slice(0, 5).map((_, i) => row(i, { store: 'tesco', price: 0.5 }));
    const example = buildHomepageExample([...all(), ...tescoPartial], now);
    expect(example.store).toBe('supervalu');
    const chosen = buildShopCatalogue([...all(), ...tescoPartial], now);
    const supervaluCents = chosen.reduce((s, p) => s + Math.round(p.offers.supervalu!.price * 100) * HOMEPAGE_EXAMPLE_ITEMS.find(i => i.id === p.id)!.quantity, 0);
    expect(example.subtotalCents).toBe(supervaluCents);
    expect(example.lines.every(l => l.offer === null || l.offer.price === 2.25)).toBe(true);
  });

  it('selects the more complete retailer even when a partial one is cheaper', () => {
    const example = buildHomepageExample([...all({ store: 'dunnes', price: 3 }), row(0, { store: 'tesco', price: 0.1 })], now);
    expect(example.store).toBe('dunnes');
    expect(example.pricedCount).toBe(12);
  });
});

describe('homepage example: regression for the 18 December subtotal discrepancy', () => {
  // Shape of the live data: a SuperValu offer exists for all twelve products, but five of them are
  // SuperValu own-label/other-store-incompatible products. The old page printed every offer's amount and
  // summed only the eligible ones.
  const own = new Set([0, 2, 9, 10, 11]);
  const prices = [
    ...[4.5 / 2, 0.49, 1.59, 4.25, 2.49, 3.95, 4.99, 3.75, 4.79, 1.8, 1.75, 1].map((price, i) =>
      row(i, { price, store_product_name: own.has(i) ? `SuperValu ${itemName(i)}` : itemName(i) })),
    ...[...own].map(i => row(i, { store: 'tesco', price: 2, store_product_name: `Tesco ${itemName(i)}` })),
    ...[3, 4, 5].map(i => row(i, { store: 'dunnes', price: 5 })),
  ];

  it('reproduces the original failure: the old per-line rule over-reports against the shared calculation', () => {
    const catalogue = buildShopCatalogue(prices, now);
    const items: WeeklyItem[] = HOMEPAGE_EXAMPLE_ITEMS.map(item => ({ ...item, name: catalogue.find(c => c.id === item.id)!.name, offers: catalogue.find(c => c.id === item.id)!.offers }));
    const quantities = Object.fromEntries(items.map(i => [i.id, i.quantity]));
    const supervalu = weeklyShopTotals(items, quantities).find(t => t.store === 'supervalu')!;
    // Old page: show Math.round(price*100)*quantity for every offer that merely exists.
    const oldDisplayedCents = items.reduce((s, i) => s + (i.offers.supervalu ? Math.round(i.offers.supervalu.price * 100) * i.quantity : 0), 0);
    expect(supervalu.subtotal).not.toBeNull();
    expect(oldDisplayedCents).toBeGreaterThan(Math.round(supervalu.subtotal! * 100));
    expect(supervalu.excludedComparisonCount).toBe(own.size);
  });

  it('shows an amount only for lines that are in the subtotal, so the visible amounts add up exactly', () => {
    const example = buildHomepageExample(prices, now);
    expect(example.store).toBe('supervalu');
    const shown = example.lines.filter(l => l.lineTotal !== null);
    expect(shown).toHaveLength(7);
    expect(shown.reduce((s, l) => s + Math.round(l.lineTotal! * 100), 0)).toBe(example.subtotalCents);
    for (const i of own) {
      expect(example.lines[i].status).toBe('excluded');
      expect(example.lines[i].lineTotal).toBeNull();
    }
    expect(example.pricedCount).toBe(7);
    expect(example.excludedCount).toBe(5);
    expect(example.total).toBeNull();
  });

  it('agrees with the shared basket calculation for every store', () => {
    const example = buildHomepageExample(prices, now);
    const catalogue = buildShopCatalogue(prices, now);
    const items: WeeklyItem[] = HOMEPAGE_EXAMPLE_ITEMS.map(item => ({ ...item, offers: catalogue.find(c => c.id === item.id)?.offers ?? {} }));
    const totals = weeklyShopTotals(items, Object.fromEntries(items.map(i => [i.id, i.quantity])));
    const chosen = totals.find(t => t.store === example.store)!;
    expect(Math.round(chosen.subtotal! * 100)).toBe(example.subtotalCents);
    expect(chosen.pricedCount).toBe(example.pricedCount);
  });
});

describe('homepage example: collapsed and expanded rendering', () => {
  const render = (example: ReturnType<typeof buildHomepageExample>, freshness: 'fresh' | 'stale' | 'unavailable' = 'fresh', ageMs: number | null = 0) =>
    renderToStaticMarkup(createElement(ProductProofContent, { example, freshness, ageMs }));

  it('states coverage, the date and the subtotal scope once, covering both the visible and hidden lines', () => {
    const html = render(buildHomepageExample(all(), now));
    expect(html).toContain('SuperValu · 12 of 12 items priced');
    expect(html).toContain('Prices checked 18 December');
    expect(html).toContain('Example shop total');
    expect(html).toContain('This total counts all 12 items in the example, including those under');
    expect(html).toContain('See the rest of this shop (6 more items)');
    expect((html.match(/data-line-status="included"/g) ?? []).length).toBe(12);
  });

  it('shows every visible amount, collapsed or expanded, summing exactly to the displayed subtotal', () => {
    const example = buildHomepageExample(all({ price: 0.29 }), now);
    const html = render(example);
    const lineAmounts = [...html.matchAll(/<span class="shrink-0[^"]*">€([0-9.]+)<\/span>/g)].map(m => Math.round(parseFloat(m[1]) * 100));
    expect(lineAmounts).toHaveLength(12);
    expect(lineAmounts.reduce((a, b) => a + b, 0)).toBe(example.subtotalCents);
    expect(html).toContain(`€${example.subtotal!.toFixed(2)}`);
  });

  it('identifies excluded products and withholds the complete-total wording', () => {
    const example = buildHomepageExample(all().slice(0, 9), now);
    const html = render(example);
    expect(html).toContain('9 of 12 items priced');
    expect(html).toContain('3 items excluded from subtotal');
    expect(html).toContain('This subtotal counts only the 9 eligible priced items across the whole example, including any under');
    expect(html).toContain('The other 3 are not counted.');
    expect(html).not.toContain('counts all 12 items');
    expect(html).toContain('Priced items subtotal');
    expect(html).not.toContain('Example shop total');
    expect(html).toContain('No current price, excluded from subtotal');
    expect((html.match(/Not in subtotal/g) ?? []).length).toBe(3);
  });

  it('shows a freshness warning only when the snapshot is stale, and a clear unavailable state with no amounts', () => {
    expect(render(buildHomepageExample(all(), now), 'fresh', 60_000)).not.toContain('may be out of date');
    expect(render(buildHomepageExample(all(), now), 'stale', 45 * 60_000)).toContain('45 minutes ago and may be out of date');
    const html = render(buildHomepageExample([], now), 'unavailable', null);
    expect(html).toContain('Prices unavailable');
    expect(html).toContain('could not be loaded just now');
    expect(html).not.toMatch(/€\d+\.\d\d/);
    expect(html).not.toContain('Checking prices');
    expect(html).not.toContain('excluded from subtotal');
    expect((html.match(/Price unavailable/g) ?? []).length).toBe(12);
    expect(html).toContain('Make this shop yours');
  });
});
