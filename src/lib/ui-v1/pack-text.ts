/**
 * Display-only pack text from a retailer title ("SuperValu Broccoli (350 g)" -> "350 g"). It never decides
 * whether a pack satisfies a request; that is purchase eligibility's job.
 */
export function packText(title: string | null | undefined): string | null {
  if (!title) return null;
  const t = title.toLowerCase().replace(/,/g, '');
  const multi = t.match(/\b(\d+)\s*[x×]\s*(\d+(?:\.\d+)?)\s*(kg|g|ml|l|litres?)\b/);
  if (multi) return `${multi[1]} × ${unit(Number(multi[2]), multi[3])}`;
  const count = t.match(/\b(\d+)\s*(?:pack|pk|rolls?|roll)\b/);
  const measure = t.match(/\b(\d+(?:\.\d+)?)\s*(kg|g|ml|l|litres?|litre)\b/);
  const parts = [count ? `${count[1]} ${/roll/.test(count[0]) ? (count[1] === '1' ? 'roll' : 'rolls') : 'pack'}` : null, measure ? unit(Number(measure[1]), measure[2]) : null].filter(Boolean);
  return parts.length ? parts.join(', ') : null;
}
function unit(value: number, u: string) {
  if (u === 'kg') return `${value} kg`;
  if (u === 'g') return value >= 1000 ? `${value / 1000} kg` : `${value} g`;
  if (u === 'ml') return value >= 1000 ? `${value / 1000} L` : `${value} ml`;
  return `${value} L`;
}
