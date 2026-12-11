// Own-label Tesco detach policy `tesco-detach-own-label-v1` (owner-approved 11 Dec 2026; migration 20261212100000). Pure.
// Detach a Tesco OWN-LABEL offer onto its own record only when the held-identity classifier (src/lib/tesco-held-classify.ts)
// found that the record's Dunnes and SuperValu offers state the SAME branded product (strict: brand, pack total, symmetric
// variant words) and the Tesco SKU is a different product (category `tesco_association`). The own-label product is never
// treated as a substitute: it moves onto its own record. The database re-checks own-label, branded peers, evidence binding
// and positive pair decisions.
import { onboardingCategory } from './barcode-tesco-onboarding';
import type { HeldClassification } from './tesco-held-classify';
export const OWN_LABEL_DETACH_POLICY_VERSION = 'tesco-detach-own-label-v1';
const TESCO_OWN = /^tesco(\s|$)/i;
export function planOwnLabelDetach(i: { classification: Pick<HeldClassification, 'category' | 'proposedCanonical'>;
  raw: { name?: string | null; brand_name?: string | null; gtin?: string | null; department?: string | null; aisle?: string | null } | null }) {
  const out: string[] = [];
  if (i.classification.category !== 'tesco_association') out.push(`not_tesco_association:${i.classification.category}`);
  if (!i.classification.proposedCanonical) out.push('peers_product_not_stated');
  else if (/^(tesco|dunnes|supervalu)\b/i.test(i.classification.proposedCanonical)) out.push('peers_are_own_label');
  const raw = i.raw;
  if (!raw) out.push('no_retained_identity');
  const name = raw?.name?.trim() ?? '', brand = raw?.brand_name?.trim() ?? '';
  if (name.length < 6 || brand.length < 2) out.push('identity_incomplete');
  if (!(TESCO_OWN.test(brand) || TESCO_OWN.test(name))) out.push('not_tesco_own_label');
  if (!/^\d{8,14}$/.test((raw?.gtin ?? '').replace(/^0+/, ''))) out.push('no_gtin');
  const category = onboardingCategory(raw?.department, raw?.aisle);
  if (!category) out.push('no_category');
  return { detach: out.length === 0, category, reasons: out };
}
