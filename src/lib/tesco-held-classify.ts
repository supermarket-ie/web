// READ-ONLY root-cause classification for Tesco first-price candidates held by the deterministic identity gate.
// Pure: compares the held SKU's OWN Tesco evidence with the Dunnes and SuperValu offers attached to the same canonical
// record, using the existing enrichment comparison (brand, stated pack total, symmetric variant words), and finds a
// replacement Tesco SKU in retained catalogue evidence when the Tesco SKU is a different product. Proposes; never writes.
//
// Categories (owner, 6 Dec 2026):
//  temporary_no_price           Tesco page had no regular price; SKU may be right. Retry later, no repair.
//  canonical_brand_or_name      Tesco AND both peers state the same product; the canonical record's name/brand/pack is
//                               missing or wrong. Repair = correct the canonical record to what all three state.
//  tesco_association            Both peers state the same product; the Tesco SKU is a different product (often Tesco
//                               own-label). Repair = point Tesco at the same product's SKU (catalogue), move the
//                               own-label SKU off. Without a catalogue match: hold.
//  pack_conflict                Same brand and variant; stated pack totals missing or different.
//  variant_or_formulation       Same brand and pack; variant/formulation words differ.
//  insufficient_evidence        Titles do not state enough (brand or pack) to decide.
//  non_equivalent               Dunnes and SuperValu offers are themselves different products: the canonical record
//                               groups several products and must be split; no exact three-store match today.
import { brandOf, keyOf, sameProduct, variantsAgree, type Offer } from './tesco-enrichment-proposal';
import { normalized, sameBrand } from './tesco-hold-reentry';

export type HeldCategory = 'temporary_no_price' | 'canonical_brand_or_name' | 'tesco_association' | 'pack_conflict'
  | 'variant_or_formulation' | 'insufficient_evidence' | 'non_equivalent';
export type CatalogueItem = { sku: string; name: string; brand: string | null; gtin: string | null; capturedAt: string };
export type HeldInput = {
  sku: string; reason: string; canonicalName: string; canonicalBrand: string | null;
  tesco: { name: string; brand: string | null };
  dunnes: Array<{ name: string; brand: string | null; sku: string | null }>;
  supervalu: Array<{ name: string; brand: string | null; sku: string | null }>;
};
export type HeldClassification = {
  sku: string; category: HeldCategory; detail: string;
  proposedCanonical: string | null;          // brand + shared variant + pack, only when substantiated by both peers
  replacement: CatalogueItem | null;         // catalogue Tesco SKU stating the same product as BOTH peers
};

// Brand when the offer's brand field is empty (common on Dunnes/SuperValu rows): the LONGEST known brand the title STARTS
// with, from brands already recorded in production. Retailer own-label prefixes are their own brands. Never a guess from
// words elsewhere in the title.
const OWN_LABEL = ['tesco finest', 'tesco', 'dunnes stores', 'supervalu signature tastes', 'supervalu'];
let lexicon: string[] = [];
export function setBrandLexicon(brands: Iterable<string>) {
  lexicon = [...new Set([...brands, ...OWN_LABEL].map(b => normalized(b)).filter(b => b.length >= 2))].sort((a, b) => b.length - a.length);
}
export function titleBrand(name: string): string | null {
  const t = ` ${normalized(name)} `;
  return lexicon.find(b => t.startsWith(` ${b} `)) ?? null;
}
const offer = (store: Offer['store'], o: { name: string; brand: string | null; sku?: string | null }): Offer =>
  ({ store, role: store === 'tesco' ? 'proposed' : 'peer', sku: o.sku ?? null, name: o.name,
    brand: o.brand && o.brand.trim() ? o.brand : titleBrand(o.name) });
const brandAgree = (a: Offer, b: Offer) => {
  const ka = brandOf(a), kb = brandOf(b);
  if (ka && kb) return sameBrand(ka, kb);
  return (` ${normalized(b.name)} `).includes(` ${normalized(ka ?? '~')} `) || (` ${normalized(a.name)} `).includes(` ${normalized(kb ?? '~')} `);
};
const label = (o: Offer, canonicalName: string) => {
  const k = keyOf(o);
  return k.brand && k.pack ? `${k.brand} ${k.variant || canonicalName} ${k.pack}`.replace(/\s+/g, ' ').trim() : null;
};

// STRICT same product: the existing enrichment comparison (brand, stated pack total, title support, no canonical variant
// conflict) AND symmetric variant words (every distinguishing word of each title is explained by the other title or the
// canonical name). sameProduct alone accepts "Foamer Sink & Drain Unblocker" vs "Drain Unblocker Gel".
const same = (a: Offer, b: Offer, canonicalName: string) =>
  sameProduct(a, b) && variantsAgree(a, b, canonicalName, brandOf(a) ?? brandOf(b));

/** The first Dunnes x SuperValu pair that states the same product, if any. */
function agreeingPeers(d: Offer[], s: Offer[], canonicalName: string) {
  for (const a of d) for (const b of s) if (same(a, b, canonicalName)) return [a, b] as const;
  return null;
}

export function classifyHeld(input: HeldInput, catalogue: CatalogueItem[] = []): HeldClassification {
  const base = { sku: input.sku, proposedCanonical: null, replacement: null };
  if (/unavailable_or_no_regular_price/.test(input.reason)) {
    return { ...base, category: 'temporary_no_price', detail: 'Tesco page had no regular price at capture' };
  }
  const t = offer('tesco', input.tesco);
  const d = input.dunnes.map(o => offer('dunnes', o)), s = input.supervalu.map(o => offer('supervalu', o));
  const pair = agreeingPeers(d, s, input.canonicalName);
  if (pair) {
    const [pd, ps] = pair;
    const proposed = label(pd, input.canonicalName);
    if (same(t, pd, input.canonicalName) && same(t, ps, input.canonicalName)) {
      return { ...base, category: 'canonical_brand_or_name', proposedCanonical: proposed,
        detail: `Tesco, Dunnes and SuperValu all state ${proposed}; canonical is "${input.canonicalName}"` };
    }
    // The Tesco SKU is not the product both peers state. Look for the SKU that is.
    const replacement = catalogue.find(c => c.sku !== input.sku
      && same(offer('tesco', c), pd, input.canonicalName) && same(offer('tesco', c), ps, input.canonicalName)) ?? null;
    return { ...base, category: 'tesco_association', proposedCanonical: proposed, replacement,
      detail: replacement ? `peers state ${proposed}; Tesco SKU ${input.sku} is "${input.tesco.name}"; catalogue SKU ${replacement.sku} is "${replacement.name}"`
        : `peers state ${proposed}; Tesco SKU ${input.sku} is "${input.tesco.name}"; no catalogue SKU states the same product` };
  }
  // Peers do not state one product. Explain the closest Tesco-vs-peer relationship for the record.
  const peers = [...d, ...s];
  if (!peers.length) return { ...base, category: 'insufficient_evidence', detail: 'no Dunnes/SuperValu offer on the canonical' };
  const tk = keyOf(t);
  const peerKeys = peers.map(keyOf);
  if (!tk.brand || !tk.pack || peerKeys.every(k => !k.brand || !k.pack)) {
    return { ...base, category: 'insufficient_evidence', detail: 'titles do not state brand and pack' };
  }
  const dsBrand = d.some(a => s.some(b => brandAgree(a, b)));
  if (dsBrand) {
    const dsPack = d.some(a => s.some(b => brandAgree(a, b) && keyOf(a).pack && keyOf(a).pack === keyOf(b).pack));
    if (!dsPack) return { ...base, category: 'pack_conflict', detail: 'Dunnes and SuperValu state the same brand but different or missing packs' };
    return { ...base, category: 'variant_or_formulation',
      detail: 'Dunnes and SuperValu state the same brand and pack but different variant/formulation words' };
  }
  return { ...base, category: 'non_equivalent', detail: 'Dunnes and SuperValu offers are different brands: the canonical groups several products' };
}

/** Variant words agree between two titles (exposed for review output). */
export const titlesAgree = (a: string, b: string, canonicalName: string, brand: string | null) =>
  variantsAgree(offer('tesco', { name: a, brand }), offer('dunnes', { name: b, brand }), canonicalName, brand);
