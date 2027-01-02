import { describe, expect, it } from 'vitest';
import { fixtureA, fixtureB, fixtureC, fixtureD, validateBasketView } from '../example-basket';
import { packText } from '../pack-text';

const now = Date.parse('2026-12-29T12:00:00Z');
const shown = (v: ReturnType<typeof fixtureA>) => v.lines.filter(l => l.lineCents !== null).reduce((s, l) => s + l.lineCents!, 0);

describe('example basket fixtures (controlled data, never production presentation values)', () => {
  it('A: the 18 Dec data through the merged #475 + #476 builder reconciles, with nothing unresolved', () => {
    // Under #475 alone this data gave 7 confirmed / 5 excluded (€24.71). Purchase eligibility (#476) confirms the
    // own-label lines, so it now matches fixture C, which has no shared-SKU conflict. Figures are compared, not fixed.
    const v = fixtureA(now);
    expect(validateBasketView(v)).toEqual([]);
    expect(v.confirmedCount + v.approvalCount + v.unresolvedCount).toBe(v.requestedCount);
    expect(v.lines.filter(l => l.status !== 'included' && l.status !== 'accepted').every(l => l.lineCents === null)).toBe(true);
    expect(shown(v)).toBe(v.subtotalCents);
    const c = fixtureC(now);
    expect([v.confirmedCount, v.approvalCount, v.unresolvedCount, v.subtotalCents, v.conditionalTotalCents])
      .toEqual([c.confirmedCount, c.approvalCount, c.unresolvedCount, c.subtotalCents, c.conditionalTotalCents]);
    expect(v.complete).toBe(false);
  });
  it('B: shared-SKU conflict: 9 confirmed, €29.05, onions and broccoli need approval, no conditional total', () => {
    const v = fixtureB(now);
    expect(validateBasketView(v)).toEqual([]);
    expect([v.confirmedCount, v.approvalCount, v.unresolvedCount, v.subtotalCents, v.conditionalTotalCents]).toEqual([9, 2, 1, 2905, null]);
    expect(v.lines.filter(l => l.status === 'needs_approval').map(l => [l.product, l.alternativeCents])).toEqual([['SuperValu Organic Onions (1 kg)', 180], ['SuperValu Broccoli (350 g)', 175]]);
    expect(v.lines[7]).toMatchObject({ status: 'unresolved', lineCents: null });
  });
  it('C: identity resolved: 10 confirmed, €32.80, €36.35 conditional', () => {
    const v = fixtureC(now);
    expect(validateBasketView(v)).toEqual([]);
    expect([v.confirmedCount, v.approvalCount, v.subtotalCents, v.conditionalTotalCents, v.complete]).toEqual([10, 2, 3280, 3635, false]);
  });
  it('D: both accepted: 12 confirmed, €36.35 reconciled total', () => {
    const v = fixtureD(now);
    expect(validateBasketView(v)).toEqual([]);
    expect([v.confirmedCount, v.subtotalCents, v.complete, v.conditionalTotalCents]).toEqual([12, 3635, true, null]);
    expect(shown(v)).toBe(3635);
  });
  it('the validator catches a misleading amount, a zero for a missing price, and a false conditional total', () => {
    const v = fixtureB(now);
    expect(validateBasketView({ ...v, lines: v.lines.map((l, i) => i === 7 ? { ...l, lineCents: 375 } : l) })).toContain('amount on unresolved line ' + v.lines[7].id);
    expect(validateBasketView({ ...v, conditionalTotalCents: 3635 })).toContain('conditional');
    expect(validateBasketView({ ...v, subtotalCents: 3280 })).toContain('subtotal');
    expect(validateBasketView({ ...v, complete: true })).toContain('complete');
  });
});

describe('pack text (display only)', () => {
  it.each([
    ['SuperValu Broccoli (350 g)', '350 g'], ['SuperValu Fresh Irish Whole Milk (2 L)', '2 L'], ['Weetabix 24 Pack (430 g)', '24 pack, 430 g'],
    ['Andrex Complete Clean Toilet Tissue (4 Roll)', '4 rolls'], ['Coca-Cola 6 x 330ml', '6 × 330 ml'], ['Carrots 1kg', '1 kg'], ['Broccoli', null],
  ])('%s -> %s', (title, expected) => expect(packText(title)).toBe(expected));
});
