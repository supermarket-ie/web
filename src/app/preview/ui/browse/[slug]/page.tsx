import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight, ExternalLink, Info } from 'lucide-react';
import { ProductImage } from '@/components/ui-v1/imagery/ProductImage';
import { PriceDisplay, PriceFreshness, UnitPrice } from '@/components/ui-v1/Price';
import { MatchStatus, type MatchStatusKind } from '@/components/ui-v1/MatchStatus';
import { AddToBasket } from '@/components/ui-v1/catalogue/AddToBasket';
import { RetailerSwitch } from '@/components/ui-v1/catalogue/RetailerSwitch';
import { cardView, getPreviewCatalogue, isWeeklyStore, parseImageMode } from '@/lib/ui-v1/catalogue-view';
import { departmentOf } from '@/lib/ui-v1/departments';
import { isOwnLabel } from '@/lib/comparison-policy';
import { catalogueOffers } from '@/lib/product-catalogue';
import { WEEKLY_STORE_NAMES } from '@/lib/weekly-shop';
import { PREVIEW_BASE, requestTime } from '@/lib/ui-v1/preview-gate';

const COMPARISON: Record<string, MatchStatusKind> = { exact_product: 'verified_exact', comparable_alternative: 'similar', unverified: 'unverified', not_comparable: 'incompatible' };

export default async function ProductDetail({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ retailer?: string; images?: string }> }) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const now = requestTime();
  const { products, mode } = await getPreviewCatalogue(now);
  const product = products.find(p => p.slug === slug);
  if (!product) notFound();
  const offers = catalogueOffers(product);
  const retailer = isWeeklyStore(sp.retailer) && product.offers[sp.retailer] ? sp.retailer : offers[0]?.store ?? null;
  const card = cardView(product, { retailer, imageMode: parseImageMode(sp.images), now });
  const offer = retailer ? product.offers[retailer] : undefined;
  const dept = departmentOf(product.category);
  const ownLabel = offer ? isOwnLabel(offer.name) : false;
  return <div className="mx-auto max-w-[1200px] px-4 pt-5 sm:px-8 lg:px-12">
    <nav aria-label="Breadcrumb"><ol className="flex flex-wrap items-center gap-1 text-sm text-sm-muted [&_a]:inline-flex [&_a]:min-h-11 [&_a]:min-w-11 [&_a]:items-center [&_a]:justify-center">
      <li><Link href={PREVIEW_BASE} className="hover:underline">Home</Link></li><li aria-hidden="true"><ChevronRight className="size-4" /></li>
      <li><Link href={`${PREVIEW_BASE}/browse`} className="hover:underline">Browse</Link></li>
      {dept && <><li aria-hidden="true"><ChevronRight className="size-4" /></li><li><Link href={`${PREVIEW_BASE}/browse?department=${dept.slug}`} className="hover:underline">{dept.name}</Link></li></>}
      <li aria-hidden="true"><ChevronRight className="size-4" /></li><li aria-current="page" className="font-medium text-sm-ink">{product.name}</li>
    </ol></nav>
    <div className="mt-5 grid gap-8 md:grid-cols-[minmax(0,440px)_1fr] lg:gap-12">
      <div><ProductImage name={product.name} category={product.category} image={card.image} size="detail" priority /></div>
      <div>
        {product.brand && <p className="text-sm font-semibold uppercase tracking-[0.1em] text-sm-muted">{product.brand}</p>}
        <h1 className="font-sm-display text-[32px] font-extrabold leading-tight tracking-[-0.03em] text-sm-forest sm:text-[40px]">{product.name}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-sm-muted">
          {card.pack && <span>{card.pack}</span>}{ownLabel && <MatchStatus kind="own_brand" label={`${WEEKLY_STORE_NAMES[retailer!]} own brand`} />}
        </div>
        <div className="mt-5 rounded-sm-card border border-sm-border bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-sm-forest">{retailer ? `At ${WEEKLY_STORE_NAMES[retailer]}` : 'No current price'}</p>
            {offers.length > 0 && <RetailerSwitch value={retailer ?? 'supervalu'} allowAny={false} />}
          </div>
          {offer && <p className="mt-2 text-sm text-sm-ink">{offer.name}</p>}
          <div className="mt-2 flex flex-wrap items-baseline gap-3"><PriceDisplay cents={card.priceCents} was={card.wasCents} size="lg" /><UnitPrice unit={card.unitPrice} /></div>
          <div className="mt-1 flex flex-wrap gap-x-3"><PriceFreshness observedAt={card.observedAt} stale={card.stale} /><span className="text-xs text-sm-muted">Prices may vary by store.{mode === 'sample' ? ' Sample prices.' : ''}</span></div>
          <div className="mt-4"><AddToBasket item={{ productId: product.id, slug: product.slug, name: product.name, pack: card.pack, category: product.category,
            retailer: card.retailer, retailerName: card.retailerName, storeProductId: card.storeProductId, priceCents: card.priceCents, observedAt: card.observedAt }} /></div>
          {offer?.storeUrl && <a href={offer.storeUrl} rel="noopener noreferrer" target="_blank" className="mt-4 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-sm-action hover:underline">View at {WEEKLY_STORE_NAMES[retailer!]}<ExternalLink aria-hidden="true" className="size-4" /><span className="sr-only">(opens the retailer’s site)</span></a>}
        </div>

        <section aria-labelledby="other-offers" className="mt-6">
          <h2 id="other-offers" className="font-sm-display text-xl font-bold text-sm-forest">At other supermarkets</h2>
          {offers.filter(o => o.store !== retailer).length === 0 ? <p className="mt-2 text-sm text-sm-muted">No other supermarket currently has a checked price for this product.</p>
            : <ul className="mt-2 divide-y divide-sm-border rounded-sm-card border border-sm-border bg-white">
              {offers.filter(o => o.store !== retailer).map(o => <li key={o.store} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0"><p className="font-semibold">{WEEKLY_STORE_NAMES[o.store]}</p><p className="text-sm text-sm-muted">{o.name}</p>
                  <div className="mt-1"><MatchStatus kind={COMPARISON[o.comparisonType ?? 'unverified'] ?? 'unverified'} label={o.differentPack ? 'Different pack size' : o.comparisonType === 'not_comparable' ? 'Not the same product' : undefined} /></div></div>
                <div className="text-right"><PriceDisplay cents={Math.round(o.price * 100)} size="sm" /><div><PriceFreshness observedAt={o.observedAt} /></div></div>
              </li>)}</ul>}
          <p className="mt-2 flex gap-2 text-xs text-sm-muted"><Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />“Verified same product” means the offers were independently checked as identical. Own-brand products from different supermarkets are never listed as the same product.</p>
        </section>

        <section aria-labelledby="history" className="mt-6">
          <h2 id="history" className="font-sm-display text-xl font-bold text-sm-forest">Price history</h2>
          <p className="mt-2 text-sm text-sm-muted">Not enough reliable price history to show a chart yet.</p>
        </section>
        <section aria-labelledby="info" className="mt-6">
          <h2 id="info" className="font-sm-display text-xl font-bold text-sm-forest">Ingredients, nutrition and allergens</h2>
          <p className="mt-2 text-sm text-sm-muted">We don’t have verified product information for this item. Always check the packaging or the retailer’s product page, especially for allergens.</p>
        </section>
      </div>
    </div>
  </div>;
}
