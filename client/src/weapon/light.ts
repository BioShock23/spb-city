// @ts-nocheck
import { toCamera } from '../shared/clip.ts';

/** Свет сцены в осях камеры. */
export const lightFor = (camera, { x, y, z }, { sun, top, bottom: bot }) => ({
  sun: toCamera(camera, [x, y, z]),
  sunColor: sun.map((value: number) => value * 0.2),
  sky: top.map((value: number) => value * 0.7 + 0.07),
  earth: bot.map((value: number) => value * 0.6 + 0.03),
});

export const smokeColor = ({ sky, sunColor }) =>
  sky.map((value: number, i: number) => {
    const light = value * 2.2 + sunColor[i] * 2;
    return (light / (1 + light)) ** (1 / 2.2);
  });
