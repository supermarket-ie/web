import type { ProductPrice } from './price-data';
import { shopBuilderPrompt } from './shop-builder';
import { classifyOfferGroup, type ComparisonType } from './comparison-policy';
import { WEEKLY_STORES, type WeeklyItem, type WeeklyStore } from './weekly-shop';
import { SHOP_PRICE_MAX_AGE_MS } from './shop-builder-catalogue';
import { confirmedPacks, purchaseEligibility, skuKey, type PurchaseDecision, type PurchaseOffer, type SkuSharingIndex } from './purchase-eligibility';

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

export type ExampleLineStatus = 'included' | 'needs_acceptance' | 'excluded' | 'unpriced';
export type ExampleLine = {
  id: string; name: string; quantity: number;
  /**
   * included: counted in the confirmed subtotal. needs_acceptance: a current alternative the shopper must approve
   * first. excluded: incompatible or identity not confirmable. unpriced: no current trusted price.
   */
  status: ExampleLineStatus;
  decision: PurchaseDecision;
  offer: { storeProductId: string; name: string; price: number; priceCents: number; observedAt: string } | null;
  /** Whole retail packs bought per requested unit (1 unless an accepted alternative needs more). */
  packs: number | null;
  ownLabel: boolean;
  /** Integer cents, included lines only. Never set for any other status. */
  lineCents: number | null;
  lineTotal: number | null;
  /** Integer cents the line would add if accepted (whole packs x quantity x price). needs_acceptance only. */
  alternativeCents: number | null;
  /**
   * Cross-retailer comparison status from the unchanged comparison policy, for information only. Purchase
   * eligibility never reads or writes it.
   */
  crossStore: ComparisonType | null;
};

const cents = (value: number) => Math.round(value * 100);

function trusted(row: ProductPrice) {
  return WEEKLY_STORES.includes(row.store as WeeklyStore) && row.relationship_type === 'exact' && row.freshness_state === 'fresh' &&
    !!row.store_product_id && !!row.store_product_name?.trim() && Number.isFinite(row.price);
}

/**
 * Builds the one-retailer example from single-store PURCHASE eligibility: a line counts when the retailer's own
 * product satisfies the request, whether or not other retailers sell an equivalent. Cross-retailer comparison
 * is not consulted. All money is integer cents.
 */
export function buildHomepageExample(prices: ProductPrice[], now: number, sharing: SkuSharingIndex) {
  const rows = prices.filter(trusted);
  const byProductStore = new Map<string, ProductPrice[]>();
  for (const row of rows) {
    const key = `${row.canonical_product_id}::${row.store}`;
    byProductStore.set(key, [...(byProductStore.get(key) ?? []), row]);
  }
  const offerFor = (id: string, store: WeeklyStore): PurchaseOffer | null | 'multiple' => {
    const found = byProductStore.get(`${id}::${store}`) ?? [];
    if (found.length > 1) return 'multiple';
    const row = found[0];
    return row ? { store, storeProductId: row.store_product_id!, sku: row.store_sku, title: row.store_product_name, priceCents: cents(row.price), observedAt: row.observed_at } : null;
  };
  const crossStoreFor = (id: string) => {
    const offers = WEEKLY_STORES.flatMap(store => (byProductStore.get(`${id}::${store}`) ?? []).slice(0, 1)
      .map(r => ({ store, storeProductId: r.store_product_id, name: r.store_product_name, price: r.price })));
    return offers.length ? classifyOfferGroup(offers, [], now) : {};
  };

  const linesFor = (store: WeeklyStore): ExampleLine[] => HOMEPAGE_EXAMPLE_ITEMS.map(item => {
    const offer = offerFor(item.id, store);
    const decision: PurchaseDecision = offer === 'multiple'
      ? { kind: 'ambiguous', reasons: ['shared_sku_conflict'] }
      : purchaseEligibility({ lineId: item.id, name: item.name, quantity: item.quantity }, offer,
          { now, sharing: offer ? sharing.get(skuKey(offer.store, offer.sku)) : undefined });
    const real = offer && offer !== 'multiple' ? offer : null;
    const packs = confirmedPacks(decision);
    const status: ExampleLineStatus = packs !== null ? 'included' : decision.kind === 'needs_acceptance' ? 'needs_acceptance'
      : decision.kind === 'unpriced' ? 'unpriced' : 'excluded';
    const lineCents = packs !== null && real ? real.priceCents * packs * item.quantity : null;
    const alternativeCents = decision.kind === 'needs_acceptance' && !decision.accepted && real
      ? real.priceCents * decision.conversion.packs * item.quantity : null;
    return {
      id: item.id, name: item.name, quantity: item.quantity, status, decision,
      offer: real ? { storeProductId: real.storeProductId, name: real.title, price: real.priceCents / 100, priceCents: real.priceCents, observedAt: real.observedAt } : null,
      packs: packs ?? (decision.kind === 'needs_acceptance' ? decision.conversion.packs : null),
      ownLabel: (decision.kind === 'eligible' || decision.kind === 'eligible_selected') && decision.ownLabel,
      lineCents, lineTotal: lineCents === null ? null : lineCents / 100, alternativeCents,
      crossStore: (crossStoreFor(item.id) as Record<string, ComparisonType>)[store] ?? null,
    };
  });

  // Most confirmed products, then lowest confirmed subtotal, then a stable order. One retailer only, never mixed.
  const candidates = WEEKLY_STORES.map(store => {
    const lines = linesFor(store);
    const included = lines.filter(line => line.status === 'included');
    return { store, lines, included: included.length, subtotalCents: included.reduce((sum, line) => sum + line.lineCents!, 0) };
  }).sort((a, b) => b.included - a.included || a.subtotalCents - b.subtotalCents || WEEKLY_STORES.indexOf(a.store) - WEEKLY_STORES.indexOf(b.store));
  const best = candidates[0];
  const store: WeeklyStore | null = best.included > 0 ? best.store : null;
  const lines = store ? best.lines : HOMEPAGE_EXAMPLE_ITEMS.map(item => ({
    id: item.id, name: item.name, quantity: item.quantity, status: 'unpriced' as const, decision: { kind: 'unpriced', reason: 'missing' } as PurchaseDecision,
    offer: null, packs: null, ownLabel: false, lineCents: null, lineTotal: null, alternativeCents: null, crossStore: null,
  }));

  const count = (status: ExampleLineStatus) => lines.filter(line => line.status === status).length;
  const included = lines.filter(line => line.status === 'included');
  const subtotalCents = included.reduce((sum, line) => sum + line.lineCents!, 0);
  const pending = lines.filter(line => line.status === 'needs_acceptance');
  // Shown only when accepting every remaining alternative would complete the basket with current prices.
  const conditionalTotalCents = store && pending.length > 0 && count('excluded') === 0 && count('unpriced') === 0 &&
    pending.every(line => line.alternativeCents !== null) ? subtotalCents + pending.reduce((sum, line) => sum + line.alternativeCents!, 0) : null;
  const dates = included.map(line => line.offer!.observedAt).sort((a, b) => Date.parse(a) - Date.parse(b));
  const requestedCount = lines.length;
  return {
    lines, store, requestedCount,
    pricedCount: included.length,
    needsAcceptanceCount: pending.length,
    excludedCount: count('excluded'),
    unpricedCount: count('unpriced'),
    missingCount: requestedCount - included.length,
    subtotalCents: included.length ? subtotalCents : null,
    subtotal: included.length ? subtotalCents / 100 : null,
    total: included.length === requestedCount && requestedCount > 0 ? subtotalCents / 100 : null,
    conditionalTotalCents,
    conditionalTotal: conditionalTotalCents === null ? null : conditionalTotalCents / 100,
    /** Oldest included observation: the conservative freshness of the confirmed subtotal. */
    oldestCheck: dates[0] ?? null,
    newestCheck: dates[dates.length - 1] ?? null,
    prompt: shopBuilderPrompt({ items: HOMEPAGE_EXAMPLE_ITEMS.map(item => ({ ...item, offers: {} })) as WeeklyItem[], adults: '2', children: '1', budget: '100', needs: '', completeWeek: false }),
  };
}
export type HomepageShopExample = ReturnType<typeof buildHomepageExample>;

/**
 * Independent check run before an example is published or displayed. Returns every problem found; an empty
 * array means the example is internally consistent and every priced line is still inside trusted expiry.
 */
export function validateHomepageExample(example: HomepageShopExample, now = Date.now()): string[] {
  const problems: string[] = [];
  if (!example.store || example.pricedCount === 0) problems.push('no priced items');
  if (example.lines.length !== HOMEPAGE_EXAMPLE_ITEMS.length || example.requestedCount !== example.lines.length) problems.push('line count');
  const fresh = (at: string | undefined) => { const t = Date.parse(at ?? ''); return Number.isFinite(t) && t <= now && t >= now - SHOP_PRICE_MAX_AGE_MS; };
  let sum = 0, included = 0, pendingSum = 0;
  for (const line of example.lines) {
    const price = line.offer?.priceCents;
    if (line.status === 'included') {
      included += 1;
      if (!line.offer || !Number.isInteger(price) || price! <= 0 || !line.packs || line.packs < 1) problems.push(`invalid included line ${line.id}`);
      else if (!fresh(line.offer.observedAt)) problems.push(`expired or future price ${line.id}`);
      else if (line.lineCents !== price! * line.packs * line.quantity) problems.push(`line amount ${line.id}`);
      sum += line.lineCents ?? 0;
    } else {
      if (line.lineCents !== null || line.lineTotal !== null) problems.push(`amount on non-included line ${line.id}`);
      if (line.status === 'needs_acceptance') {
        if (!line.offer || !fresh(line.offer.observedAt) || line.alternativeCents !== price! * (line.packs ?? 0) * line.quantity) problems.push(`alternative amount ${line.id}`);
        pendingSum += line.alternativeCents ?? 0;
      } else if (line.alternativeCents !== null) problems.push(`alternative amount on ${line.status} line ${line.id}`);
    }
  }
  const pending = example.lines.filter(l => l.status === 'needs_acceptance').length;
  if (included !== example.pricedCount || pending !== example.needsAcceptanceCount ||
      example.pricedCount + example.needsAcceptanceCount + example.excludedCount + example.unpricedCount !== example.requestedCount) problems.push('counts');
  if (example.subtotalCents !== (included ? sum : null)) problems.push('subtotal does not reconcile');
  if ((example.total !== null) !== (included === example.requestedCount && included > 0)) problems.push('total completeness');
  if (example.total !== null && example.total !== example.subtotal) problems.push('total differs from subtotal');
  const conditionalAllowed = pending > 0 && example.excludedCount === 0 && example.unpricedCount === 0;
  if (example.conditionalTotalCents !== null && (!conditionalAllowed || example.conditionalTotalCents !== sum + pendingSum)) problems.push('conditional total');
  return problems;
}
