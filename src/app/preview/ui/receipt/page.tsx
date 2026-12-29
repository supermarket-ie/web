import { ReceiptDemo } from '@/components/ui-v1/household/ReceiptDemo';
import { getPreviewCatalogue, priceIndexOf } from '@/lib/ui-v1/catalogue-view';
import { requestTime } from '@/lib/ui-v1/preview-gate';
export const metadata = { title: 'Scan a receipt' };
export default async function ReceiptPage() {
  const { products } = await getPreviewCatalogue(requestTime());
  return <ReceiptDemo index={priceIndexOf(products)} />;
}
