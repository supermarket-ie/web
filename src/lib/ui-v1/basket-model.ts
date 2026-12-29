/**
 * Client basket model for the preview. A line records the retailer offer it came from (integer cents and the
 * observation time); it never invents a price. Statuses come from authoritative pricing (catalogue adds are
 * confirmed offers; example and repeat lines carry the status the pricing layer gave them). This file only applies
 * the customer's own decisions (accept / skip) and adds up what is countable. Missing or expired prices are never
 * counted and never count as zero.
 */
export type LineStatus = 'confirmed' | 'needs_approval' | 'accepted' | 'unresolved' | 'incompatible' | 'skipped';
export type BasketItem = {
  productId: string; slug: string; name: string; pack: string | null; category: string | null;
  retailer: string; retailerName: string; storeProductId: string | null;
  priceCents: number | null; observedAt: string | null; quantity: number;
  /** Defaults to confirmed (a trusted offer added from the catalogue). */
  status?: LineStatus;
  /** Why the line needs approval or cannot be confirmed, in customer words. */
  reason?: string | null;
  /** What the customer asked for, when the product differs. */
  requested?: string | null;
  ownBrand?: boolean;
  /** Whole retail packs per requested unit (e.g. 2 x 1 L for a 2 L request). */
  packs?: number;
  /** The product+pack an acceptance applies to. A changed product or pack voids the acceptance. */
  acceptedFingerprint?: string | null;
  /** Status before a skip, so a skip can be undone. */
  skippedFrom?: LineStatus | null;
};
export const MAX_QUANTITY = 20;
export const PRICE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
export const STORAGE_VERSION = 2;

export const lineKey = (item: Pick<BasketItem, 'productId' | 'retailer'>) => `${item.retailer}:${item.productId}`;
export const fingerprint = (item: Pick<BasketItem, 'storeProductId' | 'name' | 'pack' | 'packs'>) =>
  `${item.storeProductId ?? ''}|${item.name}|${item.pack ?? ''}|${item.packs ?? 1}`;

export function priceState(item: BasketItem, now: number): 'current' | 'missing' | 'expired' {
  if (!Number.isInteger(item.priceCents) || item.priceCents! <= 0 || !item.observedAt) return 'missing';
  const at = Date.parse(item.observedAt);
  if (!Number.isFinite(at) || at > now || at < now - PRICE_MAX_AGE_MS) return 'expired';
  return 'current';
}

/** The status after applying freshness and the acceptance binding. */
export function effectiveStatus(item: BasketItem, now: number): LineStatus | 'missing' | 'expired' | 'revalidate' {
  const status = item.status ?? 'confirmed';
  if (status === 'skipped') return 'skipped';
  const price = priceState(item, now);
  if (price !== 'current' && status !== 'unresolved' && status !== 'incompatible') return price;
  if (status === 'accepted' && item.acceptedFingerprint !== fingerprint(item)) return 'revalidate';
  return status;
}
export const lineCents = (item: BasketItem) => item.priceCents! * (item.packs ?? 1) * item.quantity;

export type RetailerTotals = {
  retailer: string; retailerName: string;
  requested: number; confirmed: number; approvals: number; unconfirmed: number; skipped: number;
  subtotalCents: number | null; conditionalTotalCents: number | null; complete: boolean; oldestCheck: string | null;
};

/** Totals for one supermarket. A conditional total exists only if accepting every pending line completes the list. */
export function retailerTotals(items: BasketItem[], retailer: string, now = Date.now()): RetailerTotals {
  const mine = items.filter(i => i.retailer === retailer);
  const counted = mine.filter(i => ['confirmed', 'accepted'].includes(effectiveStatus(i, now) as string));
  const pending = mine.filter(i => effectiveStatus(i, now) === 'needs_approval' || effectiveStatus(i, now) === 'revalidate');
  const skipped = mine.filter(i => effectiveStatus(i, now) === 'skipped');
  const requested = mine.length - skipped.length;
  const subtotal = counted.reduce((s, i) => s + lineCents(i), 0);
  const pendingPriced = pending.every(i => priceState(i, now) === 'current');
  const conditional = pending.length > 0 && pendingPriced && counted.length + pending.length === requested
    ? subtotal + pending.reduce((s, i) => s + lineCents(i), 0) : null;
  const dates = counted.map(i => i.observedAt!).sort((a, b) => Date.parse(a) - Date.parse(b));
  return {
    retailer, retailerName: mine[0]?.retailerName ?? retailer, requested, confirmed: counted.length, approvals: pending.length,
    unconfirmed: requested - counted.length - pending.length, skipped: skipped.length,
    subtotalCents: counted.length ? subtotal : null, conditionalTotalCents: conditional,
    complete: requested > 0 && counted.length === requested, oldestCheck: dates[0] ?? null,
  };
}

export function basketTotals(items: BasketItem[], now = Date.now()) {
  const retailers = [...new Set(items.map(i => i.retailer))]
    .sort((a, b) => items.filter(i => i.retailer === b).length - items.filter(i => i.retailer === a).length || a.localeCompare(b));
  const byRetailer = retailers.map(r => retailerTotals(items, r, now));
  const primary = byRetailer[0] ?? null;
  return {
    productCount: items.filter(i => i.status !== 'skipped').length,
    unitCount: items.filter(i => i.status !== 'skipped').reduce((s, i) => s + i.quantity, 0),
    retailers, byRetailer, primary,
    /** The header figure: the main supermarket's confirmed subtotal only. Never a sum across supermarkets. */
    subtotalCents: primary?.subtotalCents ?? null,
    mixed: retailers.length > 1,
  };
}

const clampQty = (q: number) => Math.max(0, Math.min(MAX_QUANTITY, Math.trunc(q)));

export function upsert(items: BasketItem[], next: BasketItem): BasketItem[] {
  const quantity = clampQty(next.quantity);
  const key = lineKey(next);
  const existing = items.find(i => lineKey(i) === key);
  const rest = items.filter(i => lineKey(i) !== key);
  if (quantity === 0) return rest;
  // Changing quantity keeps the line's status and decisions; a new line from the catalogue is confirmed.
  return [...rest, { ...existing, ...next, status: existing?.status ?? next.status ?? 'confirmed', quantity }];
}

export function decide(items: BasketItem[], key: string, decision: 'accept' | 'skip' | 'unskip'): BasketItem[] {
  return items.map(i => {
    if (lineKey(i) !== key) return i;
    if (decision === 'accept' && (i.status === 'needs_approval' || i.status === 'accepted')) return { ...i, status: 'accepted', acceptedFingerprint: fingerprint(i) };
    if (decision === 'skip' && i.status !== 'skipped') return { ...i, skippedFrom: i.status ?? 'confirmed', status: 'skipped' };
    if (decision === 'unskip' && i.status === 'skipped') return { ...i, status: i.skippedFrom ?? 'confirmed', skippedFrom: null };
    return i;
  });
}

/** Replace a line with a product the customer chose. A chosen catalogue offer is confirmed. */
export function replaceLine(items: BasketItem[], key: string, next: BasketItem): BasketItem[] {
  const old = items.find(i => lineKey(i) === key);
  return upsert(items.filter(i => lineKey(i) !== key), { ...next, quantity: old?.quantity ?? next.quantity, status: 'confirmed', requested: old?.requested ?? old?.name ?? null, reason: null });
}

const STATUSES: LineStatus[] = ['confirmed', 'needs_approval', 'accepted', 'unresolved', 'incompatible', 'skipped'];
export function parseStored(raw: string | null): { items: BasketItem[]; recovered: boolean } {
  if (!raw) return { items: [], recovered: false };
  try {
    const value = JSON.parse(raw);
    const list = Array.isArray(value) ? value : value?.v === STORAGE_VERSION && Array.isArray(value.items) ? value.items : null;
    if (!list) return { items: [], recovered: true };
    const items = list.filter((item: BasketItem): item is BasketItem => !!item && typeof item.productId === 'string' && typeof item.retailer === 'string' &&
      typeof item.name === 'string' && Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= MAX_QUANTITY &&
      (item.priceCents === null || Number.isInteger(item.priceCents)) && (item.status === undefined || STATUSES.includes(item.status)));
    return { items, recovered: items.length !== list.length };
  } catch { return { items: [], recovered: true }; }
}
export const serialise = (items: BasketItem[]) => JSON.stringify({ v: STORAGE_VERSION, items });

export function listAsText(items: BasketItem[], now = Date.now()): string {
  const t = basketTotals(items, now);
  const lines = items.filter(i => i.status !== 'skipped').sort((a, b) => a.name.localeCompare(b.name)).map(i => {
    const s = effectiveStatus(i, now);
    const amount = s === 'confirmed' || s === 'accepted' ? ` €${(lineCents(i) / 100).toFixed(2)}` : ' (not confirmed)';
    return `- ${i.quantity * (i.packs ?? 1)} × ${i.name}${i.pack ? ` (${i.pack})` : ''}${amount}`;
  });
  const totals = t.byRetailer.map(r => `${r.retailerName}: ${r.subtotalCents !== null ? `€${(r.subtotalCents / 100).toFixed(2)}` : '—'} ${r.complete ? 'total' : `confirmed subtotal (${r.confirmed} of ${r.requested} products)`}`);
  return ['Shopping list (Supermarket.ie)', ...lines, '', ...totals, 'Prices may vary by store.'].join('\n');
}
