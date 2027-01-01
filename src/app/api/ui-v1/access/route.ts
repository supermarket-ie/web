import { NextRequest, NextResponse } from 'next/server';
import { getSubscriberId } from '@/lib/auth';
import { ACCESS_COOKIE, ACCESS_TTL_MS, accessSecret, createAccessCookie, internalAllowlist, uiV1Mode } from '@/lib/ui-v1/rollout';
export const dynamic = 'force-dynamic';
/**
 * Internal access to the consumer UI v1 (UI_V1_MODE=internal only). The caller must already be signed in with the
 * existing magic-link session (sm_session cookie) as an allowlisted subscriber. `?revoke=1` removes access.
 * Responds 404 in any other mode so the endpoint reveals nothing when the rollout is off or complete.
 */
export function GET(req: NextRequest) {
  if (uiV1Mode() !== 'internal') return new NextResponse(null, { status: 404 });
  const home = new URL('/', req.url);
  if (req.nextUrl.searchParams.get('revoke') === '1') {
    const res = NextResponse.redirect(home, 303);
    res.cookies.set(ACCESS_COOKIE, '', { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 0 });
    res.headers.set('Cache-Control', 'private, no-store');
    return res;
  }
  const subscriberId = getSubscriberId(req.cookies.get('sm_session')?.value ?? null);
  const secret = accessSecret();
  if (!subscriberId || !secret || !internalAllowlist().has(subscriberId)) {
    return NextResponse.json({ error: 'Not available' }, { status: 403, headers: { 'Cache-Control': 'private, no-store' } });
  }
  const res = NextResponse.redirect(home, 303);
  res.cookies.set(ACCESS_COOKIE, createAccessCookie(subscriberId, Date.now(), secret), {
    httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: Math.floor(ACCESS_TTL_MS / 1000),
  });
  res.headers.set('Cache-Control', 'private, no-store');
  console.info('[ui-v1] internal access granted', { subscriber_id: subscriberId });
  return res;
}
