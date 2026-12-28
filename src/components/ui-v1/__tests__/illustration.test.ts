import { describe, expect, it } from 'vitest';
import { illustrationFor } from '../imagery/CategoryIllustration';
describe('illustration selection', () => {
  it.each([
    ['Fairy Max Power Lemon Washing Up Liquid 660ml', 'household', 'cleaning'], ['Colgate Cavity Protection Toothpaste 75ml', null, 'toiletries'],
    ['Fresh Whole Milk 2L', 'dairy', 'milk'], ['Onions 1kg', null, 'vegetables'], ['Lemons 4 Pack', null, 'fruit'], ['Chopped Tomatoes 400g', 'tinned', 'canned'],
    ['Mixed Spice Seasoning', null, null], ['Unknown thing', 'household', 'cleaning'],
  ])('%s -> %s', (name, category, kind) => expect(illustrationFor(name, category)).toBe(kind));
});
