import { fallbackStarters } from '@/lib/market-starter-options';
// Server-rendered visual shell shown until the live agent hydrates.
export function PlannerSSRShell() {
  return (
    <div className="flex min-h-[470px] flex-col bg-white px-5 py-6 sm:px-8 sm:py-8">
      <h2 className="sr-only">Supermarket.ie household shopping agent for Ireland</h2>
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center">
        <div className="mb-6">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-[#397250]">
            <span className="flex size-6 items-center justify-center rounded-full bg-[#e5f7eb]">✦</span>
            Ready when you are
          </div>
          <p className="text-balance text-2xl font-semibold tracking-[-0.035em] text-[#152219] sm:text-[2rem]">What do you need for the household?</p>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#667169]">Thousands of tracked Irish supermarket prices and ingredient mappings.</p>
        </div>

        <div className="relative min-h-20 rounded-[1.35rem] border border-[#dfe5e0] bg-white px-5 py-5 text-[15px] text-[#8d948f] shadow-[0_14px_45px_rgba(26,54,39,0.08)]">
          Ask Supermarket.ie what your household needs…
          <span className="absolute bottom-3 right-3 flex size-10 items-center justify-center rounded-full bg-[#0b1710] text-lg text-white">↑</span>
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-2" aria-hidden="true">
          {[
            ['Checking today’s useful offers', 'Using verified current supermarket prices'],
            ['Finding meaningful store comparisons', 'Matching equivalent products across retailers'],
            ['Looking for practical meal opportunities', 'Connecting current value to useful dinners'],
            ['Preparing a complete-shop starting point', 'Balancing food and household essentials'],
          ].map(([label, detail]) => (
            <div key={label} className="flex items-center gap-3 rounded-2xl px-3.5 py-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-[#e5eae6] bg-white text-[#176b3a] shadow-sm">↗</span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-[#26342b]">{label}</span>
                <span className="mt-0.5 block truncate text-[11px] text-[#879089]">{detail}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-5 text-center text-[10px] leading-4 text-[#9aa19c]">Your agent can prepare drafts and remember preferences after sign-in. It will never place an order or spend money without approval.</p>
    </div>
  );
}
/**
 * Server-rendered stand-in for the compact guest entry on the v1 homepage (same structure and size as the live
 * compact agent, so nothing shifts when it takes over). The chips are the same three fallback starters.
 */
export function PlannerCompactSSRShell() {
  return (
    <div data-agent-compact-ssr className="w-full">
      <h2 className="sr-only">Supermarket.ie household shopping agent for Ireland</h2>
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start">
        <div aria-hidden="true" className="min-h-14 w-full min-w-0 flex-1 rounded-2xl border border-[#d5ddd7] bg-white px-4 py-4 text-base leading-6 text-[#6e776f] shadow-[0_8px_28px_rgba(26,54,39,0.07)]">
          Milk, eggs, dinner for four…
        </div>
        <span aria-hidden="true" className="inline-flex h-14 shrink-0 items-center justify-center gap-2 rounded-sm-button bg-sm-forest px-6 text-base font-semibold text-white sm:min-w-[9.75rem]">Build my list →</span>
      </div>
      <ul aria-hidden="true" className="mt-3 flex flex-wrap gap-2">
        {fallbackStarters().slice(0, 3).map(starter => (
          <li key={starter.id} className="inline-flex min-h-11 max-w-full items-center rounded-full border border-[#d5ddd7] bg-white px-4 text-sm font-semibold text-[#1d3a28]"><span className="truncate">{starter.label}</span></li>
        ))}
      </ul>
    </div>
  );
}
