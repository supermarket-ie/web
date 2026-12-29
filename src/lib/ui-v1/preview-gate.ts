/**
 * The consumer UI v1 preview is reachable only when BOTH are true:
 *  - SMIE_UI_PREVIEW=1 (server runtime env, never set in production task definitions), and
 *  - APP_ENV is development or preview (production and unset APP_ENV are refused).
 * Everything else gets a 404, so production behaviour is unchanged.
 */
export function uiPreviewEnabled(env: Record<string, string | undefined> = process.env): boolean {
  const appEnv = env.APP_ENV?.trim();
  return env.SMIE_UI_PREVIEW === '1' && (appEnv === 'development' || appEnv === 'preview');
}

/** The component showcase is additionally limited to requests addressed to this machine. */
export function isLocalHost(host: string | null | undefined): boolean {
  const name = (host ?? '').toLowerCase().replace(/:\d+$/, '');
  return name === 'localhost' || name === '127.0.0.1' || name === '[::1]';
}

export const PREVIEW_BASE = '/preview/ui';

/** The request's clock, read once per server render (kept out of component bodies). */
export const requestTime = () => Date.now();
