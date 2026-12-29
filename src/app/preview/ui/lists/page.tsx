import { Lists } from '@/components/ui-v1/household/Dashboard';
import { getPreviewCatalogue, priceIndexOf } from '@/lib/ui-v1/catalogue-view';
import { demoPreviousShop } from '@/lib/ui-v1/fixtures/household';
import { requestTime } from '@/lib/ui-v1/preview-gate';
export const metadata = { title: 'My lists' };
export default async function ListsPage() {
  const now = requestTime();
  const { products } = await getPreviewCatalogue(now);
  return <Lists previous={demoPreviousShop(now)} index={priceIndexOf(products)} now={now} />;
}
