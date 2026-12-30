/**
 * Per-product photography slot. Only authorised photographs tied to the exact SKU / GTIN / pack may be registered
 * as 'verified'. Product-type artwork is NOT registered here: it comes from the approved illustration manifest
 * (src/lib/illustrations/manifest.json) and is selected by src/lib/illustrations/match.ts.
 *
 *   PRODUCT_ASSETS['<canonical product id>'] = { src: '/assets/products/<file>.webp', kind: 'verified' };
 *
 * SVG, WebP, PNG, AVIF and JPEG all work, any aspect ratio (shown contained, never cropped).
 */
export const PRODUCT_ASSETS: Record<string, { src: string; kind: 'verified' | 'representative'; alt?: string }> = {};
export const SUPPORTED_ASSET_TYPES = ['image/svg+xml', 'image/webp', 'image/png', 'image/avif', 'image/jpeg'] as const;
