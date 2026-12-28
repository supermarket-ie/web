import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';

type Tone = 'primary' | 'secondary' | 'ghost' | 'quiet';
type Size = 'md' | 'lg' | 'sm';
const base = 'inline-flex items-center justify-center gap-2 rounded-sm-button font-semibold transition-colors motion-reduce:transition-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sm-action disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50';
const tones: Record<Tone, string> = {
  primary: 'bg-sm-forest text-white hover:bg-sm-action active:bg-sm-deep',
  secondary: 'border-2 border-sm-forest bg-white text-sm-forest hover:bg-sm-mint',
  ghost: 'border border-sm-border bg-white text-sm-ink hover:border-sm-border-strong hover:bg-sm-mint/60',
  quiet: 'text-sm-action underline-offset-4 hover:underline',
};
const sizes: Record<Size, string> = { sm: 'min-h-11 px-3 text-sm', md: 'min-h-11 px-4 text-[15px]', lg: 'min-h-13 px-6 text-base' };

export function buttonClass(tone: Tone = 'primary', size: Size = 'md', extra = '') {
  return `${base} ${tones[tone]} ${sizes[size]} ${extra}`.trim();
}

export function Button({ tone = 'primary', size = 'md', loading = false, children, className = '', ...rest }:
  ComponentProps<'button'> & { tone?: Tone; size?: Size; loading?: boolean; children: ReactNode }) {
  return <button {...rest} aria-busy={loading || undefined} disabled={rest.disabled || loading} className={buttonClass(tone, size, className)}>
    {loading && <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />}
    {children}
  </button>;
}

export function ButtonLink({ tone = 'primary', size = 'md', children, className = '', ...rest }:
  ComponentProps<typeof Link> & { tone?: Tone; size?: Size; children: ReactNode }) {
  return <Link {...rest} className={buttonClass(tone, size, className)}>{children}</Link>;
}
