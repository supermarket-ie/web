import { CATALOGUE_CATEGORIES } from '@/lib/catalogue-categories';
import type { IllustrationKind } from '@/components/ui-v1/imagery/CategoryIllustration';

type Slug = (typeof CATALOGUE_CATEGORIES)[number]['slug'];
/** Customer-facing departments, each a group of EXISTING catalogue categories (no new taxonomy). */
export const DEPARTMENTS: Array<{ slug: string; name: string; categories: Slug[]; illustration: IllustrationKind }> = [
  { slug: 'fresh-food', name: 'Fresh food', categories: ['vegetables', 'fruit', 'chilled'], illustration: 'vegetables' },
  { slug: 'dairy', name: 'Dairy', categories: ['dairy', 'dairy-alternatives'], illustration: 'milk' },
  { slug: 'meat-and-fish', name: 'Meat and fish', categories: ['meat', 'fish'], illustration: 'meat' },
  { slug: 'bakery', name: 'Bakery', categories: ['bakery'], illustration: 'bread' },
  { slug: 'food-cupboard', name: 'Food cupboard', categories: ['pasta-and-rice', 'tinned', 'breakfast', 'condiments', 'baking', 'spreads', 'oils', 'seasoning', 'stock', 'snacks'], illustration: 'canned' },
  { slug: 'frozen', name: 'Frozen', categories: ['frozen'], illustration: 'frozen' },
  { slug: 'drinks', name: 'Drinks', categories: ['beverages'], illustration: 'beverages' },
  { slug: 'household', name: 'Household', categories: ['household'], illustration: 'cleaning' },
  { slug: 'personal-care', name: 'Personal care', categories: ['personal-care'], illustration: 'toiletries' },
  { slug: 'baby', name: 'Baby', categories: ['baby'], illustration: 'baby' },
  { slug: 'pet-care', name: 'Pet care', categories: ['pet-care'], illustration: 'pet' },
];
const toSlug = (v: string) => v.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export function departmentOf(category: string | null | undefined) {
  const slug = toSlug(category ?? '');
  return DEPARTMENTS.find(d => (d.categories as string[]).includes(slug)) ?? null;
}
