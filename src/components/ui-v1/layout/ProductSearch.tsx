import { Search } from 'lucide-react';
import { PREVIEW_BASE } from '@/lib/ui-v1/preview-gate';

/** Server-rendered GET form: works without JavaScript and keeps a shareable ?q= URL. */
export function ProductSearch({ defaultValue = '', id = 'site-search', compact = false, base = PREVIEW_BASE }: { defaultValue?: string; id?: string; compact?: boolean; base?: string }) {
  return <form role="search" action={`${base}/browse`} method="get" className="relative w-full">
    <label htmlFor={id} className="sr-only">Search products or brands</label>
    <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-sm-muted" />
    <input id={id} name="q" type="search" defaultValue={defaultValue} placeholder="Search products or brands" autoComplete="off" enterKeyHint="search"
      className={`w-full rounded-sm-button border border-sm-border-strong bg-white pl-11 pr-4 text-base text-sm-ink placeholder:text-[#6B6B6B] hover:border-sm-forest focus-visible:border-sm-forest focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-sm-action ${compact ? 'h-11' : 'h-12'}`} />
  </form>;
}
