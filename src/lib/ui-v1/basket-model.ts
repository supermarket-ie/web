/**
 * Client basket model for the preview. A basket line records the retailer offer it was added from (price in
 * integer cents and its observation time); it never invents a price. Lines without a current price stay in the
 * basket but are never counted, and never count as zero.
 */
export type BasketItem = {
  productId: string; slug: string; name: string; pack: string | null; category: string | null;
  retailer: string; retailerName: string; storeProductId: string | null;
  priceCents: number | null; observedAt: string | null; quantity: number;
};
export const MAX_QUANTITY = 20;
export const PRICE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function linePriced(item: BasketItem, now: number): boolean {
  const at = Date.parse(item.observedAt ?? '');
  return Number.isInteger(item.priceCents) && item.priceCents! > 0 && Number.isFinite(at) && at <= now && at >= now - PRICE_MAX_AGE_MS;
}

export function basketTotals(items: BasketItem[], now = Date.now()) {
  const priced = items.filter(item => linePriced(item, now));
  const subtotalCents = priced.reduce((sum, item) => sum + item.priceCents! * item.quantity, 0);
  return {
    productCount: items.length,
    unitCount: items.reduce((sum, item) => sum + item.quantity, 0),
    pricedCount: priced.length,
    unpricedCount: items.length - priced.length,
    subtotalCents: priced.length ? subtotalCents : null,
    retailers: [...new Set(items.map(item => item.retailer))],
  };
}

export function upsert(items: BasketItem[], next: BasketItem): BasketItem[] {
  const quantity = Math.max(0, Math.min(MAX_QUANTITY, Math.trunc(next.quantity)));
  const rest = items.filter(item => !(item.productId === next.productId && item.retailer === next.retailer));
  return quantity === 0 ? rest : [...rest, { ...next, quantity }].sort((a, b) => a.name.localeCompare(b.name));
}

export function parseStored(raw: string | null): BasketItem[] {
  try {
    const value = JSON.parse(raw ?? '[]');
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is BasketItem => !!item && typeof item.productId === 'string' && typeof item.retailer === 'string' &&
      Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= MAX_QUANTITY && (item.priceCents === null || Number.isInteger(item.priceCents)));
  } catch { return []; }
}
