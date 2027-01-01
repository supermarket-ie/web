import manifest from '@/lib/illustrations/manifest.json';
import { categorySlug, matchIllustration, normaliseName } from '@/lib/illustrations/match';
import { OUTLINE_ICONS, OUTLINE_ONLY_ICONS } from '@/lib/visual-assets';
/**
 * Chooses the compact outline icon for a product (presentation only; never feeds identity, pricing, comparison,
 * pack size or substitution).
 *  1. A manifest illustration match uses the icon with the same id (the manifest's approved scope).
 *  2. A name that is ambiguous between manifest entries gets no icon.
 *  3. Otherwise exactly one outline-only mapping must qualify, with a known, listed category.
 */
export type OutlineIcon = { id: string; src: string; label: string };
const pad = (s: string) => ` ${s} `;
const has = (padded: string, phrase: string) => padded.includes(pad(normaliseName(phrase)));
export function outlineIconFor(name: string, category?: string | null): OutlineIcon | null {
  const m = matchIllustration(name, category);
  if (m.status === 'matched') { const icon = OUTLINE_ICONS[m.entry.id]; return icon ? { id: m.entry.id, src: icon.src, label: m.entry.label } : null; }
  if (m.status === 'ambiguous') return null;
  const slug = categorySlug(category);
  if (!slug) return null;
  const padded = pad(normaliseName(name));
  if (manifest.globalExclude.some(p => has(padded, p))) return null;
  const hits = OUTLINE_ONLY_ICONS.filter(e => e.categories.includes(slug) && !e.exclude.some(p => has(padded, p)) && e.include.some(p => has(padded, p)));
  if (hits.length !== 1) return null;
  const icon = OUTLINE_ICONS[hits[0].id];
  return icon ? { id: hits[0].id, src: icon.src, label: hits[0].label } : null;
}
