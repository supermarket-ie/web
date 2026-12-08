import { describe, expect, it } from 'vitest';
import { expectedCaptureTitle } from './pair-evidence-title';

const ob = (tier: string, name: string, at: string, sku = '123') =>
  ({ gtin: '5000', store: 'dunnes', resolved_sku: sku, tier, observed_at: at, result_items: [{ sku, name }] });

describe('expectedCaptureTitle', () => {
  it('a strong association uses its strong observation title (unchanged behaviour)', () => {
    const obs = [ob('strong', 'Strong Title 100g', '2026-11-23T00:00:00Z'), ob('review', 'Review Title', '2026-11-24T00:00:00Z')];
    expect(expectedCaptureTitle({ gtin: '5000', store: 'dunnes', resolved_sku: '123', basis: 'strong' }, obs)).toBe('Strong Title 100g');
  });
  it('an AI-accepted review association uses ITS review-tier observation (previously never targeted, so it expired)', () => {
    const obs = [ob('review', 'Deliciously Ella Nutty Granola 380g', '2026-11-24T00:00:00Z')];
    expect(expectedCaptureTitle({ gtin: '5000', store: 'dunnes', resolved_sku: '123', basis: 'ai_review' }, obs)).toBe('Deliciously Ella Nutty Granola 380g');
    // ...and never borrows a strong observation's title, nor gives a review association a strong one.
    expect(expectedCaptureTitle({ gtin: '5000', store: 'dunnes', resolved_sku: '123', basis: 'strong' }, obs)).toBeNull();
  });
  it('newest matching observation wins; other SKUs, stores and GTINs never match', () => {
    const obs = [ob('strong', 'Old', '2026-11-01T00:00:00Z'), ob('strong', 'New', '2026-11-20T00:00:00Z'), ob('strong', 'Other SKU', '2026-11-30T00:00:00Z', '999')];
    expect(expectedCaptureTitle({ gtin: '5000', store: 'dunnes', resolved_sku: '123', basis: 'strong' }, obs)).toBe('New');
    expect(expectedCaptureTitle({ gtin: '5000', store: 'supervalu', resolved_sku: '123', basis: 'strong' }, obs)).toBeNull();
    expect(expectedCaptureTitle({ gtin: '6000', store: 'dunnes', resolved_sku: '123', basis: 'strong' }, obs)).toBeNull();
  });
});
