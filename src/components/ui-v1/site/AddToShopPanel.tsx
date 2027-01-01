'use client';
import { useState } from 'react';
import { buttonClass } from '../Button';
import { addToShopDraft, SHOP_REVIEW_HREF } from '@/lib/ui-v1/shop-draft-client';
import { trackEvent } from '@/lib/analytics';
/** Product page hand-off, equivalent to the existing AddProductToShop: same draft, same destination, same event. */
export function AddToShopPanel({ id, name, slug }: { id: string; name: string; slug: string }) {
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const add = () => {
    if (busy) return;
    setError('');
    const landingPath = `/browse/${slug}`;
    try {
      const count = addToShopDraft([{ id, name, quantity }], landingPath);
      setBusy(true);
      try { trackEvent('product_added_to_shop', { landing_path: landingPath, selected_item_count: count, surface: 'ui_v1_product' }); } catch { /* tracking never blocks */ }
      window.location.assign(SHOP_REVIEW_HREF);
    } catch (cause) { setError(cause instanceof RangeError ? cause.message : 'Your browser could not keep this item. Allow session storage and try again.'); }
  };
  return <div className="flex flex-wrap items-end gap-3">
    <label className="text-sm font-semibold text-sm-forest">Quantity
      <select value={quantity} onChange={e => setQuantity(Number(e.target.value))} className="mt-1 block h-11 rounded-sm-button border border-sm-border-strong bg-white px-3 text-base">
        {Array.from({ length: 20 }, (_, i) => i + 1).map(v => <option key={v} value={v}>{v}</option>)}</select></label>
    <button type="button" onClick={add} disabled={busy} className={buttonClass('primary', 'lg')} data-testid="add-to-shop">{busy ? 'Opening your shop…' : 'Add to my shop'}</button>
    <p className="basis-full text-xs text-sm-muted">Review your list, then your agent checks today’s prices. Register when you’re ready to save it.</p>
    {error && <p role="alert" className="basis-full text-sm text-sm-error-ink">{error}</p>}
  </div>;
}
