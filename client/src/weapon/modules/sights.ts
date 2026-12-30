import type { AimView } from '../aim.ts';

/** прицел: где его деталь относительно планки, где у него глаз и что он меняет в прицеливании */
interface Sight {
  title: string;
  back: number;
  eye: number[];
  /** во сколько раз дольше целиться, чем с голографическим */
  pace: number;
  view: Omit<AimView, 'sight' | 'time' | 'kick'> & { kick?: number };
  good: string[];
  bad: string[];
}

const DOT = { size: 0.0022, dot: 0.3, ring: 0 };

export const SIGHTS = {
  holographic: {
    title: 'Голографический', back: 0, eye: [0, 0.038, 0.009], pace: 1, good: ['приближает', 'широкий обзор'], bad: [],
    view: { window: [0.0105, 0.0095], distance: 0.15, zoom: 0.32, reticle: { size: 0.0044, dot: 0.12, ring: 1 } },
  },
  collimator: {
    title: 'Коллиматор', back: 0, eye: [0, 0.0279, 0.009], pace: 0.8, good: ['быстрее вскидывается'], bad: ['слабее приближает'],
    view: { window: [0.0068, 0.0068], distance: 0.13, zoom: 0.24, reticle: DOT },
  },
  reflex: {
    title: 'Коллиматор', back: 0, eye: [0, 0.0115, 0.002], pace: 0.9, good: ['яркая точка', 'не закрывает обзор'], bad: [],
    view: { window: [0.0062, 0.0042], distance: 0.14, zoom: 0.18, reticle: DOT },
  },
  magnifier: {
    title: 'Оптика ×3', back: 0.009, eye: [0, 0.0446, 0.0687], pace: 1.35, good: ['приближает втрое'], bad: ['дольше целиться'],
    view: { window: [0.0095, 0.0095], distance: 0.055, zoom: 0.6, kick: 0.3, reticle: null, lens: { radius: 0.0147, etched: false } },
  },
  scope: {
    title: 'Снайперский', back: 0, eye: [0, 0.0451, 0.1615], pace: 1.8, good: ['приближает впятеро'], bad: ['дольше целиться'],
    view: { window: [0.011, 0.011], distance: 0.055, zoom: 0.82, kick: 0.3, reticle: null, lens: { radius: 0.0185, etched: true } },
  },
  heavyScope: {
    title: 'Снайперский', back: 0, eye: [0, 0.0439, 0.1445], pace: 1.8, good: ['приближает впятеро'], bad: ['дольше целиться'],
    view: { window: [0.012, 0.012], distance: 0.065, zoom: 0.8, kick: 0.3, reticle: null, lens: { radius: 0.0225, etched: true } },
  },
} satisfies Record<string, Sight>;

export type SightName = keyof typeof SIGHTS;

export const IRONS_PACE = 1.1;
