import geometry from './logo-geometry.json';

/** Flat brand colours, shared with /public/brand/*.svg through logo-geometry.json. */
const C = geometry.colours;
type Variant = 'colour' | 'reversed' | 'mono' | 'mono-white';
const PALETTE: Record<Variant, { basket: string; leaf: string; word: string; ie: string }> = {
  colour: { basket: C.forest, leaf: C.leaf, word: C.forest, ie: C.leaf },
  reversed: { basket: C.white, leaf: C.leaf, word: C.white, ie: C.leaf },
  mono: { basket: C.black, leaf: C.black, word: C.black, ie: C.black },
  'mono-white': { basket: C.white, leaf: C.white, word: C.white, ie: C.white },
};
const s = geometry.symbol;
const [, , SW, SH] = s.viewBox;

/**
 * The Supermarket.ie logo, drawn from the same outlined geometry as /public/brand/*.svg (no live text, no font
 * dependency). `symbol` renders the basket alone. Height drives size; width follows the aspect ratio.
 */
export function BrandLogo({ variant = 'colour', symbol = false, height = 32, title = 'Supermarket.ie', className }:
  { variant?: Variant; symbol?: boolean; height?: number; title?: string; className?: string }) {
  const p = PALETTE[variant];
  const [w, h] = symbol ? [SW, SH] : [geometry.logo.width, geometry.logo.height];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} height={height} width={(height * w) / h} role="img" aria-label={title} className={className} focusable="false">
      <path d={s.handle} fill="none" stroke={p.basket} strokeWidth={s.handleWidth} />
      <path d={s.rim} fill={p.basket} />
      <path d={s.body + s.slots} fill={p.basket} fillRule="evenodd" />
      <path d={s.leafSmall} fill={p.leaf} />
      <path d={s.leafLarge} fill={p.leaf} />
      {!symbol && <><path d={geometry.wordmark.supermarket} fill={p.word} /><path d={geometry.wordmark.ie} fill={p.ie} /></>}
    </svg>
  );
}
