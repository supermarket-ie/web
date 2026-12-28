import { Clock, TriangleAlert } from 'lucide-react';
import { checkedDate, formatCents } from '@/lib/ui-v1/money';

/** A price in integer cents. `null` is shown as unavailable, never as €0.00. */
export function PriceDisplay({ cents, size = 'md', was, label }: { cents: number | null; size?: 'sm' | 'md' | 'lg' | 'xl'; was?: number | null; label?: string }) {
  const cls = { sm: 'text-base', md: 'text-xl', lg: 'text-3xl', xl: 'text-5xl sm:text-6xl' }[size];
  if (cents === null) return <span className="text-sm font-semibold text-sm-muted">{label ?? 'Price unavailable'}</span>;
  return <span className="inline-flex items-baseline gap-2">
    <span className={`${cls} font-extrabold tracking-[-0.03em] text-sm-forest tabular-nums`}>{formatCents(cents)}</span>
    {was != null && was > cents && <s className="text-sm text-sm-muted tabular-nums" aria-label={`was ${formatCents(was)}`}>{formatCents(was)}</s>}
  </span>;
}

export function UnitPrice({ unit }: { unit: { price: number; per: 'kg' | 'l' | 'each' } | null | undefined }) {
  if (!unit || !Number.isFinite(unit.price)) return null;
  return <span className="text-xs text-sm-muted tabular-nums">€{unit.price.toFixed(2)}/{unit.per === 'l' ? 'L' : unit.per}</span>;
}

/** When a price was observed. `stale` adds a visible warning, not only a colour change. */
export function PriceFreshness({ observedAt, stale = false, prefix = 'Checked' }: { observedAt: string | null; stale?: boolean; prefix?: string }) {
  if (!observedAt) return null;
  return <span className={`inline-flex items-center gap-1 text-xs ${stale ? 'font-semibold text-sm-warning-ink' : 'text-sm-muted'}`}>
    {stale ? <TriangleAlert aria-hidden="true" className="size-3.5" /> : <Clock aria-hidden="true" className="size-3.5" />}
    {prefix} <time dateTime={observedAt}>{checkedDate(observedAt)}</time>{stale ? ' · may be out of date' : ''}
  </span>;
}

export function StorePriceNote({ className = '' }: { className?: string }) {
  return <p className={`text-xs text-sm-muted ${className}`}>Prices may vary by store.</p>;
}
