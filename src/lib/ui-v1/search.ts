/**
 * Preview product search over catalogue names, brands and categories: brand and generic terms, natural
 * descriptions, pack sizes ("2l", "1 kg"), common misspellings (one edit for words of 5+ letters) and synonyms.
 * Pure and deterministic. It ranks and filters; it never changes a price or an identity.
 */
const SYNONYMS: Record<string, string[]> = {
  'toilet roll': ['toilet tissue'], 'loo roll': ['toilet tissue'], 'washing up': ['washing up liquid'], 'dish soap': ['washing up liquid'],
  mince: ['minced'], crisps: ['crisps'], nappy: ['nappies'], yoghurt: ['yogurt'], courgette: ['courgettes'], spuds: ['potatoes'],
};
const STOP = new Set(['a', 'an', 'and', 'the', 'of', 'for', 'some', 'with', 'pack', 'packet', 'i', 'need', 'want', 'please']);

export function normalise(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '')
    .replace(/(\d)\s*(kg|g|ml|l|litres?|ltr)\b/g, '$1$2').replace(/(\d+)litres?\b/g, '$1l').replace(/[^a-z0-9.]+/g, ' ').trim();
}
function expand(query: string) {
  let q = ` ${normalise(query)} `;
  for (const [from, to] of Object.entries(SYNONYMS)) if (q.includes(` ${from} `)) q = `${q} ${to.join(' ')} `;
  return q.trim().split(/\s+/).filter(t => t && !STOP.has(t));
}
function withinOneEdit(a: string, b: string) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++;
    else if (a[i + 1] === b[j] && a[i] === b[j + 1]) { i += 2; j += 2; } else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}
const plural = (w: string) => w.replace(/(ies)$/, 'y').replace(/(es)$/, '').replace(/s$/, '');

export type Searchable = { id: string; name: string; brand?: string | null; category?: string | null };
export function searchProducts<T extends Searchable>(items: T[], query: string) {
  const terms = expand(query);
  if (!terms.length) return { results: items, corrected: [] as string[] };
  const corrected = new Set<string>();
  const scored = items.map(item => {
    const words = normalise(`${item.brand ?? ''} ${item.name} ${item.category ?? ''}`).split(' ');
    let score = 0;
    for (const term of terms) {
      if (words.some(w => w === term || plural(w) === plural(term))) score += 3;
      else if (words.some(w => w.startsWith(term) && term.length >= 3)) score += 2;
      else if (term.length >= 5 && words.some(w => w.length >= 4 && withinOneEdit(w, term))) { score += 1; corrected.add(term); }
      else return { item, score: -1 };
    }
    if (normalise(item.name).startsWith(terms[0])) score += 1;
    return { item, score };
  }).filter(x => x.score > 0).sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name));
  return { results: scored.map(x => x.item), corrected: [...corrected] };
}
