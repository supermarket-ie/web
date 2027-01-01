import { describe, expect, it } from 'vitest';
import { ACCESS_TTL_MS, createAccessCookie, decide, internalAllowlist, rewriteTarget, uiV1Mode, verifyAccessCookie } from '../rollout';
const SECRET = 'test-secret-with-enough-length';
const NOW = Date.parse('2027-01-05T10:00:00Z');
const ID = '3f1c2b9a-1111-4222-8333-944455556666';
const allow = new Set([ID]);
const base = { now: NOW, secret: SECRET, allowlist: allow };
describe('UI v1 rollout mode', () => {
  it('defaults to off for unset or unknown values', () => {
    expect(uiV1Mode({})).toBe('off');
    expect(uiV1Mode({ UI_V1_MODE: 'yes' })).toBe('off');
    expect(uiV1Mode({ UI_V1_MODE: ' Internal ' })).toBe('internal');
    expect(uiV1Mode({ UI_V1_MODE: 'on' })).toBe('on');
  });
  it('parses the internal allowlist', () => {
    expect([...internalAllowlist({ UI_V1_INTERNAL_SUBSCRIBERS: ` ${ID}, ,abc ` })]).toEqual([ID, 'abc']);
  });
});
describe('rewrite targets', () => {
  it.each([['/', '/v1'], ['/browse', '/v1/browse'], ['/browse/', '/v1/browse'], ['/browse/fresh-whole-milk-2l', '/v1/browse/fresh-whole-milk-2l']])('%s -> %s', (p, t) => expect(rewriteTarget(p)).toBe(t));
  it.each(['/list', '/dashboard', '/shop', '/browse/a/b', '/compare/supermarket-prices-ireland', '/api/agent/chat'])('%s is never rewritten', p => expect(rewriteTarget(p)).toBeNull());
});
describe('access cookie', () => {
  const cookie = createAccessCookie(ID, NOW, SECRET);
  it('verifies an authentic, unexpired, allowlisted cookie', () => expect(verifyAccessCookie(cookie, NOW + 1000, SECRET, allow)).toBe(ID));
  it('rejects expiry, tampering, a different secret and removal from the allowlist', () => {
    expect(verifyAccessCookie(cookie, NOW + ACCESS_TTL_MS + 1, SECRET, allow)).toBeNull();
    expect(verifyAccessCookie(cookie.replace(ID, 'aaaaaaaa-1111-4222-8333-944455556666'), NOW, SECRET, new Set(['aaaaaaaa-1111-4222-8333-944455556666']))).toBeNull();
    expect(verifyAccessCookie(cookie, NOW, 'another-secret-with-length', allow)).toBeNull();
    expect(verifyAccessCookie(cookie, NOW, SECRET, new Set())).toBeNull();
    expect(verifyAccessCookie(undefined, NOW, SECRET, allow)).toBeNull();
    expect(verifyAccessCookie(cookie, NOW, null, allow)).toBeNull();
  });
  it('rejects a cookie claiming an expiry beyond the maximum lifetime', () => {
    const forged = createAccessCookie(ID, NOW + 10 * ACCESS_TTL_MS, SECRET);
    expect(verifyAccessCookie(forged, NOW, SECRET, allow)).toBeNull();
  });
});
describe('rollout decision', () => {
  const cookie = createAccessCookie(ID, NOW, SECRET);
  it('off: existing interface for everyone; /v1 always refused', () => {
    expect(decide({ ...base, pathname: '/', mode: 'off', cookie })).toEqual({ action: 'pass', varyOnCookie: false });
    expect(decide({ ...base, pathname: '/v1/browse', mode: 'off' })).toEqual({ action: 'block' });
    expect(decide({ ...base, pathname: '/v1', mode: 'on' })).toEqual({ action: 'block' });
  });
  it('internal: only valid cookie holders get v1, marked personal; everyone else (including crawlers) the existing page', () => {
    expect(decide({ ...base, pathname: '/browse/x', mode: 'internal', cookie })).toEqual({ action: 'rewrite', to: '/v1/browse/x', personalised: true });
    expect(decide({ ...base, pathname: '/browse/x', mode: 'internal' })).toEqual({ action: 'pass', varyOnCookie: true });
    expect(decide({ ...base, pathname: '/browse/x', mode: 'internal', cookie: 'garbage' })).toEqual({ action: 'pass', varyOnCookie: true });
  });
  it('on: every visitor gets v1 at the same URL, not personalised', () => {
    expect(decide({ ...base, pathname: '/', mode: 'on' })).toEqual({ action: 'rewrite', to: '/v1', personalised: false });
  });
  it('never touches other paths', () => {
    expect(decide({ ...base, pathname: '/list', mode: 'on', cookie })).toEqual({ action: 'pass', varyOnCookie: false });
  });
});
