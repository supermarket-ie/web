import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { buildHomepageExample, HOMEPAGE_EXAMPLE_ITEMS } from '../homepage-shop-example';
import { skuKey, type SkuSharingIndex } from '../purchase-eligibility';
import type { ProductPrice } from '../price-data';
import { fromHomepageExample, validateBasketView } from '../ui-v1/example-basket';
import { ExampleBasket } from '@/components/ui-v1/example/ExampleBasket';
import { MatchStatus, MATCH_STATUS_KINDS } from '@/components/ui-v1/MatchStatus';
import { PlannerCompactSSRShell } from '@/components/PlannerSSRShell';
// The UI adapter over the merged PR #476 builder. Figures are computed from the builder's own output; the only
// constants are the 28 Dec live-shaped input prices and titles.
const now = Date.parse('2026-12-28T12:00:00Z');
const observed = '2026-12-28T06:41:00Z';
const SUPERVALU: Array<[string, number]> = [
  ['SuperValu Fresh Irish Whole Milk (2 L)', 2.25], ['SuperValu Carrots (1 kg)', 0.49], ['SuperValu Basmati Rice  (1 kg)', 1.59],
  ['Fairy Max Power Lemon Washing Up Liquid (660 ml)', 4.25], ['Colgate Cavity Protection Toothpaste (75 ml)', 2.49],
  ['Andrex Complete Clean Toilet Tissue (4 Roll)', 3.95], ['Kerrygold Irish Creamery Salted Butter (400 g)', 4.99],
  ['Kilmeaden Fully Mature White Cheddar Block (200 g)', 3.75], ['Weetabix 24 Pack (430 g)', 4.79],
  ['SuperValu Organic Onions (1 kg)', 1.8], ['SuperValu Broccoli  (350 g)', 1.75], ['SuperValu Chopped Tomatoes (400 g)', 1.0],
];
const rows = (): ProductPrice[] => HOMEPAGE_EXAMPLE_ITEMS.map((item, i) => ({
  store_product_id: `supervalu-${i}`, canonical_product_id: item.id, canonical_name: item.name, category: 'Household', store: 'supervalu',
  price: SUPERVALU[i][1], was_price: null, on_promotion: false, store_product_name: SUPERVALU[i][0], store_sku: `supervalu${i}`, store_url: null,
  observed_at: observed, source: 'direct', relationship_type: 'exact', freshness_state: 'fresh',
}));
const sharing = (prices: ProductPrice[], conflict = false): SkuSharingIndex => new Map(prices.map(r => {
  const key = skuKey(r.store, r.store_sku);
  const holders = [{ storeProductId: r.store_product_id!, productId: r.canonical_product_id, canonicalName: r.canonical_name }];
  if (conflict && r.store_sku === 'supervalu7') holders.push({ storeProductId: 'x', productId: 'other', canonicalName: 'Kilmeaden Mature White Block Cheddar Cheese 200g' });
  return [key, holders];
}));
const view = (conflict: boolean) => {
  const prices = rows();
  return fromHomepageExample(buildHomepageExample(prices, now, sharing(prices, conflict)), 'fresh', 0, { id: 'live', label: 'Live', provenance: 'live-snapshot' });
};
describe('UI example adapter over the #476 builder', () => {
  it('keeps unresolved and approval lines visible, out of the subtotal, and reconciles', () => {
    const v = view(true);
    expect(validateBasketView(v)).toEqual([]);
    const by = (s: string) => v.lines.filter(l => l.status === s);
    expect(v.confirmedCount).toBe(by('included').length);
    expect(v.approvalCount).toBe(by('needs_approval').length);
    expect(v.unresolvedCount).toBe(by('unresolved').length + by('incompatible').length + by('missing').length + by('expired').length);
    expect(v.confirmedCount + v.approvalCount + v.unresolvedCount).toBe(v.requestedCount);
    expect(v.subtotalCents).toBe(by('included').reduce((s, l) => s + l.lineCents!, 0));
    for (const l of [...by('unresolved'), ...by('needs_approval')]) expect(l.lineCents).toBeNull();
    expect(by('unresolved').map(l => l.requested)).toContain('Kilmeaden Fully Mature White Cheddar 200g');
    expect(v.conditionalTotalCents).toBeNull();
  });
  it('without the conflict the same rules confirm the cheddar and allow a conditional total', () => {
    const v = view(false);
    expect(validateBasketView(v)).toEqual([]);
    expect(v.lines.find(l => l.requested.startsWith('Kilmeaden'))!.status).toBe('included');
    expect(v.conditionalTotalCents).toBe(v.subtotalCents! + v.lines.filter(l => l.status === 'needs_approval').reduce((s, l) => s + l.alternativeCents!, 0));
  });
  it('renders the first three confirmed products, names what is not counted, and discloses the single-store basis', () => {
    const v = view(true);
    const html = renderToStaticMarkup(createElement(ExampleBasket, { view: v, visible: 3 }));
    const shown = html.split('<details')[0];
    expect((shown.match(/data-line-status="included"/g) ?? []).length).toBe(3);
    expect(shown).not.toMatch(/data-line-status="(needs_approval|unresolved|incompatible|missing|expired)"/);
    expect(html).toContain('data-testid="example-breakdown"');
    expect(html).toMatch(/Not counted: 2 need your approval; 1 not confirmed yet/);
    expect(html).toMatch(/SuperValu prices only, not a comparison between supermarkets/);
    expect(html).toContain(`Show ${v.requestedCount - 3} more products`);
    // Approval-needed and unresolved lines lead the expanded list.
    const rest = html.split('<details')[1];
    expect(rest.indexOf('data-line-status="needs_approval"')).toBeLessThan(rest.indexOf('data-line-status="included"'));
  });
  it('uses neutral styling for unresolved and excluded lines; red is not used for them', () => {
    const html = renderToStaticMarkup(createElement(ExampleBasket, { view: view(true) }));
    expect(html).not.toMatch(/text-sm-error-ink|bg-sm-error-bg/);
    for (const kind of MATCH_STATUS_KINDS) expect(renderToStaticMarkup(createElement(MatchStatus, { kind }))).not.toMatch(/error/);
  });
});
describe('compact agent server shell', () => {
  it('shows only the approved first presentation', () => {
    const html = renderToStaticMarkup(createElement(PlannerCompactSSRShell));
    expect(html).toContain('Build my list');
    expect((html.match(/<li /g) ?? []).length).toBe(3);
    for (const gone of ['Meet your supermarket agent', 'Ready when you are', 'Thousands of tracked', 'Ideas for your household shop', 'Checking today']) expect(html).not.toContain(gone);
  });
});
