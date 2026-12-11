import { describe, expect, it } from 'vitest';
import { firstPricePeerReasons, normalized, pairSupportedPeerReasons } from './tesco-hold-reentry';

// Real held first-price candidates from the 3 Dec 2026 approval runs (titles verbatim).
const src = (name: string, brand: string) => ({ sku: '1', name, brand, gtin: null, price: 1, quantity: null } as never);
const peer = (store: string, name: string, brand: string | null, strongExactPair?: boolean) =>
  ({ id: 'p', store, store_product_name: name, brand, gtin: null, store_sku: 'x', observed_at: new Date().toISOString(), price: 2, strongExactPair });
const residual = (s: ReturnType<typeof src>, p: ReturnType<typeof peer>) => pairSupportedPeerReasons(s, p, firstPricePeerReasons(s, p));

describe('normalized: accents', () => {
  it('strips combining marks instead of splitting the word', () => {
    expect(normalized('Blanco Niño')).toBe('blanco nino');
    expect(normalized('Sicín Sásta')).toBe('sicin sasta');
    expect(normalized('Saclà')).toBe('sacla');
    expect(normalized('Nescafé Azera')).toBe('nescafe azera');
  });
});

describe('pairSupportedPeerReasons', () => {
  it('SuperValu "N Pack (M g)" is reconciled ONLY with an active strong pair and N x M equal to the Tesco total', () => {
    const s = src('Batchelors Baked Beans 4 X 420G', 'Batchelors');
    expect(firstPricePeerReasons(s, peer('supervalu', 'Batchelors Baked Beans 4 Pack (420 g)', 'Batchelors'))).toContain('peer_pack_conflict');
    expect(residual(s, peer('supervalu', 'Batchelors Baked Beans 4 Pack (420 g)', 'Batchelors', true))).toEqual([]);
    // No pair, or a review-tier pair (flag not set): unchanged.
    expect(residual(s, peer('supervalu', 'Batchelors Baked Beans 4 Pack (420 g)', 'Batchelors'))).toContain('peer_pack_conflict');
    // A genuinely different pack stays a conflict even with a strong pair.
    expect(residual(s, peer('supervalu', 'Batchelors Baked Beans 4 Pack (400 g)', 'Batchelors', true))).toContain('peer_pack_conflict');
    expect(residual(s, peer('supervalu', 'Batchelors Baked Beans 6 Pack (420 g)', 'Batchelors', true))).not.toEqual([]);
    expect(residual(s, peer('supervalu', 'Batchelors Baked Beans (420 g)', 'Batchelors', true))).toContain('peer_pack_conflict');
  });

  it('per-unit volumes and decimals: Yakult 8 Pack (65 ml); Nature Valley 4 Pack (30 g)', () => {
    expect(residual(src('Yakult Original 8 X 65Ml', 'Yakult'), peer('supervalu', 'Yakult Original 8 Pack (65 ml)', 'Yakult', true))).toEqual([]);
    expect(residual(src('Nature Valley Sweet & Salty Nut Roasted Peanuts Bars 4 x 30g (120g)', 'Nature Valley'),
      peer('supervalu', 'Nature Valley Sweet & Salty Nut Roasted Peanut Bars 4 Pack (30 g)', 'Nature Valley', true))).toEqual([]);
  });

  it('company brand forms and accents are reconciled only with the strong pair; different brands never are', () => {
    const s = src('Ballymaloe Bolognese Sauce Original 360g', 'BALLYMALOE');
    expect(residual(s, peer('supervalu', 'Ballymaloe Original Bolognese Sauce (360 g)', 'Ballymaloe Foods'))).toContain('peer_brand_conflict');
    expect(residual(s, peer('supervalu', 'Ballymaloe Original Bolognese Sauce (360 g)', 'Ballymaloe Foods', true))).toEqual([]);
    expect(residual(src('Mccambridge Gluten Free Soda Bread 550G', 'MCCAMBRIDGE'),
      peer('supervalu', 'McCambridge Gluten Free Soda Bread (550 g)', 'John McCambridge', true))).toEqual([]);
    expect(residual(src('Blanco Nino Chilli & Lime Tortilla Chips 170G', 'BLANCO NINO'),
      peer('supervalu', 'Blanco Nino Chilli & Lime Tortilla Chips (170 g)', 'Blanco Niño', true))).toEqual([]);
    expect(residual(src('Heinz Baked Beans 415g', 'HEINZ'), peer('supervalu', 'Batchelors Baked Beans (415 g)', 'Batchelors', true))).toContain('peer_brand_conflict');
    expect(residual(src('Nescafe Azera Americano Instant Coffee 90g', 'NESCAFE'),
      peer('supervalu', 'Nescafé Azera Americano Instant Coffee (90 g)', 'Azera', true))).toContain('peer_brand_conflict');
  });

  it('variant conflicts are never reconciled, even with a strong pair', () => {
    const r = residual(src('Cadbury Boost Chocolate Bar 48.5G', 'Cadbury'), peer('dunnes', 'Cadbury Boost Milk Chocolate Bar 48.5 g', 'Cadbury', true));
    expect(r).toContain('peer_variant_conflict');
  });

  it('a peer that states the same count without a measure is reconciled only with the pair', () => {
    const s = src('Popchips Barbeque Multipack Crisps 5x17g', 'Popchips');
    expect(residual(s, peer('dunnes', 'popchips Barbeque Multipack Crisps 5 Pack', null))).toContain('peer_pack_missing');
    expect(residual(s, peer('dunnes', 'popchips Barbeque Multipack Crisps 5 Pack', null, true))).toEqual([]);
    expect(residual(s, peer('dunnes', 'popchips Barbeque Multipack Crisps 6 Pack', null, true))).not.toEqual([]);
  });
});
