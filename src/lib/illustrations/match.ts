import manifest from './manifest.json';
/**
 * Chooses a representative product illustration from a product name and category.
 *
 * This is presentation only. It must never be imported by identity, pricing, comparison, pack-size or
 * substitution code, and its result must never be fed back into those decisions (enforced by a test that scans
 * imports). A match means "this picture is a fair representation of the product type", nothing more.
 *
 * Rules (from the approved manifest):
 *  - whole-word phrase matching on a normalised name, so "price" never matches "rice";
 *  - global and per-entry exclusions are checked before inclusions;
 *  - when the category is known it must be one the entry allows;
 *  - a name that qualifies for more than one illustration is uncertain and gets the neutral fallback.
 */
export type IllustrationEntry = (typeof manifest.illustrations)[number];
export type IllustrationId = IllustrationEntry['id'];
export type IllustrationMatch =
  | { status: 'matched'; entry: IllustrationEntry }
  | { status: 'ambiguous'; candidates: IllustrationId[] }
  | { status: 'none' };

export const ILLUSTRATION_BASE = '/illustrations/products';
export const ILLUSTRATION_WIDTHS: readonly number[] = manifest.derivativeWidths;

export function normaliseName(value: string): string {
  return value
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[\u2018\u2019'`]/g, '')
    .replace(/[&+]/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
export const categorySlug = (category: string | null | undefined): string =>
  normaliseName(category ?? '').replace(/ /g, '-');

const pad = (s: string) => ` ${s} `;
const has = (padded: string, phrase: string) => padded.includes(pad(normaliseName(phrase)));
const GLOBAL_EXCLUDE = manifest.globalExclude;

function qualifies(entry: IllustrationEntry, padded: string, category: string): boolean {
  if (category && !entry.categories.includes(category)) return false;
  if (entry.exclude.some(p => has(padded, p))) return false;
  if (entry.include.some(p => has(padded, p))) return true;
  return entry.includeAll.some(words => words.every(w => has(padded, w)));
}

export function matchIllustration(name: string, category?: string | null): IllustrationMatch {
  const padded = pad(normaliseName(name));
  if (padded.trim() === '' || GLOBAL_EXCLUDE.some(p => has(padded, p))) return { status: 'none' };
  const slug = categorySlug(category);
  const hits = manifest.illustrations.filter(entry => qualifies(entry, padded, slug));
  if (hits.length === 1) return { status: 'matched', entry: hits[0] };
  if (hits.length > 1) return { status: 'ambiguous', candidates: hits.map(h => h.id) };
  return { status: 'none' };
}

export type IllustrationImage = { id: IllustrationId; src: string; srcSet: string; alt: string; label: string };
const srcFor = (id: string, w: number) => `${ILLUSTRATION_BASE}/${id}-${w}.webp`;
export function illustrationImage(entry: IllustrationEntry): IllustrationImage {
  return {
    id: entry.id,
    src: srcFor(entry.id, 480),
    srcSet: ILLUSTRATION_WIDTHS.map(w => `${srcFor(entry.id, w)} ${w}w`).join(', '),
    alt: entry.alt,
    label: entry.label,
  };
}
/** Convenience for components: the illustration image for a product, or null for the neutral fallback. */
export function illustrationForProduct(name: string, category?: string | null): IllustrationImage | null {
  const m = matchIllustration(name, category);
  return m.status === 'matched' ? illustrationImage(m.entry) : null;
}
