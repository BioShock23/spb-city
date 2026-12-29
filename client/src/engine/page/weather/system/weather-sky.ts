// @ts-nocheck
import { weatherSkyModifiers } from '../sky.ts';

/** небо времени суток под погодой, после дождя земля ещё мокрая */
export const skyUnderWeather = (preset, kind: string, isDrying: boolean) => {
  const sky = {
    ...weatherSkyModifiers[kind](preset),
    antiSunHorizon: weatherSkyModifiers[kind]({
      ...preset,
      horizon: preset.antiSunHorizon,
    }).horizon,
  };
  return isDrying
    ? {
        ...sky,
        wet: Math.max(sky.wet, 0.75),
        elevationDegrees: Math.min(sky.elevationDegrees, preset.elevationDegrees > 30 ? 31 : 99),
      }
    : sky;
};
