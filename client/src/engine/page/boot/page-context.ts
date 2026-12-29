// @ts-nocheck
import { hooks } from '../../../game.ts';

export const queryElement = (selector: string) => document.querySelector(selector);

export let urlParams: URLSearchParams;

export const base64ToBytes = (base64: string) => {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

export let resumeState;

export function readPageContext() {
  urlParams = new URLSearchParams(location.search);
  if (!hooks.allows('return')) {
    resumeState = null;
    return;
  }
  resumeState = (() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem('spbre'));
      sessionStorage.removeItem('spbre');
      if (!saved || Date.now() - saved.at > 900000 || urlParams.get('at') || saved.x * 0 !== 0 || saved.y * 0 !== 0) {
        return null;
      }
      const restartCount = Date.now() - (saved.t0 || 0) < 180000 ? (saved.n || 0) + 1 : 1;
      return restartCount > 2
        ? null
        : {
            ...saved,
            n: restartCount,
            t0: restartCount > 1 ? saved.t0 : Date.now(),
          };
    } catch {
      return null;
    }
  })();
}
