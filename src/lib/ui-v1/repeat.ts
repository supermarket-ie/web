import type { BasketItem } from './basket-model';
import { fingerprint, priceState } from './basket-model';

/** Current offer per product and supermarket, as the server's trusted catalogue gave it. Integer cents. */
export type PriceIndex = Record<string, Partial<Record<string, { name: string; pack: string | null; priceCents: number; observedAt: string; storeProductId: string | null }>>>;
export type RepeatChange =
  | { kind: 'price'; key: string; name: string; fromCents: number; toCents: number }
  | { kind: 'pack'; key: string; name: string; from: string | null; to: string | null }
  | { kind: 'missing'; key: string; name: string }
  | { kind: 'expired'; key: string; name: string }
  | { kind: 'revalidate'; key: string; name: string };

/**
 * Re-price a previous list before it is shown as current. Every line takes TODAY's trusted offer; nothing from the
 * old list is presented as a current price. Pack changes and previously accepted alternatives go back to the
 * customer for approval. Products without a current offer stay on the list, unpriced.
 */
export function repeatList(previous: BasketItem[], index: PriceIndex, now: number): { items: BasketItem[]; changes: RepeatChange[] } {
  const changes: RepeatChange[] = [];
  const items = previous.filter(i => i.status !== 'skipped').map((old): BasketItem => {
    const key = `${old.retailer}:${old.productId}`;
    const current = index[old.productId]?.[old.retailer];
    const base: BasketItem = { ...old, acceptedFingerprint: null, skippedFrom: null };
    if (!current) { changes.push({ kind: 'missing', key, name: old.name }); return { ...base, priceCents: null, observedAt: null, status: 'confirmed', reason: 'No current price at this supermarket' }; }
    const next: BasketItem = { ...base, name: current.name, pack: current.pack, priceCents: current.priceCents, observedAt: current.observedAt, storeProductId: current.storeProductId };
    if (priceState(next, now) === 'expired') { changes.push({ kind: 'expired', key, name: old.name }); return { ...next, status: 'confirmed' }; }
    if (old.priceCents !== null && old.priceCents !== current.priceCents) changes.push({ kind: 'price', key, name: current.name, fromCents: old.priceCents, toCents: current.priceCents });
    if ((old.pack ?? null) !== (current.pack ?? null) || (old.storeProductId && current.storeProductId && old.storeProductId !== current.storeProductId)) {
      changes.push({ kind: 'pack', key, name: current.name, from: old.pack, to: current.pack });
      return { ...next, status: 'needs_approval', reason: `Pack changed from ${old.pack ?? 'unknown'} to ${current.pack ?? 'unknown'}` };
    }
    if (old.status === 'accepted' || old.status === 'needs_approval') {
      changes.push({ kind: 'revalidate', key, name: current.name });
      return { ...next, status: 'needs_approval', reason: old.status === 'accepted' ? 'You accepted this alternative last time. Please confirm it again.' : old.reason ?? 'Please check this product' };
    }
    return { ...next, status: old.status === 'unresolved' || old.status === 'incompatible' ? old.status : 'confirmed' };
  });
  void fingerprint;
  return { items, changes };
}
