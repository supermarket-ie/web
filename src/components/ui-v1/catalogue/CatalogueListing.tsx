import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight, SlidersHorizontal } from 'lucide-react';
import { ProductCard } from '@/components/ui-v1/catalogue/ProductCard';
import { RetailerSwitch } from '@/components/ui-v1/catalogue/RetailerSwitch';
import { SortSwitch } from '@/components/ui-v1/catalogue/SortSwitch';
import { SORTS } from '@/lib/ui-v1/sorts';
import { EmptyState } from '@/components/ui-v1/States';
import { buttonClass } from '@/components/ui-v1/Button';
import { DEPARTMENTS, departmentOf } from '@/lib/ui-v1/departments';
import { cardView, isWeeklyStore, parseImageMode } from '@/lib/ui-v1/catalogue-view';
import type { CatalogueProduct } from '@/lib/product-catalogue';
import { searchProducts } from '@/lib/ui-v1/search';

import { checkedDate } from '@/lib/ui-v1/money';

export type CatalogueParams = { q?: string; department?: string | string[]; retailer?: string; sort?: string; max?: string; images?: string; replace?: string; page?: string };

function Filters({ params, departments, idPrefix, showSort = true, base }: { params: CatalogueParams; departments: string[]; idPrefix: string; showSort?: boolean; base: string }) {
  return <form method="get" action={`${base}/browse`} className="space-y-5">
    {!showSort && params.sort && <input type="hidden" name="sort" value={params.sort} />}
    {params.q && <input type="hidden" name="q" value={params.q} />}
    {params.retailer && <input type="hidden" name="retailer" value={params.retailer} />}
    {params.images && <input type="hidden" name="images" value={params.images} />}
    {params.replace && <input type="hidden" name="replace" value={params.replace} />}
    <fieldset>
      <legend className="font-sm-display text-base font-bold text-sm-forest">Department</legend>
      <ul className="mt-1">{DEPARTMENTS.map(d => <li key={d.slug}>
        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md px-1 text-[15px] hover:bg-sm-mint/50">
          <input type="checkbox" name="department" value={d.slug} defaultChecked={departments.includes(d.slug)} className="size-[18px] rounded border-sm-border-strong accent-[#003D19]" />{d.name}</label></li>)}</ul>
    </fieldset>
    <div>
      <label htmlFor={`${idPrefix}-max`} className="font-sm-display text-base font-bold text-sm-forest">Maximum price</label>
      <div className="mt-2 flex items-center gap-2"><span aria-hidden="true">€</span>
        <input id={`${idPrefix}-max`} name="max" type="number" inputMode="decimal" min="0" step="0.5" defaultValue={params.max ?? ''} placeholder="Any"
          className="h-11 w-28 rounded-sm-button border border-sm-border-strong bg-white px-3 tabular-nums focus-visible:outline-3 focus-visible:outline-sm-action" /></div>
    </div>
    {showSort && <div>
      <label htmlFor={`${idPrefix}-sort`} className="font-sm-display text-base font-bold text-sm-forest">Sort</label>
      <select id={`${idPrefix}-sort`} name="sort" defaultValue={params.sort ?? 'relevance'} className="mt-2 h-11 w-full rounded-sm-button border border-sm-border-strong bg-white px-3 focus-visible:outline-3 focus-visible:outline-sm-action">
        {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
    </div>}
    <div className="flex gap-2"><button type="submit" className={buttonClass('primary', 'md', 'flex-1')}>Apply</button>
      <Link href={`${base}/browse${params.q ? `?q=${encodeURIComponent(params.q)}` : ''}`} className={buttonClass('ghost', 'md')}>Clear</Link></div>
  </form>;
}

/**
 * The catalogue listing shared by the preview (/preview/ui/browse) and the production route (/browse via /v1/browse).
 * Products, prices and comparison classes come from the existing catalogue; this only filters, sorts and pages them.
 * pageSize: production pages 48 per page (as the existing /browse); the preview shows everything.
 */
export function CatalogueListing({ params, products, now, base, mode, action = 'basket', pageSize = Infinity, pageHref }: {
  params: CatalogueParams; products: CatalogueProduct[]; now: number; base: string; mode: 'sample' | 'live';
  action?: 'basket' | 'shop'; pageSize?: number; pageHref?: (page: number) => string;
}) {
  const departments = [params.department ?? []].flat().filter(d => DEPARTMENTS.some(x => x.slug === d));
  const retailer = isWeeklyStore(params.retailer) ? params.retailer : null;
  const imageMode = parseImageMode(params.images);
  const max = Number(params.max);
  const priced = products.filter(p => Object.keys(p.offers).length > 0);
  const { results, corrected } = params.q ? searchProducts(priced, params.q) : { results: priced, corrected: [] };
  let cards = results.filter(p => !departments.length || departments.includes(departmentOf(p.category)?.slug ?? ''))
    .map(p => cardView(p, { retailer, imageMode: action === 'shop' ? 'none' : imageMode, now, base }))
    .filter(c => !retailer || c.priceCents !== null)
    .filter(c => !Number.isFinite(max) || max <= 0 || (c.priceCents !== null && c.priceCents <= Math.round(max * 100)));
  if (params.sort === 'price-asc') cards = [...cards].sort((a, b) => (a.priceCents ?? Infinity) - (b.priceCents ?? Infinity));
  if (params.sort === 'price-desc') cards = [...cards].sort((a, b) => (b.priceCents ?? -1) - (a.priceCents ?? -1));
  if (params.sort === 'name') cards = [...cards].sort((a, b) => a.name.localeCompare(b.name));
  const single = departments.length === 1 ? DEPARTMENTS.find(d => d.slug === departments[0]) : null;
  const heading = params.q ? `Results for “${params.q}”` : single ? single.name : 'Shop essentials';
  const newest = cards.map(c => c.observedAt).filter(Boolean).sort().at(-1);
  const pages = Number.isFinite(pageSize) ? Math.max(1, Math.ceil(cards.length / pageSize)) : 1;
  const requested = /^\d+$/.test(params.page ?? '') ? Number(params.page) : 1;
  // Production paging (as the existing /browse): a page outside the range is a 404, never a silent clamp.
  if (pageHref && (requested < 1 || requested > pages)) notFound();
  const page = Math.min(pages, Math.max(1, requested));
  const shown = Number.isFinite(pageSize) ? cards.slice((page - 1) * pageSize, page * pageSize) : cards;

  return <div className="bg-white">
  <div className="mx-auto max-w-[1440px] px-4 pb-4 sm:px-8 lg:px-12">
    <nav aria-label="Breadcrumb" className="hidden sm:block"><ol className="flex flex-wrap items-center gap-0.5 text-[13px] text-sm-muted [&_a]:inline-flex [&_a]:min-h-11 [&_a]:min-w-11 [&_a]:items-center [&_a]:justify-center">
      <li><Link href={base || '/'} className="hover:underline">Home</Link></li><li aria-hidden="true"><ChevronRight className="size-3.5" /></li>
      <li><Link href={`${base}/browse`} className="hover:underline" aria-current={!single && !params.q ? 'page' : undefined}>Browse</Link></li>
      {(single || params.q) && <><li aria-hidden="true"><ChevronRight className="size-3.5" /></li><li aria-current="page" className="font-medium text-sm-ink">{single?.name ?? 'Search'}</li></>}
    </ol></nav>
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 pt-3 sm:pt-0">
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-4 gap-y-1">
        <h1 className="font-sm-display text-[26px] font-extrabold leading-tight tracking-[-0.025em] text-sm-forest sm:text-[32px]">{heading}</h1>
        <p className="text-[13px] text-sm-muted sm:text-sm">{cards.length} {cards.length === 1 ? 'product' : 'products'} · {mode === 'sample' ? 'Sample prices' : 'Prices'}{newest ? `, checked ${checkedDate(newest)}` : ''}<span className="hidden sm:inline"> · Prices may vary by store.</span></p>
      </div>
      <div className="hidden items-center gap-2 lg:flex"><RetailerSwitch value={retailer ?? 'any'} /><SortSwitch value={params.sort ?? 'relevance'} /></div>
    </div>
    {corrected.length > 0 && <p className="mt-1 text-sm text-sm-info-ink">Including close matches for: {corrected.join(', ')}</p>}
    {params.replace && action === 'basket' && <p role="status" className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-sm-info-bg px-4 py-2.5 text-sm text-sm-info-ink">Choose a replacement. The product you pick replaces the one in your basket.
      <Link href={`${base}/basket`} className="inline-flex min-h-11 items-center font-semibold underline">Cancel</Link></p>}
    <p className="mt-0.5 text-[13px] text-sm-muted sm:hidden">Prices may vary by store.</p>
    <div className="mt-3 grid grid-cols-2 gap-2 lg:hidden">
    <RetailerSwitch value={retailer ?? 'any'} fullWidth />
    <details className="group rounded-lg bg-white ring-1 ring-sm-border open:col-span-2 open:row-start-2">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-[15px] font-semibold text-sm-forest focus-visible:outline-3 focus-visible:outline-sm-action [&::-webkit-details-marker]:hidden">
        <SlidersHorizontal aria-hidden="true" className="size-4" />Filter and sort{departments.length ? ` (${departments.length})` : ''}</summary>
      <div className="border-t border-sm-border p-4"><Filters params={params} departments={departments} idPrefix="m" base={base} /></div>
    </details>
    </div>
    <div className="mt-4 grid gap-6 lg:grid-cols-[208px_1fr] xl:gap-8">
      <aside aria-label="Filters" className="hidden lg:block"><div className="sticky top-28 rounded-xl bg-sm-ivory/70 p-4"><Filters params={params} departments={departments} idPrefix="d" showSort={false} base={base} /></div></aside>
      <section aria-label="Products" className="min-w-0">
        {cards.length === 0
          ? <EmptyState title={params.q ? `No products found for “${params.q}”` : 'No products match these filters'}
              action={<><Link href={`${base}/browse`} className={buttonClass('secondary', 'md')}>Browse all products</Link>
                {departments.length > 0 && <Link href={`${base}/browse${params.q ? `?q=${encodeURIComponent(params.q)}` : ''}`} className={buttonClass('ghost', 'md')}>Clear filters</Link>}</>}>
              Try a shorter search, a brand name or a general product such as “milk” or “rice”.</EmptyState>
          : <ul className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-[repeat(auto-fill,minmax(188px,1fr))] xl:gap-4">
              {shown.map((c, i) => <li key={`${c.id}-${c.retailer}`}><ProductCard product={c} priority={i < 5} replaceKey={params.replace ?? null} action={action} /></li>)}</ul>}
        {pages > 1 && pageHref && <nav aria-label="Product pages" className="mt-6 flex items-center justify-between gap-3 text-sm" data-testid="pagination">
          {page > 1 ? <Link href={pageHref(page - 1)} rel="prev" className={buttonClass('secondary', 'md')}>Previous</Link> : <span />}
          <span className="text-sm-muted">Page {page} of {pages}</span>
          {page < pages ? <Link href={pageHref(page + 1)} rel="next" className={buttonClass('secondary', 'md')}>Next</Link> : <span />}
        </nav>}
      </section>
    </div>
  </div>
  </div>;
}
