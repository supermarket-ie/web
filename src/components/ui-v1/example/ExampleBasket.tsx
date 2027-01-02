import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight, ChevronDown, TriangleAlert } from 'lucide-react';
import type { ExampleBasketView, ExampleLineView } from '@/lib/ui-v1/example-basket';
import { checkedDate, formatCents } from '@/lib/ui-v1/money';
import { ProductImage } from '../imagery/ProductImage';
import { MatchStatus, type MatchStatusKind } from '../MatchStatus';
import { RetailerSelectorStatic } from './RetailerSelectorStatic';
import { buttonClass } from '../Button';

const STATUS: Record<ExampleLineView['status'], MatchStatusKind | null> = {
  included: null, accepted: 'accepted', needs_approval: 'needs_approval', unresolved: 'ambiguous', incompatible: 'incompatible', missing: 'missing', expired: 'expired',
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
function Line({ line }: { line: ExampleLineView }) {
  const amount = line.lineCents !== null ? formatCents(line.lineCents)
    : line.status === 'needs_approval' && line.alternativeCents !== null ? `${formatCents(line.alternativeCents)}` : null;
  const status = STATUS[line.status];
  return <li data-line-status={line.status} className="flex items-start gap-3 border-b border-sm-border py-1.5 last:border-0">
    <ProductImage name={line.product ?? line.requested} category={line.category} size="thumb" decorative />
    <div className="min-w-0 flex-1">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 text-[15px] font-semibold leading-5 text-sm-ink">{line.product ?? line.requested}</p>
        <span data-line-amount={line.status} className={`shrink-0 text-[15px] tabular-nums ${line.lineCents !== null ? 'font-bold text-sm-ink' : 'font-semibold text-sm-muted'}`}>
          {amount ?? 'Not counted'}{line.status === 'needs_approval' && <span className="block text-right text-[11px] font-medium">if approved</span>}
        </span>
      </div>
      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
        <p className="text-sm text-sm-muted">{[line.pack, `${line.quantity * line.packs} × ${line.priceCents !== null ? formatCents(line.priceCents) : 'no price'}`].filter(Boolean).join(' · ')}</p>
        {status && <MatchStatus kind={status} />}{line.ownBrand && line.status === 'included' && <MatchStatus kind="own_brand" />}
        {line.status === 'included' && line.crossStore === 'exact_product' && <MatchStatus kind="verified_exact" label="Verified at other stores" />}
      </div>
      {line.reason && line.status !== 'included' && <p className="mt-1 text-xs leading-4 text-sm-muted">{line.reason}</p>}
    </div>
  </li>;
}
/** What is not in the confirmed subtotal, by nature, from the line statuses (never a fixed number). */
function notCountedText(lines: ExampleLineView[]): string | null {
  const n = (status: ExampleLineView['status']) => lines.filter(l => l.status === status).length;
  const parts = [
    n('needs_approval') && `${n('needs_approval')} ${n('needs_approval') === 1 ? 'needs' : 'need'} your approval`,
    n('unresolved') && `${n('unresolved')} not confirmed yet`,
    n('incompatible') && `${plural(n('incompatible'), 'product is', 'products are')} not included because the retailer’s product differs from your request`,
    n('missing') && `${plural(n('missing'), 'product has', 'products have')} no current price`,
    n('expired') && `${plural(n('expired'), 'product has', 'products have')} an out-of-date price`,
  ].filter(Boolean);
  return parts.length ? parts.join('; ') : null;
}
const REST_ORDER: ExampleLineView['status'][] = ['needs_approval', 'unresolved', 'incompatible', 'missing', 'expired', 'accepted', 'included'];
/**
 * The example shop. Renders an ExampleBasketView exactly as given: the confirmed subtotal is the view's, and the
 * visible counted amounts are the view's line amounts (checked by validateBasketView before display). The first
 * three confirmed products are shown; everything else, led by anything needing attention, sits under the expander,
 * and the summary states how many products are not counted and why.
 */
export function ExampleBasket({ view, visible = 3, makeYoursHref, cta }: { view: ExampleBasketView; visible?: number; makeYoursHref?: string; cta?: ReactNode }) {
  const unavailable = view.freshness === 'unavailable' || !view.retailer;
  const counted = view.lines.filter(l => l.status === 'included' || l.status === 'accepted');
  const shown = (counted.length >= visible ? counted : view.lines).slice(0, visible);
  const rest = view.lines.filter(l => !shown.includes(l)).sort((a, b) => REST_ORDER.indexOf(a.status) - REST_ORDER.indexOf(b.status));
  const excluded = notCountedText(view.lines);
  const pending = view.lines.filter(l => l.status === 'needs_approval').length;
  return <section aria-labelledby="example-shop-title" className="rounded-2xl bg-white shadow-sm-card ring-1 ring-sm-border">
    <div className="p-4 sm:px-5 sm:py-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="example-shop-title" className="font-sm-display text-[22px] font-extrabold leading-7 tracking-[-0.02em] text-sm-forest">
            {unavailable ? 'The household essentials shop' : `Your ${view.retailerName} shop`}
          </h2>
          <p className="mt-0.5 text-sm text-sm-muted"><span className="font-semibold text-sm-action">Example shop</span> · 2 adults · 1 child</p>
        </div>
        <RetailerSelectorStatic value={view.retailer ?? 'supervalu'} />
      </div>
      {unavailable ? <p className="mt-3 rounded-xl bg-sm-warning-bg px-3 py-2 text-sm font-medium text-sm-warning-ink">Current prices could not be loaded just now, so no total is shown. Please try again shortly.</p>
        : <div className="mt-3 flex items-center justify-between gap-x-4 gap-y-1 rounded-2xl bg-sm-mint px-4 py-2.5" data-testid="example-summary">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-sm-forest">{view.confirmedCount} of {view.requestedCount} products priced</p>
            <p className="text-sm font-medium text-sm-forest">{view.complete ? 'Example shop total' : 'Confirmed subtotal'}{view.checkedAt && <span className="block text-xs font-normal text-sm-forest/80">prices checked <time dateTime={view.checkedAt}>{checkedDate(view.checkedAt)}</time></span>}</p>
          </div>
          <p className="shrink-0 font-sm-display text-[32px] leading-none font-extrabold tracking-[-0.03em] text-sm-forest tabular-nums" data-testid="example-subtotal">{view.subtotalCents !== null ? formatCents(view.subtotalCents) : '—'}</p>
        </div>}
      {!unavailable && !view.complete && <p className="mt-2 text-[13px] leading-[18px] text-sm-muted" data-testid="example-breakdown">
        Counts all {view.confirmedCount} confirmed {view.confirmedCount === 1 ? 'product' : 'products'}, including those under “Show more”.
        {excluded && <> Not counted: {excluded}.</>}
      </p>}
      {!unavailable && view.conditionalTotalCents !== null && <p className="mt-2 flex justify-between rounded-xl bg-white px-3 py-1.5 text-sm font-semibold text-sm-forest ring-1 ring-sm-border" data-testid="example-conditional">
        <span>If you accept {pending === 2 ? 'both' : pending === 1 ? 'it' : `all ${pending}`}</span><span className="tabular-nums">{formatCents(view.conditionalTotalCents)}</span></p>}
      {view.freshness === 'stale' && view.ageMs !== null && <p role="status" className="mt-2 flex items-center gap-2 rounded-xl bg-sm-warning-bg px-3 py-2 text-sm font-semibold text-sm-warning-ink">
        <TriangleAlert aria-hidden="true" className="size-4" />These prices were last refreshed {Math.max(1, Math.round(view.ageMs / 60000))} minutes ago and may be out of date.</p>}
    </div>
    <div className="border-t border-sm-border px-4 sm:px-5">
      <ul>{shown.map(line => <Line key={line.id} line={line} />)}</ul>
      {rest.length > 0 && <details className="group border-t border-sm-border">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-sm font-semibold text-sm-action focus-visible:outline-3 focus-visible:outline-sm-action [&::-webkit-details-marker]:hidden">
          Show {rest.length} more products<ChevronDown aria-hidden="true" className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" /></summary>
        <ul>{rest.map(line => <Line key={line.id} line={line} />)}</ul>
      </details>}
    </div>
    <div className="border-t border-sm-border p-4 sm:px-5">
      {cta ?? (makeYoursHref && <Link href={makeYoursHref} className={buttonClass('primary', 'lg', 'w-full')}>Make this shop yours<ArrowRight aria-hidden="true" className="size-5" /></Link>)}
      <p className="mt-2 text-center text-xs leading-4 text-sm-muted">Nothing is ordered; the retailer confirms final prices.{view.disclosure && !unavailable ? ` ${view.disclosure}` : ''}</p>
    </div>
  </section>;
}
