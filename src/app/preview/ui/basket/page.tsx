import { BasketView } from '@/components/ui-v1/basket/BasketView';
import { EXAMPLE_FIXTURES, validateBasketView, type ExampleFixtureId } from '@/lib/ui-v1/example-basket';
import { viewToItems, requestToItems } from '@/lib/ui-v1/seed';
import { getPreviewCatalogue, isWeeklyStore } from '@/lib/ui-v1/catalogue-view';
import { requestTime } from '@/lib/ui-v1/preview-gate';

export const metadata = { title: 'Your shopping basket' };

export default async function BasketPage({ searchParams }: { searchParams: Promise<{ example?: string; request?: string; retailer?: string }> }) {
  const sp = await searchParams;
  const now = requestTime();
  let seed = null, label: string | null = null;
  const id = (['A', 'B', 'C', 'D'] as const).find(f => f === sp.example);
  if (id) {
    const view = EXAMPLE_FIXTURES[id as ExampleFixtureId](now);
    if (validateBasketView(view).length) throw new Error('example failed reconciliation');
    seed = viewToItems(view); label = 'the example shop';
  } else if (sp.request?.trim()) {
    const { products } = await getPreviewCatalogue(now);
    seed = requestToItems(sp.request.slice(0, 2000), products, isWeeklyStore(sp.retailer) ? sp.retailer : 'supervalu'); label = 'your list';
  }
  return <BasketView seed={seed} seedLabel={label} now={now} />;
}
