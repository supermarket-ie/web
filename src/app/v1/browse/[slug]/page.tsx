import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { ChevronRight, ExternalLink, Info, TriangleAlert } from 'lucide-react';
import { ProductImage } from '@/components/ui-v1/imagery/ProductImage';
import { PriceDisplay, PriceFreshness, UnitPrice } from '@/components/ui-v1/Price';
import { MatchStatus, type MatchStatusKind } from '@/components/ui-v1/MatchStatus';
import { ProductCard } from '@/components/ui-v1/catalogue/ProductCard';
import { AddToShopPanel } from '@/components/ui-v1/site/AddToShopPanel';
import { cardView } from '@/lib/ui-v1/catalogue-view';
import { departmentOf } from '@/lib/ui-v1/departments';
import { requestTime } from '@/lib/ui-v1/preview-gate';
import { isOwnLabel } from '@/lib/comparison-policy';
import { getProductCatalogue } from '@/lib/product-catalogue-data';
import { catalogueOffers, offersAreVerifiedExact, productStructuredData } from '@/lib/product-catalogue';
import { WEEKLY_STORE_NAMES } from '@/lib/weekly-shop';
import { supabaseAdmin } from '@/lib/supabase';
import { correctedNameForSlug } from '@/lib/catalogue-name-quality';
import { catalogueCategory } from '@/lib/catalogue-categories';
import { breadcrumbJsonLd } from '@/lib/structured-data';
/**
 * Product page (consumer UI v1) at /browse/<slug>. SEO parity with the existing page: same metadata (re-exported),
 * same ISR window, same Product JSON-LD, same permanent redirect for corrected names. Retailer images are not shown
 * (unverified provenance); the approved illustration or a neutral symbol is used instead.
 */
export const revalidate = 1800;
export const dynamicParams = true;
export function generateStaticParams() { return []; }
export { generateMetadata } from '@/app/browse/[slug]/page';
const BASE_URL = (process.env.NEXT_PUBLIC_BASE_URL ?? 'https://www.supermarket.ie').trim();
const COMPARISON: Record<string, MatchStatusKind> = { exact_product: 'verified_exact', comparable_alternative: 'similar', unverified: 'unverified', not_comparable: 'incompatible' };
type Nutrition = { store: string; store_product_name: string; calories_per_100: number | null; protein_per_100: number | null; carbs_per_100: number | null; fat_per_100: number | null;
  saturated_fat_per_100: number | null; sugar_per_100: number | null; fibre_per_100: number | null; salt_per_100: number | null };

function NutritionTable({ n }: { n: Nutrition }) {
  const rows = ([['Energy', n.calories_per_100, 'kcal'], ['Fat', n.fat_per_100, 'g'], ['of which saturates', n.saturated_fat_per_100, 'g', true], ['Carbohydrates', n.carbs_per_100, 'g'],
    ['of which sugars', n.sugar_per_100, 'g', true], ['Fibre', n.fibre_per_100, 'g'], ['Protein', n.protein_per_100, 'g'], ['Salt', n.salt_per_100, 'g']] as const).filter(r => r[1] != null);
  if (!rows.length) return null;
  return <table className="mt-2 w-full max-w-md text-sm"><caption className="sr-only">Nutrition per 100 g or 100 ml</caption>
    <tbody className="divide-y divide-sm-border">{rows.map(([label, value, unit, indent]) => <tr key={label}><th scope="row" className={`py-1.5 text-left font-normal text-sm-muted ${indent ? 'pl-4' : ''}`}>{label}</th>
      <td className="py-1.5 text-right font-semibold tabular-nums">{Number(value).toFixed(1)}{unit}</td></tr>)}</tbody></table>;
}

export default async function ProductV1({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const now = requestTime();
  const catalogue = await getProductCatalogue();
  const product = catalogue.find(item => item.slug === slug);
  if (!product) {
    const corrected = correctedNameForSlug(slug);
    const target = corrected ? catalogue.find(item => item.name === corrected) : undefined;
    if (target) permanentRedirect(`/browse/${target.slug}`);
    notFound();
  }
  const offers = catalogueOffers(product);
  const primary = offers[0] ?? null;
  const card = cardView(product, { retailer: primary?.store ?? null, imageMode: 'none', now, base: '' });
  const dept = departmentOf(product.category);
  const shopCategory = catalogueCategory(product.category);
  const ownLabel = primary ? isOwnLabel(primary.name) : false;
  const related = catalogue.filter(item => item.id !== product.id && item.category === product.category && item.updatedAt).slice(0, 6)
    .map(p => cardView(p, { retailer: null, imageMode: 'none', now, base: '' }));
  const { data: nutritionRows } = offers.length ? await supabaseAdmin.from('store_products')
    .select('store,store_product_name,calories_per_100,protein_per_100,carbs_per_100,fat_per_100,saturated_fat_per_100,sugar_per_100,fibre_per_100,salt_per_100')
    .eq('product_id', product.id).eq('url_status', 'resolved').in('store', offers.map(o => o.store)) : { data: [] };
  const nutrition = (nutritionRows as Nutrition[] | null)?.find(row => row.calories_per_100 != null && offers.some(o => o.store === row.store && o.name === row.store_product_name));
  const notVerified = offers.length > 1 && !offersAreVerifiedExact(product);
  return <div className="mx-auto max-w-[1200px] px-4 pt-5 sm:px-8 lg:px-12">
    {/* Same BreadcrumbList structured data as the existing product page (Home > Shop > Category > Product). */}
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd([{ label: 'Shop', href: '/shop' }, ...(shopCategory ? [{ label: shopCategory.name, href: `/shop/${shopCategory.slug}` }] : []), { label: product.name, href: `/browse/${slug}` }])).replace(/</g, '\\u003c') }} />
    {offers.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productStructuredData(product, BASE_URL)).replace(/</g, '\\u003c') }} />}
    <nav aria-label="Breadcrumb"><ol className="flex flex-wrap items-center gap-1 text-sm text-sm-muted [&_a]:inline-flex [&_a]:min-h-11 [&_a]:min-w-11 [&_a]:items-center [&_a]:justify-center">
      <li><Link href="/" className="hover:underline">Home</Link></li><li aria-hidden="true"><ChevronRight className="size-4" /></li>
      <li><Link href="/browse" className="hover:underline">Browse</Link></li>
      {dept && <><li aria-hidden="true"><ChevronRight className="size-4" /></li><li><Link href={`/browse?department=${dept.slug}`} className="hover:underline">{dept.name}</Link></li></>}
      <li aria-hidden="true"><ChevronRight className="size-4" /></li><li aria-current="page" className="font-medium text-sm-ink">{product.name}</li>
    </ol></nav>
    <div className="mt-5 grid gap-8 md:grid-cols-[minmax(0,440px)_1fr] lg:gap-12">
      <div><ProductImage name={product.name} category={product.category} size="detail" priority /></div>
      <div>
        {product.brand && <p className="text-sm font-semibold uppercase tracking-[0.1em] text-sm-muted">{product.brand}</p>}
        <h1 className="font-sm-display text-[32px] font-extrabold leading-tight tracking-[-0.03em] text-sm-forest sm:text-[40px]">{product.name}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-sm-muted">
          {card.pack && <span>{card.pack}</span>}{ownLabel && primary && <MatchStatus kind="own_brand" label={`${WEEKLY_STORE_NAMES[primary.store]} own brand`} />}
          <span>{offers.length ? `Current prices from ${offers.length} of 3 supermarkets` : 'No current price'}</span>
        </div>
        {product.description && <p className="mt-3 max-w-2xl text-sm text-sm-muted">{product.description}</p>}
        <div className="mt-5 rounded-sm-card border border-sm-border bg-white p-5">
          {primary ? <>
            <p className="text-sm font-semibold text-sm-forest">Lowest checked price · {WEEKLY_STORE_NAMES[primary.store]}</p>
            <p className="mt-1 text-sm text-sm-ink">{primary.name}</p>
            <div className="mt-2 flex flex-wrap items-baseline gap-3"><PriceDisplay cents={card.priceCents} was={card.wasCents} size="lg" /><UnitPrice unit={card.unitPrice} /></div>
            <div className="mt-1 flex flex-wrap gap-x-3"><PriceFreshness observedAt={card.observedAt} stale={card.stale} /><span className="text-xs text-sm-muted">Prices may vary by store.</span></div>
          </> : <p className="text-sm text-sm-muted">We don’t have a fresh price for this product. You can still add it to your shop for your agent to review.</p>}
          <div className="mt-4"><AddToShopPanel id={product.id} name={product.name} slug={product.slug} /></div>
          {primary?.storeUrl && <a href={primary.storeUrl} rel="noopener noreferrer" target="_blank" className="mt-4 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-sm-action hover:underline">View at {WEEKLY_STORE_NAMES[primary.store]}<ExternalLink aria-hidden="true" className="size-4" /><span className="sr-only">(opens the retailer’s site)</span></a>}
        </div>
        <section aria-labelledby="all-offers" className="mt-6">
          <h2 id="all-offers" className="font-sm-display text-xl font-bold text-sm-forest">Prices at each supermarket</h2>
          {offers.length <= 1 ? <p className="mt-2 text-sm text-sm-muted">{offers.length ? 'No other supermarket currently has a checked price for this product.' : 'No supermarket currently has a checked price for this product.'}</p>
            : <ul className="mt-2 divide-y divide-sm-border rounded-sm-card border border-sm-border bg-white">
              {offers.map(o => <li key={o.store} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0"><p className="font-semibold">{WEEKLY_STORE_NAMES[o.store]}</p><p className="text-sm text-sm-muted">{o.name}</p>
                  <div className="mt-1"><MatchStatus kind={COMPARISON[o.comparisonType ?? 'unverified'] ?? 'unverified'} label={o.differentPack ? 'Different pack size' : o.comparisonType === 'not_comparable' ? 'Not the same product' : undefined} /></div></div>
                <div className="text-right"><PriceDisplay cents={Math.round(o.price * 100)} size="sm" /><div><PriceFreshness observedAt={o.observedAt} /></div></div>
              </li>)}</ul>}
          {notVerified && <p className="mt-2 flex gap-2 text-xs text-sm-warning-ink"><TriangleAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />These retailers’ products have not all been verified as the same item. Compare titles, pack sizes and unit prices; the lowest price is not necessarily the same product.</p>}
          <p className="mt-2 flex gap-2 text-xs text-sm-muted"><Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />Prices are per pack or item as named and were checked within the last seven days. A missing price does not mean a product is out of stock. Check the retailer for availability, loyalty conditions and delivery charges.</p>
        </section>
        <section aria-labelledby="info" className="mt-6">
          <h2 id="info" className="font-sm-display text-xl font-bold text-sm-forest">Ingredients, nutrition and allergens</h2>
          {nutrition ? <><p className="mt-2 text-xs text-sm-muted">Nutrition per 100 g / 100 ml supplied for {nutrition.store_product_name} at {WEEKLY_STORE_NAMES[nutrition.store as keyof typeof WEEKLY_STORE_NAMES]}. Check the label for ingredients, allergens and the applicable basis.</p><NutritionTable n={nutrition} /></>
            : <p className="mt-2 text-sm text-sm-muted">We don’t have verified product information for this item. Always check the packaging or the retailer’s product page, especially for allergens.</p>}
        </section>
      </div>
    </div>
    {related.length > 0 && <section aria-labelledby="related" className="mt-10">
      <h2 id="related" className="font-sm-display text-xl font-bold text-sm-forest">More {product.category.toLowerCase()} for your shop</h2>
      <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">{related.map(c => <li key={c.id}><ProductCard product={c} action="shop" /></li>)}</ul>
    </section>}
  </div>;
}
