import 'server-only';
import { readFileSync } from 'node:fs';
import { buildProductCatalogue, type CatalogueProduct } from '@/lib/product-catalogue';
import { getProductCatalogue } from '@/lib/product-catalogue-data';
import type { ProductPrice } from '@/lib/price-data';
import { WEEKLY_STORES, WEEKLY_STORE_NAMES, type WeeklyStore } from '@/lib/weekly-shop';
import type { MatchStatusKind } from '@/components/ui-v1/MatchStatus';
import type { ProductCardView } from '@/components/ui-v1/catalogue/ProductCard';
import type { ProductImageSource } from '@/components/ui-v1/imagery/ProductImage';
import { SAMPLE_OFFERS, SAMPLE_RECORDS } from './fixtures/sample-catalogue';
import { packText } from './pack-text';
import { PREVIEW_BASE } from './preview-gate';
import { PRODUCT_ASSETS } from './image-assets';

/**
 * Catalogue data for the preview. `sample` (default) runs the EXISTING buildProductCatalogue over the committed
 * sample snapshot; `live` uses the existing getProductCatalogue service unchanged. Either way prices, trust
 * rules and comparison classes come from the existing catalogue code; this file only maps them for display.
 */
export type PreviewDataMode = 'sample' | 'live';
export const previewDataMode = (): PreviewDataMode => (process.env.SMIE_UI_PREVIEW_DATA === 'live' ? 'live' : 'sample');

export async function getPreviewCatalogue(now = Date.now()): Promise<{ products: CatalogueProduct[]; mode: PreviewDataMode }> {
  if (previewDataMode() === 'live') return { products: await getProductCatalogue(), mode: 'live' };
  const newest = now - 6 * 3600_000;
  // Local scale testing only: SMIE_UI_PREVIEW_SAMPLE_FILE points at a JSON { records, offers } export in the same
  // shape as the committed sample (preview routes are gated, so this never runs in production).
  const file = process.env.SMIE_UI_PREVIEW_SAMPLE_FILE;
  const sample = file ? JSON.parse(readFileSync(file, 'utf8')) as { records: typeof SAMPLE_RECORDS; offers: typeof SAMPLE_OFFERS } : { records: SAMPLE_RECORDS, offers: SAMPLE_OFFERS };
  const prices: ProductPrice[] = sample.offers.map(o => ({ ...o, was_price: null, on_promotion: false, store_url: null,
    observed_at: new Date(newest - o.age_ms).toISOString(), source: 'sample', relationship_type: 'exact', freshness_state: 'fresh' }));
  return { products: buildProductCatalogue(sample.records, prices, now), mode: 'sample' };
}

/**
 * Preview image availability for testing the image hierarchy. Existing `image_url` values are NOT used: their
 * provenance and licence are unverified, so they may not be shown as product photographs.
 *  none (default): no photographs, illustrations or text-first only.  all / half: first-party fixture images.
 *  fail: image URLs that 404 (exercise the fallback).  slow: images served after a delay.
 */
export type ImageMode = 'none' | 'all' | 'half' | 'fail' | 'slow';
export const parseImageMode = (v: string | string[] | undefined): ImageMode =>
  (['none', 'all', 'half', 'fail', 'slow'] as const).find(m => m === v) ?? 'none';

function hash(s: string) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); }
export function previewImageFor(product: { id: string; name: string }, mode: ImageMode): ProductImageSource {
  // Supplied first-party assets always win over preview modes.
  if (PRODUCT_ASSETS[product.id]) return PRODUCT_ASSETS[product.id];
  if (mode === 'none') return null;
  if (mode === 'half' && hash(product.id) % 2 === 1) return null;
  const src = mode === 'fail' ? `${PREVIEW_BASE}/fixture-image/missing-${product.id}`
    : `${PREVIEW_BASE}/fixture-image/${encodeURIComponent(product.id)}${mode === 'slow' ? '?delay=2500' : ''}`;
  // Fixture images are first-party placeholders standing in for future verified images.
  return { src, kind: hash(product.id) % 3 === 0 ? 'representative' : 'verified', alt: `${product.name} (fixture image)` };
}

const stale = (observedAt: string | null, now: number) => !!observedAt && now - Date.parse(observedAt) > 3 * 86400000;

/** Comparison status for display. Positive claims only where the comparison layer established them. */
function statusOf(product: CatalogueProduct, store: WeeklyStore): MatchStatusKind | null {
  const count = WEEKLY_STORES.filter(s => product.offers[s]).length;
  const type = product.offers[store]?.comparisonType;
  if (count < 2) return null;
  if (type === 'exact_product') return 'verified_exact';
  if (type === 'comparable_alternative') return 'similar';
  return null;
}

/** The selected retailer's offer, or (when none is selected) the retailer with the lowest current price. */
export function cardView(product: CatalogueProduct, opts: { retailer: WeeklyStore | null; imageMode: ImageMode; now: number; base?: string }): ProductCardView {
  const store = opts.retailer ?? WEEKLY_STORES.filter(s => product.offers[s]).sort((a, b) => product.offers[a]!.price - product.offers[b]!.price)[0] ?? 'supervalu';
  const offer = product.offers[store];
  return {
    id: product.id, slug: product.slug, href: `${opts.base ?? PREVIEW_BASE}/browse/${product.slug}`, name: product.name, brand: product.brand,
    pack: packText(offer?.name ?? product.name), category: product.category, image: previewImageFor(product, opts.imageMode),
    retailer: store, retailerName: WEEKLY_STORE_NAMES[store], storeProductId: offer?.storeProductId ?? null,
    priceCents: offer ? Math.round(offer.price * 100) : null, wasCents: offer?.wasPrice ? Math.round(offer.wasPrice * 100) : null,
    promotion: null, unitPrice: offer?.unitPrice ?? null, observedAt: offer?.observedAt ?? null, stale: stale(offer?.observedAt ?? null, opts.now),
    status: offer ? statusOf(product, store) : null, offerName: offer?.name ?? null,
  };
}

export const isWeeklyStore = (v: unknown): v is WeeklyStore => typeof v === 'string' && (WEEKLY_STORES as readonly string[]).includes(v);

/** Compact current-offer index for client-side repricing (repeat a list, receipt to list). Integer cents. */
export function priceIndexOf(products: CatalogueProduct[]): import('./repeat').PriceIndex {
  const index: import('./repeat').PriceIndex = {};
  for (const p of products) for (const store of WEEKLY_STORES) {
    const o = p.offers[store];
    if (!o) continue;
    (index[p.id] ??= {})[store] = { name: o.name, pack: packText(o.name), priceCents: Math.round(o.price * 100), observedAt: o.observedAt, storeProductId: o.storeProductId ?? null };
  }
  return index;
}
