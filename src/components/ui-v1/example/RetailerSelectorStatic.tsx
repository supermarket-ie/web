'use client';
import { RetailerSelector } from '../RetailerSelector';
import { WEEKLY_STORES, WEEKLY_STORE_NAMES } from '@/lib/weekly-shop';

/** The example is built for one supermarket; others are listed but unavailable until an example exists for them. */
export function RetailerSelectorStatic({ value }: { value: string }) {
  return <RetailerSelector compact value={value} label="Supermarket for this example"
    onChange={() => {}} options={WEEKLY_STORES.map(id => ({ id, name: WEEKLY_STORE_NAMES[id], available: id === value, note: 'example not available yet' }))} />;
}
