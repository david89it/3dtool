import { describe, expect, it } from 'vitest';
import { isPhoneSize } from './phoneMode';

describe('isPhoneSize', () => {
  it('treats narrow portrait screens as phones', () => {
    for (const w of [320, 360, 390, 430, 640]) expect(isPhoneSize(w, 844, true)).toBe(true);
  });
  it('treats a phone turned sideways as a phone, only on a touch screen', () => {
    expect(isPhoneSize(844, 390, true)).toBe(true);
    expect(isPhoneSize(932, 430, true)).toBe(true);
    expect(isPhoneSize(844, 390, false)).toBe(false);
  });
  it('leaves iPads and desktops alone', () => {
    expect(isPhoneSize(768, 1024, true)).toBe(false);
    expect(isPhoneSize(1024, 768, true)).toBe(false);
    expect(isPhoneSize(1180, 820, true)).toBe(false);
    expect(isPhoneSize(1440, 900, false)).toBe(false);
  });
});
