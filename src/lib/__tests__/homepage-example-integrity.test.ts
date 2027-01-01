import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { buildHomepageExample, HOMEPAGE_EXAMPLE_ITEMS, validateHomepageExample } from '../homepage-shop-example';
import { summariseExample } from '../homepage-example-summary';
import { skuKey, type SkuSharingIndex } from '../purchase-eligibility';
import { compareBasket, classifyOfferGroup } from '../comparison-policy';
import { buildShopCatalogue } from '../shop-builder-catalogue';
import { weeklyShopTotals, type WeeklyItem } from '../weekly-shop';
import type { ProductPrice } from '../price-data';
import { ProductProofContent } from '@/components/homepage/ProductProofContent';

const now = Date.parse('2026-12-28T12:00:00Z');
const observed = '2026-12-28T06:41:00Z';

// Live-shaped SuperValu titles and prices (28 Dec 2026). Values below are computed from these, never asserted
// as constants in the code under test.
const SUPERVALU: Array<[string, number]> = [
  ['SuperValu Fresh Irish Whole Milk (2 L)', 2.25], ['SuperValu Carrots (1 kg)', 0.49], ['SuperValu Basmati Rice  (1 kg)', 1.59],
  ['Fairy Max Power Lemon Washing Up Liquid (660 ml)', 4.25], ['Colgate Cavity Protection Toothpaste (75 ml)', 2.49],
  ['Andrex Complete Clean Toilet Tissue (4 Roll)', 3.95], ['Kerrygold Irish Creamery Salted Butter (400 g)', 4.99],
  ['Kilmeaden Fully Mature White Cheddar Block (200 g)', 3.75], ['Weetabix 24 Pack (430 g)', 4.79],
  ['SuperValu Organic Onions (1 kg)', 1.8], ['SuperValu Broccoli  (350 g)', 1.75], ['SuperValu Chopped Tomatoes (400 g)', 1.0],
];
const row = (i: number, patch: Partial<ProductPrice> = {}): ProductPrice => {
  const store = patch.store ?? 'supervalu';
  return {
    store_product_id: `${store}-${i}`, canonical_product_id: HOMEPAGE_EXAMPLE_ITEMS[i].id, canonical_name: HOMEPAGE_EXAMPLE_ITEMS[i].name,
    category: 'Household', store, price: SUPERVALU[i][1], was_price: null, on_promotion: false,
    store_product_name: SUPERVALU[i][0], store_sku: `${store}${i}`, store_url: null, observed_at: observed,
    source: 'direct', relationship_type: 'exact', freshness_state: 'fresh', ...patch,
  };
};
const supervalu = () => HOMEPAGE_EXAMPLE_ITEMS.map((_, i) => row(i));
/** Sharing read covering every row, each SKU held only by its own record, plus any extra holders. */
const sharingFor = (rows: ProductPrice[], extra: Record<string, string[]> = {}): SkuSharingIndex => new Map(rows.map(r => {
  const key = skuKey(r.store, r.store_sku);
  return [key, [{ storeProductId: r.store_product_id!, productId: r.canonical_product_id, canonicalName: r.canonical_name },
    ...(extra[key] ?? []).map((name, k) => ({ storeProductId: `${key}-x${k}`, productId: `${key}-p${k}`, canonicalName: name }))]];
}));
const KILMEADEN_CONFLICT = { [skuKey('supervalu', 'supervalu7')]: ['Kilmeaden Mature White Block Cheddar Cheese 200g'] };
const build = (rows: ProductPrice[], extra: Record<string, string[]> = {}, at = now) => buildHomepageExample(rows, at, sharingFor(rows, extra));
const sumIncluded = (e: ReturnType<typeof build>) => e.lines.reduce((s, l) => s + (l.lineCents ?? 0), 0);
const sumCents = (values: number[]) => values.reduce((a, b) => a + b, 0);

describe('homepage fixture: per-line purchase eligibility', () => {
  it('without the shared-SKU conflict: 10 of 12 confirmed, organic onions and broccoli need approval, conditional total completes', () => {
    const e = build(supervalu());
    const status = Object.fromEntries(e.lines.map(l => [l.name, l.status]));
    expect(status).toEqual({
      'Fresh Whole Milk 2L': 'included', 'Carrots 1kg': 'included', 'Basmati Rice 1kg': 'included',
      'Fairy Max Power Lemon Washing Up Liquid 660ml': 'included', 'Colgate Cavity Protection Toothpaste 75ml': 'included',
      'Andrex Complete Clean Toilet Tissue (4 Roll)': 'included', 'Kerrygold Irish Creamery Salted Butter 400g': 'included',
      'Kilmeaden Fully Mature White Cheddar 200g': 'included', 'Weetabix 24 Pack': 'included',
      'Onions 1kg': 'needs_acceptance', 'Broccoli': 'needs_acceptance', 'Chopped Tomatoes 400g': 'included',
    });
    const expectedConfirmed = sumCents(HOMEPAGE_EXAMPLE_ITEMS.map((item, i) => (i === 9 || i === 10 ? 0 : Math.round(SUPERVALU[i][1] * 100) * item.quantity)));
    expect(e.pricedCount).toBe(10);
    expect(e.subtotalCents).toBe(expectedConfirmed);
    expect(e.subtotalCents).toBe(sumIncluded(e));
    expect(e.needsAcceptanceCount).toBe(2);
    expect(e.conditionalTotalCents).toBe(expectedConfirmed + 180 + 175);
    expect(e.total).toBeNull();
    expect(validateHomepageExample(e, now)).toEqual([]);
    // The figures the owner expected from the design (€32.80 / €36.35) follow from the data.
    expect([e.subtotal, e.conditionalTotal]).toEqual([32.8, 36.35]);
  });

  it('with the live Kilmeaden shared-SKU conflict: the cheddar is ambiguous, so 9 of 12 and no conditional total', () => {
    const e = build(supervalu(), KILMEADEN_CONFLICT);
    const cheddar = e.lines[7];
    expect(cheddar.status).toBe('excluded');
    expect(cheddar.decision).toMatchObject({ kind: 'ambiguous', reasons: ['shared_sku_conflict'] });
    expect(cheddar.lineCents).toBeNull();
    expect(e.pricedCount).toBe(9);
    expect(e.subtotalCents).toBe(3280 - 375);
    expect(e.needsAcceptanceCount).toBe(2);
    // Accepting both alternatives would not complete the basket, so no conditional total is offered.
    expect(e.conditionalTotalCents).toBeNull();
    expect(validateHomepageExample(e, now)).toEqual([]);
  });

  it('shows own-label lines as own brand and keeps the requested intent visible', () => {
    const e = build(supervalu());
    expect(e.lines.filter(l => l.ownLabel).map(l => l.name)).toEqual(['Fresh Whole Milk 2L', 'Carrots 1kg', 'Basmati Rice 1kg', 'Chopped Tomatoes 400g']);
  });
});

describe('homepage example: reconciliation and money', () => {
  it('integer cents for multiple quantities and awkward prices', () => {
    const rows = supervalu().map((r, i) => ({ ...r, price: [0.1, 0.29, 1.15, 4.35, 0.07, 19.99, 2.68, 3.3, 0.57, 1.1, 0.33, 0.2][i] }));
    const e = build(rows);
    expect(e.lines[0].lineCents).toBe(20);              // 2 x 10c
    expect(e.lines[11].lineCents).toBe(40);             // 2 x 20c
    expect(Number.isInteger(e.subtotalCents)).toBe(true);
    expect(e.subtotalCents).toBe(sumIncluded(e));
    expect(e.subtotal).toBe(e.subtotalCents! / 100);
  });

  it('a fully confirmed basket gives a complete total', () => {
    const rows = supervalu().map((r, i) => i === 9 ? { ...r, store_product_name: 'SuperValu Onions (1 kg)' } : i === 10 ? { ...r, store_product_name: 'SuperValu Broccoli' } : r);
    const e = build(rows);
    expect(e.pricedCount).toBe(12);
    expect(e.total).toBe(e.subtotal);
    expect(e.conditionalTotalCents).toBeNull();
  });

  it('a partially priced basket never claims a total, and a missing price is never zero', () => {
    const e = build(supervalu().slice(0, 8));
    expect(e.unpricedCount).toBe(4);
    expect(e.total).toBeNull();
    expect(e.conditionalTotalCents).toBeNull();
    expect(e.lines.filter(l => l.status === 'unpriced').every(l => l.lineCents === null && l.alternativeCents === null)).toBe(true);
  });

  it('no prices: no store, no amounts', () => {
    const e = buildHomepageExample([], now, new Map());
    expect(e.store).toBeNull();
    expect(e.subtotal).toBeNull();
    expect(e.lines.every(l => l.status === 'unpriced' && l.lineCents === null)).toBe(true);
  });

  it('expired and future observations are unpriced', () => {
    expect(build(supervalu().map(r => ({ ...r, observed_at: '2026-12-20T11:00:00Z' }))).store).toBeNull();
    expect(build(supervalu().map(r => ({ ...r, observed_at: '2026-12-29T11:00:00Z' }))).store).toBeNull();
  });

  it('an offer whose sharing was not checked is not confirmed', () => {
    const rows = supervalu();
    const sharing = sharingFor(rows);
    sharing.delete(skuKey('supervalu', 'supervalu1'));
    const e = buildHomepageExample(rows, now, sharing);
    expect(e.lines[1].decision).toEqual({ kind: 'ambiguous', reasons: ['sku_sharing_unchecked'] });
  });

  it('two offers for one product at one retailer are ambiguous, never "the first"', () => {
    const e = build([...supervalu(), row(1, { store_product_id: 'supervalu-1b', store_sku: 'supervalu1b', store_product_name: 'SuperValu Carrots (500 g)' })]);
    expect(e.lines[1].status).toBe('excluded');
  });

  it('uses the oldest confirmed observation, not an excluded or pending one', () => {
    const rows = supervalu().map((r, i) => i === 4 ? { ...r, observed_at: '2026-12-26T09:00:00Z' } : i === 9 ? { ...r, observed_at: '2026-12-24T09:00:00Z' } : r);
    const e = build(rows);
    expect(e.oldestCheck).toBe('2026-12-26T09:00:00Z');
    expect(summariseExample(e, 'fresh', 0).checked).toBe('Oldest price checked 26 December');
  });
});

describe('retailer selection and cross-retailer invariance', () => {
  it('chooses the retailer with the most confirmed products, never mixing retailers', () => {
    const tesco = HOMEPAGE_EXAMPLE_ITEMS.slice(0, 5).map((_, i) => row(i, { store: 'tesco', price: 0.1, store_product_name: SUPERVALU[i][0].replace('SuperValu', 'Tesco') }));
    const e = build([...supervalu(), ...tesco]);
    expect(e.store).toBe('supervalu');
    expect(e.lines.filter(l => l.offer).every(l => l.offer!.storeProductId.startsWith('supervalu-'))).toBe(true);
  });

  it('a SuperValu line decision is unchanged when another retailer offer is added, removed or expires', () => {
    const base = build(supervalu()).lines.map(l => l.decision);
    const withTesco = [...supervalu(), row(0, { store: 'tesco', store_product_name: 'Tesco Whole Milk 2 Litre', price: 2.19 })];
    expect(build(withTesco).lines.map(l => l.decision)).toEqual(base);
    expect(build(withTesco.map(r => r.store === 'tesco' ? { ...r, observed_at: '2026-12-10T00:00:00Z' } : r)).lines.map(l => l.decision)).toEqual(base);
    expect(build(supervalu()).lines.map(l => l.decision)).toEqual(base);
  });

  it('purchase eligibility never makes an own-label line an exact cross-retailer match; comparison output is unchanged', () => {
    const rows = [...supervalu(), row(0, { store: 'tesco', store_product_name: 'Tesco Whole Milk 2 Litre', price: 2.19 }),
      row(2, { store: 'dunnes', store_product_name: 'Dunnes Stores Basmati Rice 1kg', price: 1.59 })];
    const e = build(rows);
    expect(e.lines[0].status).toBe('included');
    expect(e.lines[0].crossStore).toBe('not_comparable');
    expect(e.lines[2].crossStore).toBe('not_comparable');
    // The comparison layer itself, called directly, still says what it said before purchase eligibility existed.
    const milk = classifyOfferGroup([{ store: 'supervalu', storeProductId: 'supervalu-0', name: SUPERVALU[0][0], price: 2.25 },
      { store: 'tesco', storeProductId: 'tesco-0', name: 'Tesco Whole Milk 2 Litre', price: 2.19 }], [], now);
    expect(milk).toEqual({ supervalu: 'not_comparable', tesco: 'not_comparable' });
    const basket = compareBasket([{ id: 'milk', quantity: 2, offers: [{ store: 'supervalu', storeProductId: 'supervalu-0', name: SUPERVALU[0][0], price: 2.25 },
      { store: 'tesco', storeProductId: 'tesco-0', name: 'Tesco Whole Milk 2 Litre', price: 2.19 }] }], ['supervalu', 'tesco'], [], now);
    expect(basket.basis).toBe('incomplete');
    expect(basket.cheapestVerified).toBeNull();
    expect(basket.stores.every(s => s.verifiedExactTotal === null && s.differentProductLines === 1)).toBe(true);
    // Shared weekly-shop totals (ShopBuilder, weekly shop) keep their comparison-based exclusion until PR 2b.
    const catalogue = buildShopCatalogue(rows, now);
    const items: WeeklyItem[] = HOMEPAGE_EXAMPLE_ITEMS.map(item => ({ ...item, offers: catalogue.find(c => c.id === item.id)?.offers ?? {} }));
    const sv = weeklyShopTotals(items, Object.fromEntries(items.map(i => [i.id, i.quantity]))).find(t => t.store === 'supervalu')!;
    expect(sv.excludedComparisonCount).toBe(2);
    expect(sv.verifiedExactTotal).toBeNull();
  });
});

describe('homepage rendering', () => {
  const render = (e: ReturnType<typeof build>, freshness: 'fresh' | 'stale' | 'unavailable' = 'fresh', ageMs: number | null = 0) =>
    renderToStaticMarkup(createElement(ProductProofContent, { example: e, freshness, ageMs }));

  it('communicates the confirmed subtotal, coverage, approvals and the conditional total', () => {
    const e = build(supervalu());
    const html = render(e);
    expect(html).toContain('Your SuperValu shop');
    expect(html).toContain('10 of 12 products priced');
    expect(html).toContain('2 products need your approval');
    expect(html).toContain('SuperValu Organic Onions (1 kg) — €1.80');
    expect(html).toContain('SuperValu Broccoli  (350 g) — €1.75');
    expect(html).toContain('Confirmed subtotal');
    expect(html).toContain(`€${e.subtotal!.toFixed(2)}`);
    expect(html).toContain('€36.35 if both alternatives are accepted');
    expect(html).toContain('conditional on your approval');
    expect(html).toContain('This subtotal counts only the 10 confirmed products across the whole example');
    expect(html).toContain('this is not a comparison between supermarkets');
    expect(html).toContain('Needs your approval: Organic, not the standard product requested');
  });

  it('every subtotal-style amount, collapsed or expanded, sums exactly to the confirmed subtotal', () => {
    const e = build(supervalu());
    const html = render(e);
    const amounts = [...html.matchAll(/data-line-amount="included"[^>]*>€([0-9.]+)</g)].map(m => Math.round(parseFloat(m[1]) * 100));
    expect(amounts).toHaveLength(10);
    expect(sumCents(amounts)).toBe(e.subtotalCents);
    // pending lines show "if approved", never a bare amount
    expect([...html.matchAll(/data-line-amount="needs_acceptance"[^>]*>([^<]+)</g)].map(m => m[1])).toEqual(['€1.80 if approved', '€1.75 if approved']);
  });

  it('with the shared-SKU conflict: no conditional total, cheddar explained', () => {
    const html = render(build(supervalu(), KILMEADEN_CONFLICT));
    expect(html).toContain('9 of 12 products priced');
    expect(html).toContain('1 product is not included');
    expect(html).not.toContain('if both alternatives are accepted');
    expect(html).toContain('linked to more than one catalogue product');
  });

  it('stale warning and unavailable state', () => {
    expect(render(build(supervalu()), 'stale', 45 * 60_000)).toContain('45 minutes ago and may be out of date');
    const html = render(buildHomepageExample([], now, new Map()), 'unavailable', null);
    expect(html).toContain('Prices unavailable');
    expect(html).not.toMatch(/€\d+\.\d\d/);
    expect(html).toContain('Make this shop yours');
  });
});
