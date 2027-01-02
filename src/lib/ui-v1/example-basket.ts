import { buildHomepageExample, HOMEPAGE_EXAMPLE_ITEMS, type ExampleLine, type HomepageShopExample } from '@/lib/homepage-shop-example';
import { lineNote } from '@/lib/homepage-example-summary';
import { skuKey, type SkuSharingIndex } from '@/lib/purchase-eligibility';
import type { ProductPrice } from '@/lib/price-data';
import { WEEKLY_STORE_NAMES, type WeeklyStore } from '@/lib/weekly-shop';
import type { ComparisonType } from '@/lib/comparison-policy';
import { FIXTURE_A_OFFERS } from './fixtures/example-18dec';
import { packText } from './pack-text';

/**
 * Presentation view of an example basket. The UI renders ONLY this shape; it never decides eligibility or
 * prices. Views come from the authoritative builder (PR #475, on main) or from typed fixtures that mirror the
 * PR #476 purchase-eligibility output and are checked by validateBasketView. Money is integer cents.
 */
export type ExampleLineStatus = 'included' | 'accepted' | 'needs_approval' | 'unresolved' | 'incompatible' | 'missing' | 'expired';
export type ExampleLineView = {
  id: string; requested: string; product: string | null; pack: string | null; category: string | null;
  quantity: number; packs: number; priceCents: number | null;
  /** Counted amount (included or accepted lines only). */
  lineCents: number | null;
  /** What the line would add if approved (needs_approval only). */
  alternativeCents: number | null;
  status: ExampleLineStatus; reason: string | null; ownBrand: boolean; observedAt: string | null;
  /** Cross-retailer comparison status, for information only. It never affects whether a line is counted. */
  crossStore?: ComparisonType | null;
};
export type ExampleBasketView = {
  id: 'live' | 'A' | 'B' | 'C' | 'D'; label: string;
  provenance: 'live-snapshot' | 'fixture'; dependsOn: string | null;
  retailer: WeeklyStore | null; retailerName: string | null;
  requestedCount: number; confirmedCount: number; approvalCount: number; unresolvedCount: number;
  subtotalCents: number | null; conditionalTotalCents: number | null; complete: boolean;
  checkedAt: string | null; freshness: 'fresh' | 'stale' | 'unavailable'; ageMs: number | null;
  lines: ExampleLineView[];
  /** Plain statement that the basket is one store's prices, not a cross-store comparison. */
  disclosure?: string | null;
};

const COUNTED: ExampleLineStatus[] = ['included', 'accepted'];

/** Independent reconciliation check. An empty array means the view is internally consistent. */
export function validateBasketView(view: ExampleBasketView): string[] {
  const problems: string[] = [];
  let sum = 0, counted = 0, pending = 0, pendingSum = 0;
  for (const line of view.lines) {
    if (COUNTED.includes(line.status)) {
      counted += 1;
      if (!Number.isInteger(line.priceCents) || line.lineCents !== line.priceCents! * line.packs * line.quantity) problems.push(`line ${line.id}`);
      sum += line.lineCents ?? 0;
    } else if (line.lineCents !== null) problems.push(`amount on ${line.status} line ${line.id}`);
    if (line.status === 'needs_approval') {
      pending += 1;
      if (!Number.isInteger(line.priceCents) || line.alternativeCents !== line.priceCents! * line.packs * line.quantity) problems.push(`alternative ${line.id}`);
      pendingSum += line.alternativeCents ?? 0;
    } else if (line.alternativeCents !== null) problems.push(`alternative amount on ${line.status} line ${line.id}`);
    if ((line.status === 'missing' || line.status === 'expired') && line.priceCents !== null) problems.push(`price shown for ${line.status} ${line.id}`);
  }
  if (view.lines.length !== view.requestedCount || counted !== view.confirmedCount || pending !== view.approvalCount ||
      view.lines.length - counted - pending !== view.unresolvedCount) problems.push('counts');
  if (view.subtotalCents !== (counted ? sum : null)) problems.push('subtotal');
  if (view.complete !== (counted === view.requestedCount && counted > 0)) problems.push('complete');
  const conditionalAllowed = pending > 0 && counted + pending === view.requestedCount;
  if (view.conditionalTotalCents !== (conditionalAllowed ? sum + pendingSum : null)) problems.push('conditional');
  return problems;
}

/**
 * The authoritative single-store example (PR #475 snapshot with PR #476 purchase eligibility). Statuses map one
 * to one: included, needs_acceptance (needs_approval), excluded (unresolved when identity cannot be confirmed,
 * otherwise incompatible) and unpriced (missing or expired). Nothing is decided here; wording comes from the
 * decision that produced each line.
 */
export function fromHomepageExample(example: HomepageShopExample, freshness: ExampleBasketView['freshness'], ageMs: number | null,
  meta: { id: ExampleBasketView['id']; label: string; provenance: ExampleBasketView['provenance'] }): ExampleBasketView {
  const categories = new Map<string, string>(FIXTURE_A_OFFERS.map(o => [o.canonical_product_id, o.category]));
  const statusOf = (line: ExampleLine): ExampleLineStatus => {
    if (line.status === 'included') return 'included';
    if (line.status === 'needs_acceptance') return 'needs_approval';
    if (line.status === 'unpriced') return line.decision.kind === 'unpriced' && line.decision.reason === 'expired' ? 'expired' : 'missing';
    return line.decision.kind === 'ambiguous' ? 'unresolved' : 'incompatible';
  };
  const lines: ExampleLineView[] = example.lines.map(line => {
    const status = statusOf(line);
    const packs = line.packs ?? 1;
    return {
      id: line.id, requested: line.name, product: line.offer?.name ?? null, pack: packText(line.offer?.name ?? line.name),
      category: categories.get(line.id) ?? null, quantity: line.quantity, packs,
      priceCents: status === 'missing' || status === 'expired' ? null : line.offer?.priceCents ?? null,
      lineCents: line.status === 'included' ? line.lineCents : null,
      alternativeCents: line.status === 'needs_acceptance' ? line.alternativeCents : null,
      status, reason: lineReason(line), ownBrand: line.ownLabel, observedAt: line.offer?.observedAt ?? null,
      crossStore: line.crossStore,
    };
  });
  const counted = lines.filter(l => l.status === 'included');
  const pending = lines.filter(l => l.status === 'needs_approval');
  const retailerName = example.store ? WEEKLY_STORE_NAMES[example.store] : null;
  return {
    ...meta, dependsOn: null, retailer: example.store, retailerName,
    requestedCount: lines.length, confirmedCount: counted.length, approvalCount: pending.length, unresolvedCount: lines.length - counted.length - pending.length,
    subtotalCents: example.subtotalCents, conditionalTotalCents: example.conditionalTotalCents, complete: example.total !== null,
    checkedAt: example.oldestCheck, freshness: example.store ? freshness : 'unavailable', ageMs, lines,
    disclosure: retailerName ? `${retailerName} prices only, not a comparison between supermarkets.` : null,
  };
}
/** The customer-facing reason for a line that is not in the confirmed subtotal (from the decision that produced it). */
function lineReason(line: ExampleLine): string | null {
  const note = lineNote(line);
  return note ? note.replace(/^(Needs your approval|Not included): /, '') : null;
}
/** Fixture A: the original 18 Dec integrity data through the authoritative (#475 + #476) builder, re-based on `now`. */
export function fixtureA(now: number): ExampleBasketView {
  const newest = now - 6 * 3600_000;
  const prices: ProductPrice[] = FIXTURE_A_OFFERS.map(o => ({ ...o, was_price: null, on_promotion: false, store_url: null,
    observed_at: new Date(newest - o.age_ms).toISOString(), source: 'fixture', relationship_type: 'exact', freshness_state: 'fresh' }));
  // Every SKU is held only by its own record, so sharing never changes this fixture's result.
  const sharing: SkuSharingIndex = new Map(prices.map(r => [skuKey(r.store, r.store_sku), [{ storeProductId: r.store_product_id!, productId: r.canonical_product_id, canonicalName: r.canonical_name }]]));
  return fromHomepageExample(buildHomepageExample(prices, now, sharing), 'fresh', 0, { id: 'A', label: 'Fixture A: the 18 Dec integrity data through the #476 builder', provenance: 'fixture' });
}

// Fixtures B-D mirror PR #476 purchase-eligibility output for the 28 Dec SuperValu data. Values are data, not
// presentation rules: the UI shows whatever a view contains, and validateBasketView checks every one.
type Row = [requested: string, product: string, category: string, qty: number, priceCents: number, ownBrand: boolean];
const SV: Row[] = [
  ['Fresh Whole Milk 2L', 'SuperValu Fresh Irish Whole Milk (2 L)', 'dairy', 2, 225, true],
  ['Carrots 1kg', 'SuperValu Carrots (1 kg)', 'vegetables', 1, 49, true],
  ['Basmati Rice 1kg', 'SuperValu Basmati Rice (1 kg)', 'pasta-and-rice', 1, 159, true],
  ['Fairy Max Power Lemon Washing Up Liquid 660ml', 'Fairy Max Power Lemon Washing Up Liquid (660 ml)', 'household', 1, 425, false],
  ['Colgate Cavity Protection Toothpaste 75ml', 'Colgate Cavity Protection Toothpaste (75 ml)', 'personal-care', 1, 249, false],
  ['Andrex Complete Clean Toilet Tissue (4 Roll)', 'Andrex Complete Clean Toilet Tissue (4 Roll)', 'household', 1, 395, false],
  ['Kerrygold Irish Creamery Salted Butter 400g', 'Kerrygold Irish Creamery Salted Butter (400 g)', 'dairy', 1, 499, false],
  ['Kilmeaden Fully Mature White Cheddar 200g', 'Kilmeaden Fully Mature White Cheddar Block (200 g)', 'dairy', 1, 375, false],
  ['Weetabix 24 Pack', 'Weetabix 24 Pack (430 g)', 'breakfast', 1, 479, false],
  ['Onions 1kg', 'SuperValu Organic Onions (1 kg)', 'vegetables', 1, 180, true],
  ['Broccoli', 'SuperValu Broccoli (350 g)', 'vegetables', 1, 175, true],
  ['Chopped Tomatoes 400g', 'SuperValu Chopped Tomatoes (400 g)', 'tinned', 2, 100, true],
];
const REASONS: Record<number, string> = { 9: 'Organic instead of standard', 10: 'Confirm the 350 g pack' };

function pr476Fixture(id: 'B' | 'C' | 'D', label: string, now: number, status: (index: number) => ExampleLineStatus): ExampleBasketView {
  const observedAt = new Date(now - 6 * 3600_000).toISOString();
  const lines: ExampleLineView[] = SV.map(([requested, product, category, qty, price, ownBrand], i) => {
    const s = status(i);
    const counted = COUNTED.includes(s);
    return { id: HOMEPAGE_EXAMPLE_ITEMS[i].id, requested, product, pack: packText(product), category, quantity: qty, packs: 1, priceCents: price,
      lineCents: counted ? price * qty : null, alternativeCents: s === 'needs_approval' ? price * qty : null, status: s,
      reason: s === 'needs_approval' ? REASONS[i] : s === 'accepted' ? `Accepted: ${REASONS[i]?.toLowerCase()}` : s === 'unresolved'
        ? 'Linked to more than one catalogue product, so we cannot confirm it yet' : null,
      ownBrand, observedAt };
  });
  const counted = lines.filter(l => COUNTED.includes(l.status));
  const pending = lines.filter(l => l.status === 'needs_approval');
  const subtotal = counted.reduce((s, l) => s + l.lineCents!, 0);
  const conditional = pending.length > 0 && counted.length + pending.length === lines.length ? subtotal + pending.reduce((s, l) => s + l.alternativeCents!, 0) : null;
  return { id, label, provenance: 'fixture', dependsOn: 'PR #476 (single-store purchase eligibility)', retailer: 'supervalu', retailerName: 'SuperValu',
    requestedCount: lines.length, confirmedCount: counted.length, approvalCount: pending.length, unresolvedCount: lines.length - counted.length - pending.length,
    subtotalCents: counted.length ? subtotal : null, conditionalTotalCents: conditional, complete: counted.length === lines.length,
    checkedAt: observedAt, freshness: 'fresh', ageMs: 0, lines };
}
export const fixtureB = (now: number) => pr476Fixture('B', 'Fixture B: shared-SKU conflict (PR #476)', now, i => i === 7 ? 'unresolved' : i === 9 || i === 10 ? 'needs_approval' : 'included');
export const fixtureC = (now: number) => pr476Fixture('C', 'Fixture C: identity resolved (PR #476)', now, i => i === 9 || i === 10 ? 'needs_approval' : 'included');
export const fixtureD = (now: number) => pr476Fixture('D', 'Fixture D: both alternatives accepted (PR #476)', now, i => i === 9 || i === 10 ? 'accepted' : 'included');

export const EXAMPLE_FIXTURES = { A: fixtureA, B: fixtureB, C: fixtureC, D: fixtureD } as const;
export type ExampleFixtureId = keyof typeof EXAMPLE_FIXTURES;
