import geometry from './logo-geometry.json';

const C = { forest: '#003D19', fresh: '#3E9E16', leaf: '#56B91F', lime: '#A3E635', white: '#FFFFFF', black: '#111111' };
type Variant = 'colour' | 'reversed' | 'mono' | 'mono-white';
const PALETTE: Record<Variant, { basket: string; leaf: string; word: string; ie: string }> = {
  colour: { basket: C.forest, leaf: C.leaf, word: C.forest, ie: C.fresh },
  reversed: { basket: C.white, leaf: C.lime, word: C.white, ie: C.lime },
  mono: { basket: C.black, leaf: C.black, word: C.black, ie: C.black },
  'mono-white': { basket: C.white, leaf: C.white, word: C.white, ie: C.white },
};
const s = geometry.symbol;
const SW = s.viewBox[2];

function Symbol({ basket, leaf, small }: { basket: string; leaf: string; small?: boolean }) {
  return <>
    <path d={s.handle} fill="none" stroke={basket} strokeWidth={small ? 14 : s.handleWidth} strokeLinecap="round" />
    <path d={s.rim} fill={basket} />
    <path d={s.body + (small ? s.slotsSmall : s.slots)} fill={basket} fillRule="evenodd" />
    <path d={s.leafSmall} fill={leaf} />
    <path d={s.leafLarge} fill={leaf} />
  </>;
}

/**
 * The Supermarket.ie logo, drawn from the same geometry as /public/brand/*.svg.
 * `symbol` renders the basket alone. Height drives size; width follows the aspect ratio.
 */
export function BrandLogo({ variant = 'colour', symbol = false, height = 32, title = 'Supermarket.ie', className }:
  { variant?: Variant; symbol?: boolean; height?: number; title?: string; className?: string }) {
  const p = PALETTE[variant];
  const w = geometry.wordmark;
  const vh = symbol ? 112 : geometry.horizontalHeight;
  const width = symbol ? SW : Math.ceil(SW + w.gap + w.advance * w.scale + 4);
  return (
    <svg viewBox={`0 0 ${width} ${vh}`} height={height} width={(height * width) / vh} role="img" aria-label={title} className={className} focusable="false">
      <Symbol basket={p.basket} leaf={p.leaf} small={symbol && height <= 24} />
      {!symbol && <g transform={`translate(${SW + w.gap} ${w.baseline}) scale(${w.scale})`}>
        <path d={geometry.wordmark.supermarket} fill={p.word} />
        <path d={geometry.wordmark.ie} fill={p.ie} />
      </g>}
    </svg>
  );
}
