import { describe, expect, it } from 'vitest';
import { isLocalHost, uiPreviewEnabled } from '../preview-gate';
describe('UI preview gate', () => {
  it('is off in production, with no APP_ENV, or without the flag', () => {
    expect(uiPreviewEnabled({ SMIE_UI_PREVIEW: '1', APP_ENV: 'production' })).toBe(false);
    expect(uiPreviewEnabled({ SMIE_UI_PREVIEW: '1' })).toBe(false);
    expect(uiPreviewEnabled({ APP_ENV: 'preview' })).toBe(false);
    expect(uiPreviewEnabled({ SMIE_UI_PREVIEW: 'true', APP_ENV: 'preview' })).toBe(false);
  });
  it('is on only with the flag in development or preview', () => {
    expect(uiPreviewEnabled({ SMIE_UI_PREVIEW: '1', APP_ENV: 'development' })).toBe(true);
    expect(uiPreviewEnabled({ SMIE_UI_PREVIEW: '1', APP_ENV: 'preview' })).toBe(true);
  });
  it('the showcase host check accepts only this machine', () => {
    expect(['localhost:3200', '127.0.0.1', '[::1]:3000'].every(isLocalHost)).toBe(true);
    expect(['www.supermarket.ie', 'aws-preview.supermarket.ie', 'localhost.evil.com', '', null].some(h => isLocalHost(h))).toBe(false);
  });
});
