import { permanentRedirect } from 'next/navigation';
import { CatalogueListing, type CatalogueParams } from '@/components/ui-v1/catalogue/CatalogueListing';
import { getProductCatalogue } from '@/lib/product-catalogue-data';
import { catalogueCategory } from '@/lib/catalogue-categories';
import { requestTime } from '@/lib/ui-v1/preview-gate';
import { breadcrumbJsonLd } from '@/lib/structured-data';
// SEO parity: the existing /browse metadata (title, description, ?page= canonical, noindex for searches) unchanged.
export { generateMetadata } from '@/app/browse/page';
const PAGE_SIZE = 48; // as the existing /browse
type Params = CatalogueParams & { category?: string };
export default async function BrowseV1({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  // As the existing /browse: legacy ?category= links move permanently to the category page.
  const category = params.category ? catalogueCategory(params.category) : null;
  if (category) permanentRedirect(`/shop/${category.slug}`);
  // Only products the existing /browse lists (a current, checked offer).
  const products = (await getProductCatalogue()).filter(p => p.updatedAt);
  const pageHref = (page: number) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) for (const one of [v ?? []].flat()) if (k !== 'page' && one) next.append(k, String(one));
    if (page > 1) next.set('page', String(page));
    const qs = next.toString();
    return `/browse${qs ? `?${qs}` : ''}`;
  };
  return <>
    {/* Same BreadcrumbList structured data as the existing /browse (Home > Shop > Browse products). */}
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd([{ label: 'Shop', href: '/shop' }, { label: 'Browse products', href: '/browse' }])).replace(/</g, '\\u003c') }} />
    <CatalogueListing params={params} products={products} now={requestTime()} base="" mode="live" action="shop" pageSize={PAGE_SIZE} pageHref={pageHref} />
  </>;
}
