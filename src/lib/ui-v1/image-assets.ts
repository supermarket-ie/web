import type { IllustrationKind } from '@/components/ui-v1/imagery/CategoryIllustration';

/**
 * Slot for the separately developed visual asset library. Map a category kind (or a specific product id) to a
 * first-party asset path; SVG, WebP, PNG and AVIF all work, any aspect ratio (shown contained on a neutral tile).
 * Unmapped kinds use the built-in line illustration; a missing or failing file falls back the same way.
 *
 *   ILLUSTRATION_ASSETS.cheese = '/assets/products/cheese.webp';
 *   PRODUCT_ASSETS['<canonical product id>'] = { src: '/assets/products/kerrygold-butter.png', kind: 'representative' };
 */
export const ILLUSTRATION_ASSETS: Partial<Record<IllustrationKind, string>> = {};
export const PRODUCT_ASSETS: Record<string, { src: string; kind: 'verified' | 'representative'; alt?: string }> = {};
export const SUPPORTED_ASSET_TYPES = ['image/svg+xml', 'image/webp', 'image/png', 'image/avif', 'image/jpeg'] as const;
