/**
 * The official Supermarket.ie logo (Creative review 02, v2), rendered directly from the owner's SVG files in
 * /public/brand (imported byte-for-byte by scripts/brand/import-official-logo.mjs). Width is derived from the
 * file's own viewBox, so the logo always keeps its natural aspect ratio; never stretch it with CSS.
 * Use: primary ('colour') on light, 'reversed' on forest, 'mono' for single colour; `symbol` (basket alone)
 * where space is tight. Keep at least a quarter of the basket height clear on each side.
 */
type Variant = 'colour' | 'reversed' | 'mono';
/** Each file's viewBox width and height (checked against the files by brand-assets.test.ts). */
export const BRAND_FILES = {
  colour: { src: '/brand/smie-primary.svg', w: 1300, h: 212 },
  reversed: { src: '/brand/smie-reversed.svg', w: 1300, h: 212 },
  mono: { src: '/brand/smie-mono.svg', w: 1300, h: 212 },
  symbol: { src: '/brand/smie-basket.svg', w: 280, h: 196 },
} as const;
export function BrandLogo({ variant = 'colour', symbol = false, height = 32, title = 'Supermarket.ie', className, priority = false }:
  { variant?: Variant; symbol?: boolean; height?: number; title?: string; className?: string; priority?: boolean }) {
  const f = symbol ? BRAND_FILES.symbol : BRAND_FILES[variant];
  // Width and height attributes carry the natural ratio; the base img rule (max-width: 100%; height: auto) only ever
  // scales both together, so the logo cannot be stretched.
  // eslint-disable-next-line @next/next/no-img-element -- first-party vector logo at its natural aspect ratio
  return <img src={f.src} alt={title} height={height} width={Math.round((height * f.w) / f.h)} className={className}
    decoding="async" fetchPriority={priority ? 'high' : 'auto'} draggable={false} />;
}
