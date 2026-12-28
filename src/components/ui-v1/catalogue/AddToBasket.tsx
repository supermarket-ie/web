'use client';
import { useState } from 'react';
import { ShoppingBasket } from 'lucide-react';
import { useBasket } from '../basket/BasketProvider';
import { QuantityStepper } from '../QuantityStepper';
import { formatCents } from '@/lib/ui-v1/money';
import type { BasketItem } from '@/lib/ui-v1/basket-model';
import { buttonClass } from '../Button';

/** Quantity, calculated line total (integer cents) and add/update. A product with no current price can't be added. */
export function AddToBasket({ item }: { item: Omit<BasketItem, 'quantity'> }) {
  const basket = useBasket();
  const inBasket = basket.quantityOf(item.productId, item.retailer);
  const [qty, setQty] = useState(inBasket || 1);
  if (item.priceCents === null) return <p className="rounded-xl bg-white px-4 py-3 text-sm text-sm-muted ring-1 ring-sm-border">No current price at {item.retailerName}, so it can’t be added here.</p>;
  return <div className="space-y-3">
    <div className="flex flex-wrap items-center gap-4">
      <QuantityStepper value={qty} onChange={setQty} label={item.name} />
      <p className="text-sm text-sm-muted">Line total <span className="ml-1 text-lg font-extrabold text-sm-forest tabular-nums">{formatCents(item.priceCents * qty)}</span></p>
    </div>
    <button type="button" disabled={!basket.ready} onClick={() => basket.setQuantity(item, qty)} className={buttonClass('primary', 'lg', 'w-full sm:w-auto')}>
      <ShoppingBasket aria-hidden="true" className="size-5" />{inBasket ? (inBasket === qty ? 'In your basket' : 'Update basket') : 'Add to basket'}</button>
    {inBasket > 0 && <button type="button" onClick={() => basket.setQuantity(item, 0)} className="ml-3 min-h-11 text-sm font-semibold text-sm-action underline-offset-4 hover:underline">Remove</button>}
  </div>;
}
