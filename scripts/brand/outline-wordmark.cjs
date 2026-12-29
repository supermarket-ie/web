const opentype = require('opentype.js') /* npm i opentype.js @fontsource/rubik in a scratch dir */; const fs = require('fs');
const font = opentype.loadSync('node_modules/@fontsource/rubik/files/rubik-latin-700-normal.woff');
// Reference board (1024 px): x-height 44, wordmark spans x 285..930, baseline y 132; symbol box x 103..287, y 38..140.
const xh = font.tables.os2.sxHeight / font.unitsPerEm;
const size = 44 / xh;
const natural = font.getAdvanceWidth('supermarket.ie', size);
const letterSpacing = ((645 - natural) / 13) / size;           // spread the difference over 13 gaps (em units)
const opts = { kerning: true, letterSpacing };
const wa = font.getAdvanceWidth('supermarket', size, opts) + letterSpacing * size;
const ox = 285 - 103, base = 132 - 38;
const a = font.getPath('supermarket', ox, base, size, opts), b = font.getPath('.ie', ox + wa, base, size, opts);
const bbA = a.getBoundingBox(), bbB = b.getBoundingBox();
const geo = {
  version: 2,
  note: 'Recreation of the approved Supermarket.ie artwork. Wordmark: Rubik Bold (SIL OFL 1.1) converted to outlines, tracking matched to the reference. Units are reference pixels (1024 px board), origin at the symbol top-left.',
  colours: { forest: '#003D19', leaf: '#5CBF1F', white: '#FFFFFF', black: '#111111', mint: '#E4F7D8' },
  symbol: {
    viewBox: [0, 0, 184, 102],
    handle: 'M27 44V39A18 18 0 0 1 45 21H69A18 18 0 0 1 87 39V44', handleWidth: 14,
    rim: 'M9 40H105A9 9 0 0 1 105 58H9A9 9 0 0 1 9 40Z',
    body: 'M5 58H109L100.6 93.7C99.3 98.6 95 101 90 101H24C19 101 14.7 98.6 13.4 93.7Z',
    slots: 'M27.5 71.5A5.5 5.5 0 0 1 38.5 71.5V86.5A5.5 5.5 0 0 1 27.5 86.5ZM51.5 71.5A5.5 5.5 0 0 1 62.5 71.5V86.5A5.5 5.5 0 0 1 51.5 86.5ZM75.5 71.5A5.5 5.5 0 0 1 86.5 71.5V86.5A5.5 5.5 0 0 1 75.5 86.5Z',
    leafSmall: 'M99 40C93 22 104 7 117 1C122 13 114 30 99 40Z',
    leafLarge: 'M104 44C106 20 132 4 168 5C165 31 136 48 104 44Z',
  },
  wordmark: { supermarket: a.toPathData(2), ie: b.toPathData(2) },
  logo: { width: Math.ceil(Math.max(bbA.x2, bbB.x2) + 2), height: Math.ceil(Math.max(bbA.y2, bbB.y2) + 2) },
};
fs.writeFileSync(require('path').resolve(__dirname, '../../src')+'/components/ui-v1/brand/logo-geometry.json', JSON.stringify(geo, null, 1));
console.log('logo', geo.logo, 'letterSpacing em', letterSpacing.toFixed(4), 'size', size.toFixed(1));
