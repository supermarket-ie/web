import { describe, expect, it } from 'vitest';
import { illustrationFor } from '../imagery/CategoryIllustration';
describe('neutral fallback symbol selection', () => {
  it.each([
    // A known category decides.
    ['Fairy Max Power Lemon Washing Up Liquid 660ml', 'household', 'cleaning'], ['Fresh Whole Milk 2L', 'dairy', 'milk'],
    ['Chopped Tomatoes 400g', 'tinned', 'canned'], ['Andrex Complete Clean Toilet Tissue (4 Roll)', 'household', 'cleaning'],
    ['Pampers Baby Wipes 52', 'baby', 'baby'], ['Unknown thing', 'household', 'cleaning'],
    ["Goodfella's Deep Pan Pepperoni Pizza 411g", 'Frozen', 'frozen'],
    // A known but unmapped category gets the plain symbol, never a guess from the name.
    ['Cadbury Dairy Milk Chocolate Bar 47g', 'Snacks', null], ['Butter Mintoes', 'Snacks', null],
    // No category: name keywords.
    ['Colgate Cavity Protection Toothpaste 75ml', null, 'toiletries'], ['Onions 1kg', null, 'vegetables'], ['Lemons 4 Pack', null, 'fruit'],
    ['Andrex Ultimate Fresh Moist Toilet Tissue Hygiene Wipes', null, 'wipes'], ['Avonmore Chicken Masala High Protein Soup 400g', null, 'soup'],
    ['Mixed Spice Seasoning', null, null], ['Non-stick Frying Pan 28cm', null, null],
  ])('%s (%s) -> %s', (name, category, kind) => expect(illustrationFor(name, category)).toBe(kind));
});
