'use client';
import Link from 'next/link';
import { useMemo } from 'react';
import { ArrowRight, ClipboardList, Repeat, Settings2, ShoppingCart, TrendingDown, TrendingUp } from 'lucide-react';
import { useBasket } from '../basket/BasketProvider';
import { BudgetProgress } from '../BudgetProgress';
import { Button, ButtonLink } from '../Button';
import { ProductImage } from '../imagery/ProductImage';
import { useHousehold, useSavedLists } from '@/lib/ui-v1/stores';
import { repeatList, type PriceIndex, type RepeatChange } from '@/lib/ui-v1/repeat';
import type { BasketItem } from '@/lib/ui-v1/basket-model';
import { checkedDate, formatCents } from '@/lib/ui-v1/money';
import { PREVIEW_BASE } from '@/lib/ui-v1/preview-gate';
import { proposeBasket } from '@/lib/ui-v1/pending-seed';
import { WEEKLY_STORE_NAMES, type WeeklyStore } from '@/lib/weekly-shop';
import { useRouter } from 'next/navigation';

export function ChangeList({ changes }: { changes: RepeatChange[] }) {
  if (!changes.length) return <p className="text-sm text-sm-muted">No changes since this list was saved.</p>;
  return <ul className="divide-y divide-sm-border text-sm">{changes.map(c => <li key={`${c.kind}-${c.key}`} className="flex items-start justify-between gap-3 py-2">
    <span className="flex min-w-0 items-start gap-2.5"><ProductImage name={c.name} size="thumb" decorative /><span className="min-w-0">{c.name}<span className="block text-xs text-sm-muted">{
      c.kind === 'price' ? 'Price changed' : c.kind === 'pack' ? `Pack changed: ${c.from ?? '?'} → ${c.to ?? '?'}` : c.kind === 'missing' ? 'No current price' : c.kind === 'expired' ? 'Price too old' : 'Accepted alternative: confirm again'}</span></span></span>
    {c.kind === 'price' && <span className={`inline-flex shrink-0 items-center gap-1 font-semibold tabular-nums ${c.toCents > c.fromCents ? 'text-sm-error-ink' : 'text-sm-success-ink'}`}>
      {c.toCents > c.fromCents ? <TrendingUp aria-hidden="true" className="size-4" /> : <TrendingDown aria-hidden="true" className="size-4" />}
      {formatCents(c.fromCents)} → {formatCents(c.toCents)}<span className="sr-only">{c.toCents > c.fromCents ? ' (higher)' : ' (lower)'}</span></span>}
  </li>)}</ul>;
}

export function Dashboard({ previous, index, now, demoName }: { previous: { savedAt: string; items: BasketItem[] }; index: PriceIndex; now: number; demoName: string }) {
  const basket = useBasket();
  const [household] = useHousehold();
  const [lists] = useSavedLists();
  const router = useRouter();
  const last = lists[0] ? { savedAt: lists[0].savedAt, items: lists[0].items, name: lists[0].name } : { ...previous, name: 'Last week’s shop (sample)' };
  const repeat = useMemo(() => repeatList(last.items, index, now), [last.items, index, now]);
  const wow = useMemo(() => {
    const counts = { up: 0, down: 0, pack: 0, missing: 0, revalidate: 0 } as Record<'up' | 'down' | 'pack' | 'missing' | 'revalidate', number>;
    for (const c of repeat.changes) {
      if (c.kind === 'price') counts[c.toCents > c.fromCents ? 'up' : 'down']++;
      else if (c.kind === 'pack') counts.pack++; else if (c.kind === 'revalidate') counts.revalidate++; else counts.missing++;
    }
    // Same products priced then and today (display only; repricing itself is repeatList's).
    let then = 0, today = 0, compared = 0;
    last.items.forEach(old => { const now = repeat.items.find(i => i.productId === old.productId && i.retailer === old.retailer);
      if (old.priceCents !== null && now?.priceCents !== null && now?.priceCents !== undefined) { then += old.priceCents * old.quantity; today += now.priceCents * now.quantity; compared++; } });
    return { counts, compared, delta: compared ? today - then : null };
  }, [repeat, last.items]);
  const t = basket.totals.primary;
  const supermarket = household?.supermarket ?? 'supervalu';
  const budget = basket.budgetCents ?? household?.budgetCents ?? 4500;
  const pending = basket.totals.byRetailer.reduce((s, r) => s + r.approvals, 0);
  return <div className="mx-auto max-w-[1440px] px-4 pt-6 sm:px-8 lg:px-12">
    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-sm-muted">Sample household (demonstration)</p>
    <h1 className="mt-1 font-sm-display text-[34px] font-extrabold leading-tight tracking-[-0.03em] text-sm-forest sm:text-[48px]">Welcome back, {demoName}.</h1>
    <p className="mt-1 text-sm-muted">{household ? `${household.adults} adults · ${household.children} ${household.children === 1 ? 'child' : 'children'}` : '2 adults · 1 child'} · Prefers {WEEKLY_STORE_NAMES[supermarket as WeeklyStore] ?? 'SuperValu'}</p>

    <div className="mt-6 grid gap-5 lg:grid-cols-3">
      <section aria-labelledby="this-week" className="rounded-sm-card border border-sm-border bg-white p-5 lg:col-span-2">
        <div className="flex items-start justify-between gap-3"><h2 id="this-week" className="font-sm-display text-2xl font-extrabold text-sm-forest">This week’s shop</h2>
          {t && <span className="text-sm font-semibold text-sm-forest">{t.retailerName}</span>}</div>
        {!t ? <div className="mt-3"><p className="text-sm-muted">Nothing in this week’s basket yet. Repeat your last shop with today’s prices, or start a new list.</p>
            <div className="mt-3 flex flex-wrap gap-2"><ButtonLink tone="secondary" href={PREVIEW_BASE}>Start a new list</ButtonLink></div></div>
          : <div className="mt-3 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
            <div><p className="text-sm text-sm-forest">{t.confirmed} of {t.requested} products priced</p>
              <p className="font-sm-display text-5xl font-extrabold tracking-[-0.03em] text-sm-forest tabular-nums">{t.subtotalCents !== null ? formatCents(t.subtotalCents) : '—'}</p>
              <p className="text-sm text-sm-muted">{t.complete ? 'Shop total' : 'Confirmed subtotal'}{t.oldestCheck ? ` · prices checked ${checkedDate(t.oldestCheck)}` : ''}</p></div>
            <div className="flex flex-col gap-2 sm:w-56">
              {pending > 0 && <ButtonLink href={`${PREVIEW_BASE}/basket`}>Review {pending} {pending === 1 ? 'choice' : 'choices'}<ArrowRight aria-hidden="true" className="size-4" /></ButtonLink>}
              <ButtonLink tone={pending ? 'secondary' : 'primary'} href={`${PREVIEW_BASE}/shopping`}><ShoppingCart aria-hidden="true" className="size-4" />Shopping mode</ButtonLink>
            </div></div>}
        <div className="mt-5"><BudgetProgress spentCents={t?.subtotalCents ?? 0} budgetCents={budget} /></div>
      </section>

      <section aria-labelledby="repeat" className="flex flex-col rounded-sm-card bg-sm-mint p-5" data-testid="repeat-card">
        <h2 id="repeat" className="flex items-center gap-2 font-sm-display text-xl font-extrabold text-sm-forest"><Repeat aria-hidden="true" className="size-5" />Repeat last shop</h2>
        <p className="mt-1 text-sm text-sm-forest/85">{last.name} · {last.items.length} products · saved {checkedDate(last.savedAt)}</p>
        <p className="mt-3 text-sm font-semibold text-sm-forest">{repeat.changes.length === 0 ? 'No changes since then.' : `${repeat.changes.length} ${repeat.changes.length === 1 ? 'change' : 'changes'} to check, shown below.`}</p>
        <Button size="lg" className="mt-4 w-full" onClick={() => { proposeBasket(repeat.items, 'Last shop'); router.push(`${PREVIEW_BASE}/basket`); }}><Repeat aria-hidden="true" className="size-4" />Repeat with today’s prices</Button>
        <Link href={`${PREVIEW_BASE}/lists`} className="mt-2 inline-flex min-h-11 items-center justify-center gap-2 text-sm font-semibold text-sm-action hover:underline"><ClipboardList aria-hidden="true" className="size-4" />All saved lists</Link>
      </section>
      <section aria-labelledby="changes" className="rounded-sm-card border border-sm-border bg-white p-5 lg:col-span-3" data-testid="week-on-week">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><h2 id="changes" className="font-sm-display text-2xl font-extrabold text-sm-forest">Since your last shop</h2>
            <p className="text-sm text-sm-muted">{last.name}, saved {checkedDate(last.savedAt)}, repriced with today’s checked prices.</p></div>
          {wow.delta !== null && <p className="text-right" data-testid="wow-delta"><span className={`block font-sm-display text-2xl font-extrabold tabular-nums ${wow.delta > 0 ? 'text-sm-error-ink' : wow.delta < 0 ? 'text-sm-success-ink' : 'text-sm-forest'}`}>{wow.delta > 0 ? '+' : wow.delta < 0 ? '−' : ''}{formatCents(Math.abs(wow.delta))}</span>
            <span className="text-xs text-sm-muted">same {wow.compared} products, today vs then</span></p>}
        </div>
        <ul className="mt-4 flex flex-wrap gap-2 text-sm" aria-label="Summary of changes">
          {([['up', 'Prices up', 'bg-sm-error-bg text-sm-error-ink'], ['down', 'Prices down', 'bg-sm-success-bg text-sm-success-ink'], ['pack', 'Pack changed', 'bg-sm-warning-bg text-sm-warning-ink'], ['missing', 'No current price', 'bg-sm-ivory text-sm-forest'], ['revalidate', 'Confirm again', 'bg-sm-ivory text-sm-forest']] as const)
            .filter(([k]) => wow.counts[k] > 0).map(([k, label, cls]) => <li key={k} className={`rounded-full px-3 py-1.5 font-semibold ${cls}`}>{wow.counts[k]} {label.toLowerCase()}</li>)}
          {repeat.changes.length === 0 && <li className="text-sm-muted">Nothing has changed.</li>}
        </ul>
        {repeat.changes.length > 0 && <div className="mt-3"><ChangeList changes={repeat.changes} /></div>}
      </section>
      <section aria-labelledby="prefs" className="rounded-sm-card border border-sm-border bg-white p-5 lg:col-span-3">
        <h2 id="prefs" className="flex items-center gap-2 font-sm-display text-lg font-bold text-sm-forest"><Settings2 aria-hidden="true" className="size-5" />Household preferences</h2>
        {household ? <dl className="mt-2 space-y-1 text-sm text-sm-forest">
          <div><dt className="inline font-semibold">Supermarket: </dt><dd className="inline">{WEEKLY_STORE_NAMES[household.supermarket as WeeklyStore] ?? household.supermarket}</dd></div>
          {household.budgetCents && <div><dt className="inline font-semibold">Budget: </dt><dd className="inline">{formatCents(household.budgetCents)} a week</dd></div>}
          {household.food.length > 0 && <div><dt className="inline font-semibold">Food: </dt><dd className="inline">{household.food.join(', ')}</dd></div>}
          {household.dietary.length + household.allergens.length > 0 && <div><dt className="inline font-semibold">Dietary and allergens: </dt><dd className="inline">{[...household.dietary, ...household.allergens].join(', ')}</dd></div>}
        </dl> : <p className="mt-2 text-sm text-sm-muted">Not set up. Optional, and it only takes a minute.</p>}
        <ButtonLink tone="secondary" size="sm" href={`${PREVIEW_BASE}/household`} className="mt-3">{household ? 'Edit preferences' : 'Set up household'}</ButtonLink>
      </section>
    </div>
  </div>;
}

export function Lists({ previous, index, now }: { previous: { savedAt: string; items: BasketItem[] }; index: PriceIndex; now: number }) {
  const [lists, setLists] = useSavedLists();
  const router = useRouter();
  const all = [...lists.map(l => ({ id: l.id, name: l.name, savedAt: l.savedAt, items: l.items, sample: false })), { id: 'sample', name: 'Last week’s shop (sample)', savedAt: previous.savedAt, items: previous.items, sample: true }];
  return <div className="mx-auto max-w-3xl px-4 pt-6 sm:px-8">
    <h1 className="font-sm-display text-[34px] font-extrabold tracking-[-0.03em] text-sm-forest sm:text-[44px]">My lists</h1>
    <p className="text-sm-muted">Lists are kept on this device in the preview. Repeating a list checks today’s prices first.</p>
    <ul className="mt-5 space-y-4">{all.map(l => { const r = repeatList(l.items, index, now); return <li key={l.id} className="rounded-sm-card border border-sm-border bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="font-sm-display text-lg font-bold text-sm-forest">{l.name}</h2><p className="text-sm text-sm-muted">{l.items.length} products · saved {checkedDate(l.savedAt)}{l.sample ? ' · demonstration' : ''}</p></div>
        <div className="flex gap-2"><Button size="sm" onClick={() => { proposeBasket(r.items, l.name); router.push(`${PREVIEW_BASE}/basket`); }}><Repeat aria-hidden="true" className="size-4" />Repeat</Button>
          {!l.sample && <Button size="sm" tone="ghost" onClick={() => setLists(ls => ls.filter(x => x.id !== l.id))}>Delete</Button>}</div>
      </div>
      <ul aria-label={`Products in ${l.name}`} className="mt-3 flex flex-wrap gap-1.5">{l.items.slice(0, 8).map(it => <li key={`${it.productId}-${it.retailer}`} title={it.name}><ProductImage name={it.name} category={it.category} size="thumb" /></li>)}
        {l.items.length > 8 && <li className="flex size-12 items-center justify-center rounded-lg bg-sm-mint text-xs font-semibold text-sm-forest">+{l.items.length - 8}</li>}</ul>
      <details className="mt-2"><summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold text-sm-action">{r.changes.length} {r.changes.length === 1 ? 'change' : 'changes'} since saved</summary><ChangeList changes={r.changes} /></details>
    </li>; })}</ul>
  </div>;
}
