'use client';
import { ArrowRight } from 'lucide-react';
import { useRef } from 'react';
import { PREVIEW_BASE } from '@/lib/ui-v1/preview-gate';
/**
 * Compact list entry: one line by default, growing with its content (up to six lines). Enter submits; Shift+Enter
 * adds a line. Without JavaScript it is a normal one-row textarea in a GET form, so the existing
 * /basket?request= handling is unchanged.
 */
export function ListEntry() {
  const ref = useRef<HTMLTextAreaElement>(null);
  const grow = () => { const el = ref.current; if (!el) return; el.style.height = 'auto'; el.style.height = `${Math.min(el.scrollHeight, 6 * 28 + 16)}px`; };
  return <form action={`${PREVIEW_BASE}/basket`} method="get"
    className="flex max-w-[640px] flex-wrap items-end gap-2 rounded-2xl border border-sm-border-strong bg-white p-2 shadow-sm-card focus-within:border-sm-forest focus-within:ring-3 focus-within:ring-sm-action/25 sm:flex-nowrap">
    <label htmlFor="shop-request" className="sr-only">What do you need this week?</label>
    <textarea ref={ref} id="shop-request" name="request" rows={1} placeholder="Milk, carrots, rice, tomatoes…" onInput={grow}
      onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
      className="block min-h-12 w-full flex-1 resize-none rounded-xl border-0 bg-transparent px-3 py-3 text-lg leading-7 text-sm-ink placeholder:text-[#6B6B6B] focus:outline-none" />
    <button type="submit" className="inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-sm-forest px-5 text-base font-semibold text-white hover:bg-sm-action focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sm-action sm:w-auto">
      Build my list<ArrowRight aria-hidden="true" className="size-5" /></button>
  </form>;
}
