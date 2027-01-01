'use client';
import { useEffect, useState } from 'react';
import { addProductToDraft, readShopDraft, SHOP_BUILDER_PATH, SHOP_DRAFT_KEY } from '@/lib/shop-builder';
/**
 * The production hand-off from catalogue and homepage to the existing shop builder and agent. Only intentions
 * (product id, name, quantity) are kept, in the same sessionStorage draft the existing product page uses; prices
 * are always re-read from the trusted catalogue by the shop builder and the agent.
 */
const EVENT = 'smie:shop-draft';
export const SHOP_REVIEW_HREF = `${SHOP_BUILDER_PATH}#build-your-shop`;
export function shopDraftItems(): { id: string; quantity: number }[] {
  try { return readShopDraft(sessionStorage.getItem(SHOP_DRAFT_KEY))?.items ?? []; } catch { return []; }
}
/** Adds products to the draft. Throws RangeError with a customer message when a limit is reached. */
export function addToShopDraft(items: { id: string; name: string; quantity: number }[], entryPath: string): number {
  let draft = readShopDraft(sessionStorage.getItem(SHOP_DRAFT_KEY));
  for (const item of items) draft = addProductToDraft(draft, item, entryPath);
  if (!draft) return 0;
  sessionStorage.setItem(SHOP_DRAFT_KEY, JSON.stringify({ ...draft, createdAt: Date.now() }));
  window.dispatchEvent(new Event(EVENT));
  return draft.items.length;
}
export function useShopDraftCount(): number | null {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    const read = () => setCount(shopDraftItems().length);
    read();
    window.addEventListener(EVENT, read);
    window.addEventListener('storage', read);
    return () => { window.removeEventListener(EVENT, read); window.removeEventListener('storage', read); };
  }, []);
  return count;
}
