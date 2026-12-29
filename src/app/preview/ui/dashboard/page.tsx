import { Dashboard } from '@/components/ui-v1/household/Dashboard';
import { getPreviewCatalogue, priceIndexOf } from '@/lib/ui-v1/catalogue-view';
import { DEMO_HOUSEHOLD, demoPreviousShop } from '@/lib/ui-v1/fixtures/household';
import { requestTime } from '@/lib/ui-v1/preview-gate';
export const metadata = { title: 'Your household' };
export default async function DashboardPage() {
  const now = requestTime();
  const { products } = await getPreviewCatalogue(now);
  return <Dashboard previous={demoPreviousShop(now)} index={priceIndexOf(products)} now={now} demoName={DEMO_HOUSEHOLD.name} />;
}
