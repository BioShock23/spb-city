import { race } from '../../../race/mode.ts';
import { hooks } from '../../../game.ts';
import type { PlayerMode } from '../player/placement.ts';

export const queryElement = <ElementType extends Element = HTMLElement>(selector: string) => document.querySelector(selector) as ElementType;

export let urlParams: URLSearchParams;

export const base64ToBytes = (base64: string) => {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

/** место игрока, которое переживает перезагрузку страницы */
export interface ResumeState {
  x: number;
  y: number;
  /** азимут в градусах */
  a: number;
  h: number;
  m: PlayerMode;
  t: string;
  at: number;
  n: number;
  t0: number;
}

export let resumeState: ResumeState | null;

export function readPageContext() {
  urlParams = new URLSearchParams(location.search);
  if (race.enabled) {
    for (const key of ['at','m','n','fl','b','car']) urlParams.delete(key);
    resumeState = null;
    return;
  }
  if (!hooks.allows('return')) {
    resumeState = null;
    return;
  }
  resumeState = (() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem('spbre')!) as ResumeState | null;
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
