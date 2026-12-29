// Generates the Supermarket.ie brand SVGs in public/brand from one geometry file (shared with the React
// BrandLogo component), so the static assets and the site header can never drift apart.
// Usage: node scripts/brand/generate-brand-assets.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const geo = JSON.parse(readFileSync(new URL('../../src/components/ui-v1/brand/logo-geometry.json', import.meta.url), 'utf8'));
const s = geo.symbol, C = geo.colours;
const [, , SW, SH] = s.viewBox;
const out = new URL('../../public/brand/', import.meta.url);
mkdirSync(out, { recursive: true });

export function symbolBody({ basket, leaf }) {
  return `<path d="${s.handle}" fill="none" stroke="${basket}" stroke-width="${s.handleWidth}"/>` +
    `<path d="${s.rim}" fill="${basket}"/>` +
    `<path d="${s.body}${s.slots}" fill="${basket}" fill-rule="evenodd"/>` +
    `<path d="${s.leafSmall}" fill="${leaf}"/><path d="${s.leafLarge}" fill="${leaf}"/>`;
}
export function wordmark({ word, ie }) {
  return `<path d="${geo.wordmark.supermarket}" fill="${word}"/><path d="${geo.wordmark.ie}" fill="${ie}"/>`;
}
const svg = (w, h, body, title = 'Supermarket.ie') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="t"><title id="t">${title}</title>${body}</svg>\n`;
const horizontal = p => svg(geo.logo.width, geo.logo.height, symbolBody(p) + wordmark(p));
const symbol = p => svg(SW, SH, symbolBody(p));
/** Square icon: symbol centred with safe-area padding on a rounded (or square) tile. */
function tile({ bg, basket, leaf, size = 512, radius = 112, padding = 0.17 }) {
  const w = size * (1 - padding * 2), scale = w / SW, h = SH * scale;
  return svg(size, size, `<rect width="${size}" height="${size}" rx="${radius}" fill="${bg}"/>` +
    `<g transform="translate(${(size - w) / 2} ${(size - h) / 2}) scale(${scale})">${symbolBody({ basket, leaf })}</g>`);
}

const colour = { basket: C.forest, leaf: C.leaf, word: C.forest, ie: C.leaf };
const reversed = { basket: C.white, leaf: C.leaf, word: C.white, ie: C.leaf };
const mono = { basket: C.black, leaf: C.black, word: C.black, ie: C.black };
const monoWhite = { basket: C.white, leaf: C.white, word: C.white, ie: C.white };
const appIcon = { bg: C.forest, basket: C.white, leaf: C.leaf };

const files = {
  'logo-horizontal.svg': horizontal(colour),            // main website header
  'logo-reversed.svg': horizontal(reversed),            // dark backgrounds
  'logo-mono.svg': horizontal(mono),                    // print
  'logo-mono-white.svg': horizontal(monoWhite),
  'symbol.svg': symbol(colour),
  'symbol-reversed.svg': symbol(reversed),
  'symbol-mono.svg': symbol(mono),
  'app-icon.svg': tile(appIcon),                        // app icon: dark green, white basket, green leaves
  'favicon.svg': tile({ ...appIcon, size: 64, radius: 14, padding: 0.08 }),
  'apple-touch-icon.svg': tile({ ...appIcon, size: 180, radius: 0, padding: 0.16 }),
  'app-icon-light.svg': tile({ bg: C.white, basket: C.forest, leaf: C.leaf }),
  'app-icon-mint.svg': tile({ bg: C.mint, basket: C.forest, leaf: C.leaf }),
};
for (const [name, body] of Object.entries(files)) writeFileSync(new URL(name, out), body);

// Review board laid out like the approved artwork (1024 x 682), for side-by-side approval.
const board = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 682" width="1024" height="682">` +
  `<rect width="1024" height="207" fill="#FFFFFF"/><g transform="translate(103 38)">${symbolBody(colour)}${wordmark(colour)}</g>` +
  `<rect y="207" width="1024" height="206" fill="${C.forest}"/><g transform="translate(103 245)">${symbolBody(reversed)}${wordmark(reversed)}</g>` +
  `<rect y="413" width="1024" height="269" fill="#FDF6EC"/>` +
  `<g transform="translate(55 478) scale(1.0)">${symbolBody({ basket: C.black, leaf: C.black })}</g>` +
  [[290, C.white, C.forest], [535, C.forest, C.white], [782, C.mint, C.forest]].map(([x, bg, basket]) =>
    `<rect x="${x}" y="452" width="205" height="190" rx="28" fill="${bg}"/><g transform="translate(${x + 22} ${496}) scale(0.88)">${symbolBody({ basket, leaf: C.leaf })}</g>`).join('') +
  `</svg>\n`;
writeFileSync(new URL('review-board.svg', out), board);
console.log(`wrote ${Object.keys(files).length + 1} files to public/brand`);
