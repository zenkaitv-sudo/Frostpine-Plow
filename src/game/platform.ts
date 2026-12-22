import { Capacitor } from '@capacitor/core';

/** True inside the packaged Android app (Capacitor), false in a regular browser tab. */
export const isNativeApp = Capacitor.isNativePlatform();

/** Touch-first device: the native app, or a browser whose primary pointer is a finger. */
export const isTouchDevice =
  isNativeApp ||
  (typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches);

/** " [L]"-style shortcut suffix for labels and messages on keyboard devices; touch screens get none. */
export function keyHint(key: string): string {
  return isTouchDevice ? '' : ` [${key}]`;
}
