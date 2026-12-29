// Generates the static Supermarket.ie brand SVGs in public/brand from one geometry file, so the React
// BrandLogo component and the static assets can never drift apart.
// Usage: node scripts/brand/generate-brand-assets.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const geo = JSON.parse(readFileSync(new URL('../../src/components/ui-v1/brand/logo-geometry.json', import.meta.url), 'utf8'));
const s = geo.symbol;
const SW = s.viewBox[2];
const out = new URL('../../public/brand/', import.meta.url);
mkdirSync(out, { recursive: true });

export const COLORS = { forest: '#003D19', fresh: '#3E9E16', leaf: '#5CC022', lime: '#A3E635', white: '#FFFFFF', mint: '#EAF8DF', black: '#111111' };

function symbolBody({ basket, leaf, small = false }) {
  return [
    `<path d="${s.handle}" fill="none" stroke="${basket}" stroke-width="${small ? 14 : s.handleWidth}" stroke-linecap="round"/>`,
    `<path d="${s.rim}" fill="${basket}"/>`,
    `<path d="${s.body}${small ? s.slotsSmall : s.slots}" fill="${basket}" fill-rule="evenodd"/>`,
    `<path d="${s.leafSmall}" fill="${leaf}"/>`,
    `<path d="${s.leafLarge}" fill="${leaf}"/>`,
  ].join('');
}

function horizontal({ basket, leaf, word, ie, title }) {
  // Symbol 134x112; wordmark scaled to the symbol height, baseline aligned near the basket base.
  const { scale, gap, baseline } = geo.wordmark;
  const width = Math.ceil(SW + gap + geo.wordmark.advance * scale + 4);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${geo.horizontalHeight}" role="img" aria-labelledby="t"><title id="t">${title}</title>` +
    symbolBody({ basket, leaf }) +
    `<g transform="translate(${SW + gap} ${baseline}) scale(${scale})"><path d="${geo.wordmark.supermarket}" fill="${word}"/><path d="${geo.wordmark.ie}" fill="${ie}"/></g></svg>\n`;
}

function symbolSvg({ basket, leaf, small = false, title = 'Supermarket.ie' }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SW} 112" role="img" aria-labelledby="t"><title id="t">${title}</title>${symbolBody({ basket, leaf, small })}</svg>\n`;
}

function tile({ bg, basket, leaf, size = 512, radius = 112, small = false, padding = 0.16 }) {
  // Square application icon: symbol centred on a rounded tile with safe-area padding.
  const pad = size * padding, w = size - pad * 2, h = w * 112 / SW;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" role="img" aria-labelledby="t"><title id="t">Supermarket.ie</title>` +
    `<rect width="${size}" height="${size}" rx="${radius}" fill="${bg}"/>` +
    `<g transform="translate(${pad} ${(size - h) / 2}) scale(${w / SW})">${symbolBody({ basket, leaf, small })}</g></svg>\n`;
}

const C = COLORS;
const files = {
  'logo-horizontal.svg': horizontal({ basket: C.forest, leaf: C.leaf, word: C.forest, ie: C.fresh, title: 'Supermarket.ie' }),
  'logo-reversed.svg': horizontal({ basket: C.white, leaf: C.lime, word: C.white, ie: C.lime, title: 'Supermarket.ie' }),
  'logo-mono.svg': horizontal({ basket: C.black, leaf: C.black, word: C.black, ie: C.black, title: 'Supermarket.ie' }),
  'logo-mono-white.svg': horizontal({ basket: C.white, leaf: C.white, word: C.white, ie: C.white, title: 'Supermarket.ie' }),
  'symbol.svg': symbolSvg({ basket: C.forest, leaf: C.leaf }),
  'symbol-reversed.svg': symbolSvg({ basket: C.white, leaf: C.lime }),
  'symbol-mono.svg': symbolSvg({ basket: C.black, leaf: C.black }),
  // Small sizes: wider slots and handle so the three slots survive at 16-32 px.
  'favicon.svg': tile({ bg: C.white, basket: C.forest, leaf: C.leaf, size: 64, radius: 14, small: true, padding: 0.05 }),
  'app-icon.svg': tile({ bg: C.forest, basket: C.white, leaf: C.lime }),
  'app-icon-light.svg': tile({ bg: C.white, basket: C.forest, leaf: C.leaf }),
  'app-icon-mint.svg': tile({ bg: C.mint, basket: C.forest, leaf: C.leaf }),
  'apple-touch-icon.svg': tile({ bg: C.forest, basket: C.white, leaf: C.lime, size: 180, radius: 0 }),
};
for (const [name, svg] of Object.entries(files)) writeFileSync(new URL(name, out), svg);
console.log(`wrote ${Object.keys(files).length} files to public/brand`);
