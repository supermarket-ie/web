'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { takeProposedBasket } from '@/lib/ui-v1/pending-seed';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, ClipboardCopy, ExternalLink, Printer, RotateCcw, Save, Search, Trash2, TriangleAlert, Undo2 } from 'lucide-react';
import { useBasket } from './BasketProvider';
import { effectiveStatus, lineCents, lineKey, listAsText, type BasketItem } from '@/lib/ui-v1/basket-model';
import { checkedDate, formatCents } from '@/lib/ui-v1/money';
import { useSavedLists } from '@/lib/ui-v1/stores';
import { PREVIEW_BASE } from '@/lib/ui-v1/preview-gate';
import { ProductImage } from '../imagery/ProductImage';
import { QuantityStepper } from '../QuantityStepper';
import { MatchStatus } from '../MatchStatus';
import { BudgetProgress } from '../BudgetProgress';
import { EmptyState } from '../States';
import { Button, ButtonLink, buttonClass } from '../Button';

const RETAILER_SITES: Record<string, string> = { supervalu: 'https://shop.supervalu.ie/', tesco: 'https://www.tesco.ie/groceries/', dunnes: 'https://www.dunnesstoresgrocery.com/' };
const findHref = (item: BasketItem) => `${PREVIEW_BASE}/browse?q=${encodeURIComponent(item.requested ?? item.name)}&retailer=${item.retailer}&replace=${encodeURIComponent(lineKey(item))}`;

function ReviewLine({ item, now }: { item: BasketItem; now: number }) {
  const basket = useBasket();
  const status = effectiveStatus(item, now);
  return <li data-line-status="needs_approval" className="grid grid-cols-[56px_1fr] gap-3 border-b border-sm-warning-ink/15 py-4 last:border-0 sm:grid-cols-[56px_1fr_auto] sm:items-center">
    <ProductImage name={item.name} category={item.category} size="thumb" decorative />
    <div className="min-w-0">
      <p className="font-semibold text-sm-ink">{item.name}{item.pack ? <span className="font-normal text-sm-muted"> · {item.pack}</span> : null}</p>
      <p className="mt-0.5 text-sm font-medium text-sm-warning-ink">{status === 'revalidate' ? 'This product changed since you accepted it. Please check it again.' : item.reason ?? 'Please check this product'}</p>
      {item.requested && <p className="text-xs text-sm-muted">You asked for: {item.requested}</p>}
      <p className="mt-1 text-sm tabular-nums"><span className="font-bold">{formatCents(lineCents(item))}</span> <span className="text-sm-muted">{item.quantity * (item.packs ?? 1)} × {formatCents(item.priceCents!)}</span></p>
    </div>
    <div className="col-span-2 flex flex-wrap gap-2 sm:col-span-1 sm:justify-end">
      <Button size="sm" onClick={() => basket.decide(lineKey(item), 'accept')} aria-label={`Accept ${item.name}`}><Check aria-hidden="true" className="size-4" />Accept</Button>
      <ButtonLink size="sm" tone="secondary" href={findHref(item)} aria-label={`Find another product instead of ${item.name}`}><Search aria-hidden="true" className="size-4" />Find another</ButtonLink>
      <Button size="sm" tone="ghost" onClick={() => basket.decide(lineKey(item), 'skip')} aria-label={`Skip ${item.name}`}>Skip</Button>
    </div>
  </li>;
}

function CountedLine({ item }: { item: BasketItem }) {
  const basket = useBasket();
  const { quantity: _q, ...base } = item; void _q;
  return <li data-line-status={item.status ?? 'confirmed'} className="grid grid-cols-[56px_1fr] gap-3 border-b border-sm-border py-4 last:border-0 sm:grid-cols-[56px_1fr_auto_auto] sm:items-center sm:gap-4">
    <ProductImage name={item.name} category={item.category} size="thumb" decorative />
    <div className="min-w-0">
      <Link href={item.slug ? `${PREVIEW_BASE}/browse/${item.slug}` : '#'} className="inline-flex min-h-11 items-center font-semibold text-sm-ink hover:underline">{item.name}</Link>
      <p className="text-sm text-sm-muted">{[item.pack, `${formatCents(item.priceCents!)} each`, item.retailerName].filter(Boolean).join(' · ')}</p>
      <div className="mt-1 flex flex-wrap gap-1.5">{item.status === 'accepted' && <MatchStatus kind="accepted" />}{item.ownBrand && <MatchStatus kind="own_brand" />}
        {(item.packs ?? 1) > 1 && <span className="text-xs text-sm-muted">{item.packs} packs per item</span>}</div>
    </div>
    <div className="col-span-2 flex items-center justify-between gap-3 sm:col-span-1">
      <QuantityStepper size="sm" value={item.quantity} label={item.name} onChange={n => basket.setQuantity(base, n)} onRemove={() => basket.remove(lineKey(item))} />
      <span className="text-lg font-bold tabular-nums sm:hidden" data-line-amount="counted">{formatCents(lineCents(item))}</span>
    </div>
    <span className="hidden text-right text-lg font-bold tabular-nums sm:block" data-line-amount="counted">{formatCents(lineCents(item))}</span>
  </li>;
}

function OtherLine({ item, status }: { item: BasketItem; status: string }) {
  const basket = useBasket();
  const label = status === 'missing' ? 'No current price' : status === 'expired' ? 'Price too old to use' : status === 'skipped' ? 'Skipped' : item.reason ?? 'Not confirmed';
  return <li data-line-status={status} className="flex flex-wrap items-center gap-3 border-b border-sm-border py-3 last:border-0">
    <ProductImage name={item.name} category={item.category} size="thumb" decorative />
    <div className="min-w-0 flex-1">
      <p className={`font-semibold ${status === 'skipped' ? 'text-sm-muted line-through' : 'text-sm-ink'}`}>{item.name}{item.pack ? <span className="font-normal text-sm-muted"> · {item.pack}</span> : null}</p>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <MatchStatus kind={status === 'missing' ? 'missing' : status === 'expired' ? 'expired' : status === 'incompatible' ? 'incompatible' : status === 'skipped' ? 'missing' : 'ambiguous'} label={label} />
        {item.observedAt && status === 'expired' && <span className="text-xs text-sm-muted">Last checked {checkedDate(item.observedAt)}</span>}
      </div>
    </div>
    <div className="flex gap-2">
      {status === 'skipped'
        ? <Button size="sm" tone="ghost" onClick={() => basket.decide(lineKey(item), 'unskip')}><Undo2 aria-hidden="true" className="size-4" />Undo</Button>
        : <ButtonLink size="sm" tone="secondary" href={findHref(item)}><Search aria-hidden="true" className="size-4" />Find another</ButtonLink>}
      <Button size="sm" tone="ghost" onClick={() => basket.remove(lineKey(item))} aria-label={`Remove ${item.name}`}><Trash2 aria-hidden="true" className="size-4" /></Button>
    </div>
  </li>;
}

function BudgetEditor() {
  const { budgetCents, setBudget } = useBasket();
  const [value, setValue] = useState(budgetCents ? String(budgetCents / 100) : '');
  return <form className="flex items-end gap-2" onSubmit={e => { e.preventDefault(); const n = Math.round(Number(value) * 100); setBudget(value.trim() && Number.isFinite(n) && n > 0 ? n : null); }}>
    <label className="flex-1 text-sm font-semibold text-sm-forest">Weekly budget (optional)
      <span className="mt-1 flex items-center rounded-sm-button border border-sm-border-strong bg-white px-3 focus-within:outline-3 focus-within:outline-sm-action"><span aria-hidden="true" className="text-sm-muted">€</span>
        <input value={value} onChange={e => setValue(e.target.value)} inputMode="decimal" type="number" min="0" step="1" className="h-11 w-full bg-transparent px-1 font-normal tabular-nums focus:outline-none" /></span></label>
    <Button tone="secondary" type="submit">Set</Button>
  </form>;
}

/** The editable basket. Amounts and statuses come from the basket model; this component only displays and edits. */
export function BasketView({ seed, seedLabel, now }: { seed: BasketItem[] | null; seedLabel: string | null; now: number }) {
  const basket = useBasket();
  const [, setLists] = useSavedLists();
  const [notice, setNotice] = useState('');
  const seeded = useRef(false);
  const router = useRouter();
  const pathname = usePathname();
  const [offer, setOffer] = useState<{ items: BasketItem[]; label: string } | null>(null);
  useEffect(() => {
    if (!basket.ready || seeded.current) return;
    seeded.current = true;
    // One proposal per visit: from the URL (example / typed list) or from a hand-off (repeat, receipt).
    const proposal = takeProposedBasket() ?? (seed?.length ? { items: seed, label: seedLabel ?? 'Shop' } : null);
    // Drop seed parameters from the URL so refresh and Back never propose it again.
    if (seed?.length) router.replace(pathname, { scroll: false });
    if (!proposal) return;
    if (basket.items.length === 0) basket.load(proposal.items, proposal.label);
    else queueMicrotask(() => setOffer(proposal));
  }, [basket, seed, seedLabel, router, pathname]);
  const groups = useMemo(() => {
    const g = { review: [] as BasketItem[], counted: [] as BasketItem[], other: [] as Array<[BasketItem, string]> };
    for (const item of basket.items) {
      const s = effectiveStatus(item, now);
      if (s === 'needs_approval' || s === 'revalidate') g.review.push(item);
      else if (s === 'confirmed' || s === 'accepted') g.counted.push(item);
      else g.other.push([item, s]);
    }
    g.counted.sort((a, b) => a.name.localeCompare(b.name));
    return g;
  }, [basket.items, now]);
  const primary = basket.totals.primary;

  if (!basket.ready) return <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8 lg:px-12"><h1 className="font-sm-display text-4xl font-extrabold text-sm-forest">Your shopping basket</h1><p role="status" className="mt-4 text-sm-muted">Loading your basket…</p></div>;

  return <div className="mx-auto max-w-[1440px] px-4 pt-6 sm:px-8 lg:px-12">
    <h1 className="font-sm-display text-[32px] font-extrabold leading-tight tracking-[-0.03em] text-sm-forest sm:text-[48px]">Your shopping basket</h1>
    {basket.recovered && <p role="status" className="mt-3 rounded-xl bg-sm-warning-bg px-3 py-2 text-sm font-medium text-sm-warning-ink">Some saved basket data could not be read and was left out.</p>}
    {offer && <div role="alertdialog" aria-labelledby="replace-q" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-sm-card border border-sm-warning-ink/30 bg-sm-warning-bg p-4" data-testid="replace-prompt">
      <p id="replace-q" className="text-sm text-sm-warning-ink">You already have {basket.totals.productCount} {basket.totals.productCount === 1 ? 'product' : 'products'} in your basket. Replace it with <strong>{offer.label}</strong> ({offer.items.length} products)?</p>
      <div className="flex gap-2"><Button size="sm" onClick={() => { basket.load(offer.items, offer.label); setOffer(null); }}>Replace basket</Button><Button size="sm" tone="secondary" onClick={() => setOffer(null)} autoFocus>Keep my basket</Button></div></div>}
    {basket.lastRemoved && <p role="status" className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-white px-4 py-2 text-sm ring-1 ring-sm-border">Removed {basket.lastRemoved.name}.
      <button type="button" onClick={basket.undoRemove} className="inline-flex min-h-11 items-center gap-1 font-semibold text-sm-action hover:underline"><RotateCcw aria-hidden="true" className="size-4" />Undo</button></p>}

    {basket.items.length === 0 ? <div className="mt-6"><EmptyState title="Your basket is empty" action={<><ButtonLink href={`${PREVIEW_BASE}/browse`}>Browse products</ButtonLink><ButtonLink tone="secondary" href={`${PREVIEW_BASE}?example=C`}>See an example shop</ButtonLink></>}>Add products from Browse, type a list on the home page, or repeat a previous shop.</EmptyState></div>
    : <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_420px]">
      <div className="min-w-0 space-y-6">
        {basket.totals.mixed && <p role="status" className="flex gap-2 rounded-xl bg-sm-info-bg px-4 py-3 text-sm text-sm-info-ink"><TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />Your basket has products from {basket.totals.retailers.length} supermarkets. Totals are shown separately for each; they are never added together.</p>}
        {groups.review.length > 0 && <section aria-labelledby="review" className="rounded-sm-card border border-sm-warning-ink/20 bg-[#FFFBF2] px-4 sm:px-6">
          <h2 id="review" className="pt-5 font-sm-display text-2xl font-extrabold text-sm-forest">{groups.review.length} {groups.review.length === 1 ? 'choice' : 'choices'} to review</h2>
          <p className="text-sm text-sm-muted">These are not counted until you accept them. Nothing is accepted for you.</p>
          <ul>{groups.review.map(item => <ReviewLine key={lineKey(item)} item={item} now={now} />)}</ul>
        </section>}
        {groups.counted.length > 0 && <section aria-labelledby="counted" className="rounded-sm-card border border-sm-border bg-white px-4 sm:px-6">
          <h2 id="counted" className="pt-5 font-sm-display text-2xl font-extrabold text-sm-forest">{groups.counted.length} priced {groups.counted.length === 1 ? 'product' : 'products'}</h2>
          <ul>{groups.counted.map(item => <CountedLine key={lineKey(item)} item={item} />)}</ul>
        </section>}
        {groups.other.length > 0 && <section aria-labelledby="other" className="rounded-sm-card border border-sm-border bg-white px-4 sm:px-6">
          <h2 id="other" className="pt-5 font-sm-display text-xl font-bold text-sm-forest">Not counted ({groups.other.length})</h2>
          <p className="text-sm text-sm-muted">No confirmed price for these, so they are left out of the subtotal.</p>
          <ul>{groups.other.map(([item, s]) => <OtherLine key={lineKey(item)} item={item} status={s} />)}</ul>
        </section>}
      </div>

      <aside id="basket-summary" aria-label="Basket summary" className="scroll-mt-32 lg:sticky lg:top-36">
        {basket.totals.byRetailer.map((t, i) => <div key={t.retailer} className={`rounded-sm-card border border-sm-border bg-white p-5 ${i > 0 ? 'mt-4' : ''}`} data-testid={`summary-${t.retailer}`}>
          <p className="font-sm-display text-lg font-bold text-sm-forest">{t.retailerName}</p>
          <p className="text-xs text-sm-muted">{t.oldestCheck ? `Prices checked ${checkedDate(t.oldestCheck)}. ` : ''}Prices may vary by store.</p>
          <p className="mt-3 text-sm text-sm-forest">{t.confirmed} of {t.requested} products priced{t.approvals ? ` · ${t.approvals} to review` : ''}{t.unconfirmed ? ` · ${t.unconfirmed} not counted` : ''}</p>
          <p className="font-sm-display text-5xl font-extrabold tracking-[-0.03em] text-sm-forest tabular-nums" data-testid="basket-subtotal">{t.subtotalCents !== null ? formatCents(t.subtotalCents) : '—'}</p>
          <p className="text-sm text-sm-muted">{t.complete ? 'Shop total' : 'Confirmed subtotal'}</p>
          {t.conditionalTotalCents !== null && <p className="mt-3 flex justify-between rounded-xl bg-sm-mint px-3 py-2 text-sm font-semibold text-sm-forest" data-testid="basket-conditional">
            <span>If you accept {t.approvals === 2 ? 'both' : t.approvals === 1 ? 'it' : `all ${t.approvals}`}</span><span className="tabular-nums">{formatCents(t.conditionalTotalCents)}</span></p>}
          {i === 0 && <div className="mt-4"><BudgetProgress spentCents={t.subtotalCents ?? 0} budgetCents={basket.budgetCents} /></div>}
        </div>)}
        <div className="mt-4 space-y-3 rounded-sm-card border border-sm-border bg-white p-5">
          <BudgetEditor />
          <ButtonLink href={`${PREVIEW_BASE}/shopping`} size="lg" className="w-full">Start shopping mode<ArrowRight aria-hidden="true" className="size-5" /></ButtonLink>
          <div className="grid grid-cols-3 gap-2">
            <Button tone="secondary" size="sm" onClick={() => { setLists(ls => [{ id: crypto.randomUUID(), name: `Shop ${new Date().toLocaleDateString('en-IE', { day: 'numeric', month: 'short' })}`, savedAt: new Date().toISOString(), retailer: primary?.retailer ?? 'supervalu', items: basket.items }, ...ls].slice(0, 20)); setNotice('List saved on this device.'); }}><Save aria-hidden="true" className="size-4" />Save</Button>
            <Button tone="ghost" size="sm" onClick={async () => { try { await navigator.clipboard.writeText(listAsText(basket.items, now)); setNotice('List copied.'); } catch { setNotice('Copy is not available in this browser.'); } }}><ClipboardCopy aria-hidden="true" className="size-4" />Copy</Button>
            <Button tone="ghost" size="sm" onClick={() => window.print()}><Printer aria-hidden="true" className="size-4" />Print</Button>
          </div>
          <p role="status" className={notice ? 'text-sm font-medium text-sm-success-ink' : 'sr-only'}>{notice}</p>
          {primary && RETAILER_SITES[primary.retailer] && <a href={RETAILER_SITES[primary.retailer]} target="_blank" rel="noopener noreferrer" className={buttonClass('quiet', 'md', 'w-full')}>Shop at {primary.retailerName}<ExternalLink aria-hidden="true" className="size-4" /><span className="sr-only">(opens the retailer’s site)</span></a>}
          <p className="text-center text-xs text-sm-muted">Your list is not sent to the retailer. Availability, final prices, checkout and delivery are handled by the retailer.</p>
        </div>
      </aside>
      {/* Mobile: the basket's own subtotal stays in view above the bottom navigation while scrolling. */}
      {primary && <div className="fixed inset-x-0 bottom-14 z-30 border-t border-sm-border bg-white/95 px-4 py-2 backdrop-blur lg:hidden" data-testid="mobile-total">
        <a href="#basket-summary" className="flex min-h-11 items-center justify-between gap-3">
          <span className="text-sm text-sm-forest"><span className="block font-semibold">{primary.retailerName} · {primary.complete ? 'shop total' : 'confirmed subtotal'}</span>
            <span className="text-xs text-sm-muted">{primary.confirmed} of {primary.requested} priced{primary.approvals ? ` · ${primary.approvals} to review` : ''}</span></span>
          <span className="font-sm-display text-2xl font-extrabold tabular-nums text-sm-forest">{primary.subtotalCents !== null ? formatCents(primary.subtotalCents) : '—'}</span>
        </a>
      </div>}
      <div aria-hidden="true" className="h-16 lg:hidden" />
    </div>}
  </div>;
}
