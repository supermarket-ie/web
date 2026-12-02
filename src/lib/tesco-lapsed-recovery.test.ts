import { describe, expect, it } from 'vitest';
import { orderLapsedRecovery } from './tesco-lapsed-recovery';

describe('orderLapsedRecovery', () => {
  const tescoMappings = [
    { id: 'a', product_id: 'p1' },  // lapsed, both peers fresh
    { id: 'b', product_id: 'p2' },  // lapsed, Dunnes only
    { id: 'c', product_id: 'p3' },  // still current: renewal handles it
    { id: 'd', product_id: 'p4' },  // never succeeded in the window: not recovered
    { id: 'e', product_id: 'p5' },  // lapsed, both peers fresh
  ];
  const input = {
    tescoMappings,
    currentTescoIds: new Set(['c']),
    recentSuccessIds: new Set(['a', 'b', 'c', 'e']),
    peerStoresByProduct: new Map([
      ['p1', new Set(['dunnes', 'supervalu'])], ['p2', new Set(['dunnes'])], ['p5', new Set(['supervalu', 'dunnes'])],
    ]),
  };

  it('selects proven offers with a recent success and no current price, both-peer products first', () => {
    expect(orderLapsedRecovery(input)).toEqual({ ids: ['a', 'e', 'b'], withBothPeers: 2 });
  });

  it('never selects offers without a success receipt in the window or with a current price', () => {
    const { ids } = orderLapsedRecovery(input);
    expect(ids).not.toContain('c');
    expect(ids).not.toContain('d');
  });

  it('returns nothing when no offer has lapsed', () => {
    expect(orderLapsedRecovery({ ...input, currentTescoIds: new Set(['a', 'b', 'c', 'd', 'e']) }).ids).toEqual([]);
  });
});
