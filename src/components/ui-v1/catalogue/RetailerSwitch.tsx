'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { RetailerSelector } from '../RetailerSelector';
import { WEEKLY_STORES, WEEKLY_STORE_NAMES } from '@/lib/weekly-shop';

/** Chain choice kept in the URL (?retailer=), so results are shareable and back/forward work. */
export function RetailerSwitch({ value, allowAny = true }: { value: string; allowAny?: boolean }) {
  const router = useRouter(), pathname = usePathname(), params = useSearchParams();
  const options = [...(allowAny ? [{ id: 'any', name: 'Any supermarket', available: true }] : []),
    ...WEEKLY_STORES.map(id => ({ id, name: WEEKLY_STORE_NAMES[id], available: true }))];
  return <RetailerSelector compact value={value} options={options} label="Supermarket" onChange={id => {
    const next = new URLSearchParams(params.toString());
    if (id === 'any') next.delete('retailer'); else next.set('retailer', id);
    router.push(`${pathname}?${next.toString()}`, { scroll: false });
  }} />;
}
