import { CircleAlert, CloudOff, SearchX } from 'lucide-react';
import type { ReactNode } from 'react';

export function EmptyState({ title, children, action, icon = <SearchX aria-hidden="true" className="size-6" /> }: { title: string; children?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return <div className="rounded-sm-card border border-dashed border-sm-border-strong bg-white px-6 py-10 text-center">
    <span className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-sm-mint text-sm-forest">{icon}</span>
    <h3 className="font-sm-display text-lg font-bold text-sm-forest">{title}</h3>
    {children && <div className="mx-auto mt-1 max-w-md text-sm text-sm-muted">{children}</div>}
    {action && <div className="mt-4 flex justify-center gap-2">{action}</div>}
  </div>;
}

export function ErrorState({ title = 'Something went wrong', children, action, offline = false }: { title?: string; children?: ReactNode; action?: ReactNode; offline?: boolean }) {
  return <div role="alert" className="rounded-sm-card border border-sm-error-ink/20 bg-sm-error-bg px-5 py-4 text-sm-error-ink">
    <p className="flex items-center gap-2 font-semibold">{offline ? <CloudOff aria-hidden="true" className="size-5" /> : <CircleAlert aria-hidden="true" className="size-5" />}{title}</p>
    {children && <div className="mt-1 text-sm">{children}</div>}
    {action && <div className="mt-3">{action}</div>}
  </div>;
}

/** Skeleton with reserved dimensions (no layout shift). Announced once, politely. */
export function LoadingState({ label = 'Loading', lines = 3 }: { label?: string; lines?: number }) {
  return <div role="status" aria-live="polite" className="space-y-3">
    <span className="sr-only">{label}</span>
    {Array.from({ length: lines }, (_, i) => <div key={i} aria-hidden="true" className="h-14 animate-pulse rounded-xl bg-sm-border/70 motion-reduce:animate-none" />)}
  </div>;
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'warning' | 'success'; children: ReactNode }) {
  const cls = { info: 'bg-sm-info-bg text-sm-info-ink', warning: 'bg-sm-warning-bg text-sm-warning-ink', success: 'bg-sm-success-bg text-sm-success-ink' }[tone];
  return <p role={tone === 'warning' ? 'status' : undefined} className={`rounded-xl px-3 py-2 text-sm font-medium ${cls}`}>{children}</p>;
}
