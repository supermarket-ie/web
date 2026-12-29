import { ShoppingMode } from '@/components/ui-v1/shopping/ShoppingMode';
import { requestTime } from '@/lib/ui-v1/preview-gate';
export const metadata = { title: 'Shopping mode' };
export default function ShoppingPage() { return <ShoppingMode now={requestTime()} />; }
