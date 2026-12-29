import Link from 'next/link';
import { CheckCheck, Info } from 'lucide-react';
import { BrandLogo } from '../brand/BrandLogo';
import { formatCents } from '@/lib/ui-v1/money';
import { PREVIEW_BASE } from '@/lib/ui-v1/preview-gate';
import type { ExampleBasketView } from '@/lib/ui-v1/example-basket';

function Bubble({ me, time, children }: { me?: boolean; time: string; children: React.ReactNode }) {
  return <li className={`flex ${me ? 'justify-end' : 'justify-start'}`}>
    <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[15px] shadow-sm ${me ? 'rounded-br-md bg-[#DCF5C8]' : 'rounded-bl-md bg-white'}`}>
      {children}<p className="mt-1 flex items-center justify-end gap-1 text-[11px] text-sm-muted">{time}{me && <CheckCheck aria-label="read" className="size-3.5 text-[#1D8CD8]" />}</p>
    </div></li>;
}

/**
 * WhatsApp demonstration: the conversation is a fixed illustration and the message figures come from the same
 * example views the website shows (fixtures C and D), so chat and web can never disagree. No WhatsApp or Meta
 * service is connected and nothing is sent.
 */
export function WhatsAppDemo({ reviewView, acceptedView }: { reviewView: ExampleBasketView; acceptedView: ExampleBasketView }) {
  const pending = reviewView.lines.filter(l => l.status === 'needs_approval');
  return <div className="mx-auto grid max-w-[1100px] gap-8 px-4 pt-6 sm:px-8 lg:grid-cols-[1fr_400px]">
    <div>
      <h1 className="font-sm-display text-[34px] font-extrabold tracking-[-0.03em] text-sm-forest sm:text-[44px]">Your shop on WhatsApp</h1>
      <p className="mt-2 text-lg text-sm-muted">Send a receipt or ask for a repeat shop. You get a priced summary and a link back to the same list on the website.</p>
      <p className="mt-4 flex gap-2 rounded-xl bg-sm-info-bg px-3 py-2 text-sm text-sm-info-ink"><Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />Demonstration only. WhatsApp is not connected and no messages are sent.</p>
      <ol className="mt-6 space-y-3 text-[15px]">
        {['Send a receipt photo or say “repeat my shop”.', 'We price your list at your supermarket and ask about anything that needs your OK.', 'Open the list on the website to edit, review choices or start shopping mode.'].map((s, i) =>
          <li key={s} className="flex gap-3"><span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-sm-forest text-sm font-bold text-white">{i + 1}</span>{s}</li>)}
      </ol>
      <button type="button" disabled className="mt-6 inline-flex min-h-12 cursor-not-allowed items-center rounded-sm-button border-2 border-sm-border-strong px-5 font-semibold text-sm-muted">Connect WhatsApp (not available in preview)</button>
    </div>
    <figure aria-label="Example WhatsApp conversation" className="overflow-hidden rounded-[32px] border-8 border-sm-ink bg-[#EFEAE2] shadow-sm-raised">
      <div className="flex items-center gap-3 bg-sm-forest px-4 py-3 text-white"><span className="flex size-9 items-center justify-center rounded-full bg-white"><BrandLogo symbol height={22} /></span><span className="font-semibold">Supermarket.ie</span></div>
      <ul className="space-y-2 p-3">
        <Bubble me time="10:24"><span className="mb-1 block rounded-lg bg-white/70 px-2 py-6 text-center text-xs text-sm-muted">Receipt photo</span>Can you repeat this shop?</Bubble>
        <Bubble time="10:24">I’ve priced {reviewView.confirmedCount} of {reviewView.requestedCount} items at {reviewView.retailerName} for <strong>{formatCents(reviewView.subtotalCents!)}</strong>. Check the {pending.map(l => l.requested.split(' ')[0].toLowerCase()).join(' and ')}?
          <Link href={`${PREVIEW_BASE}/basket?example=${reviewView.id}`} className="mt-2 flex min-h-11 items-center justify-center rounded-lg border border-sm-forest font-semibold text-sm-forest">Review {pending.length} choices</Link></Bubble>
        <Bubble me time="10:25">Use both, please</Bubble>
        <Bubble time="10:25"><strong>{acceptedView.requestedCount} items · {formatCents(acceptedView.subtotalCents!)}</strong>
          <Link href={`${PREVIEW_BASE}/basket?example=${acceptedView.id}`} className="mt-2 flex min-h-11 items-center justify-center rounded-lg border border-sm-forest font-semibold text-sm-forest">Open shopping list</Link></Bubble>
      </ul>
      <figcaption className="sr-only">Sample messages. Figures are the same as the website’s example shop.</figcaption>
    </figure>
  </div>;
}
