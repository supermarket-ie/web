'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PREVIEW_BASE } from '@/lib/ui-v1/preview-gate';
import { Plus } from 'lucide-react';
import { ProductImage, type ProductImageSource } from '../imagery/ProductImage';
import { PriceDisplay, PriceFreshness, UnitPrice } from '../Price';
import { MatchStatus, type MatchStatusKind } from '../MatchStatus';
import { QuantityStepper } from '../QuantityStepper';
import { useBasket } from '../basket/BasketProvider';

export type ProductCardView = {
  id: string; slug: string; href: string; name: string; brand: string | null; pack: string | null; category: string | null;
  image: ProductImageSource; retailer: string; retailerName: string; storeProductId: string | null;
  priceCents: number | null; wasCents: number | null; promotion: string | null;
  unitPrice: { price: number; per: 'kg' | 'l' | 'each' } | null; observedAt: string | null; stale: boolean;
  status: MatchStatusKind | null;
};

export function ProductCard({ product, priority = false, replaceKey }: { product: ProductCardView; priority?: boolean; replaceKey?: string | null }) {
  const basket = useBasket();
  const router = useRouter();
  const qty = basket.quantityOf(product.id, product.retailer);
  const item = { productId: product.id, slug: product.slug, name: product.name, pack: product.pack, category: product.category,
    retailer: product.retailer, retailerName: product.retailerName, storeProductId: product.storeProductId,
    priceCents: product.priceCents, observedAt: product.observedAt };
  return <article className="group relative flex h-full flex-col rounded-sm-card border border-sm-border bg-white p-3 shadow-sm-card transition-shadow hover:shadow-sm-raised motion-reduce:transition-none sm:p-4">
    <Link href={product.href} className="block rounded-xl focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sm-action">
      <ProductImage name={product.name} category={product.category} image={product.image} priority={priority} />
      <h3 className="mt-3 line-clamp-2 min-h-11 text-[15px] font-semibold leading-snug text-sm-ink sm:text-base">
        {product.brand && !product.name.toLowerCase().startsWith(product.brand.toLowerCase()) ? <span className="text-sm-muted">{product.brand} </span> : null}{product.name}
      </h3>
    </Link>
    <p className="mt-0.5 min-h-5 text-sm text-sm-muted">{product.pack ?? '\u00a0'}</p>
    {product.status && <div className="mt-1"><MatchStatus kind={product.status} /></div>}
    <div className="mt-auto pt-3">
      {product.promotion && <p className="mb-1 text-xs font-semibold text-sm-warning-ink">{product.promotion}</p>}
      <div className="flex items-end justify-between gap-2">
        <div className="min-w-0">
          <PriceDisplay cents={product.priceCents} was={product.wasCents} label="No current price" />
          <div className="flex flex-wrap items-center gap-x-2"><UnitPrice unit={product.unitPrice} /><span className="text-xs text-sm-muted">{product.retailerName}</span></div>
        </div>
        {replaceKey ? (product.priceCents !== null && <button type="button" onClick={() => { basket.replace(replaceKey, item); router.push(`${PREVIEW_BASE}/basket`); }}
            className="min-h-11 shrink-0 rounded-sm-button bg-sm-forest px-3 text-sm font-semibold text-white hover:bg-sm-action focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sm-action">Choose this</button>)
        : qty === 0
          ? <button type="button" onClick={() => basket.setQuantity(item, 1)} disabled={!basket.ready}
              aria-label={`Add ${product.name} to basket`}
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-sm-forest text-white hover:bg-sm-action focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sm-action disabled:opacity-50">
              <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} />
            </button>
          : null}
      </div>
      {!replaceKey && qty > 0 && <div className="mt-2"><QuantityStepper size="sm" value={qty} label={product.name} onChange={n => basket.setQuantity(item, n)} onRemove={() => basket.setQuantity(item, 0)} /></div>}
      <div className="mt-2"><PriceFreshness observedAt={product.observedAt} stale={product.stale} /></div>
    </div>
  </article>;
}
