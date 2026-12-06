import { describe, expect, it } from 'vitest';
import { beforeAll } from 'vitest';
import { classifyHeld, setBrandLexicon, titleBrand, type CatalogueItem, type HeldInput } from './tesco-held-classify';
beforeAll(() => setBrandLexicon(['Schwartz', 'Lakeshore', 'Mr Muscle', 'Oxo', 'Knorr', 'Brillo', 'Mr Kipling']));

// Fixtures are real held records from the 3 Dec 2026 approval runs (titles verbatim).
const base = (over: Partial<HeldInput>): HeldInput => ({ sku: '1', reason: 'brandConflict,ownLabelConflict', canonicalName: '', canonicalBrand: null,
  tesco: { name: '', brand: null }, dunnes: [], supervalu: [], ...over });

describe('classifyHeld', () => {
  it('titleBrand: only a known brand at the START of the title, longest first; own-label prefixes included', () => {
    expect(titleBrand('Schwartz Paprika Smoked Jar (40 g)')).toBe('schwartz');
    expect(titleBrand('Smoked Paprika by Schwartz 40g')).toBeNull();
    expect(titleBrand('Dunnes Stores Bran Flakes 500g')).toBe('dunnes stores');
    expect(titleBrand('Tesco Finest Vanilla Extract 60ml')).toBe('tesco finest');
  });
  it('blank peer brand fields: brands come from the titles, so agreeing peers are recognised', () => {
    const r = classifyHeld(base({ sku: '255770365', canonicalName: 'Paprika Smoked', tesco: { name: 'Tesco Smoked Paprika 48G', brand: 'TESCO' },
      dunnes: [{ name: 'Schwartz Smoked Paprika 40g', brand: null, sku: 'd' }], supervalu: [{ name: 'Schwartz Paprika Smoked Jar (40 g)', brand: null, sku: 's' }] }));
    expect(r.category).toBe('tesco_association');
  });
  it('temporary: no regular price on the Tesco page is not a repair', () => {
    expect(classifyHeld(base({ reason: 'unavailable_or_no_regular_price' })).category).toBe('temporary_no_price');
  });

  it('tesco_association: own-label Tesco SKU on a record whose peers are the branded product; finds the branded Tesco SKU', () => {
    const input = base({ sku: '255770365', canonicalName: 'Paprika Smoked', canonicalBrand: 'Schwartz',
      tesco: { name: 'Tesco Smoked Paprika 48G', brand: 'TESCO' },
      dunnes: [{ name: 'Schwartz Smoked Paprika 40g', brand: 'Schwartz', sku: 'd1' }],
      supervalu: [{ name: 'Schwartz Paprika Smoked Jar (40 g)', brand: 'Schwartz', sku: 's1' }] });
    const catalogue: CatalogueItem[] = [
      { sku: '999', name: 'Schwartz Smoked Paprika 40G', brand: 'Schwartz', gtin: null, capturedAt: '2026-11-15' },
      { sku: '998', name: 'Schwartz Paprika 41G', brand: 'Schwartz', gtin: null, capturedAt: '2026-11-15' },
    ];
    const r = classifyHeld(input, catalogue);
    expect(r.category).toBe('tesco_association');
    expect(r.replacement?.sku).toBe('999');
    expect(classifyHeld(input, []).replacement).toBeNull();   // no catalogue evidence: hold, never guess a SKU
  });

  it('canonical_brand_or_name: Tesco and both peers state the same product; the record is generic', () => {
    const r = classifyHeld(base({ reason: 'candidate does not establish full exact canonical identity', canonicalName: 'Sesame Oil',
      tesco: { name: 'Lakeshore Toasted Sesame Oil 250ml', brand: 'Lakeshore' },
      dunnes: [{ name: 'Lakeshore Toasted Sesame Oil 250ml', brand: 'Lakeshore', sku: 'd' }],
      supervalu: [{ name: 'Lakeshore Toasted Sesame Oil (250 ml)', brand: 'Lakeshore', sku: 's' }] }));
    expect(r.category).toBe('canonical_brand_or_name');
    expect(r.proposedCanonical).toMatch(/Lakeshore/);
    expect(r.proposedCanonical).toMatch(/250ml/);
  });

  it('non_equivalent: Dunnes and SuperValu offers are different brands (generic record groups several products)', () => {
    const r = classifyHeld(base({ canonicalName: 'Chicken Stock Cubes', tesco: { name: 'Tesco Chicken Stock Cubes 10 Pack 100g', brand: 'TESCO' },
      dunnes: [{ name: 'Oxo 24 Chicken Stock Cubes 142g', brand: 'Oxo', sku: 'd' }],
      supervalu: [{ name: 'Knorr Chicken Stock 20 Cubes (200 g)', brand: 'Knorr', sku: 's' }] }));
    expect(r.category).toBe('non_equivalent');
    expect(r.replacement).toBeNull();
  });

  it('variant_or_formulation: same brand and pack but different variant words are never merged', () => {
    const r = classifyHeld(base({ canonicalName: 'Drain Unblocker 500ml', tesco: { name: 'Tesco Sink & Drain Unblocker 500Ml', brand: 'TESCO' },
      dunnes: [{ name: 'Mr Muscle Foamer Sink & Drain Unblocker 500ml', brand: 'Mr Muscle', sku: 'd' }],
      supervalu: [{ name: 'Mr Muscle Drain Unblocker Gel (500 ml)', brand: 'Mr Muscle', sku: 's' }] }));
    expect(r.category).toBe('variant_or_formulation');
  });

  it('pack_conflict: same brand, different stated packs', () => {
    const r = classifyHeld(base({ canonicalName: 'Italian Seasoning', tesco: { name: 'Tesco Italian Seasoning 18G', brand: 'TESCO' },
      dunnes: [{ name: 'Schwartz Italian Seasoning 42g', brand: 'Schwartz', sku: 'd' }],
      supervalu: [{ name: 'Schwartz Italian Seasoning (11 g)', brand: 'Schwartz', sku: 's' }] }));
    expect(r.category).toBe('pack_conflict');
  });
});
