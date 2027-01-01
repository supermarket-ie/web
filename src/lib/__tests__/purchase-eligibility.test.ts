import { describe, expect, it } from 'vitest';
import { confirmedPacks, matchProduct, purchaseEligibility, type PurchaseOffer, type PurchaseRequest, type SkuShare } from '../purchase-eligibility';
import { productFingerprint, readAttributes, readBrand, readPack } from '../purchase-attributes';
import { classifyOfferGroup } from '../comparison-policy';

const now = Date.parse('2026-12-28T12:00:00Z');
const fresh = '2026-12-28T06:00:00Z';
let n = 0;
const offer = (title: string, patch: Partial<PurchaseOffer> = {}): PurchaseOffer => ({
  store: 'supervalu', storeProductId: `sp-${++n}`, sku: `sku-${n}`, title, priceCents: 225, observedAt: fresh, ...patch,
});
const request = (name: string, patch: Partial<PurchaseRequest> = {}): PurchaseRequest => ({ lineId: name, name, quantity: 1, ...patch });
/** The offer's SKU was checked and only its own record holds it. */
const own = (o: PurchaseOffer, canonicalName = 'own record'): SkuShare[] => [{ storeProductId: o.storeProductId, productId: 'p-own', canonicalName }];
const decide = (r: PurchaseRequest, o: PurchaseOffer | null, sharing?: SkuShare[] | 'unchecked') =>
  purchaseEligibility(r, o, { now, sharing: sharing === 'unchecked' ? undefined : sharing ?? (o ? own(o) : undefined) });

describe('pack parsing', () => {
  it('reads Weetabix 24 Pack (430 g) as 24 items weighing 430 g, satisfying "Weetabix 24 Pack"', () => {
    expect(readPack('Weetabix 24 Pack (430 g)')).toEqual({ count: 24, measure: { amount: 430, unit: 'g' }, multipack: false });
    expect(readPack('Weetabix 24 Pack')).toEqual({ count: 24, measure: null, multipack: false });
    expect(decide(request('Weetabix 24 Pack'), offer('Weetabix 24 Pack (430 g)')).kind).toBe('eligible');
    // a different count is not silently accepted
    const twelve = decide(request('Weetabix 24 Pack'), offer('Weetabix 12 Pack (215 g)'));
    expect(twelve.kind).toBe('needs_acceptance');
    expect(twelve.kind === 'needs_acceptance' && twelve.conversion.packs).toBe(2);
  });

  it('reads multipacks in either order and units in any spelling', () => {
    expect(readPack('Coca-Cola 6 x 330ml')).toEqual({ count: 6, measure: { amount: 1980, unit: 'ml' }, multipack: true });
    expect(readPack('Beans 200g x 4')).toEqual({ count: 4, measure: { amount: 800, unit: 'g' }, multipack: true });
    expect(readPack('Whole Milk 2 Litres').measure).toEqual({ amount: 2000, unit: 'ml' });
    expect(readPack('Rice (1 kg)').measure).toEqual({ amount: 1000, unit: 'g' });
  });

  it('a different unit (g vs ml) is incompatible, never converted', () => {
    expect(decide(request('Honey 340g'), offer('Honey 340ml')).kind).toBe('incompatible');
  });
});

describe('own-label and brand', () => {
  it('generic milk is satisfied by retailer own-label milk of the same pack and fat level', () => {
    const d = decide(request('Fresh Whole Milk 2L'), offer('SuperValu Fresh Irish Whole Milk (2 L)'));
    expect(d).toEqual({ kind: 'eligible', packs: 1, ownLabel: true });
  });

  it('an explicitly branded request is not silently replaced by own-label or another brand', () => {
    const ownLabel = decide(request('Kerrygold Irish Creamery Salted Butter 400g'), offer('SuperValu Salted Irish Butter (400 g)'));
    expect(ownLabel.kind).toBe('needs_acceptance');
    expect(ownLabel.kind === 'needs_acceptance' && ownLabel.differences.map(d => d.kind)).toContain('brand');
    const otherBrand = decide(request('Kerrygold Salted Butter 400g'), offer('Avonmore Salted Butter 400g'));
    expect(otherBrand.kind).toBe('needs_acceptance');
    expect(readBrand('Kerrygold Irish Creamery Salted Butter (400 g)')).toEqual({ kind: 'brand', name: 'kerrygold' });
    expect(decide(request('Kerrygold Salted Butter 400g'), offer('Kerrygold Irish Creamery Salted Butter (400 g)')).kind).toBe('eligible');
  });

  it('an explicit brand constraint applies even when the product name is generic', () => {
    expect(decide(request('Salted Butter 400g', { constraints: { brand: 'Kerrygold' } }), offer('SuperValu Salted Butter (400 g)')).kind).toBe('needs_acceptance');
  });
});

describe('material attributes', () => {
  it('organic onions need approval for a conventional request; conventional is never given for an organic request', () => {
    const organicOffered = decide(request('Onions 1kg'), offer('SuperValu Organic Onions (1 kg)'));
    expect(organicOffered.kind).toBe('needs_acceptance');
    expect(organicOffered.kind === 'needs_acceptance' && organicOffered.differences).toEqual([{ kind: 'organic', requested: 'no', offered: 'yes' }]);
    expect(decide(request('Organic Onions 1kg'), offer('SuperValu Onions (1 kg)')).kind).toBe('incompatible');
    expect(decide(request('Onions 1kg', { constraints: { organic: true } }), offer('SuperValu Onions (1 kg)')).kind).toBe('incompatible');
    expect(decide(request('Organic Onions 1kg'), offer('SuperValu Organic Onions (1 kg)')).kind).toBe('eligible');
  });

  it('whole milk is never replaced by low-fat, light or skimmed milk', () => {
    for (const title of ['SuperValu Low Fat Milk (2 L)', 'Avonmore Light Milk 2L', 'SuperValu Skimmed Milk 2L', 'SuperValu Semi Skimmed Milk 2L']) {
      expect(decide(request('Fresh Whole Milk 2L'), offer(title)).kind).toBe('incompatible');
    }
    // An unrequested light milk for a generic milk request needs approval.
    expect(decide(request('Milk 2L'), offer('SuperValu Light Milk 2L')).kind).toBe('needs_acceptance');
    expect(readAttributes('Semi Skimmed Milk').fat).toBe('semi_skimmed');
    // Fat level not stated on the offer cannot satisfy a stated requirement silently.
    expect(decide(request('Fresh Whole Milk 2L'), offer('SuperValu Fresh Irish Milk (2 L)')).kind).toBe('needs_acceptance');
  });

  it('free-range is never downgraded, and an unrequested free-range product needs approval', () => {
    expect(decide(request('Free Range Eggs 12 Pack'), offer('SuperValu Large Eggs 12 Pack')).kind).toBe('incompatible');
    expect(decide(request('Eggs 12 Pack'), offer('SuperValu Free Range Eggs 12 Pack')).kind).toBe('needs_acceptance');
    expect(decide(request('Free Range Eggs 12 Pack'), offer('SuperValu Free Range Large Eggs 12 Pack')).kind).toBe('eligible');
  });

  it('flavour and maturity variants are material', () => {
    expect(decide(request('Chopped Tomatoes 400g'), offer('SuperValu Chopped Tomatoes with Garlic (400 g)')).kind).toBe('needs_acceptance');
    expect(decide(request('Strawberry Yogurt 125g'), offer('Vanilla Yogurt 125g')).kind).toBe('incompatible');
    expect(decide(request('Kilmeaden Mature White Cheddar 200g'), offer('Kilmeaden Fully Mature White Cheddar Block (200 g)')).kind).toBe('incompatible');
  });

  it('a request that names no pack needs approval for a stated pack, and the whole-pack price is used', () => {
    const d = decide(request('Broccoli'), offer('SuperValu Broccoli (350 g)', { priceCents: 175 }));
    expect(d.kind).toBe('needs_acceptance');
    expect(d.kind === 'needs_acceptance' && d.conversion.packs).toBe(1);
  });
});

describe('dietary and allergen constraints', () => {
  it('a dietary constraint needs positive product-specific evidence; a title is never evidence', () => {
    const gf = offer('SuperValu Gluten Free White Bread 400g');
    const r = request('Gluten Free White Bread 400g', { constraints: { dietary: ['gluten_free'] } });
    expect(decide(r, gf)).toEqual({ kind: 'ambiguous', reasons: ['dietary_evidence_missing'] });
    // Neither an explicit selection nor an acceptance can override it.
    const fp = productFingerprint(gf.title);
    expect(decide({ ...r, selected: { storeProductId: gf.storeProductId, fingerprint: fp } }, gf).kind).toBe('ambiguous');
    expect(decide({ ...r, accepted: [{ storeProductId: gf.storeProductId, fingerprint: fp, packs: 1 }] }, gf).kind).toBe('ambiguous');
    // Evidence with no source or a future check date is not evidence.
    expect(decide(r, { ...gf, dietaryEvidence: { gluten_free: { source: ' ', checkedAt: fresh } } }).kind).toBe('ambiguous');
    expect(decide(r, { ...gf, dietaryEvidence: { gluten_free: { source: 'retailer allergen data', checkedAt: '2027-01-01T00:00:00Z' } } }).kind).toBe('ambiguous');
    // Reliable evidence lets the ordinary checks decide.
    expect(decide(r, { ...gf, dietaryEvidence: { gluten_free: { source: 'retailer allergen data', checkedAt: fresh } } }).kind).toBe('eligible');
  });
});

describe('shared retailer SKUs (fail towards ambiguity)', () => {
  const cheddar = offer('Kilmeaden Fully Mature White Cheddar Block (200 g)', { priceCents: 375 });
  const req = request('Kilmeaden Fully Mature White Cheddar 200g');

  it('is ambiguous when another record holding the SKU describes a different product (the live Kilmeaden case)', () => {
    const sharing = [...own(cheddar, 'Kilmeaden Fully Mature White Cheddar 200g'),
      { storeProductId: 'sp-other', productId: 'p-other', canonicalName: 'Kilmeaden Mature White Block Cheddar Cheese 200g' }];
    expect(decide(req, cheddar, sharing)).toEqual({ kind: 'ambiguous', reasons: ['shared_sku_conflict'], conflictingRecords: ['Kilmeaden Mature White Block Cheddar Cheese 200g'] });
    // Selecting it explicitly does not bypass an unresolved mapping conflict.
    expect(decide({ ...req, selected: { storeProductId: cheddar.storeProductId } }, cheddar, sharing).kind).toBe('ambiguous');
  });

  it('is not treated as wrong when every record holding the SKU describes the same product', () => {
    const sharing = [...own(cheddar), { storeProductId: 'sp-dup', productId: 'p-dup', canonicalName: 'Kilmeaden Fully Mature White Cheddar 200g' }];
    expect(decide(req, cheddar, sharing).kind).toBe('eligible');
  });

  it('is ambiguous when the sharing check did not run, or a sharing record has no name', () => {
    expect(decide(req, cheddar, 'unchecked')).toEqual({ kind: 'ambiguous', reasons: ['sku_sharing_unchecked'] });
    expect(decide(req, cheddar, [...own(cheddar), { storeProductId: 'x', productId: 'y', canonicalName: '' }]).kind).toBe('ambiguous');
  });

  it('flags the live Dunnes case: a "1L" record holding a 2 L SKU', () => {
    const dunnes = offer('Dunnes Stores Irish Whole Milk 2 Litres', { store: 'dunnes' });
    const sharing = [...own(dunnes, 'Fresh Whole Milk 2L'), { storeProductId: 'sp-1l', productId: 'p-1l', canonicalName: 'Fresh Whole Milk 1L' }];
    expect(decide(request('Fresh Whole Milk 2L'), dunnes, sharing).kind).toBe('ambiguous');
  });
});

describe('explicit selection, expiry and accepted alternatives', () => {
  it('an expired selected offer is unpriced; a missing price is never zero', () => {
    const o = offer('SuperValu Fresh Irish Whole Milk (2 L)', { observedAt: '2026-12-20T11:00:00Z' });
    expect(decide(request('Fresh Whole Milk 2L', { selected: { storeProductId: o.storeProductId } }), o)).toEqual({ kind: 'unpriced', reason: 'expired' });
    expect(decide(request('Fresh Whole Milk 2L'), null)).toEqual({ kind: 'unpriced', reason: 'missing' });
    expect(decide(request('Fresh Whole Milk 2L'), offer('x', { priceCents: 0 }))).toEqual({ kind: 'unpriced', reason: 'missing' });
    expect(confirmedPacks({ kind: 'unpriced', reason: 'missing' })).toBeNull();
  });

  it('accepted two 1 L cartons against a 2 L request: whole-pack quantity and combined price', () => {
    const carton = offer('SuperValu Fresh Whole Milk (1 L)', { priceCents: 130 });
    const r = request('Fresh Whole Milk 2L', { quantity: 2 });
    const pending = decide(r, carton);
    expect(pending.kind).toBe('needs_acceptance');
    expect(pending.kind === 'needs_acceptance' && pending.conversion).toEqual({ packs: 2, offeredPack: '1 L', requestedPack: '2 L', exact: true });
    expect(confirmedPacks(pending)).toBeNull();
    const fingerprint = productFingerprint(carton.title);
    const accepted = decide({ ...r, accepted: [{ storeProductId: carton.storeProductId, fingerprint, packs: 2 }] }, carton);
    const packs = confirmedPacks(accepted)!;
    expect(packs).toBe(2);
    expect(packs * r.quantity).toBe(4);                              // 4 cartons for 2 x 2 L
    expect(carton.priceCents * packs * r.quantity).toBe(520);        // EUR 5.20
    // Acceptance is bound to the product: a different carton, or a different pack count, is not accepted.
    expect(confirmedPacks(decide({ ...r, accepted: [{ storeProductId: carton.storeProductId, fingerprint: productFingerprint('SuperValu Fresh Whole Milk (500 ml)'), packs: 2 }] }, carton))).toBeNull();
    expect(confirmedPacks(decide({ ...r, accepted: [{ storeProductId: carton.storeProductId, fingerprint, packs: 1 }] }, carton))).toBeNull();
    // A price change keeps the acceptance and updates the amount.
    expect(confirmedPacks(decide({ ...r, accepted: [{ storeProductId: carton.storeProductId, fingerprint, packs: 2 }] }, { ...carton, priceCents: 140 }))).toBe(2);
  });

  it('a selected product whose pack changed must be confirmed again; an explicit attribute is still hard', () => {
    const o = offer('SuperValu Fresh Irish Whole Milk (1 L)');
    const was = productFingerprint('SuperValu Fresh Irish Whole Milk (2 L)');
    const d = decide(request('Fresh Whole Milk 2L', { selected: { storeProductId: o.storeProductId, fingerprint: was } }), o);
    expect(d.kind === 'needs_acceptance' && d.differences[0].kind).toBe('selected_product_changed');
    const conventional = offer('SuperValu Onions (1 kg)');
    expect(decide(request('Onions 1kg', { constraints: { organic: true }, selected: { storeProductId: conventional.storeProductId } }), conventional).kind).toBe('incompatible');
  });
});

describe('regression: explicitly selected SuperValu own-label whole milk 2 L', () => {
  const sv = offer('SuperValu Fresh Irish Whole Milk (2 L)', { priceCents: 225, storeProductId: 'sv-milk' });
  const r = request('Fresh Whole Milk 2L', { quantity: 2, selected: { storeProductId: 'sv-milk', fingerprint: productFingerprint(sv.title) } });
  const cents = (d: ReturnType<typeof decide>) => (confirmedPacks(d) ?? 0) * sv.priceCents * r.quantity;

  it('keeps the same purchase subtotal whether Tesco has no offer, an own-label offer, or an expired one, and never becomes exact', () => {
    const tesco = { store: 'tesco', storeProductId: 'tesco-milk', name: 'Tesco Whole Milk 2 Litre', price: 2.19 };
    const svOffer = { store: 'supervalu', storeProductId: 'sv-milk', name: sv.title, price: 2.25 };
    // A. SuperValu only.
    const a = decide(r, sv);
    // B. A different Tesco own-label milk is introduced. Purchase eligibility does not read it at all.
    const b = decide(r, sv);
    const comparisonB = classifyOfferGroup([svOffer, tesco], [], now);
    // C. The Tesco price expires: it simply drops out of the comparison input.
    const c = decide(r, sv);
    const comparisonC = classifyOfferGroup([svOffer], [], now);
    expect(a.kind).toBe('eligible_selected');
    expect([cents(a), cents(b), cents(c)]).toEqual([450, 450, 450]);
    expect(b).toEqual(a);
    expect(c).toEqual(a);
    // Own-label products of different retailers are never the same product, so never exact.
    expect(comparisonB.supervalu).toBe('not_comparable');
    // With one offer it is "exact" only in the trivial one-offer sense used by the comparison layer; it is never
    // a verified cross-retailer match, and the purchase decision carries no comparison status at all.
    expect(comparisonC.supervalu).toBe('exact_product');
    expect(JSON.stringify(a)).not.toMatch(/exact_product|verified/);
  });

  it('handles a change to the selected product independently: pack, variant and expiry', () => {
    expect(decide(r, { ...sv, title: 'SuperValu Fresh Irish Whole Milk (1 L)' }).kind).toBe('needs_acceptance');
    expect(decide(r, { ...sv, title: 'SuperValu Fresh Irish Light Milk (2 L)' }).kind).toBe('needs_acceptance');
    expect(decide(r, { ...sv, observedAt: '2026-12-20T11:00:00Z' })).toEqual({ kind: 'unpriced', reason: 'expired' });
  });
});

describe('matchProduct is deterministic', () => {
  it('returns the same result for the same inputs', () => {
    const one = matchProduct('Onions 1kg', 'SuperValu Organic Onions (1 kg)');
    for (let i = 0; i < 5; i++) expect(matchProduct('Onions 1kg', 'SuperValu Organic Onions (1 kg)')).toEqual(one);
  });
});

describe('regression: materially different products sharing a SKU or a pack size (review of PR #476)', () => {
  const carrots = offer('SuperValu Carrots (1 kg)', { priceCents: 59 });
  const onions = offer('SuperValu Onions (1 kg)', { priceCents: 129 });
  const redOnions = offer('SuperValu Red Onions (1 kg)', { priceCents: 149 });
  const coHolder = (o: PurchaseOffer, canonicalName: string): SkuShare[] => [...own(o, 'own record'), { storeProductId: `${o.storeProductId}-dup`, productId: 'p-other', canonicalName }];

  it('carrots vs parsnips: a co-holder of a different vegetable with the same pack size is a conflict', () => {
    const d = decide(request('Carrots 1kg'), carrots, coHolder(carrots, 'Parsnips 1kg'));
    expect(d).toEqual({ kind: 'ambiguous', reasons: ['shared_sku_conflict'], conflictingRecords: ['Parsnips 1kg'] });
  });
  it('carrots vs rice: a co-holder of an unrelated product with the same pack size is a conflict (own-label and branded)', () => {
    for (const name of ['Basmati Rice 1kg', 'Tilda Basmati Rice 1kg']) expect(decide(request('Carrots 1kg'), carrots, coHolder(carrots, name)).kind).toBe('ambiguous');
  });
  it('red onions vs onions is a conflict in either direction', () => {
    expect(decide(request('Onions 1kg'), onions, coHolder(onions, 'Red Onions 1kg')).kind).toBe('ambiguous');
    expect(decide(request('Red Onions 1kg'), redOnions, coHolder(redOnions, 'Onions 1kg')).kind).toBe('ambiguous');
  });
  it('a consistent duplicate (same product, retailer words and pack aside) is still eligible', () => {
    for (const name of ['Carrots 1kg', 'Carrots Loose 1kg', 'Fresh Irish Carrots 1kg']) expect(decide(request('Carrots 1kg'), carrots, coHolder(carrots, name)).kind).toBe('eligible');
  });
  it('an unidentified co-holder is always a conflict, even when the title carries no detectable attribute', () => {
    const broccoli = offer('SuperValu Broccoli');
    for (const name of ['', '   ']) expect(decide(request('Broccoli'), broccoli, coHolder(broccoli, name)).kind).toBe('ambiguous');
  });
  it('request vs offer: a different product is incompatible even when the pack sizes match', () => {
    expect(decide(request('Carrots 1kg'), offer('SuperValu Parsnips (1 kg)')).kind).toBe('incompatible');
    expect(decide(request('Carrots 1kg'), offer('SuperValu Basmati Rice (1 kg)')).kind).toBe('incompatible');
  });
  it('meaningful variants need the shopper\'s acceptance and are never counted silently', () => {
    const red = decide(request('Onions 1kg'), redOnions);
    expect(red.kind).toBe('needs_acceptance');
    expect(red.kind === 'needs_acceptance' && red.differences.map(d => d.kind)).toContain('variant');
    expect(decide(request('Red Onions 1kg'), onions).kind).toBe('needs_acceptance');
    expect(decide(request('Cheddar 200g'), offer('SuperValu White Cheddar (200 g)')).kind).toBe('needs_acceptance');
    expect(confirmedPacks(red)).toBeNull();
    // A partly matching name (a requested word missing from the title) also asks first.
    const partial = decide(request('Basmati Rice 1kg'), offer('SuperValu Long Grain Rice (1 kg)'));
    expect(partial.kind).toBe('needs_acceptance');
  });
  it('keeps purchase eligibility separate from cross-store comparison: a shared-SKU conflict changes neither comparison nor totals elsewhere', () => {
    const sv = { store: 'supervalu', storeProductId: carrots.storeProductId, name: carrots.title, price: 0.59 };
    const tesco = { store: 'tesco', storeProductId: 'tesco-carrots', name: 'Tesco Carrots 1kg', price: 0.65 };
    const before = classifyOfferGroup([sv, tesco], [], now);
    const conflicted = decide(request('Carrots 1kg'), carrots, coHolder(carrots, 'Parsnips 1kg'));
    const after = classifyOfferGroup([sv, tesco], [], now);
    expect(conflicted.kind).toBe('ambiguous');
    expect(after).toEqual(before);
    expect(after.supervalu).not.toBe('exact_product');
    expect(confirmedPacks(conflicted)).toBeNull();
  });
});
