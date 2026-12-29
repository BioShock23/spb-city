import { weatherSkyModifiers } from '../sky.js';

/** небо времени суток под погодой, после дождя земля ещё мокрая */
export const skyUnderWeather = (preset, kind, isDrying) => {
  const sky = {
    ...weatherSkyModifiers[kind](preset),
    hr2: weatherSkyModifiers[kind]({
      ...preset,
      hor: preset.hr2,
    }).hor,
  };
  return isDrying
    ? {
        ...sky,
        wet: Math.max(sky.wet, 0.75),
        el: Math.min(sky.el, preset.el > 30 ? 31 : 99),
      }
    : sky;
};
