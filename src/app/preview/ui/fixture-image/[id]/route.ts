import { uiPreviewEnabled } from '@/lib/ui-v1/preview-gate';

// First-party placeholder "photographs" for testing the image hierarchy (100% / 50% / failed / slow).
// They imitate no packaging and carry no brand: a neutral object on a studio backdrop, labelled as a fixture.
const TINTS = ['#D9E8D0', '#F3E3C3', '#E4DCF2', '#D6E6F2', '#F2D9D3', '#E7E2D6'];
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!uiPreviewEnabled()) return new Response('Not found', { status: 404 });
  const { id } = await params;
  if (id.startsWith('missing-')) return new Response('Not found', { status: 404 });
  const delay = Math.min(10_000, Number(new URL(request.url).searchParams.get('delay') ?? 0) || 0);
  if (delay) await new Promise(r => setTimeout(r, delay));
  let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0;
  const tint = TINTS[Math.abs(h) % TINTS.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240"><defs><radialGradient id="g" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#EEF0EC"/></radialGradient></defs>
<rect width="240" height="240" fill="url(#g)"/><ellipse cx="120" cy="196" rx="62" ry="9" fill="#000" opacity=".08"/>
<rect x="78" y="52" width="84" height="140" rx="18" fill="${tint}"/><rect x="78" y="96" width="84" height="44" fill="#fff" opacity=".55"/>
<text x="120" y="224" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#6b6b6b">Fixture image</text></svg>`;
  return new Response(svg, { headers: { 'content-type': 'image/svg+xml', 'cache-control': delay ? 'no-store' : 'private, max-age=600', 'x-robots-tag': 'noindex' } });
}
