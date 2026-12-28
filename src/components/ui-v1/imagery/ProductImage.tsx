'use client';
import { Package } from 'lucide-react';
import { useState } from 'react';
import { CategoryIllustration, ILLUSTRATION_LABELS, illustrationFor } from './CategoryIllustration';

/**
 * Image hierarchy:
 *  1. verified       an authorised image tied to this SKU / GTIN / pack.
 *  2. representative an approved picture of the product type, labelled as representative.
 *  3. illustration   original category illustration.
 *  4. text-first     neutral symbol with the product name, when no category applies.
 * A broken or slow image never shows a broken icon: space is reserved and failure falls back to level 3 or 4.
 * Only images marked verified or representative by the data layer reach this component; unverified URLs must not.
 */
export type ProductImageSource = { src: string; kind: 'verified' | 'representative'; alt?: string } | null;

export function ProductImage({ name, category, image, size = 'card', priority = false }:
  { name: string; category?: string | null; image?: ProductImageSource; size?: 'thumb' | 'card' | 'detail'; priority?: boolean }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const kind = illustrationFor(name, category);
  const frame = { thumb: 'size-14 rounded-xl', card: 'aspect-square w-full rounded-xl', detail: 'aspect-square w-full rounded-2xl' }[size];
  const px = { thumb: 56, card: 240, detail: 560 }[size];

  if (image && !failed) {
    return <div className={`relative overflow-hidden bg-white ${frame}`} data-image-level={image.kind}>
      {!loaded && <span aria-hidden="true" className="absolute inset-0 animate-pulse bg-sm-mint/70 motion-reduce:animate-none" />}
      {/* eslint-disable-next-line @next/next/no-img-element -- fixed-size, lazy, with a fallback on error; sources are first-party */}
      <img src={image.src} alt={image.alt ?? (image.kind === 'verified' ? name : `Representative image for ${name}`)} width={px} height={px}
        loading={priority ? 'eager' : 'lazy'} decoding="async" fetchPriority={priority ? 'high' : 'auto'}
        onLoad={() => setLoaded(true)} onError={() => setFailed(true)} className="h-full w-full object-contain p-2" />
      {image.kind === 'representative' && size !== 'thumb' &&
        <span className="absolute bottom-2 left-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-sm-muted ring-1 ring-sm-border">Representative image</span>}
    </div>;
  }
  if (kind) {
    return <div className={`overflow-hidden ${frame}`} data-image-level="illustration" role="img" aria-label={`${ILLUSTRATION_LABELS[kind]} illustration for ${name}`}>
      <CategoryIllustration kind={kind} className="h-full w-full" />
    </div>;
  }
  return <div className={`flex flex-col items-center justify-center gap-1 bg-[#F4F6F1] text-center ${frame}`} data-image-level="text" role="img" aria-label={`No image for ${name}`}>
    <Package aria-hidden="true" className={size === 'thumb' ? 'size-5 text-sm-forest/70' : 'size-8 text-sm-forest/70'} strokeWidth={1.5} />
    {size !== 'thumb' && <span className="line-clamp-2 px-3 text-sm font-semibold text-sm-forest">{name}</span>}
  </div>;
}
