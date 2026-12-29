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

// Review sheet: header logo at the supplied artwork's size (1024 x 158), reversed, mono and the icons.
const L = geo.logo;
const row = (y, bg, p) => `<rect y="${y}" width="${L.width}" height="${L.height + 40}" fill="${bg}"/><g transform="translate(0 ${y + 20})">${symbolBody(p)}${wordmark(p)}</g>`;
const icons = [[C.forest, C.white], [C.white, C.forest], [C.mint, C.forest]].map(([bg, basket], i) => {
  const x = 260 + i * 200, size = 160, w = size * 0.7, sc = w / SW;
  return `<rect x="${x}" y="${3 * (L.height + 40) + 20}" width="${size}" height="${size}" rx="34" fill="${bg}" stroke="#E5E7EB"/><g transform="translate(${x + (size - w) / 2} ${3 * (L.height + 40) + 20 + (size - SH * sc) / 2}) scale(${sc})">${symbolBody({ basket, leaf: C.leaf })}</g>`;
}).join('');
const board = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L.width} ${3 * (L.height + 40) + 200}">` +
  row(0, '#FFFFFF', colour) + row(L.height + 40, C.forest, reversed) + row(2 * (L.height + 40), '#FFFFFF', mono) +
  `<rect y="${3 * (L.height + 40)}" width="${L.width}" height="200" fill="#FDF6EC"/>` +
  `<g transform="translate(40 ${3 * (L.height + 40) + 30}) scale(0.62)">${symbolBody({ basket: C.black, leaf: C.black })}</g>` + icons + `</svg>\n`;
writeFileSync(new URL('review-board.svg', out), board);
console.log(`wrote ${Object.keys(files).length + 1} files to public/brand`);
