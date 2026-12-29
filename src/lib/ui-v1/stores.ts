'use client';
import { createLocalStore } from './local-store';
import { parseStored, type BasketItem } from './basket-model';

export type SavedList = { id: string; name: string; savedAt: string; retailer: string; items: BasketItem[] };
const EMPTY_PICKED: string[] = [];
const EMPTY_LISTS: SavedList[] = [];
/** Shopping-mode ticks (line keys), kept through navigation and reloads. */
export const usePicked = createLocalStore<string[]>('smie_ui_v1_picked', v => Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : null, EMPTY_PICKED);
/** Lists saved on this device in the preview. */
export const useSavedLists = createLocalStore<SavedList[]>('smie_ui_v1_lists', v => Array.isArray(v)
  ? v.filter(l => l && typeof l.id === 'string' && typeof l.name === 'string' && Array.isArray(l.items))
      .map(l => ({ ...l, items: parseStored(JSON.stringify(l.items)).items })) : null, EMPTY_LISTS);

export type Household = { adults: number; children: number; budgetCents: number | null; supermarket: string; food: string[]; dietary: string[]; allergens: string[]; savedAt: string };
export const useHousehold = createLocalStore<Household | null>('smie_ui_v1_household', v => v && typeof v === 'object' && 'adults' in (v as object) ? v as Household : null, null);
