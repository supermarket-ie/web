const opentype = require('opentype.js'); const fs = require('fs');
const font = opentype.loadSync('node_modules/@fontsource/rubik/files/rubik-latin-700-normal.woff');
// Supplied logo, 1024 x 158 px: wordmark x 205..1020, baseline 122, x-height 55.
const xh = font.tables.os2.sxHeight / font.unitsPerEm, size = 55 / xh;
const natural = font.getAdvanceWidth('supermarket.ie', size);
const letterSpacing = ((815 - natural) / 13) / size, opts = { kerning: true, letterSpacing };
const wa = font.getAdvanceWidth('supermarket', size, opts) + letterSpacing * size;
const a = font.getPath('supermarket', 205, 122, size, opts), b = font.getPath('.ie', 205 + wa, 122, size, opts);
const geo = {
  version: 3,
  note: 'Recreation of the supplied Supermarket.ie logo (1024 x 158). Wordmark: Rubik Bold (SIL OFL 1.1) outlined, tracking matched. Units are logo pixels.',
  colours: { forest: '#003D19', leaf: '#66C12A', white: '#FFFFFF', black: '#111111', mint: '#E4F7D8' },
  symbol: {
    viewBox: [0, 0, 224, 154],
    handle: 'M50 82V60A30 30 0 0 1 80 30H100A30 30 0 0 1 130 60V82', handleWidth: 18,
    rim: 'M16 72H164A15 15 0 0 1 164 102H16A15 15 0 0 1 16 72Z',
    body: 'M14 100H166L156.5 140.6C154.9 147.3 149 152 142.1 152H37.9C31 152 25.1 147.3 23.5 140.6Z',
    slots: 'M50 117A8 8 0 0 1 66 117V135A8 8 0 0 1 50 135ZM82 117A8 8 0 0 1 98 117V135A8 8 0 0 1 82 135ZM114 117A8 8 0 0 1 130 117V135A8 8 0 0 1 114 135Z',
    leafSmall: 'M157 55C139 46 134 23 141 5C158 13 166 35 157 55Z',
    leafLarge: 'M166 55C165 29 189 8 222 3C223 34 199 55 166 55Z',
  },
  wordmark: { supermarket: a.toPathData(2), ie: b.toPathData(2) },
  logo: { width: 1024, height: 158 },
};
fs.writeFileSync(require('path').resolve(process.argv[2]), JSON.stringify(geo, null, 1));
console.log('tracking em', letterSpacing.toFixed(4));
