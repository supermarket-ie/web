import { createHmac, timingSafeEqual } from 'node:crypto';
/**
 * Consumer UI v1 rollout control. Server-side only (read by src/proxy.ts and the access endpoint).
 *
 * UI_V1_MODE (ECS task environment; anything else, or unset, means 'off'):
 *   off       every visitor gets the existing interface (default; production behaviour unchanged)
 *   internal  only visitors holding a valid signed access cookie get the new interface
 *   on        every visitor, including search crawlers, gets the new interface
 *
 * The new interface is served at the EXISTING URLs ("/", "/browse", "/browse/<slug>") by rewriting to the /v1 route
 * group, so URLs, canonicals and links never change. Crawlers are never treated differently from people: in 'off' and
 * 'internal' they receive what any anonymous visitor receives (the existing interface); in 'on', the new one.
 * Direct requests for /v1/... are refused so the route group is only reachable through the rewrite.
 *
 * Internal access: a signed-in subscriber whose id is in UI_V1_INTERNAL_SUBSCRIBERS visits /api/ui-v1/access, which
 * sets an httpOnly cookie `<subscriberId>.<expiresAtMs>.<hmac>` (HMAC-SHA256, key domain-separated from
 * UI_V1_ACCESS_SECRET, falling back to MAGIC_LINK_SECRET). The proxy re-checks the allowlist on every request, so
 * removing an id from the allowlist revokes access at the next deployment.
 */
export type UiV1Mode = 'off' | 'internal' | 'on';
export const ACCESS_COOKIE = 'smie_ui_v1';
export const ACCESS_TTL_MS = 14 * 24 * 3600_000;
export const V1_PREFIX = '/v1';
type Env = Record<string, string | undefined>;

export function uiV1Mode(env: Env = process.env): UiV1Mode {
  const v = env.UI_V1_MODE?.trim().toLowerCase();
  return v === 'internal' || v === 'on' ? v : 'off';
}
export function internalAllowlist(env: Env = process.env): Set<string> {
  return new Set((env.UI_V1_INTERNAL_SUBSCRIBERS ?? '').split(',').map(s => s.trim()).filter(Boolean));
}
export function accessSecret(env: Env = process.env): string | null {
  const s = env.UI_V1_ACCESS_SECRET ?? env.MAGIC_LINK_SECRET;
  return s && s.length >= 16 ? s : null;
}
const mac = (secret: string, payload: string) => createHmac('sha256', `ui-v1-access:${secret}`).update(payload).digest('base64url');

export function createAccessCookie(subscriberId: string, now: number, secret: string, ttlMs = ACCESS_TTL_MS): string {
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(subscriberId)) throw new Error('invalid subscriber id');
  const payload = `${subscriberId}.${now + ttlMs}`;
  return `${payload}.${mac(secret, payload)}`;
}
/** The subscriber id when the cookie is authentic, unexpired and still allowlisted; otherwise null. */
export function verifyAccessCookie(value: string | undefined, now: number, secret: string | null, allowlist: Set<string>): string | null {
  if (!value || !secret) return null;
  const parts = value.split('.');
  if (parts.length !== 3) return null;
  const [id, exp, sig] = parts;
  const expected = mac(secret, `${id}.${exp}`);
  const a = Buffer.from(sig), b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const expires = Number(exp);
  if (!Number.isFinite(expires) || expires <= now || expires - now > ACCESS_TTL_MS + 60_000) return null;
  return allowlist.has(id) ? id : null;
}

/** The /v1 destination for an existing URL path served by the new interface, or null. */
export function rewriteTarget(pathname: string): string | null {
  if (pathname === '/') return V1_PREFIX;
  if (pathname === '/browse' || pathname === '/browse/') return `${V1_PREFIX}/browse`;
  const m = pathname.match(/^\/browse\/([^/]+)\/?$/);
  return m ? `${V1_PREFIX}/browse/${m[1]}` : null;
}

export type RolloutDecision =
  | { action: 'rewrite'; to: string; personalised: boolean }
  | { action: 'pass'; varyOnCookie: boolean }
  | { action: 'block' };
/**
 * personalised: the response depends on this visitor's cookie, so it must not be stored by any shared cache.
 * varyOnCookie: the existing interface is being served on a path whose variant depends on the cookie.
 */
export function decide(input: { pathname: string; mode: UiV1Mode; cookie?: string; now: number; secret: string | null; allowlist: Set<string> }): RolloutDecision {
  if (input.pathname === V1_PREFIX || input.pathname.startsWith(`${V1_PREFIX}/`)) return { action: 'block' };
  const to = rewriteTarget(input.pathname);
  if (!to || input.mode === 'off') return { action: 'pass', varyOnCookie: false };
  if (input.mode === 'on') return { action: 'rewrite', to, personalised: false };
  const ok = verifyAccessCookie(input.cookie, input.now, input.secret, input.allowlist) !== null;
  return ok ? { action: 'rewrite', to, personalised: true } : { action: 'pass', varyOnCookie: true };
}
