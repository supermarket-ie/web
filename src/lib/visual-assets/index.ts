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

/**
 * Family 1: department banner artwork. Empty until the commissioned compositions are supplied, e.g.
 *   DEPARTMENT_BANNERS['fresh-food'] = { src: '/visual-assets/banners/fresh-food-960.webp',
 *     srcSet: '/visual-assets/banners/fresh-food-480.webp 480w, /visual-assets/banners/fresh-food-960.webp 960w',
 *     width: 960, height: 640, alt: '' };   // decorative: the banner's text label names the department
 * Recommended master: 1920x1280 (3:2), safe area in the central 80%; shown with object-fit: cover.
 */
export const DEPARTMENT_BANNERS: Partial<Record<FeaturedDepartment, VisualAsset>> = {};

/**
 * Family 3: compact outline icons, keyed by illustration id (see manifest.json), e.g.
 *   OUTLINE_ICONS.milk = { src: '/visual-assets/outline/milk.svg' };
 * Recommended: single-colour forest-green (#003B10) strokes on a transparent 48x48 viewBox, no text.
 */
export const OUTLINE_ICONS: Partial<Record<string, { src: string }>> = {};
