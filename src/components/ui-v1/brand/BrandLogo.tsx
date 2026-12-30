import logo from './official-logo.json';
/**
 * The official Supermarket.ie logo (owner handoff, 29 Dec 2026), drawn inline from the verbatim path data in
 * official-logo.json, which scripts/brand/import-official-logo.mjs extracts from the files in /public/brand.
 * Use: primary ('colour') on light, 'reversed' on forest, 'mono' for single colour; `symbol` (basket alone)
 * where space is tight. Keep the aspect ratio and at least a quarter of the basket height clear on each side.
 */
const C = logo.colours;
type Variant = 'colour' | 'reversed' | 'mono' | 'mono-white';
const PALETTE: Record<Variant, { basket: string; leaf: string; word: string; accent: string }> = {
  colour: { basket: C.forest, leaf: C.lime, word: C.forest, accent: C.lime },
  reversed: { basket: C.white, leaf: C.lime, word: C.white, accent: C.lime },
  mono: { basket: C.black, leaf: C.black, word: C.black, accent: C.black },
  'mono-white': { basket: C.white, leaf: C.white, word: C.white, accent: C.white },
};
export function BrandLogo({ variant = 'colour', symbol = false, height = 32, title = 'Supermarket.ie', className }:
  { variant?: Variant; symbol?: boolean; height?: number; title?: string; className?: string }) {
  const p = PALETTE[variant];
  const [, , w, h] = symbol ? logo.symbolViewBox : logo.viewBox;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} height={height} width={Math.round((height * w) / h)} role="img" aria-label={title} className={className} focusable="false">
      <g fillRule="evenodd"><path d={logo.basket} fill={p.basket} /><path d={logo.leaves} fill={p.leaf} /></g>
      {!symbol && logo.letters.map((l, i) => <path key={i} fillRule="evenodd" transform={`translate(${l.x} ${l.y})`} d={l.d} fill={l.accent ? p.accent : p.word} />)}
    </svg>
  );
}
