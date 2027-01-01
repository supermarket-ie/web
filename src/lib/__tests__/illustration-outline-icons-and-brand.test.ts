import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import manifest from '@/lib/illustrations/manifest.json';
import { OUTLINE_ICONS, OUTLINE_ONLY_ICONS } from '@/lib/visual-assets';
import { outlineIconFor } from '@/components/ui-v1/imagery/outline-icon';
import { BRAND_FILES } from '@/components/ui-v1/brand/BrandLogo';
const pub = (src: string) => join('public', src);
const OUTLINE_ONLY = ['broccoli', 'onions', 'eggs', 'tinned-tomatoes', 'breakfast-cereal'];
describe('outline icon registry (Creative review 02)', () => {
  it('registers exactly the 12 manifest keys plus the 5 outline-only icons', () => {
    const manifestIds = manifest.illustrations.map(e => e.id).sort();
    expect(manifestIds).toHaveLength(12);
    expect(Object.keys(OUTLINE_ICONS).sort()).toEqual([...manifestIds, ...OUTLINE_ONLY].sort());
    expect(OUTLINE_ONLY_ICONS.map(m => m.id).sort()).toEqual([...OUTLINE_ONLY].sort());
  });
  it('ships every icon as a 48x48 forest outline SVG with no text', () => {
    for (const [id, icon] of Object.entries(OUTLINE_ICONS)) {
      const f = pub(icon!.src); expect(existsSync(f), f).toBe(true);
      const svg = readFileSync(f, 'utf8');
      expect(svg, id).toMatch(/^<svg [^>]*width="48" height="48" viewBox="0 0 48 48"/);
      expect(svg, id).toContain('stroke="#003B10"');
      expect(svg, id).not.toMatch(/<text|<image|<script/);
    }
  });
});
describe('outline icon selection', () => {
  it('uses the manifest scope for the 12 manifest icons', () => {
    expect(outlineIconFor('Fresh Whole Milk 2L', 'Dairy')?.id).toBe('milk');
    expect(outlineIconFor('Irish Carrots 1kg', 'Vegetables')?.id).toBe('carrots');
    expect(outlineIconFor('Carrot Batons 300g', 'Vegetables')).toBeNull(); // manifest excludes prepared carrots
  });
  // Names from the 16 Nov 2026 catalogue export: every member of each outline-only mapping, and the near misses.
  it.each([
    ['Broccoli', 'Vegetables', 'broccoli'], ['Tenderstem Broccoli 200g', 'Vegetables', 'broccoli'],
    ['Brown Onions', 'Vegetables', 'onions'], ['Large Red Onions', 'Vegetables', 'onions'], ['Mild Onions 3 Pack', 'Vegetables', 'onions'],
    ['Onions 1kg', 'Vegetables', 'onions'], ['Red Onion Sleeve 3 Pack', 'Vegetables', 'onions'],
    ['Free Range Eggs 6', 'Dairy', 'eggs'], ['Free Range Eggs 12', 'Dairy', 'eggs'],
    ['Chopped Tomatoes 400g', 'Tinned', 'tinned-tomatoes'], ['Chopped Tomatoes 4 Pack', 'Tinned', 'tinned-tomatoes'],
    ['Peeled Plum Tomatoes in Tomato Juice', 'Tinned', 'tinned-tomatoes'], ['Chunky Chopped Tomatoes with Herbs in Tomato Juice', 'Tinned', 'tinned-tomatoes'],
    ['Cornflakes', 'Breakfast', 'breakfast-cereal'], ['Rice Krispies', 'Breakfast', 'breakfast-cereal'], ['Weetabix 24 Pack', 'Breakfast', 'breakfast-cereal'],
    ['Bran Flakes', 'Breakfast', 'breakfast-cereal'], ["Kellogg's Fruit 'N Fibre Cereal 500g", 'Breakfast', 'breakfast-cereal'], ['Shreddies', 'Breakfast', 'breakfast-cereal'],
  ])('maps %s (%s) to %s', (name, category, id) => {
    expect(outlineIconFor(name, category)?.id).toBe(id);
  });
  it.each([
    ['Frozen Broccoli 900g', 'Frozen'], ['Green Isle Broccoli Florets 450g', 'Frozen'], ["Ella's Kitchen Pears Peas & Broccoli Pouch 4+Months 120g", 'Baby'],
    ['Spring Onions', 'Vegetables'], ['Diced White Onion 200g', 'Vegetables'], ['Pickled Pink Onion', 'Tinned'], ['Onion Powder', 'Seasoning'],
    ['Tayto Onion Rings 40g', 'Snacks'], ['Heinz French Onion Soup 400g', 'Tinned'],
    ['Egg Noodles', 'Pasta & Rice'], ['Express Egg Fried Rice 250g', 'Pasta & Rice'], ['Heinz By Nature Egg Custard 6+ Months 120g', 'Baby'],
    ['Sundried Tomatoes', 'Tinned'], ['Cherry Tomatoes 250g', 'Fruit'], ['Passata 500g', 'Tinned'], ['Tomato Puree 200g', 'Tinned'],
    ['Choco Rice Cereal Bars 6 Pack', 'Breakfast'], ["Kellogg's Rice Krispies Squares Chocolate Caramel 36g", 'Breakfast'],
    ['Milk & Cereal Breakfast Biscuits', 'Breakfast'], ['Porridge Oats 1kg', 'Breakfast'], ['Crunchy Granola 500g', 'Breakfast'],
  ])('gives %s (%s) no icon', (name, category) => {
    expect(outlineIconFor(name, category)).toBeNull();
  });
  it('requires a known category for outline-only icons', () => {
    expect(outlineIconFor('Free Range Eggs 6', null)).toBeNull();
    expect(outlineIconFor('Brown Onions', undefined)).toBeNull();
  });
});
describe('brand files (Creative review 02)', () => {
  it('renders each logo file at the viewBox it declares', () => {
    for (const f of Object.values(BRAND_FILES)) {
      const svg = readFileSync(pub(f.src), 'utf8');
      expect(svg).toMatch(new RegExp(`^<svg [^>]*viewBox="0 0 ${f.w} ${f.h}" width="${f.w}" height="${f.h}"`));
    }
    for (const f of ['smie-app-dark.svg', 'smie-app-mint.svg']) expect(existsSync(pub(`/brand/${f}`))).toBe(true);
  });
});
describe('department banners (Creative review 02)', () => {
  it('registers all four featured departments as decorative 3:2 WebP at 480 and 960 only', async () => {
    const { DEPARTMENT_BANNERS, FEATURED_DEPARTMENTS } = await import('@/lib/visual-assets');
    const { readdirSync } = await import('node:fs');
    for (const id of FEATURED_DEPARTMENTS) {
      const b = DEPARTMENT_BANNERS[id]!;
      expect(b.alt).toBe('');
      expect(b.width * 2).toBe(b.height * 3);
      for (const w of [480, 960]) {
        const buf = readFileSync(pub(`/visual-assets/banners/${id}-${w}.webp`));
        expect(buf.subarray(8, 12).toString('ascii')).toBe('WEBP');
        expect(b.srcSet).toContain(`${id}-${w}.webp ${w}w`);
      }
    }
    expect(readdirSync('public/visual-assets/banners').sort()).toEqual(FEATURED_DEPARTMENTS.flatMap(id => [`${id}-480.webp`, `${id}-960.webp`]).sort());
  });
});
