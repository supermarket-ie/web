import { EmptyState } from '@/components/ui-v1/States';
import { ButtonLink } from '@/components/ui-v1/Button';
import { PREVIEW_BASE } from '@/lib/ui-v1/preview-gate';

const PLANNED: Record<string, string> = {
  basket: 'UI-03: editable basket, alternative approvals and shopping mode', lists: 'UI-04: saved and repeat shopping lists',
  'sign-in': 'Sign-in uses the existing account and continuation flow; it is connected during production integration, not in this preview', receipt: 'UI-04: receipt scanning demonstration',
  whatsapp: 'UI-04: WhatsApp demonstration', 'how-prices-work': 'Content page', household: 'UI-04: household onboarding', dashboard: 'UI-04: returning customer dashboard',
};
export default async function NotYetBuilt({ params }: { params: Promise<{ rest: string[] }> }) {
  const { rest } = await params;
  const planned = PLANNED[rest[0]];
  return <div className="mx-auto max-w-2xl px-4 py-16">
    <h1 className="sr-only">{planned ? 'Coming next in the preview' : 'Page not found'}</h1>
    <EmptyState title={planned ? 'Coming next in this preview' : 'Page not found'} action={<ButtonLink href={PREVIEW_BASE} tone="secondary">Back to home</ButtonLink>}>
      {planned ?? 'This preview page does not exist.'}
    </EmptyState>
  </div>;
}
