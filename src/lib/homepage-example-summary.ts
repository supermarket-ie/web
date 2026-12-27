import type { HomepageShopExample, ExampleLine } from './homepage-shop-example';
import type { HomepageExampleFreshness } from './homepage-example-snapshot';
import type { OfferExclusion } from './weekly-shop';
import { WEEKLY_STORE_NAMES } from './weekly-shop';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
export const longDate = (value: string) =>
  new Intl.DateTimeFormat('en-IE', { day: 'numeric', month: 'long', timeZone: 'Europe/Dublin' }).format(new Date(value));
const dublinDay = (value: string) =>
  new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Europe/Dublin' }).format(new Date(value));

export const EXCLUSION_LABELS: Record<OfferExclusion | 'unpriced', string> = {
  different_pack: 'Different pack size, excluded from subtotal',
  not_comparable: 'Not matched to the same product at other stores, excluded from subtotal',
  unpriced: 'No current price, excluded from subtotal',
};
export const lineExclusionLabel = (line: ExampleLine) =>
  line.status === 'excluded' ? EXCLUSION_LABELS[line.exclusion ?? 'not_comparable'] : line.status === 'unpriced' ? EXCLUSION_LABELS.unpriced : null;

export const BASIS_LABELS = {
  verified_exact: 'Verified exact match',
  alternative: 'Similar product',
  unverified: 'Not yet verified against another store',
  single_retailer: 'Sold at one retailer only',
} as const;

/**
 * All wording derived from one example, so the collapsed list, the expanded list and the total block can never
 * describe different baskets.
 */
export function summariseExample(example: HomepageShopExample, freshness: HomepageExampleFreshness, ageMs: number | null) {
  const priced = example.pricedCount, requested = example.requestedCount;
  const complete = example.total !== null;
  const excluded = example.excludedCount + example.unpricedCount;
  const reasons = [
    example.lines.filter(l => l.exclusion === 'different_pack').length && `${example.lines.filter(l => l.exclusion === 'different_pack').length} different pack`,
    example.lines.filter(l => l.exclusion === 'not_comparable').length && `${example.lines.filter(l => l.exclusion === 'not_comparable').length} not matched across stores`,
    example.unpricedCount && `${example.unpricedCount} without a current price`,
  ].filter(Boolean).join(', ');
  const sameDay = example.oldestCheck && example.newestCheck && dublinDay(example.oldestCheck) === dublinDay(example.newestCheck);
  const { basisCounts: b } = example;
  const notes: string[] = [];
  if (b.unverified) notes.push(`${plural(b.unverified, 'price is', 'prices are')} not yet verified against another store`);
  if (b.singleRetailer) notes.push(`${plural(b.singleRetailer, 'product is', 'products are')} sold at one retailer only`);
  if (b.alternative) notes.push(`${plural(b.alternative, 'product is a', 'products are')} similar ${b.alternative === 1 ? 'product' : 'products'}`);
  const unavailable = freshness === 'unavailable' || !example.store;
  return {
    unavailable,
    retailer: example.store ? WEEKLY_STORE_NAMES[example.store] : null,
    pill: unavailable ? 'Prices unavailable' : WEEKLY_STORE_NAMES[example.store!],
    coverage: unavailable ? null : `${priced} of ${requested} items priced`,
    exclusion: !unavailable && excluded > 0 ? `${plural(excluded, 'item', 'items')} excluded from subtotal${reasons ? ` (${reasons})` : ''}` : null,
    checked: example.oldestCheck ? `${sameDay ? 'Prices checked' : 'Oldest price checked'} ${longDate(example.oldestCheck)}` : null,
    totalLabel: complete ? 'Example shop total' : 'Priced items subtotal',
    scope: unavailable ? null : complete
      ? `This total counts all ${requested} items in the example, including those under “See the rest of this shop”.`
      : `This subtotal counts only the ${priced} eligible priced ${priced === 1 ? 'item' : 'items'} across the whole example, including any under “See the rest of this shop”. The other ${excluded} ${excluded === 1 ? 'is' : 'are'} not counted.`,
    note: unavailable
      ? 'Current prices could not be loaded just now, so no total is shown. These are the products in the example; please try again shortly.'
      : complete ? 'Every product in this example is included in the total.'
        : 'Excluded items are not counted, so the full cost of this example is not confirmed.',
    verification: !unavailable && notes.length ? `${notes.join('; ')}.` : null,
    warning: freshness === 'stale' && ageMs !== null
      ? `These prices were last refreshed ${Math.max(1, Math.round(ageMs / 60_000))} minutes ago and may be out of date.` : null,
    remaining: Math.max(0, requested - 6),
  };
}
