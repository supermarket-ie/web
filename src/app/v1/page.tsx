import Link from 'next/link';
import { ArrowRight, BadgeCheck, CalendarDays, ClipboardList, Repeat, Scale, ShieldCheck, Users } from 'lucide-react';
import { ExampleBasket } from '@/components/ui-v1/example/ExampleBasket';
import { DepartmentBanner } from '@/components/ui-v1/home/DepartmentBanner';
import { MakeShopYours } from '@/components/ui-v1/site/MakeShopYours';
import { HomePlanner } from '@/components/HomePlanner';
import { PlannerSSRShell } from '@/components/PlannerSSRShell';
import { HideAfterHydration } from '@/components/HideAfterHydration';
import { PlanPage } from '@/components/PlanPage';
import { DEPARTMENTS } from '@/lib/ui-v1/departments';
import { fromHomepageExample, validateBasketView, type ExampleBasketView } from '@/lib/ui-v1/example-basket';
import { getHomepageExampleView } from '@/lib/homepage-example-snapshot';
import { FEATURED_DEPARTMENTS, type FeaturedDepartment } from '@/lib/visual-assets';
const BASE_URL = (process.env.NEXT_PUBLIC_BASE_URL ?? 'https://www.supermarket.ie').trim();
export const metadata = { alternates: { canonical: BASE_URL } };
export const dynamic = 'force-dynamic';
const BLURB: Record<FeaturedDepartment, string> = {
  'fresh-food': 'Fruit, vegetables and chilled', dairy: 'Milk, butter, cheese and eggs', 'food-cupboard': 'Pasta, rice, tins and sauces', household: 'Cleaning, laundry and paper',
};
const FEATURED = FEATURED_DEPARTMENTS.map(slug => ({ slug, name: DEPARTMENTS.find(d => d.slug === slug)?.name ?? slug, blurb: BLURB[slug] }));
const FAQ = [
  ['Is Supermarket.ie a supermarket?', 'No. We help you prepare a shopping list with checked prices. You shop, pay and collect or get delivery with the retailer.'],
  ['How current are the prices?', 'Every price shows when it was checked. Prices older than seven days are never shown as current. Prices may vary by store.'],
  ['Why does a product need my approval?', 'When the closest product differs from what you asked for, such as organic instead of standard or a different pack size, we ask before counting it.'],
  ['Do I need an account?', 'No. You can build and price a list without one. An account lets you save your household and repeat a shop.'],
];
const faqJsonLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
/** The live, validated homepage example (PR #475 snapshot). Never a fixture. Omitted if it fails reconciliation. */
async function liveExample(): Promise<ExampleBasketView | null> {
  try {
    const v = await getHomepageExampleView();
    const view = fromHomepageExample(v.example, v.freshness, v.ageMs, { id: 'live', label: 'Live example', provenance: 'live-snapshot' });
    const problems = validateBasketView(view);
    if (problems.length) { console.error('[ui-v1] homepage example failed reconciliation; panel omitted', { problems }); return null; }
    return view;
  } catch (error) {
    console.error('[ui-v1] homepage example unavailable; panel omitted', { error: error instanceof Error ? error.message : String(error) });
    return null;
  }
}
export default async function HomeV1() {
  const view = await liveExample();
  return <>
    {/* Same as the existing homepage: signed-in visitors get the planner command centre instead of the marketing page. */}
    <script dangerouslySetInnerHTML={{ __html: "(function(){try{var s=localStorage.getItem('sm_session');if(s&&JSON.parse(s).token){document.documentElement.style.setProperty('--hide-marketing','none');}}catch(e){}})();" }} />
    <PlanPage />
    <div id="homepage-marketing" style={{ display: 'var(--hide-marketing, block)' }}>
      <style>{'.v1-hero:has([data-guest-shop-workspace]){grid-template-columns:minmax(0,1fr)}.v1-hero:has([data-guest-shop-workspace])>[data-example]{display:none}'}</style>
      <div className="bg-sm-ivory">
        <section className="v1-hero mx-auto grid max-w-[1440px] grid-cols-1 gap-8 px-4 pb-8 pt-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,500px)] lg:items-start lg:gap-12 lg:px-12 lg:pb-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,540px)] xl:gap-16">
          <div className="min-w-0">
            <h1 className="font-sm-display text-[44px] font-extrabold leading-[0.98] tracking-[-0.04em] text-sm-forest sm:text-[64px] lg:text-[72px] xl:text-[80px]">
              <span className="block">Get next week’s</span><span className="block">shop ready.</span></h1>
            <p className="mt-4 max-w-xl text-lg text-sm-muted sm:text-xl">Tell your shopping agent what you need, a meal idea or last week’s list.</p>
            <div id="grocery-agent" className="mt-6 scroll-mt-28 overflow-hidden rounded-[1.5rem] border border-sm-border bg-white shadow-sm-card">
              <HideAfterHydration><PlannerSSRShell /></HideAfterHydration>
              <HomePlanner guestReceipt />
            </div>
            <ul className="mt-5 grid max-w-[620px] gap-x-6 gap-y-2 text-[15px] text-sm-forest sm:grid-cols-2">
              <li className="flex items-center gap-2"><ShieldCheck aria-hidden="true" className="size-5 shrink-0" />No account needed to try it</li>
              <li className="flex items-center gap-2"><BadgeCheck aria-hidden="true" className="size-5 shrink-0" />Every price shows its check date</li>
              <li className="flex items-center gap-2"><Scale aria-hidden="true" className="size-5 shrink-0" />Nothing swapped without asking</li>
              <li className="flex items-center gap-2"><Users aria-hidden="true" className="size-5 shrink-0" />Save your household later</li>
            </ul>
          </div>
          {view && <div className="min-w-0" data-example>
            <ExampleBasket view={view} visible={3}
              cta={<MakeShopYours retailer={view.retailer} items={view.lines.map(l => ({ id: l.id, name: l.requested, quantity: l.quantity }))} />} />
          </div>}
        </section>
      </div>
      <section aria-labelledby="featured" className="mx-auto mt-10 max-w-[1440px] px-4 sm:px-8 lg:px-12">
        <div className="flex items-end justify-between gap-4"><h2 id="featured" className="font-sm-display text-2xl font-extrabold tracking-[-0.02em] text-sm-forest sm:text-[28px]">Shop by department</h2>
          <Link href="/browse" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-sm-action underline-offset-4 hover:underline">All departments<ArrowRight aria-hidden="true" className="size-4" /></Link></div>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {FEATURED.map(f => <li key={f.slug}><DepartmentBanner base="" slotLabel={false} slug={f.slug} name={f.name} blurb={f.blurb} /></li>)}
        </ul>
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="All departments">
          {DEPARTMENTS.map(d => <li key={d.slug}><Link href={`/browse?department=${d.slug}`}
            className="inline-flex min-h-11 items-center rounded-full bg-white px-4 text-sm font-semibold text-sm-forest ring-1 ring-sm-border hover:ring-sm-forest focus-visible:outline-3 focus-visible:outline-sm-action">{d.name}</Link></li>)}
        </ul>
      </section>
      <section aria-labelledby="ways" className="mx-auto mt-12 max-w-[1440px] px-4 sm:px-8 lg:px-12">
        <h2 id="ways" className="font-sm-display text-2xl font-extrabold tracking-[-0.02em] text-sm-forest sm:text-[28px]">Ways to get your shop ready</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {([
            [ClipboardList, 'Build a household shop', 'Tell your agent what you need. It finds the products and checks the prices.', '#grocery-agent'],
            [CalendarDays, 'Plan meals', 'Start from a few dinners and get the ingredients on one list.', '/plan'],
            [Repeat, 'Repeat a previous shop', 'Sign in to reuse a saved list with today’s prices.', '/list/request'],
            [Scale, 'Compare supermarket prices', 'See products verified as the same at more than one supermarket.', '/compare/supermarket-prices-ireland'],
          ] as const).map(([I, title, text, href]) => <li key={title}>
            <Link href={href} className="flex h-full flex-col rounded-sm-card bg-white p-5 ring-1 ring-sm-border hover:ring-sm-forest focus-visible:outline-3 focus-visible:outline-sm-action">
              <I aria-hidden="true" className="size-6 text-sm-forest" /><span className="mt-3 font-sm-display text-lg font-bold text-sm-forest">{title}</span>
              <span className="mt-1 text-sm text-sm-muted">{text}</span></Link></li>)}
        </ul>
      </section>
      <section className="mx-auto mt-12 grid max-w-[1440px] gap-4 px-4 sm:px-8 md:grid-cols-3 lg:px-12">
        {([
          [BadgeCheck, 'How prices are checked', 'Each price comes from the retailer’s own listing and shows the date it was checked. Old prices are never shown as current.'],
          [Scale, 'How alternatives work', 'If the closest product differs from your request, such as organic or a different pack, we ask you first. Nothing is swapped silently.'],
          [Users, 'Why save your household', 'Keep your usual products, budget and preferences so next week’s list starts ready. Optional, and you can change it anytime.'],
        ] as const).map(([I, title, text]) => <article key={title} className="rounded-sm-card bg-sm-mint p-5">
          <I aria-hidden="true" className="size-6 text-sm-forest" /><h2 className="mt-3 font-sm-display text-lg font-bold text-sm-forest">{title}</h2><p className="mt-1 text-sm text-sm-forest/85">{text}</p></article>)}
      </section>
      <section aria-labelledby="faq" className="mx-auto mt-12 max-w-3xl px-4 sm:px-8">
        <h2 id="faq" className="font-sm-display text-2xl font-extrabold tracking-[-0.02em] text-sm-forest sm:text-[28px]">Questions</h2>
        <div className="mt-4 divide-y divide-sm-border rounded-sm-card border border-sm-border bg-white">
          {FAQ.map(([q, a]) => <details key={q} className="group px-5"><summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 font-semibold text-sm-forest focus-visible:outline-3 focus-visible:outline-sm-action [&::-webkit-details-marker]:hidden">{q}<span aria-hidden="true" className="text-xl group-open:rotate-45 motion-reduce:transition-none">+</span></summary><p className="pb-4 text-sm-muted">{a}</p></details>)}
        </div>
      </section>
    </div>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
  </>;
}
