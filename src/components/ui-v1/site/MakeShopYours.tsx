'use client';
import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { buttonClass } from '../Button';
import { addToShopDraft, SHOP_REVIEW_HREF } from '@/lib/ui-v1/shop-draft-client';
import { trackEvent } from '@/lib/analytics';
/**
 * Hands the example's products (ids, names, quantities only) to the existing shop builder, where the household
 * reviews them before the agent prices the shop. Nothing from the example's prices or statuses is carried over.
 */
export function MakeShopYours({ items, retailer }: { items: { id: string; name: string; quantity: number }[]; retailer: string | null }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const go = () => {
    setError('');
    try {
      const count = addToShopDraft(items, '/');
      setBusy(true);
      try { trackEvent('homepage_example_started', { surface: 'ui_v1_example', retailer, selected_item_count: count }); } catch { /* tracking never blocks */ }
      window.location.assign(SHOP_REVIEW_HREF);
    } catch (cause) { setError(cause instanceof RangeError ? cause.message : 'Your browser could not keep this shop. Allow session storage and try again.'); }
  };
  return <>
    <button type="button" onClick={go} disabled={busy} className={buttonClass('primary', 'lg', 'w-full')} data-testid="make-shop-yours">
      {busy ? 'Opening your shop…' : <>Make this shop yours<ArrowRight aria-hidden="true" className="size-5" /></>}</button>
    {error && <p role="alert" className="mt-2 text-sm text-sm-error-ink">{error}</p>}
  </>;
}
