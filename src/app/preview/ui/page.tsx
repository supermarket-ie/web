import Link from 'next/link';
import { ArrowRight, BadgeCheck, CalendarDays, ClipboardList, ReceiptText, Repeat, Scale, ShieldCheck, Users } from 'lucide-react';
import { ExampleBasket } from '@/components/ui-v1/example/ExampleBasket';
import { CategoryIllustration } from '@/components/ui-v1/imagery/CategoryIllustration';
import { buttonClass } from '@/components/ui-v1/Button';
import { DEPARTMENTS } from '@/lib/ui-v1/departments';
import { PREVIEW_BASE } from '@/lib/ui-v1/preview-gate';
import { EXAMPLE_FIXTURES, fromHomepageExample, validateBasketView, type ExampleBasketView, type ExampleFixtureId } from '@/lib/ui-v1/example-basket';
import { previewDataMode } from '@/lib/ui-v1/catalogue-view';
import { getHomepageExampleView } from '@/lib/homepage-example-snapshot';

export const metadata = { title: 'Get next week’s shop ready' };

async function exampleView(choice: string | undefined): Promise<ExampleBasketView> {
  const now = Date.now();
  // live: the PR #475 cached snapshot (server-rendered, bounded wait, validated). Otherwise a labelled fixture.
  if (choice === 'live' || (!choice && previewDataMode() === 'live')) {
    const v = await getHomepageExampleView();
    return fromHomepageExample(v.example, v.freshness, v.ageMs, { id: 'live', label: 'Live snapshot (PR #475)', provenance: 'live-snapshot' });
  }
  const id = (['A', 'B', 'C', 'D'] as const).find(f => f === choice) ?? 'B';
  return EXAMPLE_FIXTURES[id as ExampleFixtureId](now);
}

const FAQ = [
  ['Is Supermarket.ie a supermarket?', 'No. We help you prepare a shopping list with checked prices. You shop, pay and collect or get delivery with the retailer.'],
  ['How current are the prices?', 'Every price shows when it was checked. Prices older than seven days are never shown as current. Prices may vary by store.'],
  ['Why does a product need my approval?', 'When the closest product differs from what you asked for, such as organic instead of standard or a different pack size, we ask before counting it.'],
  ['Do I need an account?', 'No. You can build and price a list without one. An account lets you save your household and repeat a shop.'],
];

export default async function PreviewHome({ searchParams }: { searchParams: Promise<{ example?: string }> }) {
  const { example } = await searchParams;
  const view = await exampleView(example);
  const problems = validateBasketView(view);
  if (problems.length) throw new Error(`example view failed reconciliation: ${problems.join(', ')}`);
  return <>
    <div className="bg-sm-ivory">
    <section className="mx-auto grid max-w-[1440px] grid-cols-1 gap-8 px-4 pb-10 pt-6 sm:px-8 md:pt-8 lg:grid-cols-[1fr_minmax(0,520px)] lg:gap-12 lg:px-12 lg:pb-16 xl:grid-cols-[1fr_minmax(0,560px)]">
      <div className="min-w-0 lg:pt-6">
        <h1 className="font-sm-display text-[40px] font-extrabold leading-[1.02] tracking-[-0.035em] text-sm-forest sm:text-[56px] xl:text-[68px]">Get next week’s shop ready.</h1>
        <p className="mt-4 max-w-xl text-lg text-sm-muted sm:text-xl">Start with a list, a meal idea or last week’s receipt.</p>
        <form action={`${PREVIEW_BASE}/basket`} method="get" className="mt-6 max-w-2xl rounded-[20px] border border-sm-border-strong bg-white p-3 shadow-sm-card focus-within:border-sm-forest focus-within:ring-3 focus-within:ring-sm-action/25">
          <label htmlFor="shop-request" className="sr-only">What do you need this week?</label>
          <textarea id="shop-request" name="request" rows={3} placeholder="Milk, carrots, rice, tomatoes..."
            className="block w-full resize-y rounded-xl border-0 bg-transparent px-2 py-2 text-lg text-sm-ink placeholder:text-[#6B6B6B] focus:outline-none" />
          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button type="submit" className={buttonClass('primary', 'lg')}>Build my list<ArrowRight aria-hidden="true" className="size-5" /></button>
          </div>
        </form>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href={`${PREVIEW_BASE}/receipt`} className={buttonClass('ghost', 'md')}><ReceiptText aria-hidden="true" className="size-5 text-sm-forest" />Scan a receipt</Link>
          <Link href={`${PREVIEW_BASE}/whatsapp`} className={buttonClass('ghost', 'md')}>
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 text-sm-forest" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.8z" /><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 1c-1-.5-1.5-1-2-2l1-1-1-2z" /></svg>WhatsApp</Link>
        </div>
        <p className="mt-3 flex items-center gap-2 text-sm text-sm-muted"><ShieldCheck aria-hidden="true" className="size-4 text-sm-forest" />No account needed to try it.</p>
        <p className="mt-1 text-xs text-sm-muted">Receipt scanning and WhatsApp are demonstrations in this preview.</p>
      </div>
      <div className="min-w-0">
        <ExampleBasket view={view} makeYoursHref={`${PREVIEW_BASE}/basket?example=${view.id}`} />
        <nav aria-label="Example data (preview only)" className="mt-3 flex flex-wrap items-center gap-2 text-xs text-sm-muted">
          <span>{view.label}.{view.dependsOn ? ` Depends on ${view.dependsOn}.` : ''}</span>
          {(['live', 'A', 'B', 'C', 'D'] as const).map(id => <Link key={id} href={`${PREVIEW_BASE}?example=${id}`} aria-current={view.id === id ? 'true' : undefined}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-3 font-semibold ring-1 ring-sm-border hover:bg-white aria-[current=true]:bg-sm-forest aria-[current=true]:text-white">{id === 'live' ? 'Live' : id}</Link>)}
        </nav>
      </div>
    </section>
    </div>

    <section aria-labelledby="departments" className="mx-auto mt-10 max-w-[1440px] px-4 sm:px-8 lg:px-12">
      <div className="flex items-end justify-between gap-4"><h2 id="departments" className="font-sm-display text-2xl font-extrabold tracking-[-0.02em] text-sm-forest sm:text-[28px]">Shop by department</h2>
        <Link href={`${PREVIEW_BASE}/browse`} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-sm-action hover:underline underline-offset-4">See all<ArrowRight aria-hidden="true" className="size-4" /></Link></div>
      <ul className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-11">
        {DEPARTMENTS.map(d => <li key={d.slug}><Link href={`${PREVIEW_BASE}/browse?department=${d.slug}`} className="flex h-full flex-col items-center gap-2 rounded-sm-card bg-white px-2 py-3 text-center text-[13px] font-semibold leading-tight text-sm-forest ring-1 ring-sm-border hover:ring-sm-forest focus-visible:outline-3 focus-visible:outline-sm-action">
          <span className="flex size-12 items-center justify-center rounded-full bg-sm-mint"><CategoryIllustration kind={d.illustration} tile={false} className="size-9" /></span>{d.name}</Link></li>)}
      </ul>
    </section>

    <section aria-labelledby="ways" className="mx-auto mt-12 max-w-[1440px] px-4 sm:px-8 lg:px-12">
      <h2 id="ways" className="font-sm-display text-2xl font-extrabold tracking-[-0.02em] text-sm-forest sm:text-[28px]">Ways to get your shop ready</h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          [ClipboardList, 'Build a household shop', 'Type what you need. We find the products and check the prices.', `${PREVIEW_BASE}/basket`],
          [CalendarDays, 'Plan meals', 'Start from a few dinners and get the ingredients on one list.', `${PREVIEW_BASE}/basket`],
          [Repeat, 'Repeat a previous shop', 'Reuse last week’s list with today’s prices and any changes flagged.', `${PREVIEW_BASE}/lists`],
          [Scale, 'Compare supermarket prices', 'See products verified as the same at more than one supermarket.', '/compare/supermarket-prices-ireland'],
        ].map(([Icon, title, text, href]) => { const I = Icon as typeof ClipboardList; return <li key={title as string}>
          <Link href={href as string} className="flex h-full flex-col rounded-sm-card bg-white p-5 ring-1 ring-sm-border hover:ring-sm-forest focus-visible:outline-3 focus-visible:outline-sm-action">
            <I aria-hidden="true" className="size-6 text-sm-forest" /><span className="mt-3 font-sm-display text-lg font-bold text-sm-forest">{title as string}</span>
            <span className="mt-1 text-sm text-sm-muted">{text as string}</span></Link></li>; })}
      </ul>
    </section>

    <section className="mx-auto mt-12 grid max-w-[1440px] gap-4 px-4 sm:px-8 md:grid-cols-3 lg:px-12">
      {[
        [BadgeCheck, 'How prices are checked', 'Each price comes from the retailer’s own listing and shows the date it was checked. Old prices are never shown as current.'],
        [Scale, 'How alternatives work', 'If the closest product differs from your request, such as organic or a different pack, we ask you first. Nothing is swapped silently.'],
        [Users, 'Why save your household', 'Keep your usual products, budget and preferences so next week’s list starts ready. Optional, and you can change it anytime.'],
      ].map(([Icon, title, text]) => { const I = Icon as typeof BadgeCheck; return <article key={title as string} className="rounded-sm-card bg-sm-mint p-5">
        <I aria-hidden="true" className="size-6 text-sm-forest" /><h2 className="mt-3 font-sm-display text-lg font-bold text-sm-forest">{title as string}</h2><p className="mt-1 text-sm text-sm-forest/85">{text as string}</p></article>; })}
    </section>

    <section aria-labelledby="faq" className="mx-auto mt-12 max-w-3xl px-4 sm:px-8">
      <h2 id="faq" className="font-sm-display text-2xl font-extrabold tracking-[-0.02em] text-sm-forest sm:text-[28px]">Questions</h2>
      <div className="mt-4 divide-y divide-sm-border rounded-sm-card border border-sm-border bg-white">
        {FAQ.map(([q, a]) => <details key={q} className="group px-5"><summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 font-semibold text-sm-forest focus-visible:outline-3 focus-visible:outline-sm-action [&::-webkit-details-marker]:hidden">{q}<span aria-hidden="true" className="text-xl group-open:rotate-45 motion-reduce:transition-none">+</span></summary><p className="pb-4 text-sm-muted">{a}</p></details>)}
      </div>
    </section>
  </>;
}
