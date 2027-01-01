import { BRAND_RULES } from './branded-brand-registry';
import { isOwnLabel } from './comparison-policy';

/**
 * Deterministic, title-based reading of the material attributes that decide whether a retailer product
 * satisfies a shopping request. Every reader is conservative: it reports only what a title states. The absence
 * of a word is never evidence that a product has, or lacks, an attribute. Dietary and allergen suitability is
 * deliberately NOT read from titles at all (see DietaryClaim in purchase-eligibility).
 */

const clean = (value: string) => ` ${value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[’']/g, '').replace(/[()[\],/]+/g, ' ').replace(/\s+/g, ' ').trim()} `;
const has = (text: string, pattern: RegExp) => pattern.test(text);

export type FatLevel = 'whole' | 'semi_skimmed' | 'skimmed' | 'low_fat' | 'light';
export type Maturity = 'mild' | 'medium' | 'mature' | 'extra_mature' | 'fully_mature' | 'vintage';

export type Attributes = {
  organic: boolean;
  freeRange: boolean;
  fat: FatLevel | null;
  /** Flavour or variant words stated in the title, normalised. */
  variants: string[];
  /** Cheese and similar maturity grade. Grades are distinct; none is assumed equal to another. */
  maturity: Maturity | null;
};

// Longest phrases first, so "semi skimmed" is not read as "skimmed" and "extra mature" not as "mature".
const FAT: Array<[RegExp, FatLevel]> = [
  [/\bsemi[ -]?skimmed\b/, 'semi_skimmed'],
  [/\b(?:skimmed|skim)\b/, 'skimmed'],
  [/\b(?:low[ -]?fat|reduced[ -]?fat|fat[ -]?free|1 ?%)\b/, 'low_fat'],
  [/\b(?:light|lite|lighter)\b/, 'light'],
  [/\b(?:whole|full[ -]?fat|full[ -]?cream)\b/, 'whole'],
];
const MATURITY: Array<[RegExp, Maturity]> = [
  [/\bextra[ -]mature\b/, 'extra_mature'],
  [/\bfully[ -]mature\b/, 'fully_mature'],
  [/\bvintage\b/, 'vintage'],
  [/\bmature\b/, 'mature'],
  [/\bmedium\b(?= .*\b(?:cheddar|cheese)\b)|\b(?:cheddar|cheese)\b.*\bmedium\b/, 'medium'],
  [/\bmild\b/, 'mild'],
];
// Flavour and product-variant words. A word on one side only is a material difference. Colour/form words
// (white/wholemeal, salted/unsalted, fresh/frozen) are already contradictions in hasProductIdentityConflict.
// Colour words (red/white/brown/yellow onions, peppers, cheddar) are variants too: "Onions" is not "Red Onions".
const VARIANTS = ['red', 'white', 'brown', 'yellow', 'original', 'chocolate', 'strawberry', 'raspberry', 'vanilla', 'caramel', 'lemon', 'lime', 'orange', 'mint',
  'lavender', 'unscented', 'fragrance free', 'garlic', 'chilli', 'herb', 'basil', 'smoked', 'honey', 'spreadable',
  'whitening', 'sensitive', 'protein', 'wholegrain', 'sweet', 'spicy', 'decaf', 'sugar free', 'no added sugar', 'reduced salt'];

/** Words the attribute readers above already decide (so name comparison does not report them twice). */
export const ATTRIBUTE_WORDS = new Set(['organic', 'free', 'range', 'semi', 'skimmed', 'skim', 'low', 'reduced', 'fat', 'light', 'lite', 'lighter', 'whole', 'full',
  'extra', 'fully', 'mature', 'vintage', 'medium', 'mild', ...VARIANTS.flatMap(v => v.split(' '))]);

export function readAttributes(title: string): Attributes {
  const text = clean(title);
  return {
    organic: has(text, /\borganic\b/),
    freeRange: has(text, /\bfree[ -]?range\b/),
    fat: FAT.find(([pattern]) => has(text, pattern))?.[1] ?? null,
    variants: VARIANTS.filter(word => new RegExp(`\\b${word}\\b`).test(text)).sort(),
    maturity: MATURITY.find(([pattern]) => has(text, pattern))?.[1] ?? null,
  };
}

const manufacturerBrands = BRAND_RULES.filter(rule => rule.kind === 'manufacturer_brand')
  .flatMap(rule => [rule.name, ...rule.aliases]).map(name => clean(name).trim()).filter(Boolean)
  .sort((a, b) => b.length - a.length);

export type BrandReading = { kind: 'own_label'; retailer: string } | { kind: 'brand'; name: string } | { kind: 'unknown' };

/**
 * The brand a title starts with, from the evidence-backed brand registry. An unregistered first word is
 * "unknown", never assumed to be a brand or to be generic.
 */
export function readBrand(title: string): BrandReading {
  const text = clean(title).trim();
  if (isOwnLabel(title)) return { kind: 'own_label', retailer: text.split(' ')[0] };
  const name = manufacturerBrands.find(brand => text === brand || text.startsWith(`${brand} `));
  return name ? { kind: 'brand', name } : { kind: 'unknown' };
}

export type Pack = {
  /** Number of items in the retail pack, when the title states it ("24 Pack", "4 Roll", "6 x 330ml"). */
  count: number | null;
  /** Total measure of the retail pack in g or ml (a multipack's measure is the sum). */
  measure: { amount: number; unit: 'g' | 'ml' } | null;
  /** The measure is stated per item ("6 x 330ml"), not only as a total. */
  multipack: boolean;
};

const UNIT = /(kg|g|gm|grams?|kilograms?|ml|millilitres?|milliliters?|cl|l|litres?|liters?|ltrs?)/;
const toMeasure = (value: number, unit: string): Pack['measure'] => {
  const u = unit.toLowerCase();
  if (/^(?:kg|kilograms?)$/.test(u)) return { amount: Math.round(value * 1000), unit: 'g' };
  if (/^(?:g|gm|grams?)$/.test(u)) return { amount: Math.round(value), unit: 'g' };
  if (/^(?:cl)$/.test(u)) return { amount: Math.round(value * 10), unit: 'ml' };
  if (/^(?:l|litres?|liters?|ltrs?)$/.test(u)) return { amount: Math.round(value * 1000), unit: 'ml' };
  return { amount: Math.round(value), unit: 'ml' };
};

/**
 * Reads the retail pack from a title. A count ("24 Pack", "4 Roll", "12 eggs") and a measure ("430 g") are
 * read separately, so "Weetabix 24 Pack (430 g)" is 24 items weighing 430 g in total, not a weight conflict
 * with a request for "Weetabix 24 Pack".
 */
export function readPack(title: string): Pack {
  const text = clean(title).replace(/(\d)\s*[x×]\s*(\d)/g, '$1 x $2');
  // "6 x 330ml": groups count, quantity, unit. "330ml x 6": groups quantity, unit, count.
  const lead = text.match(new RegExp(`\\b(\\d+) x (\\d+(?:\\.\\d+)?) ?${UNIT.source}\\b`));
  const trail = lead ? null : text.match(new RegExp(`\\b(\\d+(?:\\.\\d+)?) ?${UNIT.source} x (\\d+)\\b`));
  if (lead || trail) {
    const [count, quantity, unit] = lead ? [lead[1], lead[2], lead[3]] : [trail![3], trail![1], trail![2]];
    const each = toMeasure(Number(quantity), unit)!;
    return { count: Number(count), measure: { amount: each.amount * Number(count), unit: each.unit }, multipack: true };
  }
  const measured = text.match(new RegExp(`\\b(\\d+(?:\\.\\d+)?) ?${UNIT.source}\\b`));
  const counted = text.match(/\b(\d+) ?(?:pack|pk|packs|rolls?|eggs|bags?|cans|tins|bottles|cartons|pieces|pcs|tablets|capsules|pods|sachets)\b/)
    ?? text.match(/\bpack of (\d+)\b/);
  return {
    count: counted ? Number(counted[1]) : null,
    measure: measured ? toMeasure(Number(measured[1]), measured[2]) : null,
    multipack: false,
  };
}

/** Removes pack statements so identity words can be compared without the pack deciding the result. */
export function withoutPack(title: string): string {
  return clean(title)
    .replace(new RegExp(`\\b\\d+(?:\\.\\d+)? ?x ?\\d+(?:\\.\\d+)? ?${UNIT.source}\\b`, 'g'), ' ')
    .replace(new RegExp(`\\b\\d+(?:\\.\\d+)? ?${UNIT.source}\\b`, 'g'), ' ')
    .replace(/\b\d+ ?(?:pack|pk|packs|rolls?|eggs|bags?|cans|tins|bottles|cartons|pieces|pcs|tablets|capsules|pods|sachets)\b/g, ' ')
    .replace(/\bpack of \d+\b/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

/** A stable description of what a retailer product is, for binding a selection or an acceptance to it. */
export function productFingerprint(title: string): string {
  const pack = readPack(title);
  const attrs = readAttributes(title);
  return JSON.stringify({ t: withoutPack(title), c: pack.count, m: pack.measure, x: pack.multipack, a: attrs });
}

// Words that never decide what a product is: retailer names (own-label prefixes) and neutral descriptors.
// Kept deliberately short: treating a real word as neutral could hide a different product, whereas treating a
// neutral word as significant only makes a line ask for confirmation or stay unpriced.
const NEUTRAL = new Set(['supervalu', 'tesco', 'dunnes', 'stores', 'fresh', 'irish', 'loose', 'the', 'and', 'of', 'with', 'in', 'a', 'an', 'for', 'x', 'pack', 'packs']);
const singular = (word: string) => word.endsWith('ies') && word.length > 4 ? `${word.slice(0, -3)}y`
  : word.endsWith('oes') && word.length > 4 ? word.slice(0, -2)
  : word.endsWith('s') && !word.endsWith('ss') && word.length > 3 ? word.slice(0, -1) : word;
/**
 * The words that say what a product is: the title without pack statements, punctuation, numbers, retailer names or
 * neutral descriptors, reduced to singular forms. "SuperValu Carrots (1 kg)" and "Carrots 1kg" both give {carrot};
 * "Parsnips 1kg" gives {parsnip}; "Red Onions" gives {onion, red}.
 */
export function significantTokens(title: string): Set<string> {
  return new Set(withoutPack(title).replace(/&/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').split(' ')
    .filter(w => w && !/^\d/.test(w) && !NEUTRAL.has(w)).map(singular).filter(w => !NEUTRAL.has(w)));
}
