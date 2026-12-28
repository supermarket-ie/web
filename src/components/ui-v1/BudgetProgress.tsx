import { formatCents } from '@/lib/ui-v1/money';

/** Compares a confirmed subtotal with a budget. Over budget is stated in words, not only colour. */
export function BudgetProgress({ spentCents, budgetCents, label = 'Weekly budget' }: { spentCents: number; budgetCents: number | null; label?: string }) {
  if (!budgetCents || budgetCents <= 0) return null;
  const ratio = spentCents / budgetCents;
  const over = spentCents > budgetCents;
  return <div>
    <div className="flex items-baseline justify-between gap-2 text-sm">
      <span className="font-semibold text-sm-forest">{label} {formatCents(budgetCents)}</span>
      <span className={over ? 'font-semibold text-sm-error-ink' : 'text-sm-muted'}>{over ? `${formatCents(spentCents - budgetCents)} over` : `${formatCents(budgetCents - spentCents)} left`}</span>
    </div>
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={budgetCents} aria-valuenow={Math.min(spentCents, budgetCents)}
      aria-valuetext={`${formatCents(spentCents)} of ${formatCents(budgetCents)}`} className="mt-2 h-2.5 overflow-hidden rounded-full bg-sm-mint">
      <div className={`h-full rounded-full ${over ? 'bg-sm-error-ink' : 'bg-sm-forest'}`} style={{ width: `${Math.min(100, Math.round(ratio * 100))}%` }} />
    </div>
  </div>;
}
