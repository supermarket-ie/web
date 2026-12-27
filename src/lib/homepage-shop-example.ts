import type { ProductPrice } from './price-data';
import { buildShopCatalogue, SHOP_PRICE_MAX_AGE_MS } from './shop-builder-catalogue';
import { shopBuilderPrompt } from './shop-builder';
import type { PairReview } from './comparison-policy';
import { WEEKLY_STORES, offerBasis, offerExclusion, weeklyShopTotals, type OfferBasis, type OfferExclusion, type WeeklyItem, type WeeklyStore } from './weekly-shop';

// A starting basket, not a claim about a complete week's food needs.
// Stable identities and quantities; prices always come from the trusted reader.
export const HOMEPAGE_EXAMPLE_ITEMS = [
  { id: 'fbf1ad4d-fecd-4303-9d12-0add3b6f6e6c', name: 'Fresh Whole Milk 2L', quantity: 2 },
  { id: 'b31f7611-3d30-4945-ae00-c3ba4011b2e5', name: 'Carrots 1kg', quantity: 1 },
  { id: '8c4c0e88-8c10-42ad-a858-6f7a96af7646', name: 'Basmati Rice 1kg', quantity: 1 },
  { id: '153316b3-ddda-4af4-90cb-4de2ebca26f9', name: 'Fairy Max Power Lemon Washing Up Liquid 660ml', quantity: 1 },
  { id: 'deb948db-7413-4a8b-bc46-2f6220f1bc70', name: 'Colgate Cavity Protection Toothpaste 75ml', quantity: 1 },
  { id: 'de5f4721-eefe-4c5c-bcc6-20ea63f22972', name: 'Andrex Complete Clean Toilet Tissue (4 Roll)', quantity: 1 },
  { id: 'b1ead794-7439-41c3-af84-38dbdb5c1b91', name: 'Kerrygold Irish Creamery Salted Butter 400g', quantity: 1 },
  { id: '5eeaa467-d7ca-45b1-993c-f50da50fa615', name: 'Kilmeaden Fully Mature White Cheddar 200g', quantity: 1 },
  { id: 'a9c3e972-f9bb-4752-9ff9-aeb27b4c170c', name: 'Weetabix 24 Pack', quantity: 1 },
  { id: 'd29cb96a-a7a9-4804-b898-4d03428a6cfe', name: 'Onions 1kg', quantity: 1 },
  { id: '0d9e4009-150e-48eb-aa6d-e1f800692b4f', name: 'Broccoli', quantity: 1 },
  { id: '92a236f1-40b9-4f42-8718-a003556df16a', name: 'Chopped Tomatoes 400g', quantity: 2 },
];

export type ExampleLineStatus = 'included' | 'excluded' | 'unpriced';
export type ExampleLine = {
  id: string; name: string; quantity: number;
  /** included: counted in the subtotal. excluded: the retailer sells something, but not a pack we can count. unpriced: no current trusted price. */
  status: ExampleLineStatus;
  exclusion: OfferExclusion | null;
  basis: OfferBasis | null;
  /** The retailer's product. Present for included and excluded lines so the customer can see what was found. */
  offer: { name: string; price: number; priceCents: number; observedAt: string } | null;
  /** Integer cents. Non-null only for an included line; an excluded or unpriced line never has an amount. */
  lineCents: number | null;
  lineTotal: number | null;
};

const cents = (value: number) => Math.round(value * 100);

/**
 * Builds the one-retailer example. Eligibility is decided once, by `offerExclusion` in weekly-shop, and the
 * same decision drives both the visible line amounts and the subtotal. All money is integer cents.
 */
export function buildHomepageExample(prices: ProductPrice[], now = Date.now(), reviews: PairReview[] = []) {
  const catalogue = new Map(buildShopCatalogue(prices, now, reviews).map(item => [item.id, item]));
  const items: WeeklyItem[] = HOMEPAGE_EXAMPLE_ITEMS.map(item => ({
    ...item, name: catalogue.get(item.id)?.name ?? item.name, offers: catalogue.get(item.id)?.offers ?? {},
  }));
  const quantities = Object.fromEntries(items.map(item => [item.id, item.quantity]));
  // Most complete single retailer, then subtotal, then a stable tie-break.
  // Never mix retailers into an apparently purchasable one-store total.
  const totals = weeklyShopTotals(items, quantities);
  const best = [...totals].sort((a, b) =>
    b.pricedCount - a.pricedCount || (a.subtotal ?? Infinity) - (b.subtotal ?? Infinity) ||
    WEEKLY_STORES.indexOf(a.store) - WEEKLY_STORES.indexOf(b.store))[0];
  const store: WeeklyStore | null = best.pricedCount ? best.store : null;
  const lines: ExampleLine[] = items.map(item => {
    const offer = store ? item.offers[store] : undefined;
    const exclusion = offer ? offerExclusion(offer) : null;
    const included = !!offer && !exclusion;
    const priceCents = offer ? cents(offer.price) : 0;
    const lineCents = included ? priceCents * item.quantity : null;
    return {
      id: item.id, name: item.name, quantity: item.quantity,
      status: included ? 'included' : offer ? 'excluded' : 'unpriced',
      exclusion, basis: included && store ? offerBasis(item, store) : null,
      offer: offer ? { name: offer.name, price: offer.price, priceCents, observedAt: offer.observedAt } : null,
      lineCents, lineTotal: lineCents === null ? null : lineCents / 100,
    };
  });
  const included = lines.filter(line => line.status === 'included');
  const subtotalCents = included.reduce((sum, line) => sum + line.lineCents!, 0);
  // The line items and the shared basket calculation must agree to the cent, or nothing is published.
  if (store && (best.pricedCount !== included.length || cents(best.subtotal ?? 0) !== subtotalCents)) {
    throw new Error('homepage example: line items do not reconcile with the basket calculation');
  }
  const dates = included.map(line => line.offer!.observedAt).sort((a, b) => Date.parse(a) - Date.parse(b));
  const count = (basis: OfferBasis) => included.filter(line => line.basis === basis).length;
  const requestedCount = lines.length;
  return {
    lines, store,
    requestedCount,
    pricedCount: included.length,
    excludedCount: lines.filter(line => line.status === 'excluded').length,
    unpricedCount: lines.filter(line => line.status === 'unpriced').length,
    missingCount: requestedCount - included.length,
    subtotalCents: included.length ? subtotalCents : null,
    subtotal: included.length ? subtotalCents / 100 : null,
    total: included.length === requestedCount && requestedCount > 0 ? subtotalCents / 100 : null,
    basisCounts: { verifiedExact: count('verified_exact'), alternative: count('alternative'), unverified: count('unverified'), singleRetailer: count('single_retailer') },
    /** Oldest included observation: the conservative freshness of the whole subtotal. */
    oldestCheck: dates[0] ?? null,
    newestCheck: dates[dates.length - 1] ?? null,
    prompt: shopBuilderPrompt({ items, adults: '2', children: '1', budget: '100', needs: '', completeWeek: false }),
  };
}
export type HomepageShopExample = ReturnType<typeof buildHomepageExample>;

/**
 * Independent check run before an example is published or displayed. Returns every problem found; an empty
 * array means the example is internally consistent and every included price is still inside trusted expiry.
 */
export function validateHomepageExample(example: HomepageShopExample, now = Date.now()): string[] {
  const problems: string[] = [];
  if (!example.store || example.pricedCount === 0) problems.push('no priced items');
  if (example.lines.length !== HOMEPAGE_EXAMPLE_ITEMS.length || example.requestedCount !== example.lines.length) problems.push('line count');
  let sum = 0, included = 0;
  for (const line of example.lines) {
    if (line.status === 'included') {
      included += 1;
      const price = line.offer?.priceCents;
      const observed = Date.parse(line.offer?.observedAt ?? '');
      if (!line.offer || !Number.isInteger(price) || price! <= 0 || line.exclusion !== null) problems.push(`invalid included line ${line.id}`);
      else if (!Number.isFinite(observed) || observed > now || observed < now - SHOP_PRICE_MAX_AGE_MS) problems.push(`expired or future price ${line.id}`);
      else if (line.lineCents !== price! * line.quantity) problems.push(`line amount ${line.id}`);
      sum += line.lineCents ?? 0;
    } else if (line.lineCents !== null || line.lineTotal !== null) problems.push(`amount on non-included line ${line.id}`);
  }
  if (included !== example.pricedCount || example.pricedCount + example.excludedCount + example.unpricedCount !== example.requestedCount) problems.push('counts');
  if (example.subtotalCents !== (included ? sum : null)) problems.push('subtotal does not reconcile');
  if ((example.total !== null) !== (included === example.requestedCount && included > 0)) problems.push('total completeness');
  if (example.total !== null && example.total !== example.subtotal) problems.push('total differs from subtotal');
  return problems;
}
