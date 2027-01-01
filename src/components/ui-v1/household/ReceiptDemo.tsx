'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, CircleAlert, ImageUp, ReceiptText, Search, Undo2, X } from 'lucide-react';
import { Button } from '../Button';
import { ProductImage } from '../imagery/ProductImage';
import { DEMO_RECEIPT } from '@/lib/ui-v1/fixtures/household';
import type { PriceIndex } from '@/lib/ui-v1/repeat';
import type { BasketItem } from '@/lib/ui-v1/basket-model';
import { checkedDate, formatCents } from '@/lib/ui-v1/money';
import { HOMEPAGE_EXAMPLE_ITEMS } from '@/lib/homepage-shop-example';
import { PREVIEW_BASE } from '@/lib/ui-v1/preview-gate';
import { proposeBasket } from '@/lib/ui-v1/pending-seed';

type Row = { id: string; text: string; productId: string; matched: string; quantity: number; paidCents: number; confidence: 'high' | 'low'; confirmed: boolean; removed?: boolean };
const words = (t: string) => new Set(t.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter(w => w.length > 2));
const STEPS = ['Reading the receipt', 'Finding the supermarket and date', 'Matching products', 'Checking today’s prices'];

/**
 * Receipt demonstration. A chosen photo is shown ONLY as a local preview (object URL); it is never uploaded or
 * read. Recognition is simulated with a fixed sample receipt. Paid prices are kept separate from today's prices.
 */
export function ReceiptDemo({ index }: { index: PriceIndex }) {
  const router = useRouter();
  const [stage, setStage] = useState<'start' | 'processing' | 'review'>('start');
  const [photo, setPhoto] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [rows, setRows] = useState<Row[]>(() => DEMO_RECEIPT.lines.map(([text, i, quantity, paidCents, confidence], k) => ({
    id: `r${k}`, text, productId: HOMEPAGE_EXAMPLE_ITEMS[i].id, matched: HOMEPAGE_EXAMPLE_ITEMS[i].name, quantity, paidCents, confidence, confirmed: confidence === 'high' })));
  const file = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo); }, [photo]);
  useEffect(() => {
    if (stage !== 'processing') return;
    const t = setInterval(() => setStep(s => { if (s >= STEPS.length - 1) { clearInterval(t); setTimeout(() => setStage('review'), 400); return s; } return s + 1; }), 650);
    return () => clearInterval(t);
  }, [stage]);
  const start = (f: File | undefined) => { if (f) setPhoto(URL.createObjectURL(f)); setStep(0); setStage('processing'); };
  const current = (r: Row) => index[r.productId]?.[DEMO_RECEIPT.retailer];
  const unclear = rows.filter(r => !r.confirmed && !r.removed).length;
  const [editing, setEditing] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  // Correction candidates: products with a current price at the receipt's retailer, ranked by word overlap.
  const choices = useMemo(() => Object.entries(index).flatMap(([productId, byStore]) => { const o = byStore[DEMO_RECEIPT.retailer]; return o ? [{ productId, ...o }] : []; }), [index]);
  const candidatesFor = (r: Row) => {
    const q = words(`${query || r.text} ${query ? '' : r.matched}`);
    return choices.map(c => ({ c, score: [...words(c.name)].filter(w => q.has(w)).length }))
      .filter(x => x.score > 0).sort((a, b) => b.score - a.score || a.c.name.localeCompare(b.c.name)).slice(0, 6).map(x => x.c);
  };
  const update = (id: string, patch: Partial<Row>) => setRows(rs => rs.map(x => x.id === id ? { ...x, ...patch } : x));

  const toList = () => {
    const items: BasketItem[] = rows.filter(r => !r.removed).map(r => {
      const c = current(r);
      return { productId: r.productId, slug: '', name: c?.name ?? r.matched, pack: c?.pack ?? null, category: null, retailer: DEMO_RECEIPT.retailer, retailerName: DEMO_RECEIPT.retailerName,
        storeProductId: c?.storeProductId ?? null, priceCents: c?.priceCents ?? null, observedAt: c?.observedAt ?? null, quantity: r.quantity,
        status: r.confirmed ? 'confirmed' : 'needs_approval', reason: r.confirmed ? null : `Is “${r.text}” this product?`, requested: r.confirmed ? null : r.text };
    });
    proposeBasket(items, 'your receipt list');
    router.push(`${PREVIEW_BASE}/basket`);
  };

  return <div className="mx-auto max-w-2xl px-4 pt-6">
    <h1 className="flex items-center gap-3 font-sm-display text-[34px] font-extrabold tracking-[-0.03em] text-sm-forest"><ReceiptText aria-hidden="true" className="size-8" />Scan receipt</h1>
    <p className="mt-1 rounded-xl bg-sm-info-bg px-3 py-2 text-sm text-sm-info-ink">Demonstration. Your photo stays on this device and is not uploaded or read; results come from a sample receipt.</p>
    {stage === 'start' && <div className="mt-6 space-y-3">
      <input ref={camera} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={e => start(e.target.files?.[0])} />
      <input ref={file} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={e => start(e.target.files?.[0])} />
      <Button size="lg" className="w-full" onClick={() => camera.current?.click()}><Camera aria-hidden="true" className="size-5" />Take a photo</Button>
      <Button size="lg" tone="secondary" className="w-full" onClick={() => file.current?.click()}><ImageUp aria-hidden="true" className="size-5" />Upload an image</Button>
      <Button size="lg" tone="ghost" className="w-full" onClick={() => start(undefined)}>Use the sample receipt</Button>
    </div>}
    {stage === 'processing' && <div className="mt-6 rounded-sm-card border border-sm-border bg-white p-5">
      {/* eslint-disable-next-line @next/next/no-img-element -- local object URL preview only, never uploaded */}
      {photo && <img src={photo} alt="Your receipt photo (preview only)" className="mx-auto mb-4 max-h-64 rounded-xl object-contain" />}
      <ol aria-live="polite" className="space-y-2">{STEPS.map((s, i) => <li key={s} className={`flex items-center gap-3 text-[15px] ${i <= step ? 'font-semibold text-sm-forest' : 'text-sm-muted'}`}>
        <span aria-hidden="true" className={`size-3 rounded-full ${i < step ? 'bg-sm-forest' : i === step ? 'animate-pulse bg-sm-lime motion-reduce:animate-none' : 'bg-sm-border'}`} />{s}{i < step ? ' · done' : i === step ? '…' : ''}</li>)}</ol>
    </div>}
    {stage === 'review' && <div className="mt-6">
      <div className="rounded-sm-card bg-sm-mint p-5">
        <p className="font-sm-display text-2xl font-extrabold text-sm-forest">{rows.length} items found</p>
        <p className="text-sm text-sm-forest">{DEMO_RECEIPT.retailerName} · {checkedDate(`${DEMO_RECEIPT.date}T12:00:00Z`, true)} · receipt total <strong className="tabular-nums">{formatCents(DEMO_RECEIPT.totalCents)}</strong> (what you paid)</p>
        {photo && <p className="mt-1 text-xs text-sm-forest/80">Your photo was not read in this demonstration; these are the sample receipt’s lines.</p>}
        {unclear > 0 && <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-sm-warning-ink"><CircleAlert aria-hidden="true" className="size-4" />{unclear} {unclear === 1 ? 'line is' : 'lines are'} unclear. Check them below.</p>}
      </div>
      <div className="mt-4 hidden grid-cols-[1fr_4.5rem_5.5rem_5.5rem] gap-3 px-1 text-xs font-semibold text-sm-muted sm:grid" aria-hidden="true">
        <span>Product</span><span>Qty</span><span className="text-right">Paid</span><span className="text-right">Today</span></div>
      <ul className="mt-2 space-y-2 sm:mt-1" aria-label="Recognised receipt lines with what you paid and today’s price">{rows.map(r => { const c = current(r);
        if (r.removed) return <li key={r.id} className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-sm-border px-3 py-2 text-sm text-sm-muted">
          <span>Removed: <span className="font-mono text-xs">{r.text}</span></span>
          <button type="button" onClick={() => update(r.id, { removed: false })} className="inline-flex min-h-11 items-center gap-1 font-semibold text-sm-action"><Undo2 aria-hidden="true" className="size-4" />Undo</button></li>;
        return <li key={r.id} data-receipt-line={r.confirmed ? 'confirmed' : 'unclear'} className={`rounded-xl border p-3 sm:grid sm:grid-cols-[1fr_4.5rem_5.5rem_5.5rem] sm:items-start sm:gap-3 ${r.confirmed ? 'border-sm-border bg-white' : 'border-sm-warning-ink/30 bg-sm-warning-bg/60'}`}>
          <div className="flex min-w-0 items-start gap-2.5">
            <ProductImage name={c?.name ?? r.matched} size="thumb" decorative />
            <div className="min-w-0"><p className="font-semibold leading-5">{c?.name ?? r.matched}</p>
              <p className="mt-0.5 font-mono text-xs text-sm-muted">Receipt: {r.text}</p>
              {!r.confirmed && <p className="mt-1 text-xs font-semibold text-sm-warning-ink">Unclear match. Is this the right product?</p>}</div>
          </div>
          <div className="mt-3 grid grid-cols-[auto_1fr_1fr] items-end gap-3 sm:contents">
            <div><label className="mb-1 block text-xs text-sm-muted sm:sr-only" htmlFor={`q-${r.id}`}>Qty<span className="sr-only"> for {r.matched}</span></label>
              <input id={`q-${r.id}`} type="number" min={1} max={20} value={r.quantity} onChange={e => update(r.id, { quantity: Math.max(1, Math.min(20, Number(e.target.value) || 1)) })} className="h-11 w-16 rounded-lg border border-sm-border-strong bg-white px-2 tabular-nums" /></div>
            <div className="rounded-lg bg-sm-ivory px-3 py-1.5 text-right sm:bg-transparent sm:p-0 sm:pt-3"><span className="block text-xs text-sm-muted sm:sr-only">Paid</span>
              <span className="tabular-nums text-sm-ink" data-testid="receipt-paid">{formatCents(r.paidCents * r.quantity)}</span></div>
            <div className="rounded-lg bg-sm-mint px-3 py-1.5 text-right sm:bg-transparent sm:p-0 sm:pt-3"><span className="block text-xs text-sm-forest sm:sr-only">Today</span>
              <span className="font-semibold tabular-nums text-sm-forest" data-testid="receipt-today">{c ? formatCents(c.priceCents * r.quantity) : <span className="font-normal text-sm-muted">No price</span>}</span></div>
          </div>
          {!r.confirmed && <div className="mt-2 flex flex-wrap gap-x-4 sm:col-span-4">
            <button type="button" onClick={() => update(r.id, { confirmed: true })} className="min-h-11 text-sm font-semibold text-sm-action underline">Yes, this is right</button>
            <button type="button" aria-expanded={editing === r.id} onClick={() => { setEditing(editing === r.id ? null : r.id); setQuery(''); }} className="min-h-11 text-sm font-semibold text-sm-action underline">Choose a different product</button>
            <button type="button" onClick={() => update(r.id, { removed: true })} className="min-h-11 text-sm font-semibold text-sm-muted underline">Remove this line</button>
          </div>}
          {editing === r.id && <div className="mt-2 rounded-xl border border-sm-border bg-white p-3 sm:col-span-4">
            <div className="flex items-center gap-2"><label htmlFor={`find-${r.id}`} className="sr-only">Search products at {DEMO_RECEIPT.retailerName}</label>
              <Search aria-hidden="true" className="size-4 text-sm-muted" />
              <input id={`find-${r.id}`} value={query} onChange={e => setQuery(e.target.value)} placeholder={`Search ${DEMO_RECEIPT.retailerName} products`} className="h-11 min-w-0 flex-1 rounded-lg border border-sm-border-strong px-3" />
              <button type="button" onClick={() => setEditing(null)} aria-label="Close" className="flex size-11 items-center justify-center rounded-lg text-sm-muted hover:bg-sm-mint"><X aria-hidden="true" className="size-4" /></button></div>
            <ul className="mt-2 divide-y divide-sm-border">{candidatesFor(r).map(o => <li key={o.productId}>
              <button type="button" onClick={() => { update(r.id, { productId: o.productId, matched: o.name, confirmed: true }); setEditing(null); }}
                className="flex min-h-11 w-full items-center justify-between gap-3 py-2 text-left text-sm hover:bg-sm-mint/50"><span className="min-w-0">{o.name}</span><span className="shrink-0 tabular-nums font-semibold">{formatCents(o.priceCents)}</span></button></li>)}
              {candidatesFor(r).length === 0 && <li className="py-2 text-sm text-sm-muted">{query ? 'No matching products with a current price.' : 'Type to search products with a current price.'}</li>}</ul>
          </div>}
        </li>; })}</ul>
      <p className="mt-2 text-xs text-sm-muted">“Paid” is from the receipt. “Today” is the current checked price; it may differ. Prices may vary by store.</p>
      <Button size="lg" className="mt-4 w-full" onClick={toList}>Review my shop →</Button>
    </div>}
  </div>;
}
