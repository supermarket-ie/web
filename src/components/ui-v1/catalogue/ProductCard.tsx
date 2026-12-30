'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, TriangleAlert } from 'lucide-react';
import { PREVIEW_BASE } from '@/lib/ui-v1/preview-gate';
import { ProductImage, type ProductImageSource } from '../imagery/ProductImage';
import { UnitPrice } from '../Price';
import { MatchStatus, type MatchStatusKind } from '../MatchStatus';
import { QuantityStepper } from '../QuantityStepper';
import { useBasket } from '../basket/BasketProvider';
import { checkedDate, formatCents } from '@/lib/ui-v1/money';
import { nameParts } from '@/lib/ui-v1/product-name';

export type ProductCardView = {
  id: string; slug: string; href: string; name: string; brand: string | null; pack: string | null; category: string | null;
  image: ProductImageSource; retailer: string; retailerName: string; storeProductId: string | null;
  priceCents: number | null; wasCents: number | null; promotion: string | null;
  unitPrice: { price: number; per: 'kg' | 'l' | 'each' } | null; observedAt: string | null; stale: boolean;
  status: MatchStatusKind | null;
  /** The selected retailer's own product title, used to show own-brand and pack. */
  offerName?: string | null;
};

/**
 * Compact catalogue card: image, brand / description / pack, price with unit price, add. The whole card is the
 * product link except the add control. Prices are integer cents from the catalogue; a missing price is stated.
 */
export function ProductCard({ product, priority = false, replaceKey }: { product: ProductCardView; priority?: boolean; replaceKey?: string | null }) {
  const basket = useBasket();
  const router = useRouter();
  const qty = basket.quantityOf(product.id, product.retailer);
  const parts = nameParts(product.name, { brand: product.brand, offerName: product.offerName });
  const item = { productId: product.id, slug: product.slug, name: product.name, pack: product.pack, category: product.category,
    retailer: product.retailer, retailerName: product.retailerName, storeProductId: product.storeProductId,
    priceCents: product.priceCents, observedAt: product.observedAt };
  return <article className="group relative flex h-full flex-col rounded-xl bg-white p-2.5 ring-1 ring-sm-border transition-shadow hover:shadow-sm-card hover:ring-sm-border-strong motion-reduce:transition-none sm:p-3">
    <ProductImage name={product.name} category={product.category} image={product.image} priority={priority} />
    <div className="mt-2.5 flex min-h-[4.25rem] flex-col">
      {parts.brand && <p className="truncate text-xs font-semibold uppercase tracking-[0.04em] text-sm-muted">{parts.brand}</p>}
      <h3 className="line-clamp-2 text-[15px] font-semibold leading-[1.3] text-sm-ink">
        <Link href={product.href} className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-sm-action">
          {parts.description}<span className="sr-only">{parts.pack ? `, ${parts.pack}` : ''}</span>
        </Link>
      </h3>
      {parts.pack && <p aria-hidden="true" className="mt-0.5 text-[13px] text-sm-muted">{parts.pack}</p>}
    </div>
    {(product.status || product.promotion) && <div className="mt-1.5 flex flex-wrap gap-1">
      {product.status && <MatchStatus kind={product.status} />}
      {product.promotion && <span className="text-xs font-semibold text-sm-warning-ink">{product.promotion}</span>}
    </div>}
    <div className="mt-auto pt-2">
      {/* Fixed-height slot so prices and Add buttons line up across a row whether or not a card shows it. */}
      <p className="mb-1 flex h-4 items-center gap-1 whitespace-nowrap text-[11px] font-semibold leading-4 text-sm-warning-ink">
        {product.stale && product.observedAt && <><TriangleAlert aria-hidden="true" className="size-3" />Price from {checkedDate(product.observedAt)}<span className="sr-only">, may be out of date</span></>}</p>
      <div className="flex items-end justify-between gap-2">
        <div className="min-w-0">
          {product.priceCents !== null
            ? <p className="flex items-baseline gap-1.5"><span className="text-[19px] font-extrabold leading-none tracking-[-0.02em] text-sm-forest tabular-nums">{formatCents(product.priceCents)}</span>
                {product.wasCents !== null && product.wasCents > product.priceCents && <s className="text-xs text-sm-muted tabular-nums">{formatCents(product.wasCents)}</s>}</p>
            : <p className="text-sm font-semibold text-sm-muted">No current price</p>}
          <p className="mt-1 h-4 text-xs leading-4 text-sm-muted"><UnitPrice unit={product.unitPrice} /></p>
          <p className="truncate text-xs leading-4 text-sm-muted">{product.retailerName}</p>
        </div>
        <div className="relative z-10 shrink-0">
          {replaceKey ? (product.priceCents !== null && <button type="button" onClick={() => { basket.replace(replaceKey, item); router.push(`${PREVIEW_BASE}/basket`); }}
              className="min-h-11 rounded-sm-button bg-sm-forest px-3 text-sm font-semibold text-white hover:bg-sm-action focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sm-action">Choose this</button>)
            : qty === 0 && product.priceCents !== null && <button type="button" onClick={() => basket.setQuantity(item, 1)} disabled={!basket.ready} aria-label={`Add ${product.name} to basket`}
              className="flex size-11 items-center justify-center rounded-full bg-sm-forest text-white hover:bg-sm-action focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sm-action disabled:opacity-50">
              <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} /></button>}
        </div>
      </div>
      {!replaceKey && qty > 0 && <div className="relative z-10 mt-2"><QuantityStepper size="sm" value={qty} label={product.name} onChange={n => basket.setQuantity(item, n)} onRemove={() => basket.setQuantity(item, 0)} /></div>}
    </div>
  </article>;
}
