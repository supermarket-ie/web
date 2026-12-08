// Pure helper (no server-only imports) for the machine pair-approval evidence refresh.
/**
 * Expected title for an evidence refresh capture (8 Dec 2026). The capture is retained only when the SKU-bound product
 * title equals this title exactly (captureIdentityResponse), so it must come from the observation that BACKS the
 * association: a strong association from its strong observation, an AI-accepted review association (basis ai_review)
 * from its review-tier observation. Before this, review associations had no strong observation, were never targeted,
 * and every review-tier pair expired at 14 days (71 Dunnes offers on 8 Dec). Newest matching observation wins.
 */
export function expectedCaptureTitle(
  a: { gtin: string; store: string; resolved_sku: string | number; basis?: string | null },
  observations: Array<{ gtin: string; store: string; resolved_sku: string | number; tier?: string | null; observed_at: string;
    result_items?: Array<{ sku?: string | number | null; name?: string | null }> | null }>,
): string | null {
  const tier = a.basis === 'ai_review' ? 'review' : 'strong';
  const ob = observations
    .filter(x => x.gtin === a.gtin && x.store === a.store && String(x.resolved_sku) === String(a.resolved_sku) && (x.tier ?? 'strong') === tier)
    .sort((x, y) => Date.parse(y.observed_at) - Date.parse(x.observed_at))[0];
  const name = (ob?.result_items ?? []).find(i => String(i?.sku) === String(a.resolved_sku))?.name;
  return typeof name === 'string' && name.trim() ? name : null;
}
