'use client';
import { Package } from 'lucide-react';
import { useState } from 'react';
import { CategoryIllustration, ILLUSTRATION_LABELS, illustrationFor } from './CategoryIllustration';
import { ILLUSTRATION_ASSETS } from '@/lib/ui-v1/image-assets';

/**
 * Image hierarchy:
 *  1. verified       an authorised image tied to this SKU / GTIN / pack.
 *  2. representative an approved picture of the product type, labelled as representative.
 *  3. illustration   a category asset from the visual asset library (any of SVG / WebP / PNG / AVIF), or the
 *                    built-in line illustration when none is supplied.
 *  4. text-first     neutral symbol, when no category applies.
 * Every level sits in the same fixed frame (no layout shift) on a quiet neutral tile, contained, never cropped.
 * A failing file drops to the next level; there is never a broken-image icon.
 */
export type ProductImageSource = { src: string; kind: 'verified' | 'representative'; alt?: string } | null;
type Size = 'thumb' | 'card' | 'detail';

const FRAME: Record<Size, string> = {
  thumb: 'size-12 rounded-lg',
  card: 'aspect-[4/3] w-full rounded-lg',
  detail: 'aspect-square w-full rounded-xl',
};
const PX: Record<Size, number> = { thumb: 48, card: 220, detail: 520 };
const ICON: Record<Size, string> = { thumb: 'size-9', card: 'h-[54%] w-auto', detail: 'h-[46%] w-auto' };

function Img({ src, alt, size, priority, onFail }: { src: string; alt: string; size: Size; priority: boolean; onFail: () => void }) {
  const [loaded, setLoaded] = useState(false);
  return <>
    {!loaded && <span aria-hidden="true" className="absolute inset-0 animate-pulse bg-[#EEF1EC] motion-reduce:animate-none" />}
    {/* eslint-disable-next-line @next/next/no-img-element -- fixed frame, lazy, format-agnostic first-party assets with fallback */}
    <img src={src} alt={alt} width={PX[size]} height={PX[size]} loading={priority ? 'eager' : 'lazy'} decoding="async" fetchPriority={priority ? 'high' : 'auto'}
      onLoad={() => setLoaded(true)} onError={onFail} className={`relative h-full w-full object-contain ${size === 'thumb' ? 'p-1' : 'p-3'}`} />
  </>;
}

export function ProductImage({ name, category, image, size = 'card', priority = false }:
  { name: string; category?: string | null; image?: ProductImageSource; size?: Size; priority?: boolean }) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const [assetFailed, setAssetFailed] = useState(false);
  const kind = illustrationFor(name, category);
  const asset = kind ? ILLUSTRATION_ASSETS[kind] : undefined;
  const frame = `relative flex items-center justify-center overflow-hidden bg-[#F5F6F3] ${FRAME[size]}`;

  if (image && !photoFailed) {
    return <div className={`${frame} bg-white`} data-image-level={image.kind}>
      <Img src={image.src} alt={image.alt ?? (image.kind === 'verified' ? name : `Representative image for ${name}`)} size={size} priority={priority} onFail={() => setPhotoFailed(true)} />
      {image.kind === 'representative' && size !== 'thumb' &&
        <span className="absolute bottom-1.5 left-1.5 rounded bg-white/90 px-1.5 py-0.5 text-[11px] font-medium text-sm-muted ring-1 ring-sm-border">Representative image</span>}
    </div>;
  }
  if (kind && asset && !assetFailed) {
    return <div className={frame} data-image-level="illustration-asset">
      <Img src={asset} alt={`${ILLUSTRATION_LABELS[kind]} illustration for ${name}`} size={size} priority={priority} onFail={() => setAssetFailed(true)} />
    </div>;
  }
  if (kind) {
    return <div className={frame} data-image-level="illustration" role="img" aria-label={`${ILLUSTRATION_LABELS[kind]} illustration for ${name}`}>
      <CategoryIllustration kind={kind} tile={false} className={ICON[size]} />
    </div>;
  }
  return <div className={frame} data-image-level="text" role="img" aria-label={`No image for ${name}`}>
    <Package aria-hidden="true" className={size === 'thumb' ? 'size-5 text-sm-forest/60' : 'size-9 text-sm-forest/50'} strokeWidth={1.5} />
  </div>;
}
