'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, Plus, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PREVIEW_BASE } from '@/lib/ui-v1/preview-gate';
import { ProductImage, type ProductImageSource } from '../imagery/ProductImage';
import { UnitPrice } from '../Price';
import { MatchStatus, type MatchStatusKind } from '../MatchStatus';
import { QuantityStepper } from '../QuantityStepper';
import { useBasket } from '../basket/BasketProvider';
import { checkedDate, formatCents } from '@/lib/ui-v1/money';
import { nameParts } from '@/lib/ui-v1/product-name';
import { addToShopDraft, shopDraftItems } from '@/lib/ui-v1/shop-draft-client';
import { trackEvent } from '@/lib/analytics';

export type ProductCardView = {
  id: string; slug: string; href: string; name: string; brand: string | null; pack: string | null; category: string | null;
  image: ProductImageSource; retailer: string; retailerName: string; storeProductId: string | null;
  priceCents: number | null; wasCents: number | null; promotion: string | null;
  unitPrice: { price: number; per: 'kg' | 'l' | 'each' } | null; observedAt: string | null; stale: boolean;
  status: MatchStatusKind | null;
  /** The selected retailer's own product title, used to show own-brand and pack. */
  offerName?: string | null;
};

type CardItem = { productId: string; slug: string; name: string; pack: string | null; category: string | null; retailer: string; retailerName: string;
  storeProductId: string | null; priceCents: number | null; observedAt: string | null };
const addButton = 'flex size-11 items-center justify-center rounded-full bg-sm-forest text-white hover:bg-sm-action focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sm-action disabled:opacity-50';
/** Preview basket controls (device basket). Not used on production pages, where the basket is not yet released. */
function BasketAction({ product, item, replaceKey, placement }: { product: ProductCardView; item: CardItem; replaceKey?: string | null; placement: 'inline' | 'below' }) {
  const basket = useBasket();
  const router = useRouter();
  const qty = basket.quantityOf(product.id, product.retailer);
  if (placement === 'below') return !replaceKey && qty > 0 ? <div className="relative z-10 mt-2"><QuantityStepper size="sm" value={qty} label={product.name} onChange={n => basket.setQuantity(item, n)} onRemove={() => basket.setQuantity(item, 0)} /></div> : null;
  if (replaceKey) return product.priceCents !== null ? <button type="button" onClick={() => { basket.replace(replaceKey, item); router.push(`${PREVIEW_BASE}/basket`); }}
    className="min-h-11 rounded-sm-button bg-sm-forest px-3 text-sm font-semibold text-white hover:bg-sm-action focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sm-action">Choose this</button> : null;
  return qty === 0 && product.priceCents !== null ? <button type="button" onClick={() => basket.setQuantity(item, 1)} disabled={!basket.ready} aria-label={`Add ${product.name} to basket`} className={addButton}>
    <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} /></button> : null;
}
/** Production: add to the existing shop draft (reviewed in the shop builder, then priced by the agent). */
function ShopAction({ product }: { product: ProductCardView }) {
  const [added, setAdded] = useState(false);
  const [error, setError] = useState('');
  // eslint-disable-next-line react-hooks/set-state-in-effect -- reflects sessionStorage after mount
  useEffect(() => { setAdded(shopDraftItems().some(i => i.id === product.id)); }, [product.id]);
  if (product.priceCents === null) return null;
  const add = () => {
    setError('');
    try {
      const count = addToShopDraft([{ id: product.id, name: product.name, quantity: 1 }], `/browse/${product.slug}`);
      setAdded(true);
      try { trackEvent('product_added_to_shop', { landing_path: window.location.pathname, selected_item_count: count, surface: 'catalogue_card' }); } catch { /* tracking never blocks adding */ }
    } catch (cause) { setError(cause instanceof RangeError ? cause.message : 'Your browser could not keep this item.'); }
  };
  return <>
    <button type="button" onClick={add} aria-label={added ? `Add another ${product.name} to my shop` : `Add ${product.name} to my shop`} className={addButton}>
      {added ? <Check aria-hidden="true" className="size-5" strokeWidth={2.5} /> : <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} />}</button>
    <span role="status" className="sr-only">{added ? `${product.name} is in your shop` : ''}</span>
    {error && <span role="alert" className="absolute bottom-full right-0 mb-1 w-48 rounded-lg bg-white p-2 text-xs text-sm-error-ink shadow-sm-card ring-1 ring-sm-border">{error}</span>}
  </>;
}

/**
 * Compact catalogue card: image, brand / description / pack, price with unit price, add. The whole card is the
 * product link except the add control. Prices are integer cents from the catalogue; a missing price is stated.
 * action 'basket' (preview) uses the device basket; 'shop' (production pages) uses the existing shop draft.
 */
export function ProductCard({ product, priority = false, replaceKey, action = 'basket' }: { product: ProductCardView; priority?: boolean; replaceKey?: string | null; action?: 'basket' | 'shop' }) {
  const parts = nameParts(product.name, { brand: product.brand, offerName: product.offerName });
  const item: CardItem = { productId: product.id, slug: product.slug, name: product.name, pack: product.pack, category: product.category,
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
          {action === 'shop' ? <ShopAction product={product} /> : <BasketAction product={product} item={item} replaceKey={replaceKey} placement="inline" />}
        </div>
      </div>
      {action === 'basket' && <BasketAction product={product} item={item} replaceKey={replaceKey} placement="below" />}
    </div>
  </article>;
}
