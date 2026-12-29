'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowLeft, Check, RotateCcw, Undo2 } from 'lucide-react';
import { useBasket } from '../basket/BasketProvider';
import { ProductImage } from '../imagery/ProductImage';
import { effectiveStatus, lineCents, lineKey, type BasketItem } from '@/lib/ui-v1/basket-model';
import { departmentOf, DEPARTMENTS } from '@/lib/ui-v1/departments';
import { usePicked } from '@/lib/ui-v1/stores';
import { formatCents } from '@/lib/ui-v1/money';
import { PREVIEW_BASE } from '@/lib/ui-v1/preview-gate';
import { EmptyState } from '../States';
import { ButtonLink } from '../Button';

/**
 * In-store checklist. Works offline once loaded: ticks are kept on this device (localStorage) and survive
 * navigation, reloads and lost signal. Only confirmed lines are on the priced list; anything not confirmed is
 * listed separately and never counted.
 */
export function ShoppingMode({ now }: { now: number }) {
  const basket = useBasket();
  const [picked, setPicked] = usePicked();
  const [last, setLast] = useState<string | null>(null);
  const counted = basket.items.filter(i => ['confirmed', 'accepted'].includes(effectiveStatus(i, now) as string));
  const notCounted = basket.items.filter(i => !counted.includes(i) && i.status !== 'skipped');
  const retailer = basket.totals.primary;
  const shopping = counted.filter(i => i.retailer === retailer?.retailer);
  const groups = useMemo(() => {
    const map = new Map<string, BasketItem[]>();
    for (const item of shopping) { const d = departmentOf(item.category)?.name ?? 'Other'; map.set(d, [...(map.get(d) ?? []), item]); }
    const order = (name: string) => { const i = DEPARTMENTS.findIndex(d => d.name === name); return i === -1 ? 99 : i; };
    return [...map.entries()].sort((a, b) => order(a[0]) - order(b[0]));
  }, [shopping]);
  const isPicked = (item: BasketItem) => picked.includes(lineKey(item));
  const pickedItems = shopping.filter(isPicked);
  const pickedCents = pickedItems.reduce((s, i) => s + lineCents(i), 0);
  const totalCents = shopping.reduce((s, i) => s + lineCents(i), 0);
  const toggle = (item: BasketItem) => {
    const key = lineKey(item);
    setPicked(p => p.includes(key) ? p.filter(k => k !== key) : [...p, key]);
    setLast(isPicked(item) ? null : key);
  };

  if (!basket.ready) return <p role="status" className="px-4 py-10">Loading your list…</p>;
  if (!shopping.length) return <div className="mx-auto max-w-2xl px-4 py-10"><h1 className="font-sm-display text-3xl font-extrabold text-sm-forest">Shopping mode</h1>
    <div className="mt-6"><EmptyState title="No priced products to shop for" action={<ButtonLink href={`${PREVIEW_BASE}/basket`}>Back to basket</ButtonLink>}>Accept or add products in your basket first.</EmptyState></div></div>;

  return <div className="mx-auto max-w-2xl px-4 pb-40 pt-5">
    <Link href={`${PREVIEW_BASE}/basket`} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-sm-action hover:underline"><ArrowLeft aria-hidden="true" className="size-4" />Edit basket</Link>
    <h1 className="font-sm-display text-[36px] font-extrabold leading-tight tracking-[-0.03em] text-sm-forest">Shopping mode</h1>
    <p className="text-lg font-semibold text-sm-forest">{retailer?.retailerName}</p>
    <div className="mt-3" aria-live="polite">
      <p className="text-sm text-sm-muted"><span className="font-semibold text-sm-forest">{pickedItems.length} of {shopping.length} picked</span></p>
      <div role="progressbar" aria-label="Products picked" aria-valuemin={0} aria-valuemax={shopping.length} aria-valuenow={pickedItems.length} className="mt-2 h-3 overflow-hidden rounded-full bg-sm-mint">
        <div className="h-full rounded-full bg-sm-forest transition-[width] motion-reduce:transition-none" style={{ width: `${Math.round(pickedItems.length / shopping.length * 100)}%` }} /></div>
    </div>
    {basket.totals.mixed && <p className="mt-3 rounded-xl bg-sm-info-bg px-3 py-2 text-sm text-sm-info-ink">Showing your {retailer?.retailerName} products. Products from other supermarkets are on your basket page.</p>}
    {groups.map(([dept, items]) => <section key={dept} aria-labelledby={`d-${dept}`} className="mt-6">
      <h2 id={`d-${dept}`} className="rounded-lg bg-sm-mint px-3 py-1.5 font-sm-display text-lg font-bold text-sm-forest">{dept}</h2>
      <ul className="mt-1">{items.map(item => { const on = isPicked(item); return <li key={lineKey(item)}>
        <label className="flex min-h-16 cursor-pointer items-center gap-4 border-b border-sm-border py-2">
          <input type="checkbox" checked={on} onChange={() => toggle(item)} className="peer sr-only" />
          <span aria-hidden="true" className={`flex size-8 shrink-0 items-center justify-center rounded-lg border-2 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sm-action ${on ? 'border-sm-forest bg-sm-forest text-white' : 'border-sm-forest bg-white'}`}>{on && <Check className="size-5" strokeWidth={3} />}</span>
          <span className="min-w-0 flex-1"><span className={`block text-[17px] font-semibold ${on ? 'text-sm-muted line-through' : 'text-sm-ink'}`}>{item.name}</span>
            <span className="block text-sm text-sm-muted">{item.quantity * (item.packs ?? 1)} × {item.pack ?? 'item'} · {formatCents(lineCents(item))}</span></span>
          <ProductImage name={item.name} category={item.category} size="thumb" />
        </label></li>; })}</ul>
    </section>)}
    {notCounted.length > 0 && <section aria-labelledby="unconfirmed" className="mt-8 rounded-sm-card border border-sm-border bg-white p-4">
      <h2 id="unconfirmed" className="font-sm-display text-lg font-bold text-sm-forest">Not on the priced list ({notCounted.length})</h2>
      <p className="text-sm text-sm-muted">Not confirmed or waiting for your decision. <Link href={`${PREVIEW_BASE}/basket`} className="font-semibold text-sm-action underline">Review in basket</Link></p>
      <ul className="mt-2 text-sm">{notCounted.map(i => <li key={lineKey(i)} className="py-1">{i.name}</li>)}</ul>
    </section>}
    <div className="fixed inset-x-0 bottom-14 z-30 border-t border-sm-border bg-white px-4 pb-3 pt-3 md:bottom-0 md:pb-[max(12px,env(safe-area-inset-bottom))]">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
        <div><p className="text-xs text-sm-muted">Picked <span className="font-bold text-sm-ink tabular-nums">{formatCents(pickedCents)}</span></p>
          <p className="font-sm-display text-2xl font-extrabold text-sm-forest tabular-nums">{formatCents(totalCents)} <span className="text-sm font-semibold">list total</span></p></div>
        <div className="flex gap-2">
          {last && <button type="button" onClick={() => { setPicked(p => p.filter(k => k !== last)); setLast(null); }} className="inline-flex min-h-11 items-center gap-1 rounded-sm-button px-3 text-sm font-semibold text-sm-action ring-1 ring-sm-border"><Undo2 aria-hidden="true" className="size-4" />Undo</button>}
          {pickedItems.length > 0 && <button type="button" onClick={() => { setPicked([]); setLast(null); }} className="inline-flex min-h-11 items-center gap-1 rounded-sm-button px-3 text-sm font-semibold text-sm-muted ring-1 ring-sm-border" aria-label="Untick all products"><RotateCcw aria-hidden="true" className="size-4" />Reset</button>}
        </div>
      </div>
    </div>
  </div>;
}
