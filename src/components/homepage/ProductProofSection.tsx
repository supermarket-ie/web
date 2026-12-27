import { getHomepageExampleView } from '@/lib/homepage-example-snapshot';
import { ProductProofContent } from './ProductProofContent';

/**
 * Server-rendered from the validated, process-cached example snapshot. It never waits on an AI call, a login
 * or client JavaScript, and its wait is bounded: with no valid snapshot it renders the unavailable state.
 */
export async function ProductProofSection() {
  const view = await getHomepageExampleView();
  return <ProductProofContent example={view.example} freshness={view.freshness} ageMs={view.ageMs} />;
}
