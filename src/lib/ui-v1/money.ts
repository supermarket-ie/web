/** Formatting only. Amounts arrive as integer cents from authoritative pricing; nothing here decides a price. */
export function formatCents(cents: number): string {
  if (!Number.isInteger(cents)) throw new Error('formatCents expects integer cents');
  const sign = cents < 0 ? '−' : '';
  return `${sign}€${(Math.abs(cents) / 100).toFixed(2)}`;
}
export const toCents = (euro: number) => Math.round(euro * 100);
export const checkedDate = (iso: string, withYear = false) =>
  new Intl.DateTimeFormat('en-IE', { day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}), timeZone: 'Europe/Dublin' }).format(new Date(iso));
