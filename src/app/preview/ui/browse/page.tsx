import { CatalogueListing, type CatalogueParams } from '@/components/ui-v1/catalogue/CatalogueListing';
import { getPreviewCatalogue } from '@/lib/ui-v1/catalogue-view';
import { PREVIEW_BASE, requestTime } from '@/lib/ui-v1/preview-gate';
export const metadata = { title: 'Browse products' };
export default async function Browse({ searchParams }: { searchParams: Promise<CatalogueParams> }) {
  const params = await searchParams;
  const now = requestTime();
  const { products, mode } = await getPreviewCatalogue(now);
  return <CatalogueListing params={params} products={products} now={now} base={PREVIEW_BASE} mode={mode} />;
}
