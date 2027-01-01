import { NextResponse, type NextRequest } from 'next/server';
import { ACCESS_COOKIE, accessSecret, decide, internalAllowlist, uiV1Mode } from '@/lib/ui-v1/rollout';
/**
 * Consumer UI v1 rollout (see src/lib/ui-v1/rollout.ts). With UI_V1_MODE unset or 'off' (the default), every
 * matched request passes through untouched, apart from direct /v1 requests, which are always refused.
 */
export function proxy(request: NextRequest) {
  const decision = decide({
    pathname: request.nextUrl.pathname,
    mode: uiV1Mode(),
    cookie: request.cookies.get(ACCESS_COOKIE)?.value,
    now: Date.now(),
    secret: accessSecret(),
    allowlist: internalAllowlist(),
  });
  if (decision.action === 'block') {
    // Not reachable directly: render the normal 404 page.
    return NextResponse.rewrite(new URL('/__ui-v1-not-found', request.url), { status: 404 });
  }
  if (decision.action === 'pass') {
    const res = NextResponse.next();
    // In 'internal' mode the same URL has two variants; tell any cache that the cookie matters.
    if (decision.varyOnCookie) res.headers.set('Vary', 'Cookie');
    return res;
  }
  const url = request.nextUrl.clone();
  url.pathname = decision.to;
  const res = NextResponse.rewrite(url);
  res.headers.set('x-smie-ui', 'v1');
  if (decision.personalised) {
    // Only this visitor may see this response: never store it in a shared cache.
    res.headers.set('Cache-Control', 'private, no-store');
    res.headers.set('Vary', 'Cookie');
  }
  return res;
}
export const config = {
  matcher: ['/', '/browse', '/browse/:slug*', '/v1', '/v1/:path*'],
};
