'use client';
import { parseStored, serialise, type BasketItem } from './basket-model';

/**
 * Hand-off of a proposed basket (repeat a list, receipt, example) to the basket page. It never writes the basket
 * itself: the basket page loads it only if the basket is empty, otherwise it asks once. The proposal is consumed
 * on first read, so refresh and Back never prompt again.
 */
const KEY = 'smie_ui_v1_pending_seed';
export function proposeBasket(items: BasketItem[], label: string) {
  sessionStorage.setItem(KEY, JSON.stringify({ label, basket: serialise(items) }));
}
export function takeProposedBasket(): { items: BasketItem[]; label: string } | null {
  const raw = sessionStorage.getItem(KEY);
  sessionStorage.removeItem(KEY);
  if (!raw) return null;
  try { const v = JSON.parse(raw); const items = parseStored(v.basket).items; return items.length ? { items, label: String(v.label ?? 'Shop') } : null; } catch { return null; }
}
