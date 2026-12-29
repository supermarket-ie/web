import type { BasketItem } from '../basket-model';
import { viewToItems } from '../seed';
import { fixtureD } from '../example-basket';

/**
 * DEMONSTRATION household for the preview. Not a real customer: authenticated household data is not connected
 * in this preview, and nothing here is presented as someone's real history.
 */
export const DEMO_HOUSEHOLD = { name: 'Aoife', label: 'Sample household (demonstration)', adults: 2, children: 1, budgetCents: 4500, supermarket: 'supervalu' };

/** Last week's demonstration list: the fixture D shop as it was priced 7 days earlier (sample prices). */
export function demoPreviousShop(now: number): { savedAt: string; items: BasketItem[] } {
  const weekAgo = now - 7 * 86400000;
  const items = viewToItems(fixtureD(weekAgo)).map((item, i) => ({
    ...item, observedAt: new Date(weekAgo - 3600_000).toISOString(),
    // Sample earlier prices for three lines, so the repeat shows what price changes look like.
    priceCents: i === 1 ? 59 : i === 6 ? 519 : i === 9 ? 199 : item.priceCents,
  }));
  return { savedAt: new Date(weekAgo).toISOString(), items };
}

/** Receipt demonstration: what recognition might return for a sample SuperValu receipt. */
export type ReceiptLine = { id: string; text: string; productId: string | null; matched: string | null; quantity: number; paidCents: number; confidence: 'high' | 'low' };
export const DEMO_RECEIPT = {
  retailer: 'supervalu', retailerName: 'SuperValu', date: '2026-12-11', totalCents: 3684,
  lines: [
    ['SV WHOLE MILK 2L', 0, 2, 225, 'high'], ['SV CARROTS 1KG', 1, 1, 59, 'high'], ['SV BASMATI RICE', 2, 1, 159, 'high'],
    ['FAIRY MAX PWR LEMON', 3, 1, 425, 'high'], ['COLGATE CAV PROT 75', 4, 1, 249, 'high'], ['ANDREX COMPL CLN 4', 5, 1, 395, 'high'],
    ['KERRYGOLD BTR 400G', 6, 1, 519, 'high'], ['KILMEADEN F/MAT 200', 7, 1, 375, 'low'], ['WEETABIX 24S', 8, 1, 479, 'high'],
    ['SV ORG ONIONS', 9, 1, 199, 'low'], ['SV BROCCOLI', 10, 1, 175, 'high'], ['SV CHOP TOM 400G', 11, 2, 100, 'high'],
  ] as const,
};
