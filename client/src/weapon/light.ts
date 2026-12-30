import { toCamera } from '../shared/clip.ts';
import type { Sky } from '../engine/page/render/time-of-day.ts';
import type { CameraMatrices } from '../shared/clip.ts';

export type GunLight = ReturnType<typeof lightFor>;

/** Свет сцены в осях камеры. */
export const lightFor = (camera: CameraMatrices, { x, y, z }: { x: number; y: number; z: number }, { sun, top, bottom: bot }: Pick<Sky, 'sun' | 'top' | 'bottom'>) => ({
  sun: toCamera(camera, [x, y, z]),
  sunColor: sun.map((value: number) => value * 0.2),
  sky: top.map((value: number) => value * 0.7 + 0.07),
  earth: bot.map((value: number) => value * 0.6 + 0.03),
});

export const smokeColor = ({ sky, sunColor }: Pick<GunLight, 'sky' | 'sunColor'>) =>
  sky.map((value: number, i: number) => {
    const light = value * 2.2 + sunColor[i] * 2;
    return (light / (1 + light)) ** (1 / 2.2);
  });
