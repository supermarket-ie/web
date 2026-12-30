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
    <span className="flex min-w-0 items-start gap-2.5"><ProductImage name={c.name} size="thumb" /><span className="min-w-0">{c.name}<span className="block text-xs text-sm-muted">{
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
        {!t ? <div className="mt-3"><p className="text-sm-muted">Nothing in this week’s basket yet.</p>
            <div className="mt-3 flex flex-wrap gap-2"><Button onClick={() => { proposeBasket(repeat.items, 'Last shop'); router.push(`${PREVIEW_BASE}/basket`); }}><Repeat aria-hidden="true" className="size-4" />Repeat last shop</Button><ButtonLink tone="secondary" href={PREVIEW_BASE}>Start a new list</ButtonLink></div></div>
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

      <section aria-labelledby="prefs" className="rounded-sm-card bg-sm-mint p-5">
        <h2 id="prefs" className="flex items-center gap-2 font-sm-display text-lg font-bold text-sm-forest"><Settings2 aria-hidden="true" className="size-5" />Household preferences</h2>
        {household ? <dl className="mt-2 space-y-1 text-sm text-sm-forest">
          <div><dt className="inline font-semibold">Supermarket: </dt><dd className="inline">{WEEKLY_STORE_NAMES[household.supermarket as WeeklyStore] ?? household.supermarket}</dd></div>
          {household.budgetCents && <div><dt className="inline font-semibold">Budget: </dt><dd className="inline">{formatCents(household.budgetCents)} a week</dd></div>}
          {household.food.length > 0 && <div><dt className="inline font-semibold">Food: </dt><dd className="inline">{household.food.join(', ')}</dd></div>}
          {household.dietary.length + household.allergens.length > 0 && <div><dt className="inline font-semibold">Dietary and allergens: </dt><dd className="inline">{[...household.dietary, ...household.allergens].join(', ')}</dd></div>}
        </dl> : <p className="mt-2 text-sm text-sm-forest/85">Not set up. Optional, and it only takes a minute.</p>}
        <ButtonLink tone="secondary" size="sm" href={`${PREVIEW_BASE}/household`} className="mt-3">{household ? 'Edit preferences' : 'Set up household'}</ButtonLink>
      </section>

      <section aria-labelledby="last" className="rounded-sm-card border border-sm-border bg-white p-5 lg:col-span-2">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 id="last" className="font-sm-display text-xl font-bold text-sm-forest">{last.name}</h2>
            <p className="text-sm text-sm-muted">{last.items.length} products · saved {checkedDate(last.savedAt)} · repriced with today’s prices</p></div>
          <Button onClick={() => { proposeBasket(repeat.items, 'Last shop'); router.push(`${PREVIEW_BASE}/basket`); }}><Repeat aria-hidden="true" className="size-4" />Repeat this shop</Button>
        </div>
        <h3 className="mt-4 text-sm font-semibold text-sm-forest">Changes since then ({repeat.changes.length})</h3>
        <div className="mt-1"><ChangeList changes={repeat.changes} /></div>
      </section>

      <section aria-labelledby="skip" className="rounded-sm-card border border-sm-border bg-white p-5">
        <h2 id="skip" className="font-sm-display text-lg font-bold text-sm-forest">Products to consider skipping</h2>
        <p className="mt-2 text-sm text-sm-muted">We’ll suggest these once there are a few weeks of your own shops to learn from. We don’t guess.</p>
        <Link href={`${PREVIEW_BASE}/lists`} className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-sm-action hover:underline"><ClipboardList aria-hidden="true" className="size-4" />All saved lists</Link>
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
