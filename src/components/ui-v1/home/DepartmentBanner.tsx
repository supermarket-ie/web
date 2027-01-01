import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { PREVIEW_BASE } from '@/lib/ui-v1/preview-gate';
import { DEPARTMENT_BANNERS, type FeaturedDepartment } from '@/lib/visual-assets';
/**
 * Featured department banner (asset family 1). Supplied full-colour compositions fill the 3:2 artwork area
 * (object-fit: cover; keep content inside the central 80%). Until artwork is supplied, the area is reserved at the
 * same size on a soft department tint and marked as an artwork slot, so layout and review are unaffected.
 */
const TINT: Record<FeaturedDepartment, string> = {
  'fresh-food': 'bg-[#E9F6DC]', dairy: 'bg-[#E8F2FA]', 'food-cupboard': 'bg-[#FBF0DF]', household: 'bg-[#EEF3EE]',
};
export function DepartmentBanner({ slug, name, blurb, base = PREVIEW_BASE, slotLabel = true }: { slug: FeaturedDepartment; name: string; blurb: string; base?: string; slotLabel?: boolean }) {
  const art = DEPARTMENT_BANNERS[slug];
  return <Link href={`${base}/browse?department=${slug}`} data-banner={slug}
    className="group flex h-full flex-col overflow-hidden rounded-sm-card bg-white ring-1 ring-sm-border transition-shadow hover:shadow-sm-card hover:ring-sm-border-strong focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sm-action motion-reduce:transition-none">
    <div className={`relative aspect-[3/2] w-full ${art ? 'bg-white' : TINT[slug]}`} data-banner-art={art ? 'supplied' : 'slot'}>
      {art
        // eslint-disable-next-line @next/next/no-img-element -- first-party banner artwork, reserved 3:2 frame
        ? <img src={art.src} srcSet={art.srcSet} sizes="(min-width: 1024px) 25vw, 50vw" width={art.width} height={art.height} alt={art.alt}
            loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
        : slotLabel && <span className="absolute inset-3 flex items-end justify-start rounded-lg border border-dashed border-sm-forest/25 p-2 text-[11px] font-medium text-sm-forest">Banner artwork to be supplied</span>}
    </div>
    <div className="flex flex-1 items-center justify-between gap-2 px-4 py-3">
      <span className="min-w-0"><span className="block font-sm-display text-lg font-bold leading-tight text-sm-forest">{name}</span>
        <span className="mt-0.5 block text-sm leading-snug text-sm-muted">{blurb}</span></span>
      <ArrowRight aria-hidden="true" className="size-5 shrink-0 text-sm-forest transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
    </div>
  </Link>;
}
