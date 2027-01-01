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

function Line({ line }: { line: ExampleLineView }) {
  const amount = line.lineCents !== null ? formatCents(line.lineCents)
    : line.status === 'needs_approval' && line.alternativeCents !== null ? `${formatCents(line.alternativeCents)}` : null;
  const status = STATUS[line.status];
  return <li data-line-status={line.status} className="flex items-start gap-3 border-b border-sm-border py-2 last:border-0">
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
        {line.reason && line.status !== 'included' && <span className="text-xs text-sm-muted">{line.reason}</span>}
      </div>
    </div>
  </li>;
}

/**
 * The example shop. Renders an ExampleBasketView exactly as given: the confirmed subtotal is the view's, and the
 * visible counted amounts are the view's line amounts (checked by validateBasketView before display).
 */
export function ExampleBasket({ view, visible = 3, makeYoursHref, cta }: { view: ExampleBasketView; visible?: number; makeYoursHref?: string; cta?: ReactNode }) {
  const unavailable = view.freshness === 'unavailable' || !view.retailer;
  const pending = view.lines.filter(l => l.status === 'needs_approval');
  const rest = view.lines.slice(visible);
  return <section aria-labelledby="example-shop-title" className="rounded-2xl bg-white shadow-sm-card ring-1 ring-sm-border">
    <div className="border-b border-sm-border p-4 sm:px-5 sm:py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-sm-action">Example shop</p>
          <h2 id="example-shop-title" className="mt-0.5 font-sm-display text-[22px] font-extrabold tracking-[-0.02em] text-sm-forest">
            {unavailable ? 'The household essentials shop' : `Your ${view.retailerName} shop`}
          </h2>
          <p className="mt-1 text-sm text-sm-muted">2 adults · 1 child · {view.requestedCount} products</p>
        </div>
        <RetailerSelectorStatic value={view.retailer ?? 'supervalu'} />
      </div>
      {unavailable ? <p className="mt-4 rounded-xl bg-sm-warning-bg px-3 py-2 text-sm font-medium text-sm-warning-ink">Current prices could not be loaded just now, so no total is shown. Please try again shortly.</p>
        : <div className="mt-3 rounded-2xl bg-sm-mint px-4 py-2.5" data-testid="example-summary">
          <p className="text-sm font-semibold text-sm-forest">{view.confirmedCount} of {view.requestedCount} products priced</p>
          <p className="mt-0.5 font-sm-display text-[32px] leading-tight font-extrabold tracking-[-0.03em] text-sm-forest tabular-nums" data-testid="example-subtotal">{view.subtotalCents !== null ? formatCents(view.subtotalCents) : '—'}</p>
          <p className="text-sm font-medium text-sm-forest">{view.complete ? 'Example shop total' : 'Confirmed subtotal'}{view.checkedAt && <span className="text-xs font-normal text-sm-forest/80"> · prices checked <time dateTime={view.checkedAt}>{checkedDate(view.checkedAt)}</time>. Prices may vary by store.</span>}</p>
        </div>}
      {view.freshness === 'stale' && view.ageMs !== null && <p role="status" className="mt-3 flex items-center gap-2 rounded-xl bg-sm-warning-bg px-3 py-2 text-sm font-semibold text-sm-warning-ink">
        <TriangleAlert aria-hidden="true" className="size-4" />These prices were last refreshed {Math.max(1, Math.round(view.ageMs / 60000))} minutes ago and may be out of date.</p>}
    </div>
    {!unavailable && pending.length > 0 && <div className="border-b border-sm-border bg-[#FFFBF2] px-4 py-3 sm:px-5">
      <p className="font-sm-display text-base font-bold text-sm-forest">{pending.length} {pending.length === 1 ? 'choice' : 'choices'} to review</p>
      <ul className="mt-2 space-y-1 text-sm">{pending.map(l => <li key={l.id} className="flex justify-between gap-3"><span>{l.product} <span className="text-sm-muted">· {l.reason}</span></span><span className="font-semibold tabular-nums">{formatCents(l.alternativeCents!)}</span></li>)}</ul>
      {view.conditionalTotalCents !== null
        ? <p className="mt-2 flex justify-between rounded-xl bg-white px-3 py-1.5 text-sm font-semibold text-sm-forest ring-1 ring-sm-border" data-testid="example-conditional">
          <span>If you accept {pending.length === 2 ? 'both' : pending.length === 1 ? 'it' : `all ${pending.length}`}</span><span className="tabular-nums">{formatCents(view.conditionalTotalCents)}</span></p>
        : view.unresolvedCount > 0 && <p className="mt-2 text-xs text-sm-muted">Accepting these would not complete the shop: {view.unresolvedCount} {view.unresolvedCount === 1 ? 'product is' : 'products are'} not confirmed.</p>}
    </div>}
    <div className="px-4 sm:px-5">
      <ul>{view.lines.slice(0, visible).map(line => <Line key={line.id} line={line} />)}</ul>
      {rest.length > 0 && <details className="group border-t border-sm-border">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-sm font-semibold text-sm-action focus-visible:outline-3 focus-visible:outline-sm-action [&::-webkit-details-marker]:hidden">
          Show {rest.length} more products<ChevronDown aria-hidden="true" className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" /></summary>
        <ul>{rest.map(line => <Line key={line.id} line={line} />)}</ul>
      </details>}
    </div>
    <div className="border-t border-sm-border p-4 sm:px-5">
      {cta ?? (makeYoursHref && <Link href={makeYoursHref} className={buttonClass('primary', 'lg', 'w-full')}>Make this shop yours<ArrowRight aria-hidden="true" className="size-5" /></Link>)}
      <p className="mt-2 text-center text-xs text-sm-muted">Nothing is ordered. Availability and final prices are confirmed by the retailer.</p>
      {!unavailable && !view.complete && <p className="mt-2 text-[11px] leading-4 text-sm-muted">The confirmed subtotal counts only the {view.confirmedCount} confirmed products, including any under “Show more”. Products needing approval or without a confirmed price are not counted.</p>}
    </div>
  </section>;
}
