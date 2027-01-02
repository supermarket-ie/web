import { BadgeCheck, CircleAlert, CircleHelp, CircleSlash, Clock3, Link2Off, Scale, Store, Tag } from 'lucide-react';

/**
 * Display of a status decided elsewhere (purchase eligibility or cross-retailer comparison). Every status has
 * words and an icon, never colour alone. Purchase statuses and comparison statuses are deliberately different
 * labels: being in a one-store basket is not a verified price match. Unresolved or excluded lines use neutral
 * styling; red is reserved for genuine errors.
 */
export type MatchStatusKind =
  | 'verified_exact' | 'similar' | 'unverified' | 'single_retailer'
  | 'own_brand' | 'needs_approval' | 'accepted' | 'ambiguous' | 'missing' | 'expired' | 'incompatible';

const MAP: Record<MatchStatusKind, { label: string; cls: string; Icon: typeof BadgeCheck }> = {
  verified_exact: { label: 'Verified same product', cls: 'bg-sm-success-bg text-sm-success-ink', Icon: BadgeCheck },
  similar: { label: 'Similar product', cls: 'bg-sm-info-bg text-sm-info-ink', Icon: Scale },
  unverified: { label: 'Not yet verified across stores', cls: 'bg-white text-sm-muted ring-1 ring-sm-border', Icon: CircleHelp },
  single_retailer: { label: 'Sold at one supermarket', cls: 'bg-white text-sm-muted ring-1 ring-sm-border', Icon: Store },
  own_brand: { label: 'Own brand', cls: 'bg-sm-mint text-sm-forest', Icon: Tag },
  needs_approval: { label: 'Needs your approval', cls: 'bg-sm-warning-bg text-sm-warning-ink', Icon: CircleAlert },
  accepted: { label: 'Accepted alternative', cls: 'bg-sm-mint text-sm-forest', Icon: BadgeCheck },
  ambiguous: { label: 'Not confirmed yet', cls: 'bg-white text-sm-muted ring-1 ring-sm-border', Icon: Link2Off },
  missing: { label: 'No current price', cls: 'bg-white text-sm-muted ring-1 ring-sm-border', Icon: CircleSlash },
  expired: { label: 'Price too old', cls: 'bg-sm-warning-bg text-sm-warning-ink', Icon: Clock3 },
  incompatible: { label: 'Not included', cls: 'bg-white text-sm-muted ring-1 ring-sm-border', Icon: CircleSlash },
};

export function MatchStatus({ kind, label }: { kind: MatchStatusKind; label?: string }) {
  const { cls, Icon, label: text } = MAP[kind];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${cls}`}>
    <Icon aria-hidden="true" className="size-3.5" />{label ?? text}
  </span>;
}
export const MATCH_STATUS_KINDS = Object.keys(MAP) as MatchStatusKind[];
