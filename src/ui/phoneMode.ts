// Phone viewer mode: on a phone the app is a viewer (3D fills the screen, no editing).
// One shared definition, so the shell, the 3D view and the quality setting agree.
//
// A phone is any screen up to PHONE_MAX_PX wide, or a touch screen turned sideways
// (short side under 500 px, long side under 940 px). iPads (768+) and desktops are unaffected.

import { create } from 'zustand';

export const PHONE_MAX_PX = 640;
const LANDSCAPE_MAX_H = 500;
const LANDSCAPE_MAX_W = 940;

export const PHONE_QUERY = `(max-width: ${PHONE_MAX_PX}px), (pointer: coarse) and (max-height: ${LANDSCAPE_MAX_H}px) and (max-width: ${LANDSCAPE_MAX_W}px)`;

/** The rule, as a pure function of the window size and whether the main pointer is a finger. */
export function isPhoneSize(width: number, height: number, coarse: boolean): boolean {
  if (width <= PHONE_MAX_PX) return true;
  return coarse && height <= LANDSCAPE_MAX_H && width <= LANDSCAPE_MAX_W;
}

/** True now (no store needed; for non-React code such as the quality setting). */
export function isPhoneNow(): boolean {
  try {
    return window.matchMedia(PHONE_QUERY).matches;
  } catch {
    return false;
  }
}

interface PhoneState {
  phone: boolean;
  setPhone: (p: boolean) => void;
}

export const usePhone = create<PhoneState>()((set) => ({
  phone: isPhoneNow(),
  setPhone: (phone) => set({ phone }),
}));

/** Follow the window as it turns or resizes. Call once, from the app. */
export function watchPhone(): () => void {
  try {
    const mq = window.matchMedia(PHONE_QUERY);
    const on = () => usePhone.getState().setPhone(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  } catch {
    return () => {};
  }
}
