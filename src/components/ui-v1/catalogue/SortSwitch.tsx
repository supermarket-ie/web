'use client';
import { ChevronDown } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
export const SORTS = [['relevance', 'Relevance'], ['price-asc', 'Price: low to high'], ['price-desc', 'Price: high to low'], ['name', 'Name A–Z']] as const;
/** Sort kept in the URL (?sort=). Without JavaScript the filter form carries the same choice. */
export function SortSwitch({ value }: { value: string }) {
  const router = useRouter(), pathname = usePathname(), params = useSearchParams();
  return <label className="relative inline-flex items-center"><span className="sr-only">Sort products</span>
    <select value={value} onChange={e => { const n = new URLSearchParams(params.toString()); if (e.target.value === 'relevance') n.delete('sort'); else n.set('sort', e.target.value); router.push(`${pathname}?${n}`, { scroll: false }); }}
      className="min-h-11 appearance-none rounded-sm-button border border-sm-border-strong bg-white py-2 pl-3 pr-9 text-sm font-semibold text-sm-ink hover:border-sm-forest focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-sm-action">
      {SORTS.map(([v, l]) => <option key={v} value={v}>Sort: {l}</option>)}</select>
    <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 size-4 text-sm-forest" /></label>;
}
