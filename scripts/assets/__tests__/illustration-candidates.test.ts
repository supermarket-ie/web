import { describe, expect, it } from 'vitest';
import { CANDIDATES, candidateFor } from '../illustration-candidates';
const id = (name: string, category?: string) => candidateFor(name, category)?.id ?? null;
describe('coverage candidate categories', () => {
  it.each([
    // Corrections from the 30 Dec review: flavoured water is not fresh fruit; prepared foods are not ingredients.
    ['Volvic Touch of Fruit Sugar Free Mango & Passionfruit Bottle 1.5L', 'Beverages', 'flavoured-water'],
    ['Ballygowan Still Natural Mineral Water Bottle 2L', 'Beverages', 'still-sparkling-water'],
    ['Deep River Rock Apricot Still Water Bottle 750ml', 'Beverages', 'flavoured-water'],
    ['Mango', 'Fruit', 'tropical-melon'],
    ['Brady Family Traditional Irish Shredded Ham 90g', 'Meat', 'cooked-meats'],
    ['Kilmeaden Grated Mature Red Cheddar Cheese 200g', 'Dairy', 'grated-cheese'],
    ['Heinz Cream Of Tomato Soup 400g', 'Tinned', 'soup'],
    ['Knorr Gourmet Leek & Potato Packet Soup 2 Portions 53g', 'Tinned', 'soup-packet'],
    ['Avonmore Vine Tomato and Basil Fresh Soup 400g', 'Chilled', 'soup-fresh'],
    ["Flahavan's Quick Oats Pot 44g", 'Breakfast', 'porridge-pots'],
    ['Spray Oil', 'Oils', 'oil-spray'],
    ['Lucozade Sport Orange 750ml', 'Beverages', 'energy-sports'],
    ['Lenor Exotic Bloom 26 Washes 858ml', 'Household', 'fabric-conditioner'],
    ['Spinach Baby Leaves 200g', 'Vegetables', 'leafy-salad'],
    ["Ben's Original Jasmine Microwave Rice 220g", 'Pasta & Rice', 'rice-pouches'],
    ['Free Range Eggs 12', 'Dairy', 'eggs'],
  ])('%s -> %s', (name, category, expected) => expect(id(name, category)).toBe(expected));
  it.each([
    ['Volvic Touch of Fruit Cherry Sugar Free Still Water Bottle', 'Fruit', 'tropical-melon'],
    ['Apple & Grape Mini Pots Twin Pack 80g', 'Fruit', 'apples'],
    ['Diced White Onion 200g', 'Vegetables', 'onions'],
    ['Chicken Mince', 'Meat', 'beef-mince'],
    ['Green Isle Lightly Battered Onion Rings 450g', 'Snacks', 'crisps'],
    ['Ginger Nuts', 'Snacks', 'crisps'],
    ['Luncheon Roll Slices 200g', 'Meat', 'sliced-cheese'],
    ['Chocolate Mini Rolls', 'Bakery', 'rolls-bagels'],
    ["Ella's Kitchen Apricot & Banana Baby Rice 4+ Months 120g", 'Baby', 'bananas'],
  ])('%s is not assigned to %s', (name, category, wrong) => expect(id(name, category)).not.toBe(wrong));
  it('keeps Brennans Super Bread out of every candidate category until its variant is verified', () => {
    expect(id('Brennans Super Bread 800g', 'Bakery')).toBeNull();
    expect(id('Brennans Half Pan Super Bread 390g', 'Bakery')).toBeNull();
  });
  it('has unique ids and every candidate allows at least one catalogue category', () => {
    expect(new Set(CANDIDATES.map(c => c.id)).size).toBe(CANDIDATES.length);
    for (const c of CANDIDATES) expect(c.categories.length).toBeGreaterThan(0);
  });
});
