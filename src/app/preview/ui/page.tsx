import Link from 'next/link';
import { ArrowRight, BadgeCheck, CalendarDays, ClipboardList, ReceiptText, Repeat, Scale, ShieldCheck, Users } from 'lucide-react';
import { ExampleBasket } from '@/components/ui-v1/example/ExampleBasket';
import { DepartmentBanner } from '@/components/ui-v1/home/DepartmentBanner';
import { ListEntry } from '@/components/ui-v1/home/ListEntry';
import { FEATURED_DEPARTMENTS, type FeaturedDepartment } from '@/lib/visual-assets';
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

const BLURB: Record<FeaturedDepartment, string> = {
  'fresh-food': 'Fruit, vegetables and chilled', dairy: 'Milk, butter, cheese and eggs', 'food-cupboard': 'Pasta, rice, tins and sauces', household: 'Cleaning, laundry and paper',
};
const FEATURED = FEATURED_DEPARTMENTS.map(slug => ({ slug, name: DEPARTMENTS.find(d => d.slug === slug)?.name ?? slug, blurb: BLURB[slug] }));
const FAQ = [
  ['Is Supermarket.ie a supermarket?', 'No. We help you prepare a shopping list with checked prices. You shop, pay and collect or get delivery with the retailer.'],
  ['How current are the prices?', 'Every price shows its check date. Prices older than seven days are never shown as current. Prices may vary by store.'],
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
    <section className="mx-auto grid max-w-[1440px] grid-cols-1 gap-8 px-4 pb-8 pt-6 sm:px-8 md:pt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,500px)] lg:items-center lg:gap-12 lg:px-12 lg:pb-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,540px)] xl:gap-16">
      <div className="min-w-0">
        <h1 className="font-sm-display text-[44px] font-extrabold leading-[0.98] tracking-[-0.04em] text-sm-forest sm:text-[64px] lg:text-[72px] xl:text-[84px]">
          <span className="block">Get next week’s</span><span className="block">shop ready.</span></h1>
        <p className="mt-4 max-w-xl text-lg text-sm-muted sm:mt-5 sm:text-xl">Start with a list, a meal idea or last week’s receipt.</p>
        <div className="mt-6"><ListEntry /></div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href={`${PREVIEW_BASE}/receipt`} className={buttonClass('ghost', 'md')}><ReceiptText aria-hidden="true" className="size-5 text-sm-forest" />Scan a receipt</Link>
          <Link href={`${PREVIEW_BASE}/whatsapp`} className={buttonClass('ghost', 'md')}><svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 text-sm-forest" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.8z" /><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 1c-1-.5-1.5-1-2-2l1-1-1-2z" /></svg>WhatsApp</Link>
        </div>
        <ul className="mt-6 grid max-w-[620px] gap-x-6 gap-y-2 text-[15px] text-sm-forest sm:grid-cols-2">
          <li className="flex items-center gap-2"><ShieldCheck aria-hidden="true" className="size-5 shrink-0" />No account needed to try it</li>
          <li className="flex items-center gap-2"><BadgeCheck aria-hidden="true" className="size-5 shrink-0" />Every price shows its check date</li>
          <li className="flex items-center gap-2"><Scale aria-hidden="true" className="size-5 shrink-0" />Nothing swapped without asking</li>
          <li className="flex items-center gap-2"><Users aria-hidden="true" className="size-5 shrink-0" />Save your household later</li>
        </ul>
        <p className="mt-3 text-xs text-sm-muted">Receipt scanning and WhatsApp are demonstrations in this preview.</p>
      </div>
      <div className="min-w-0">
        <ExampleBasket view={view} visible={3} makeYoursHref={`${PREVIEW_BASE}/basket?example=${view.id}`} />
        <nav aria-label="Example data (preview only)" className="mt-3 flex flex-wrap items-center gap-2 text-xs text-sm-muted">
          <span>{view.label}.{view.dependsOn ? ` Depends on ${view.dependsOn}.` : ''}</span>
          {(['live', 'A', 'B', 'C', 'D'] as const).map(id => <Link key={id} href={`${PREVIEW_BASE}?example=${id}`} aria-current={view.id === id ? 'true' : undefined}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-3 font-semibold ring-1 ring-sm-border hover:bg-white aria-[current=true]:bg-sm-forest aria-[current=true]:text-white">{id === 'live' ? 'Live' : id}</Link>)}
        </nav>
      </div>
    </section>
    </div>
    <section aria-labelledby="featured" className="mx-auto mt-10 max-w-[1440px] px-4 sm:px-8 lg:px-12">
      <div className="flex items-end justify-between gap-4"><h2 id="featured" className="font-sm-display text-2xl font-extrabold tracking-[-0.02em] text-sm-forest sm:text-[28px]">Shop by department</h2>
        <Link href={`${PREVIEW_BASE}/browse`} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-sm-action hover:underline underline-offset-4">All departments<ArrowRight aria-hidden="true" className="size-4" /></Link></div>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {FEATURED.map(f => <li key={f.slug}><DepartmentBanner slug={f.slug} name={f.name} blurb={f.blurb} /></li>)}
      </ul>
      <h3 className="sr-only">All departments</h3>
      <ul className="mt-4 flex flex-wrap gap-2" aria-label="All departments">
        {DEPARTMENTS.map(d => <li key={d.slug}><Link href={`${PREVIEW_BASE}/browse?department=${d.slug}`}
          className="inline-flex min-h-11 items-center rounded-full bg-white px-4 text-sm font-semibold text-sm-forest ring-1 ring-sm-border hover:ring-sm-forest focus-visible:outline-3 focus-visible:outline-sm-action">{d.name}</Link></li>)}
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
