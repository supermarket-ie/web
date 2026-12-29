import type { ExampleBasketView } from './example-basket';
import type { BasketItem } from './basket-model';
import { fingerprint } from './basket-model';
import type { CatalogueProduct } from '@/lib/product-catalogue';
import { WEEKLY_STORE_NAMES, type WeeklyStore } from '@/lib/weekly-shop';
import { searchProducts } from './search';
import { packText } from './pack-text';

/** Example view -> basket lines, carrying each line's status exactly as the pricing layer gave it. */
export function viewToItems(view: ExampleBasketView): BasketItem[] {
  const retailer = view.retailer ?? 'supervalu';
  return view.lines.map(line => {
    const base: BasketItem = {
      productId: line.id, slug: line.id, name: line.product ?? line.requested, pack: line.pack, category: line.category,
      retailer, retailerName: view.retailerName ?? WEEKLY_STORE_NAMES[retailer as WeeklyStore], storeProductId: null, // fixtures carry no real offer id
      priceCents: line.status === 'missing' || line.status === 'expired' ? null : line.priceCents, observedAt: line.observedAt,
      quantity: line.quantity, packs: line.packs, ownBrand: line.ownBrand, requested: line.product && line.product !== line.requested ? line.requested : null,
      reason: line.reason,
      status: line.status === 'included' || line.status === 'missing' || line.status === 'expired' ? 'confirmed'
        : line.status === 'accepted' ? 'accepted' : line.status === 'needs_approval' ? 'needs_approval' : line.status === 'unresolved' ? 'unresolved' : 'incompatible',
    };
    return base.status === 'accepted' ? { ...base, acceptedFingerprint: fingerprint(base) } : base;
  });
}

/**
 * A typed request ("milk, carrots, rice") -> draft lines at one supermarket. A search result is a SUGGESTION:
 * it is confirmed only when its name equals the request; otherwise it needs the customer's approval. Nothing
 * found means an unpriced, unconfirmed line, never a guess.
 */
export function requestToItems(request: string, products: CatalogueProduct[], retailer: WeeklyStore): BasketItem[] {
  const wanted = request.split(/[\n,;]+/).map(s => s.replace(/^\s*[-•*]?\s*(\d+)\s*[x×]\s*/i, (_, n) => `${n}|`).trim()).filter(Boolean).slice(0, 40);
  const priced = products.filter(p => p.offers[retailer]);
  return wanted.map((entry, i) => {
    const [qtyText, text] = entry.includes('|') ? entry.split('|') : ['1', entry];
    const quantity = Math.max(1, Math.min(20, Number(qtyText) || 1));
    const match = searchProducts(priced, text).results[0];
    const offer = match?.offers[retailer];
    if (!match || !offer) return { productId: `request-${i}`, slug: '', name: text, pack: null, category: null, retailer, retailerName: WEEKLY_STORE_NAMES[retailer],
      storeProductId: null, priceCents: null, observedAt: null, quantity, status: 'unresolved', reason: 'No matching product found yet', requested: text };
    const exact = match.name.toLowerCase() === text.toLowerCase();
    return { productId: match.id, slug: match.slug, name: offer.name, pack: packText(offer.name), category: match.category, retailer, retailerName: WEEKLY_STORE_NAMES[retailer],
      storeProductId: offer.storeProductId ?? null, priceCents: Math.round(offer.price * 100), observedAt: offer.observedAt, quantity,
      status: exact ? 'confirmed' : 'needs_approval', reason: exact ? null : `Is this the “${text}” you meant?`, requested: exact ? null : text };
  });
}
