import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import manifest from '@/lib/illustrations/manifest.json';
import { illustrationForProduct, matchIllustration, normaliseName } from '@/lib/illustrations/match';

const id = (name: string, category?: string) => {
  const m = matchIllustration(name, category);
  return m.status === 'matched' ? m.entry.id : m.status;
};

describe('illustration matching (approved scopes)', () => {
  it.each([
    ['Andrex Complete Clean Toilet Tissue (4 Roll)', 'Household', 'toilet-tissue'],
    ['Andrex Ultimate Fresh Moist Toilet Tissue Hygiene Wipes 36 Pack', 'Household', 'hygiene-wipes'],
    ['Pampers Sensitive Baby Wipes 52 Pack', 'Baby', 'hygiene-wipes'],
    ['Knorr Chicken & Leek Packet Soup 3 Portions 50g', 'Tinned', 'chicken-soup'],
    ['Fresh Whole Milk 2L', 'Dairy', 'milk'],
    ['Semi-Skimmed Milk 2L', 'Dairy', 'milk'],
    ['Skimmed Milk 2L', 'Dairy', 'milk'],
    ['Kerrygold Irish Creamery Salted Butter 400g', 'Dairy', 'butter'],
    ['Kilmeaden Mature Red Cheddar 200g', 'Dairy', 'cheddar-cheese'],
    ['Kilmeaden Mature White Block Cheddar Cheese 200g', 'Dairy', 'cheddar-cheese'],
    ['Brennans Sliced White Pan 800g', 'Bakery', 'sliced-bread'],
    ['Basmati Rice 1kg', 'Pasta & Rice', 'rice'],
    ['Thai Jasmine Rice 1kg', 'Pasta & Rice', 'rice'],
    ['Carrots Loose 1kg', 'Vegetables', 'carrots'],
    ['Fairy Max Power Lemon Washing Up Liquid 660ml', 'Household', 'washing-up-liquid'],
    ['Colgate Total Original Toothpaste 75ml', 'Personal Care', 'toothpaste'],
    ['Domestos Thick Toilet Bleach 1.25L', 'Household', 'toilet-cleaner'],
    ['Toilet Cleaner 750ml', 'Household', 'toilet-cleaner'],
  ])('%s -> %s', (name, category, expected) => expect(id(name, category)).toBe(expected));

  it.each([
    ['Kitchen Roll 2 Pack', 'Household'],
    ['Dettol Surface Cleanser Bio Wipes 30 Pack', 'Household'],
    ['Antibacterial Wipes 40 Pack', 'Household'],
    ['Carrot & Coriander Soup 400g', 'Chilled'],
    ['Tomato Soup 400g', 'Tinned'],
    ['Chicken Stock Cubes 8 Pack', 'Stock'],
    ['Cadbury Dairy Milk Pots of Joy 2 Pack', 'Dairy'],
    ['Oat Milk Unsweetened', 'Dairy Alternatives'],
    ['Avonmore Long Life Milk 1L', 'Dairy'],
    ['Chocolate Flavour Milk Drink', 'Dairy'],
    ['Coconut Milk 400ml', 'Tinned'],
    ['Avonmore Butter Milk 1L', 'Dairy'],
    ['Kerrygold Spreadable Irish Butter 200g', 'Dairy'],
    ['Peanut Butter Smooth', 'Spreads'],
    ['Butter Beans 400g', 'Tinned'],
    ['Kilmeaden Grated Mature Red Cheddar Cheese 200g', 'Dairy'],
    ['Medium Red Cheddar Cheese Slices Family Pack 17 Pack', 'Dairy'],
    ['Cheddar Cheese & Spring Onion Crinkle Cut Crisps 6 Pack', 'Snacks'],
    ['Fresh Brown Sliced Bread', 'Bakery'],
    ['Brennans Be Good Wholegrain Pan 600g', 'Bakery'],
    ['Goodfella\'s Deep Pan Pepperoni Pizza 411g', 'Frozen'],
    ['Easy Cook Brown Rice 1kg', 'Pasta & Rice'],
    ['Ben\'s Original Jasmine Microwave Rice 220g', 'Pasta & Rice'],
    ['Ben\'s Original Egg Fried Rice Ready To Heat 220g', 'Pasta & Rice'],
    ['Ella\'s Kitchen Apricot & Banana Baby Rice 4+ Months 120g', 'Baby'],
    ['Muller Rice Original Low Fat Dessert 180g', 'Dairy'],
    ['Carrot Batons 500g', 'Vegetables'],
    ['Carrots & Parsnips 500g', 'Vegetables'],
    ['Dishwasher Tablets 30 Pack', 'Household'],
    ['Domestos Thick Bleach 750ml', 'Household'],
    ['Domestos Power 5 Ocean Toilet Rim Block 50g', 'Household'],
    ['Lenor Dreamy Jasmine Fabric Conditioner', 'Household'],
    ['Low price offer', null],
  ])('%s gets the neutral fallback', (name, category) => expect(matchIllustration(name, category).status).not.toBe('matched'));

  it('leaves Brennans Super Bread unclassified until its exact variant is verified (owner decision, 30 Dec)', () => {
    for (const name of ['Brennans Super Bread 800g', 'Brennans Half Pan Super Bread 390g']) expect(matchIllustration(name, 'Bakery').status).toBe('none');
  });
  it('uses whole words only', () => {
    expect(id('Price Check Pack')).toBe('none');
    expect(id('Ricecrumb Bites')).toBe('none');
  });
  it('requires the product category to fit when it is known', () => {
    expect(id('Toothpaste 75ml', 'Snacks')).toBe('none');
    expect(id('Toothpaste 75ml')).toBe('toothpaste');
  });
  it('treats a name that fits two illustrations as uncertain', () => {
    expect(matchIllustration('Cheddar and Salted Butter Pack', 'Dairy').status).toBe('ambiguous');
    expect(illustrationForProduct('Cheddar and Salted Butter Pack', 'Dairy')).toBeNull();
  });
  it('normalises punctuation, ampersands and accents', () => {
    expect(normaliseName("Müller Semi-Skimmed & Kid's")).toBe('muller semi skimmed and kids');
  });
});

describe('illustration assets', () => {
  const pub = join(process.cwd(), 'public/illustrations/products');
  it('ships every derivative for every manifest entry, as WebP, with the catalogue size under 60KB', () => {
    for (const entry of manifest.illustrations) {
      for (const w of manifest.derivativeWidths) {
        const f = join(pub, `${entry.id}-${w}.webp`);
        expect(existsSync(f), f).toBe(true);
        expect(readFileSync(f).subarray(8, 12).toString('ascii')).toBe('WEBP');
      }
      expect(statSync(join(pub, `${entry.id}-480.webp`)).size).toBeLessThanOrEqual(60 * 1024);
    }
  });
  it('records a full sha256 for every master', () => {
    for (const entry of manifest.illustrations) expect(entry.sha256).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe('illustration matching stays presentation-only', () => {
  // Matching must never influence identity, comparison, pack size or substitution. Only image components and the
  // preview review page may import it.
  const allowed = [/^src\/components\/ui-v1\/imagery\//, /^src\/app\/preview\/ui\//, /^src\/lib\/illustrations\//, /^src\/lib\/__tests__\/illustration-/, /^src\/lib\/ui-v1\/illustration-review/];
  const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(d =>
    d.isDirectory() ? walk(join(dir, d.name)) : /\.(ts|tsx)$/.test(d.name) ? [join(dir, d.name)] : []);
  it('is imported only by image components and the preview', () => {
    const offenders = walk('src').filter(f => /(?:from\s+|import\s*\(\s*|require\(\s*)['"][^'"]*lib\/illustrations\//.test(readFileSync(f, 'utf8')))
      .filter(f => !allowed.some(a => a.test(f)));
    expect(offenders).toEqual([]);
  });
});
