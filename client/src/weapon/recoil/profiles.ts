import type { WeaponName } from '../catalog.ts';

export type GunAxis = 'back' | 'lift' | 'side' | 'pitch' | 'yaw' | 'roll';
export type ViewAxis = 'pitch' | 'yaw' | 'roll' | 'zoom';

/** пружина: размах, частота, затухание; first и burst: сила первого выстрела и следующих */
export interface RecoilProfile extends Record<GunAxis, number[]> {
  pivot: number[];
  first: number;
  burst: number;
  view: Record<ViewAxis, number[]>;
}

export const PROFILES: Record<WeaponName, RecoilProfile> = {
  pistol: {
    pivot: [0, -0.1, 0.13], first: 1, burst: 0.85,
    back: [0.03, 38, 0.6], lift: [0.008, 26, 0.5], side: [0.003, 30, 0.5],
    pitch: [0.2, 27, 0.5], yaw: [0.03, 24, 0.45], roll: [0.05, 22, 0.4],
    view: { pitch: [0.007, 34, 0.4], yaw: [0.0025, 30, 0.4], roll: [0.006, 28, 0.35], zoom: [0.008, 30, 0.6] },
  },
  rifle: {
    pivot: [0, -0.02, 0.27], first: 1.35, burst: 0.8,
    back: [0.034, 42, 0.55], lift: [0.004, 30, 0.5], side: [0.004, 34, 0.45],
    pitch: [0.034, 32, 0.45], yaw: [0.016, 30, 0.4], roll: [0.045, 26, 0.38],
    view: { pitch: [0.0045, 40, 0.35], yaw: [0.0025, 36, 0.35], roll: [0.006, 32, 0.32], zoom: [0.008, 32, 0.6] },
  },
  shotgun: {
    pivot: [0, -0.05, 0.3], first: 1, burst: 1,
    back: [0.085, 26, 0.55], lift: [0.012, 18, 0.5], side: [0.007, 20, 0.45],
    pitch: [0.15, 18, 0.5], yaw: [0.03, 18, 0.42], roll: [0.09, 16, 0.4],
    view: { pitch: [0.024, 24, 0.4], yaw: [0.007, 22, 0.4], roll: [0.02, 20, 0.35], zoom: [0.03, 22, 0.6] },
  },
  beretta: {
    pivot: [0, -0.1, 0.13], first: 1, burst: 0.9,
    back: [0.036, 34, 0.58], lift: [0.01, 24, 0.5], side: [0.004, 28, 0.5],
    pitch: [0.27, 24, 0.5], yaw: [0.035, 22, 0.45], roll: [0.06, 20, 0.4],
    view: { pitch: [0.01, 32, 0.4], yaw: [0.003, 28, 0.4], roll: [0.008, 26, 0.35], zoom: [0.011, 28, 0.6] },
  },
  mp9: {
    pivot: [0, -0.05, 0.12], first: 1.2, burst: 0.8,
    back: [0.022, 48, 0.55], lift: [0.003, 34, 0.5], side: [0.004, 38, 0.42],
    pitch: [0.026, 36, 0.45], yaw: [0.017, 34, 0.38], roll: [0.035, 30, 0.38],
    view: { pitch: [0.0032, 44, 0.35], yaw: [0.0022, 40, 0.35], roll: [0.0045, 36, 0.32], zoom: [0.005, 34, 0.6] },
  },
  apc9: {
    pivot: [0, -0.02, 0.26], first: 1.25, burst: 0.8,
    back: [0.026, 45, 0.55], lift: [0.003, 32, 0.5], side: [0.004, 36, 0.45],
    pitch: [0.028, 34, 0.45], yaw: [0.014, 32, 0.4], roll: [0.038, 28, 0.38],
    view: { pitch: [0.0036, 42, 0.35], yaw: [0.0022, 38, 0.35], roll: [0.005, 34, 0.32], zoom: [0.006, 33, 0.6] },
  },
  scar: {
    pivot: [0, -0.02, 0.3], first: 1.3, burst: 0.9,
    back: [0.05, 34, 0.55], lift: [0.006, 26, 0.5], side: [0.005, 28, 0.45],
    pitch: [0.055, 27, 0.45], yaw: [0.022, 26, 0.4], roll: [0.06, 22, 0.38],
    view: { pitch: [0.0085, 34, 0.36], yaw: [0.004, 30, 0.36], roll: [0.01, 27, 0.33], zoom: [0.014, 28, 0.6] },
  },
  aa12: {
    pivot: [0, -0.04, 0.32], first: 1.1, burst: 0.9,
    back: [0.06, 29, 0.55], lift: [0.008, 22, 0.5], side: [0.006, 24, 0.45],
    pitch: [0.075, 22, 0.5], yaw: [0.022, 21, 0.42], roll: [0.065, 19, 0.4],
    view: { pitch: [0.013, 28, 0.4], yaw: [0.005, 25, 0.4], roll: [0.013, 23, 0.35], zoom: [0.018, 25, 0.6] },
  },
  mrad: {
    pivot: [0, -0.03, 0.36], first: 1, burst: 1,
    back: [0.1, 22, 0.58], lift: [0.014, 17, 0.52], side: [0.006, 18, 0.45],
    pitch: [0.13, 17, 0.52], yaw: [0.026, 17, 0.42], roll: [0.08, 15, 0.4],
    view: { pitch: [0.028, 21, 0.42], yaw: [0.007, 20, 0.4], roll: [0.022, 18, 0.35], zoom: [0.035, 20, 0.6] },
  },
  barrett: {
    pivot: [0, -0.03, 0.46], first: 1, burst: 1,
    back: [0.14, 18, 0.58], lift: [0.02, 15, 0.52], side: [0.01, 16, 0.45],
    pitch: [0.17, 14, 0.52], yaw: [0.035, 14, 0.42], roll: [0.12, 13, 0.4],
    view: { pitch: [0.045, 18, 0.42], yaw: [0.012, 17, 0.4], roll: [0.035, 15, 0.35], zoom: [0.055, 17, 0.6] },
  },
};
export const PUMP = {
  pull: { back: 0.02, pitch: 0.05, roll: -0.1, lift: -0.012 },
  push: { back: -0.022, pitch: -0.035, roll: 0.05, lift: 0.006 },
};
