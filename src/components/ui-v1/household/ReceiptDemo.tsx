'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Camera, CircleAlert, ImageUp, ReceiptText } from 'lucide-react';
import { Button } from '../Button';
import { ProductImage } from '../imagery/ProductImage';
import { DEMO_RECEIPT } from '@/lib/ui-v1/fixtures/household';
import type { PriceIndex } from '@/lib/ui-v1/repeat';
import type { BasketItem } from '@/lib/ui-v1/basket-model';
import { checkedDate, formatCents } from '@/lib/ui-v1/money';
import { HOMEPAGE_EXAMPLE_ITEMS } from '@/lib/homepage-shop-example';
import { PREVIEW_BASE } from '@/lib/ui-v1/preview-gate';
import { proposeBasket } from '@/lib/ui-v1/pending-seed';

type Row = { id: string; text: string; productId: string; matched: string; quantity: number; paidCents: number; confidence: 'high' | 'low'; confirmed: boolean };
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
  const unclear = rows.filter(r => !r.confirmed).length;

  const toList = () => {
    const items: BasketItem[] = rows.map(r => {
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
      <table className="mt-4 w-full text-sm">
        <caption className="sr-only">Recognised receipt lines with what you paid and today’s price</caption>
        <thead><tr className="text-left text-xs text-sm-muted"><th scope="col" className="py-2">Product</th><th scope="col" className="w-20">Qty</th><th scope="col" className="text-right">Paid</th><th scope="col" className="text-right">Today</th></tr></thead>
        <tbody>{rows.map(r => { const c = current(r); return <tr key={r.id} className={`border-t border-sm-border align-top ${r.confirmed ? '' : 'bg-sm-warning-bg/60'}`}>
          <td className="py-2 pr-2"><div className="flex items-start gap-2.5"><ProductImage name={c?.name ?? r.matched} size="thumb" /><div className="min-w-0"><span className="block font-semibold">{c?.name ?? r.matched}</span><span className="block font-mono text-xs text-sm-muted">{r.text}</span>
            {!r.confirmed && <button type="button" onClick={() => setRows(rs => rs.map(x => x.id === r.id ? { ...x, confirmed: true } : x))} className="mt-1 min-h-11 text-xs font-semibold text-sm-action underline">Yes, this is right</button>}</div></div></td>
          <td className="py-2"><label className="sr-only" htmlFor={`q-${r.id}`}>Quantity for {r.matched}</label>
            <input id={`q-${r.id}`} type="number" min={1} max={20} value={r.quantity} onChange={e => setRows(rs => rs.map(x => x.id === r.id ? { ...x, quantity: Math.max(1, Math.min(20, Number(e.target.value) || 1)) } : x))} className="h-11 w-16 rounded-lg border border-sm-border-strong px-2 tabular-nums" /></td>
          <td className="py-2 text-right tabular-nums text-sm-muted">{formatCents(r.paidCents * r.quantity)}</td>
          <td className="py-2 text-right font-semibold tabular-nums">{c ? formatCents(c.priceCents * r.quantity) : <span className="text-sm-muted">No price</span>}</td>
        </tr>; })}</tbody>
      </table>
      <p className="mt-2 text-xs text-sm-muted">“Paid” is from the receipt. “Today” is the current checked price; it may differ. Prices may vary by store.</p>
      <Button size="lg" className="mt-4 w-full" onClick={toList}>Review my shop →</Button>
    </div>}
  </div>;
}
