/**
 * The three visual asset families. Each family has its own slot so supplied artwork can be dropped in without
 * touching components. All slots accept first-party SVG, WebP, PNG or AVIF files under /public.
 *
 * 1. Department banners: full-colour compositions for featured departments (homepage). Keyed by department slug.
 * 2. Catalogue images: full-colour product illustrations (src/lib/illustrations/manifest.json, selected by
 *    match.ts) and verified authorised photography (src/lib/ui-v1/image-assets.ts, PRODUCT_ASSETS). Used by
 *    catalogue cards and product pages.
 * 3. Outline icons: bespoke green outline SVGs for compact rows (shopping lists, basket, shopping mode, receipt,
 *    dashboard). Keyed by the same illustration ids as the manifest, so the approved matching scopes apply.
 *
 * Artwork is presentation only: it never affects identity, comparison, pack size or substitution.
 */
export type VisualAsset = { src: string; srcSet?: string; width: number; height: number; alt: string };

/** Featured departments on the homepage, in display order (four columns on desktop, two on mobile). */
export const FEATURED_DEPARTMENTS = ['fresh-food', 'dairy', 'food-cupboard', 'household'] as const;
export type FeaturedDepartment = (typeof FEATURED_DEPARTMENTS)[number];

/** Family 1: department banner artwork, one 3:2 WebP (480 and 960 wide) per featured department. */
const banner = (id: FeaturedDepartment): VisualAsset => ({
  src: `/visual-assets/banners/${id}-960.webp`,
  srcSet: `/visual-assets/banners/${id}-480.webp 480w, /visual-assets/banners/${id}-960.webp 960w`,
  width: 960, height: 640, alt: '', // decorative: the card's live text names the department
});
/**
 * Creative review 02 banners: transparent compositions padded to 3:2 by banners.sh (artwork on the right, the
 * left ~38% clear for the department name). Masters (1254x1254 RGBA) stay private in
 * ~/Developer/smie-creative-review-02/masters with a SHA256SUMS file; only the 480 and 960 derivatives are published.
 */
export const DEPARTMENT_BANNERS: Partial<Record<FeaturedDepartment, VisualAsset>> = {
  'fresh-food': banner('fresh-food'), dairy: banner('dairy'), 'food-cupboard': banner('food-cupboard'), household: banner('household'),
};

/**
 * Family 3: compact outline icons (Creative review 02): forest-green (#003B10) strokes on a transparent 48x48
 * viewBox, no text, files imported unchanged into /public/visual-assets/outline. Shown at 24-32px in compact rows.
 *
 * OUTLINE_ICONS is keyed by the 12 illustration ids in manifest.json, so each icon inherits that entry's approved
 * matching scope exactly. OUTLINE_ONLY_ICONS are icons with no full-colour illustration; each has its own explicit
 * product-type mapping (below), checked against the catalogue export in outline-icons.test.ts.
 */
const outline = (id: string) => ({ src: `/visual-assets/outline/${id}.svg` });
export const OUTLINE_ICONS: Partial<Record<string, { src: string }>> = {
  'toilet-tissue': outline('toilet-tissue'), 'hygiene-wipes': outline('hygiene-wipes'), 'chicken-soup': outline('chicken-soup'),
  milk: outline('milk'), butter: outline('butter'), 'cheddar-cheese': outline('cheddar-cheese'), 'sliced-bread': outline('sliced-bread'),
  rice: outline('rice'), carrots: outline('carrots'), 'washing-up-liquid': outline('washing-up-liquid'), toothpaste: outline('toothpaste'),
  'toilet-cleaner': outline('toilet-cleaner'),
};
/**
 * Explicit product-type mappings for the outline-only icons. Same rules as the illustration manifest (whole-word
 * phrases on the normalised name, exclusions first, the manifest's global exclusions apply), plus two stricter
 * ones: the catalogue category must be KNOWN and listed, and a name that also qualifies for a manifest entry, or
 * for more than one of these, gets no icon. Include phrases name the product type itself; there is no generic
 * keyword (e.g. 'egg', 'flakes', 'tomato') that would pull in other products.
 */
export type OutlineOnlyMapping = { id: string; label: string; scope: string; categories: string[]; include: string[]; exclude: string[] };
export const OUTLINE_ONLY_ICONS: readonly OutlineOnlyMapping[] = [
  { id: 'broccoli', label: 'Broccoli', scope: 'Fresh broccoli heads, florets and tenderstem. Frozen, mixed and prepared vegetables excluded.',
    categories: ['vegetables'], include: ['broccoli', 'tenderstem'],
    exclude: ['cauliflower', 'carrot', 'carrots', 'peas', 'mix', 'mixed', 'medley', 'stir fry', 'with', 'and', 'cheese', 'rice', 'soup', 'frozen',
      'pouch', 'months', 'slaw', 'salad', 'prepared', 'steam', 'steamer', 'microwave'] },
  { id: 'onions', label: 'Onions', scope: 'Whole fresh brown, white and red onions. Spring onions, shallots, diced/prepared onions and onion-flavoured products excluded.',
    categories: ['vegetables'], include: ['onions', 'onion'],
    exclude: ['spring', 'scallion', 'scallions', 'shallot', 'shallots', 'diced', 'chopped', 'sliced', 'fried', 'crispy', 'pickled', 'rings', 'relish', 'chutney',
      'powder', 'granules', 'gravy', 'soup', 'mix', 'mixed', 'and', 'with', 'garlic', 'frozen', 'prepared', 'caramelised', 'marmalade'] },
  { id: 'eggs', label: 'Eggs', scope: 'Boxes of hen eggs. Egg products (noodles, pasta, fried rice, custard, mayonnaise), chocolate eggs and liquid egg excluded.',
    categories: ['dairy', 'chilled'], include: ['eggs'],
    exclude: ['easter', 'chocolate', 'creme', 'noodles', 'pasta', 'tagliatelle', 'pappardelle', 'fried rice', 'custard', 'mayonnaise', 'mayo', 'scotch',
      'liquid', 'whites', 'boiled', 'salad', 'sandwich'] },
  { id: 'tinned-tomatoes', label: 'Tinned tomatoes', scope: 'Tinned chopped, plum and peeled tomatoes. Passata, purée, sun-dried tomatoes and sauces excluded.',
    categories: ['tinned'], include: ['chopped tomatoes', 'plum tomatoes', 'peeled tomatoes', 'whole tomatoes', 'tinned tomatoes'],
    exclude: ['passata', 'puree', 'sundried', 'sun dried', 'sun blushed', 'paste', 'ketchup', 'soup', 'beans', 'pasta', 'ravioli', 'spaghetti', 'lentils'] },
  { id: 'breakfast-cereal', label: 'Breakfast cereal', scope: 'Boxed breakfast cereals. Cereal bars and squares, breakfast biscuits, porridge, oats, granola and muesli excluded.',
    categories: ['breakfast'], include: ['cereal', 'cornflakes', 'corn flakes', 'bran flakes', 'weetabix', 'rice krispies', 'cheerios', 'shreddies',
      'shredded wheat', 'special k', 'frosties', 'coco pops', 'crunchy nut', 'all bran', 'fruit n fibre'],
    exclude: ['bar', 'bars', 'squares', 'biscuit', 'biscuits', 'porridge', 'oats', 'oat', 'granola', 'muesli', 'drink', 'on the go', 'milk', 'pot', 'pots'] },
];
for (const m of OUTLINE_ONLY_ICONS) OUTLINE_ICONS[m.id] = outline(m.id);
