import { WhatsAppDemo } from '@/components/ui-v1/household/WhatsAppDemo';
import { fixtureC, fixtureD, validateBasketView } from '@/lib/ui-v1/example-basket';
import { requestTime } from '@/lib/ui-v1/preview-gate';
export const metadata = { title: 'WhatsApp' };
export default function WhatsAppPage() {
  const now = requestTime();
  const [c, d] = [fixtureC(now), fixtureD(now)];
  if ([...validateBasketView(c), ...validateBasketView(d)].length) throw new Error('fixture failed reconciliation');
  return <WhatsAppDemo reviewView={c} acceptedView={d} />;
}
