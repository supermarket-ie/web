import { BRAND_RULES } from '@/lib/branded-brand-registry';
import { isOwnLabel } from '@/lib/comparison-policy';
import { packText } from './pack-text';

const BRANDS = BRAND_RULES.flatMap(r => [r.name, ...r.aliases]).filter(Boolean).sort((a, b) => b.length - a.length);
const OWN: Array<[RegExp, string]> = [[/^\s*dunnes(?:\s+stores)?\b/i, 'Dunnes Stores'], [/^\s*supervalu\b/i, 'SuperValu'], [/^\s*tesco\b/i, 'Tesco'],
  [/^\s*simply\s+better\b/i, 'Simply Better'], [/^\s*signature\s+tastes\b/i, 'Signature Tastes']];
const PACK = /\s*[(\[]?\s*(?:\d+\s*[x×]\s*)?\d+(?:\.\d+)?\s*(?:kg|g|gm|ml|l|ltr|litres?|cl)\b\s*(?:[x×]\s*\d+)?\s*[)\]]?|\s*[(\[]?\b\d+\s*(?:pack|pk|rolls?)\b\s*[)\]]?/gi;

/**
 * Display hierarchy for a product: brand (when known), the product description without brand or pack, and the
 * pack size. Presentation only; identity and pricing come from the catalogue.
 */
export function nameParts(name: string, opts: { brand?: string | null; offerName?: string | null } = {}) {
  const source = opts.offerName ?? name;
  let brand = opts.brand ?? null;
  if (!brand) {
    const own = opts.offerName && isOwnLabel(opts.offerName) ? OWN.find(([re]) => re.test(opts.offerName!)) : null;
    brand = own?.[1] ?? BRANDS.find(b => name.toLowerCase().startsWith(`${b.toLowerCase()} `)) ?? null;
  }
  let description = name;
  if (brand && description.toLowerCase().startsWith(`${brand.toLowerCase()} `)) description = description.slice(brand.length + 1);
  description = description.replace(PACK, ' ').replace(/\s+/g, ' ').replace(/[\s,-]+$/, '').trim() || name;
  return { brand, description, pack: packText(source) ?? packText(name) };
}
