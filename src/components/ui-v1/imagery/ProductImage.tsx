'use client';
import { Package } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CategoryIllustration, ILLUSTRATION_LABELS, illustrationFor } from './CategoryIllustration';
import { illustrationForProduct } from '@/lib/illustrations/match';
import { outlineIconFor } from './outline-icon';
/**
 * The one product image component, used on every surface. In compact rows (size 'thumb': basket, lists,
 * shopping mode, receipt, dashboard) a supplied bespoke outline icon (asset family 3, see outline-icon.ts) is used
 * first, drawn at 32px inside the 48px frame. With `decorative` (the product name is visible beside it) the icon has
 * empty alt text; without it, the icon carries the product name. Otherwise, and on catalogue cards and product pages, the selection order is:
 *  1. verified        an authorised photograph tied to this SKU / GTIN / pack.
 *  2. illustration    approved representative artwork from the illustration manifest, labelled "Illustration".
 *  3. representative  a representative photograph (preview fixtures only), labelled "Representative image".
 *  4. fallback        a neutral category symbol, or a plain package symbol when no category applies.
 * The choice is presentation only and never affects identity, comparison, pack size or substitution.
 * Every level sits in the same fixed white frame (reserved size, no layout shift), contained, never cropped,
 * transparency preserved. A failing file drops to the next level; there is never a broken-image icon.
 */
export type ProductImageSource = { src: string; kind: 'verified' | 'representative'; alt?: string } | null;
type Size = 'thumb' | 'card' | 'detail';
const FRAME: Record<Size, string> = {
  thumb: 'size-12 rounded-lg ring-1 ring-inset ring-sm-border/70',
  card: 'aspect-[4/3] w-full rounded-lg',
  detail: 'aspect-square w-full rounded-xl ring-1 ring-inset ring-sm-border/70',
};
const PX: Record<Size, number> = { thumb: 48, card: 240, detail: 520 };
const SIZES: Record<Size, string> = {
  thumb: '48px',
  card: '(min-width: 1440px) 240px, (min-width: 1024px) 22vw, (min-width: 640px) 30vw, 46vw',
  detail: '(min-width: 1024px) 520px, 90vw',
};
const ICON: Record<Size, string> = { thumb: 'size-9', card: 'h-[50%] w-auto', detail: 'h-[42%] w-auto' };
const PAD: Record<Size, string> = { thumb: 'p-0.5', card: 'p-2', detail: 'p-6' };

function Img({ src, srcSet, alt, size, priority, onFail }:
  { src: string; srcSet?: string; alt: string; size: Size; priority: boolean; onFail: () => void }) {
  const [loaded, setLoaded] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  // An image that finished loading before hydration never fires onLoad; check once on mount.
  useEffect(() => { const el = ref.current; if (el?.complete) { if (el.naturalWidth > 0) setLoaded(true); else onFail(); } // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-time check only
  }, []);
  return <>
    {!loaded && <span aria-hidden="true" className="absolute inset-0 animate-pulse bg-[#F4F5F2] motion-reduce:animate-none" />}
    {/* eslint-disable-next-line @next/next/no-img-element -- fixed frame, lazy, format-agnostic first-party assets with fallback */}
    <img ref={ref} src={src} srcSet={srcSet} sizes={srcSet ? SIZES[size] : undefined} alt={alt} width={PX[size]} height={PX[size]}
      loading={priority ? 'eager' : 'lazy'} decoding="async" fetchPriority={priority ? 'high' : 'auto'}
      onLoad={() => setLoaded(true)} onError={onFail} className={`relative h-full w-full object-contain ${PAD[size]}`} />
  </>;
}
function Badge({ children, size }: { children: string; size: Size }) {
  if (size === 'thumb') return null; // 48px thumbnails carry the label in their alt text instead.
  return <span className="pointer-events-none absolute bottom-1.5 left-1.5 rounded bg-white/90 px-1.5 py-px text-[10.5px] font-medium leading-4 text-sm-muted ring-1 ring-sm-border/80">{children}</span>;
}

export function ProductImage({ name, category, image, size = 'card', priority = false, decorative = false }:
  { name: string; category?: string | null; image?: ProductImageSource; size?: Size; priority?: boolean; decorative?: boolean }) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const [artFailed, setArtFailed] = useState(false);
  const [outlineFailed, setOutlineFailed] = useState(false);
  const frame = `relative flex items-center justify-center overflow-hidden bg-white ${FRAME[size]}`;
  const art = artFailed ? null : illustrationForProduct(name, category);
  const outline = size === 'thumb' && !outlineFailed ? outlineIconFor(name, category) : null;
  if (outline) {
    return <div className={frame} data-image-level="outline" data-illustration={outline.id}>
      {/* eslint-disable-next-line @next/next/no-img-element -- first-party 48x48 vector icon shown at 32px */}
      <img src={outline.src} alt={decorative ? '' : `${outline.label} icon for ${name}`} width={32} height={32} loading={priority ? 'eager' : 'lazy'}
        decoding="async" onError={() => setOutlineFailed(true)} className="size-8" />
    </div>;
  }
  const verified = image?.kind === 'verified' && !photoFailed ? image : null;
  if (verified) {
    return <div className={frame} data-image-level="verified">
      <Img src={verified.src} alt={verified.alt ?? name} size={size} priority={priority} onFail={() => setPhotoFailed(true)} />
    </div>;
  }
  if (art) {
    return <div className={frame} data-image-level="illustration" data-illustration={art.id}>
      <Img src={art.src} srcSet={art.srcSet} alt={`${art.alt} (representative illustration for ${name})`} size={size} priority={priority} onFail={() => setArtFailed(true)} />
      <Badge size={size}>Illustration</Badge>
    </div>;
  }
  if (image?.kind === 'representative' && !photoFailed) {
    return <div className={frame} data-image-level="representative">
      <Img src={image.src} alt={image.alt ?? `Representative image for ${name}`} size={size} priority={priority} onFail={() => setPhotoFailed(true)} />
      <Badge size={size}>Representative image</Badge>
    </div>;
  }
  const kind = illustrationFor(name, category);
  if (kind) {
    return <div className={frame} data-image-level="fallback" role="img" aria-label={`${ILLUSTRATION_LABELS[kind]} symbol for ${name}`}>
      <CategoryIllustration kind={kind} tile={false} className={`${ICON[size]} opacity-80`} />
    </div>;
  }
  return <div className={frame} data-image-level="text" role="img" aria-label={`No image for ${name}`}>
    <Package aria-hidden="true" className={size === 'thumb' ? 'size-5 text-sm-forest/50' : 'size-9 text-sm-forest/40'} strokeWidth={1.5} />
  </div>;
}
