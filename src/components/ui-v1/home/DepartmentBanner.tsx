import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { PREVIEW_BASE } from '@/lib/ui-v1/preview-gate';
import { DEPARTMENT_BANNERS, type FeaturedDepartment } from '@/lib/visual-assets';
/**
 * Featured department banner (asset family 1). Supplied artwork is a transparent 3:2 composition with the products
 * on the right and the left ~38% clear. The live department name sits at the upper left on warm white, inside that
 * clear area, once the card is at least 19rem wide; narrower cards (two-up on mobile, four-up around 1024px) put
 * the name above the artwork so text never collides with it. The artwork is drawn 15% larger from the bottom-right
 * corner, nudged down and right so that no illustration is cropped by its frame (the derivative keeps its left side clear); scripts/ui-v1/banner-collisions.mjs tests pixels, not boxes. The artwork is decorative (alt=""): the link is
 * named by its visible text. Until artwork is supplied, the area is reserved at the same size on a department tint.
 */
const TINT: Record<FeaturedDepartment, string> = {
  'fresh-food': 'bg-[#E9F6DC]', dairy: 'bg-[#E8F2FA]', 'food-cupboard': 'bg-[#FBF0DF]', household: 'bg-[#EEF3EE]',
};
export function DepartmentBanner({ slug, name, blurb, base = PREVIEW_BASE, slotLabel = true }: { slug: FeaturedDepartment; name: string; blurb: string; base?: string; slotLabel?: boolean }) {
  const art = DEPARTMENT_BANNERS[slug];
  const title = <span className="block font-sm-display font-extrabold leading-[1.08] tracking-[-0.02em] text-sm-forest">{name}</span>;
  return <Link href={`${base}/browse?department=${slug}`} data-banner={slug}
    className="@container group flex h-full flex-col overflow-hidden rounded-sm-card bg-white ring-1 ring-sm-border transition-shadow hover:shadow-sm-card hover:ring-sm-border-strong focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sm-action motion-reduce:transition-none">
    {art
      ? <div className="relative bg-sm-ivory" data-banner-art="supplied">
          <span data-banner-title className="relative z-10 block px-4 pt-3 text-xl @min-[19rem]:absolute @min-[19rem]:left-0 @min-[19rem]:top-0 @min-[19rem]:w-[36%] @min-[19rem]:pl-[4.5%] @min-[19rem]:pr-0 @min-[19rem]:pt-[5%] @min-[19rem]:text-[clamp(19px,6.6cqw,25px)]">{title}</span>
          <div className="relative aspect-[3/2] w-full overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element -- first-party banner artwork, reserved 3:2 frame */}
            <img src={art.src} srcSet={art.srcSet} sizes="(min-width: 1024px) 25vw, 50vw" width={art.width} height={art.height} alt={art.alt}
              loading="lazy" decoding="async" className="absolute inset-0 h-full w-full origin-bottom-right [transform:translate(6%,10%)_scale(1.15)] object-contain" />
          </div>
        </div>
      : <div className={`relative aspect-[3/2] w-full ${TINT[slug]}`} data-banner-art="slot">
          {slotLabel && <span className="absolute inset-3 flex items-end justify-start rounded-lg border border-dashed border-sm-forest/25 p-2 text-[11px] font-medium text-sm-forest">Banner artwork to be supplied</span>}
        </div>}
    <div className="flex flex-1 items-center justify-between gap-2 px-4 py-3">
      <span className="min-w-0">{!art && <span className="text-lg">{title}</span>}
        <span className={`block text-sm leading-snug text-sm-muted ${art ? '' : 'mt-0.5'}`}>{blurb}</span></span>
      <ArrowRight aria-hidden="true" className="size-5 shrink-0 text-sm-forest transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
    </div>
  </Link>;
}
