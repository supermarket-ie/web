import type { HomepageShopExample, ExampleLine } from './homepage-shop-example';
import type { HomepageExampleFreshness } from './homepage-example-snapshot';
import type { Difference } from './purchase-eligibility';
import { WEEKLY_STORE_NAMES } from './weekly-shop';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const money = (cents: number) => `€${(cents / 100).toFixed(2)}`;
export const longDate = (value: string) =>
  new Intl.DateTimeFormat('en-IE', { day: 'numeric', month: 'long', timeZone: 'Europe/Dublin' }).format(new Date(value));
const dublinDay = (value: string) =>
  new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Europe/Dublin' }).format(new Date(value));

function differenceText(d: Difference): string {
  switch (d.kind) {
    case 'organic': return d.offered === 'yes' ? 'Organic, not the standard product requested' : 'Not stated as organic';
    case 'free_range': return d.offered === 'yes' ? 'Free-range, not the standard product requested' : 'Not stated as free-range';
    case 'fat': return d.offered === 'not stated' ? `Fat level not stated (requested ${d.requested?.replace('_', '-')})` : `${d.offered?.replace('_', '-')} rather than the standard product`;
    case 'maturity': return d.offered ? `${d.offered.replace('_', ' ')} grade` : 'Grade not stated';
    case 'variant': return d.offered ? `Variant: ${d.offered}` : `Requested variant (${d.requested}) not stated`;
    case 'brand': return `${d.offered} instead of ${d.requested}`;
    case 'pack': return d.requested ? `${d.offered ?? 'Pack not stated'} instead of ${d.requested}` : `${d.offered} pack; the request names no pack size`;
    case 'identity': return 'Different product';
    case 'selected_product_changed': return 'The product you chose has changed';
  }
}

/** One customer-facing reason per line that is not in the confirmed subtotal. */
export function lineNote(line: ExampleLine): string | null {
  const d = line.decision;
  if (d.kind === 'needs_acceptance') {
    const packs = d.conversion.packs > 1 ? ` (${d.conversion.packs} packs per item)` : '';
    return `Needs your approval: ${d.differences.map(differenceText).join('; ')}${packs}`;
  }
  if (d.kind === 'incompatible') return `Not included: ${d.differences.map(differenceText).join('; ')}`;
  if (d.kind === 'ambiguous') {
    if (d.reasons.includes('dietary_evidence_missing')) return 'Not included: suitability for your dietary needs is not confirmed';
    return 'Not included: this retailer product is linked to more than one catalogue product, so we cannot confirm it yet';
  }
  if (d.kind === 'unpriced') return d.reason === 'expired' ? 'Not included: the last checked price is too old' : 'Not included: no current price';
  return null;
}

/**
 * All wording derived from one example, so the collapsed list, the expanded list and the total block can never
 * describe different baskets.
 */
export function summariseExample(example: HomepageShopExample, freshness: HomepageExampleFreshness, ageMs: number | null) {
  const unavailable = freshness === 'unavailable' || !example.store;
  const retailer = example.store ? WEEKLY_STORE_NAMES[example.store] : null;
  const priced = example.pricedCount, requested = example.requestedCount;
  const complete = example.total !== null;
  const pending = example.lines.filter(line => line.status === 'needs_acceptance');
  const notIncluded = example.excludedCount + example.unpricedCount;
  const sameDay = example.oldestCheck && example.newestCheck && dublinDay(example.oldestCheck) === dublinDay(example.newestCheck);
  const ownLabel = example.lines.filter(line => line.ownLabel).length;
  return {
    unavailable,
    retailer,
    pill: unavailable ? 'Prices unavailable' : retailer!,
    heading: unavailable ? null : `Your ${retailer} shop`,
    coverage: unavailable ? null : `${priced} of ${requested} products priced`,
    approvals: unavailable || !pending.length ? null : `${plural(pending.length, 'product needs', 'products need')} your approval`,
    pendingItems: unavailable ? [] : pending.map(line => ({ id: line.id, name: line.offer!.name, amount: money(line.alternativeCents!) })),
    notIncluded: unavailable || !notIncluded ? null : `${plural(notIncluded, 'product is', 'products are')} not included`,
    checked: example.oldestCheck ? `${sameDay ? 'Prices checked' : 'Oldest price checked'} ${longDate(example.oldestCheck)}` : null,
    totalLabel: complete ? 'Example shop total' : 'Confirmed subtotal',
    conditional: unavailable || example.conditionalTotalCents === null ? null
      : `${money(example.conditionalTotalCents)} if ${pending.length === 1 ? 'the alternative is' : pending.length === 2 ? 'both alternatives are' : `all ${pending.length} alternatives are`} accepted`,
    scope: unavailable ? null : complete
      ? `This total counts all ${requested} products in the example, including those under “See the rest of this shop”.`
      : `This subtotal counts only the ${priced} confirmed ${priced === 1 ? 'product' : 'products'} across the whole example, including any under “See the rest of this shop”. The other ${requested - priced} ${requested - priced === 1 ? 'is' : 'are'} not counted.`,
    note: unavailable
      ? 'Current prices could not be loaded just now, so no total is shown. These are the products in the example; please try again shortly.'
      : complete ? 'Every product in this example is included in the total.'
        : pending.length && !notIncluded ? 'Approve or change the remaining products when you make this shop yours.'
          : 'The full cost of this example is not confirmed.',
    disclosure: unavailable ? null : `${retailer} prices only; this is not a comparison between supermarkets.${ownLabel ? ` ${plural(ownLabel, 'product is', 'products are')} ${retailer}’s own brand.` : ''}`,
    warning: freshness === 'stale' && ageMs !== null
      ? `These prices were last refreshed ${Math.max(1, Math.round(ageMs / 60_000))} minutes ago and may be out of date.` : null,
    remaining: Math.max(0, requested - 6),
  };
}
