import { hasProductIdentityConflict } from './shopping/product-identity';
import { SHOP_PRICE_MAX_AGE_MS } from './shop-builder-catalogue';
import { ATTRIBUTE_WORDS, productFingerprint, readAttributes, readBrand, readPack, significantTokens, withoutPack, type FatLevel, type Pack } from './purchase-attributes';

/**
 * SINGLE-STORE PURCHASE ELIGIBILITY.
 *
 * Answers one question: does this retailer product satisfy this shopping request at this retailer? It looks only
 * at the request and the one offer (plus the offer's own SKU-sharing facts). It never reads other retailers'
 * offers and never produces or changes a cross-retailer comparison status: being purchasable here says nothing
 * about being the same product as anything sold elsewhere. Cross-retailer exactness stays with
 * comparison-policy (classifyOfferGroup / compareBasket) and the pair-review ledger.
 */

export type DietaryClaim = 'gluten_free' | 'lactose_free' | 'dairy_free' | 'vegan' | 'vegetarian' | 'nut_free' | 'halal' | 'kosher';

export type PurchaseRequest = {
  lineId: string;
  /** What the shopper asked for, as a product description (normally the canonical product name). */
  name: string;
  quantity: number;
  /** Explicit shopper requirements. These are hard: never silently downgraded, never waived by a selection. */
  constraints?: { organic?: boolean; freeRange?: boolean; fat?: FatLevel; brand?: string; dietary?: DietaryClaim[] };
  /** The shopper picked this exact retailer product. The fingerprint binds the choice to the product as it was. */
  selected?: { storeProductId: string; fingerprint?: string };
  /** Alternatives the shopper accepted, bound to the product as it was and to the whole-pack quantity. */
  accepted?: Array<{ storeProductId: string; fingerprint: string; packs: number }>;
};

export type PurchaseOffer = {
  store: string;
  storeProductId: string;
  sku: string;
  title: string;
  priceCents: number;
  observedAt: string;
  /**
   * Reliable, product-specific dietary or allergen evidence (e.g. a retailer's structured claim). Titles are
   * never evidence. Nothing populates this yet, so any dietary constraint is currently unconfirmable.
   */
  dietaryEvidence?: Partial<Record<DietaryClaim, { source: string; checkedAt: string }>>;
};

/** Every catalogue record that holds the same retailer SKU at this retailer (including this offer's own record). */
export type SkuShare = { storeProductId: string; productId: string; canonicalName: string };
export const skuKey = (store: string, sku: string) => `${store.toLowerCase()}:${sku}`;
/** A key is present only when the sharing read covered it: a missing key means "not checked", never "not shared". */
export type SkuSharingIndex = Map<string, SkuShare[]>;

export type DifferenceKind = 'organic' | 'free_range' | 'fat' | 'variant' | 'maturity' | 'brand' | 'pack' | 'identity' | 'selected_product_changed';
export type Difference = { kind: DifferenceKind; requested: string | null; offered: string | null };
export type PackConversion = { packs: number; offeredPack: string | null; requestedPack: string | null; exact: boolean };
export type AmbiguityReason = 'shared_sku_conflict' | 'sku_sharing_unchecked' | 'dietary_evidence_missing';

export type PurchaseDecision =
  | { kind: 'eligible'; packs: 1; ownLabel: boolean }
  | { kind: 'eligible_selected'; packs: 1; ownLabel: boolean }
  | { kind: 'needs_acceptance'; differences: Difference[]; conversion: PackConversion; accepted: boolean }
  | { kind: 'incompatible'; differences: Difference[] }
  | { kind: 'unpriced'; reason: 'missing' | 'expired' }
  | { kind: 'ambiguous'; reasons: AmbiguityReason[]; conflictingRecords?: string[] };

/** Whether a decision's price counts in a confirmed subtotal, and with how many whole retail packs per unit. */
export function confirmedPacks(decision: PurchaseDecision): number | null {
  if (decision.kind === 'eligible' || decision.kind === 'eligible_selected') return 1;
  if (decision.kind === 'needs_acceptance' && decision.accepted) return decision.conversion.packs;
  return null;
}

const label = (pack: Pack): string | null => {
  const parts = [pack.count !== null ? `${pack.count} pack` : null,
    pack.measure ? `${pack.measure.amount >= 1000 ? `${pack.measure.amount / 1000} ${pack.measure.unit === 'g' ? 'kg' : 'L'}` : `${pack.measure.amount} ${pack.measure.unit}`}` : null];
  return parts.filter(Boolean).join(', ') || null;
};

type Match = { incompatible: Difference[]; differences: Difference[]; conversion: PackConversion; ownLabel: boolean };

/**
 * Compares a request description with a retailer title. Deterministic and title-based. A difference stated on
 * both sides that contradicts an explicit requirement is incompatible; an unrequested or unconfirmed material
 * difference needs the shopper's acceptance; absence of a word is never treated as a match for a requirement.
 */
export function matchProduct(requestName: string, title: string, constraints: PurchaseRequest['constraints'] = {}): Match {
  const want = readAttributes(requestName), have = readAttributes(title);
  const incompatible: Difference[] = [], differences: Difference[] = [];
  const yesNo = (v: boolean) => (v ? 'yes' : 'no');

  // Welfare and production attributes: an explicit requirement is never downgraded; an unrequested one is confirmed.
  for (const [kind, requested, offered] of [
    ['organic', constraints.organic ?? want.organic, have.organic],
    ['free_range', constraints.freeRange ?? want.freeRange, have.freeRange],
  ] as const) {
    if (requested && !offered) incompatible.push({ kind, requested: 'yes', offered: 'not stated' });
    else if (!requested && offered) differences.push({ kind, requested: yesNo(requested), offered: 'yes' });
  }

  const fat = constraints.fat ?? want.fat;
  if (fat && have.fat && fat !== have.fat) incompatible.push({ kind: 'fat', requested: fat, offered: have.fat });
  else if (fat && !have.fat) differences.push({ kind: 'fat', requested: fat, offered: 'not stated' });
  else if (!fat && have.fat && have.fat !== 'whole') differences.push({ kind: 'fat', requested: null, offered: have.fat });

  if (want.maturity && have.maturity && want.maturity !== have.maturity) incompatible.push({ kind: 'maturity', requested: want.maturity, offered: have.maturity });
  else if (want.maturity !== have.maturity) differences.push({ kind: 'maturity', requested: want.maturity, offered: have.maturity });

  const onlyWant = want.variants.filter(v => !have.variants.includes(v));
  const onlyHave = have.variants.filter(v => !want.variants.includes(v));
  if (onlyWant.length && onlyHave.length) incompatible.push({ kind: 'variant', requested: onlyWant.join(', '), offered: onlyHave.join(', ') });
  else if (onlyWant.length || onlyHave.length) differences.push({ kind: 'variant', requested: onlyWant.join(', ') || null, offered: onlyHave.join(', ') || null });

  // Brand: a named brand must be that brand; a generic request accepts any brand, including own-label.
  const brandOffered = readBrand(title);
  const brandWanted = constraints.brand ? { kind: 'brand' as const, name: constraints.brand.toLowerCase() } : readBrand(requestName);
  const offeredName = brandOffered.kind === 'brand' ? brandOffered.name : brandOffered.kind === 'own_label' ? `${brandOffered.retailer} own brand` : 'unknown brand';
  if (brandWanted.kind === 'brand' && !(brandOffered.kind === 'brand' && brandOffered.name === brandWanted.name)) {
    differences.push({ kind: 'brand', requested: brandWanted.name, offered: offeredName });
  } else if (brandWanted.kind === 'own_label' && !(brandOffered.kind === 'own_label' && brandOffered.retailer === brandWanted.retailer)) {
    differences.push({ kind: 'brand', requested: `${brandWanted.retailer} own brand`, offered: offeredName });
  }

  // Pack: whole retail packs only. A stated count with an extra stated weight is not a contradiction.
  const rp = readPack(requestName), op = readPack(title);
  let conversion: PackConversion = { packs: 1, offeredPack: label(op), requestedPack: label(rp), exact: true };
  const packDiff = () => differences.push({ kind: 'pack', requested: label(rp), offered: label(op) });
  if (rp.measure && op.measure && rp.measure.unit !== op.measure.unit) {
    incompatible.push({ kind: 'pack', requested: label(rp), offered: label(op) });
  } else if (rp.count !== null && op.count !== null && rp.count !== op.count) {
    const packs = Math.ceil(rp.count / op.count);
    conversion = { ...conversion, packs, exact: packs * op.count === rp.count };
    packDiff();
  } else if (rp.measure && op.measure && (rp.measure.amount !== op.measure.amount || rp.multipack !== op.multipack)) {
    const packs = Math.max(1, Math.ceil(rp.measure.amount / op.measure.amount));
    conversion = { ...conversion, packs, exact: packs * op.measure.amount === rp.measure.amount };
    packDiff();
  } else if ((rp.measure && !op.measure && !(rp.count !== null && rp.count === op.count)) ||
             (rp.count !== null && op.count === null) ||
             (!rp.measure && rp.count === null && (op.measure || op.count !== null))) {
    // One side states a pack the other does not: never assumed to be the same pack.
    conversion = { ...conversion, exact: false };
    packDiff();
  }

  // Existing identity contradictions (produce type, species, salted/unsalted, fresh/frozen, ...), packs removed
  // because the pack rules above decide pack questions.
  if (hasProductIdentityConflict(withoutPack(requestName), withoutPack(title))) incompatible.push({ kind: 'identity', requested: requestName, offered: title });
  else {
    // What the product is, by name: every word the request uses to say what it is must appear in the offer. No
    // shared word at all (carrots vs parsnips, carrots vs rice) is a different product; some missing words need the
    // shopper's confirmation. Matching pack sizes never make different products the same.
    const wanted = [...significantTokens(requestName)].filter(w => !ATTRIBUTE_WORDS.has(w));
    const offered = significantTokens(title);
    const missing = wanted.filter(w => !offered.has(w));
    if (wanted.length && missing.length === wanted.length) incompatible.push({ kind: 'identity', requested: requestName, offered: title });
    else if (missing.length) differences.push({ kind: 'identity', requested: missing.join(', '), offered: null });
  }

  return { incompatible, differences, conversion, ownLabel: brandOffered.kind === 'own_label' };
}

/**
 * Every word a record uses to say what its product is appears in the retailer title (see significantTokens).
 * Retailer titles often add neutral detail ("Block", a brand strapline); extra words that change the product
 * (variants, maturity, fat, organic) are caught by matchProduct.
 */
export function describedBy(recordName: string, title: string): boolean {
  const words = significantTokens(recordName), offered = significantTokens(title);
  return words.size > 0 && [...words].every(w => offered.has(w));
}

export type PurchaseContext = {
  now: number;
  /**
   * The records holding this offer's (store, sku), from a read that actually ran. `undefined` means the
   * sharing check did not run for this SKU, which is treated as unconfirmed, never as "not shared".
   */
  sharing: SkuShare[] | undefined;
};

export function purchaseEligibility(request: PurchaseRequest, offer: PurchaseOffer | null, ctx: PurchaseContext): PurchaseDecision {
  if (!offer || !Number.isInteger(offer.priceCents) || offer.priceCents <= 0) return { kind: 'unpriced', reason: 'missing' };
  const observed = Date.parse(offer.observedAt);
  if (!Number.isFinite(observed) || observed > ctx.now || observed < ctx.now - SHOP_PRICE_MAX_AGE_MS) return { kind: 'unpriced', reason: 'expired' };

  // Hard dietary and allergen constraints: positive, product-specific evidence only. Nothing overrides this.
  const dietary = request.constraints?.dietary ?? [];
  const unproven = dietary.filter(claim => {
    const evidence = offer.dietaryEvidence?.[claim];
    const checked = evidence ? Date.parse(evidence.checkedAt) : NaN;
    return !evidence || !evidence.source?.trim() || !Number.isFinite(checked) || checked > ctx.now;
  });
  if (unproven.length) return { kind: 'ambiguous', reasons: ['dietary_evidence_missing'] };

  // Trusted mapping: a SKU held by several records is unresolved when any other record describes a different
  // product. Consistent duplicates (records that all describe this product) are not treated as wrong.
  if (!ctx.sharing) return { kind: 'ambiguous', reasons: ['sku_sharing_unchecked'] };
  const others = ctx.sharing.filter(share => share.storeProductId !== offer.storeProductId);
  const conflicting = others.filter(share => {
    // A co-holder we cannot name cannot be shown to agree with the offer: always a conflict.
    if (!share.canonicalName.trim()) return true;
    // A consistent duplicate is fully described by the offer's title. A record naming anything the title does not
    // (parsnips vs carrots, basmati rice vs carrots, red onions vs onions) is a different product, even when the
    // pack sizes match; a title adding a variant the record lacks (onions vs red onions) is caught just below.
    if (!describedBy(share.canonicalName, offer.title)) return true;
    const m = matchProduct(share.canonicalName, offer.title);
    return m.incompatible.length > 0 || m.differences.length > 0;
  });
  if (conflicting.length) return { kind: 'ambiguous', reasons: ['shared_sku_conflict'], conflictingRecords: conflicting.map(c => c.canonicalName) };

  const match = matchProduct(request.name, offer.title, request.constraints);
  // Explicit requirements are hard even when the shopper selected the product.
  const explicit = request.constraints ?? {};
  const hard = match.incompatible.filter(d => (d.kind === 'organic' && explicit.organic) || (d.kind === 'free_range' && explicit.freeRange) || (d.kind === 'fat' && explicit.fat));

  if (request.selected?.storeProductId === offer.storeProductId) {
    if (hard.length) return { kind: 'incompatible', differences: hard };
    if (request.selected.fingerprint && request.selected.fingerprint !== productFingerprint(offer.title)) {
      return { kind: 'needs_acceptance', differences: [{ kind: 'selected_product_changed', requested: null, offered: offer.title }],
        conversion: { packs: 1, offeredPack: match.conversion.offeredPack, requestedPack: null, exact: true }, accepted: false };
    }
    return { kind: 'eligible_selected', packs: 1, ownLabel: match.ownLabel };
  }
  if (match.incompatible.length) return { kind: 'incompatible', differences: match.incompatible };
  if (match.differences.length) {
    const fingerprint = productFingerprint(offer.title);
    const accepted = (request.accepted ?? []).some(a => a.storeProductId === offer.storeProductId && a.fingerprint === fingerprint && a.packs === match.conversion.packs);
    return { kind: 'needs_acceptance', differences: match.differences, conversion: match.conversion, accepted };
  }
  return { kind: 'eligible', packs: 1, ownLabel: match.ownLabel };
}
