import { Inter } from 'next/font/google';
import { CookieBanner } from '@/components/homepage/CookieBanner';
import { SiteChrome } from '@/components/ui-v1/site/SiteChrome';
/**
 * Consumer UI v1 at the existing URLs ("/", "/browse", "/browse/<slug>"), reached only through the rewrite in
 * src/proxy.ts (direct /v1 requests are refused). The root layout still provides <html>, metadata defaults, Google
 * Analytics and the session bootstrap; AppShell steps aside for this route group. Indexable like the pages it replaces.
 */
const inter = Inter({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800'], variable: '--font-inter', display: 'swap' });
export default function UiV1Layout({ children }: { children: React.ReactNode }) {
  return <div className={`${inter.variable} min-h-dvh bg-white font-sm-body text-sm-ink antialiased`} data-ui="v1">
    <CookieBanner />
    <SiteChrome>{children}</SiteChrome>
  </div>;
}
