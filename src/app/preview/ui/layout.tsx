import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Inter } from 'next/font/google';
import { uiPreviewEnabled } from '@/lib/ui-v1/preview-gate';
import { BasketProvider } from '@/components/ui-v1/basket/BasketProvider';
import { PreviewChrome } from '@/components/ui-v1/layout/PreviewChrome';

// Inter (SIL Open Font License) is self-hosted by next/font; it is loaded only by the preview routes.
const inter = Inter({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800'], variable: '--font-inter', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Preview · Supermarket.ie', template: '%s · Preview · Supermarket.ie' },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};
export const dynamic = 'force-dynamic';

export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  if (!uiPreviewEnabled()) notFound();
  return (
    <div className={`${inter.variable} min-h-dvh bg-sm-ivory font-sm-body text-sm-ink antialiased`}>
      <BasketProvider>
        <PreviewChrome>{children}</PreviewChrome>
      </BasketProvider>
    </div>
  );
}
