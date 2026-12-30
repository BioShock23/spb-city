import { lerp } from '../../shared/math/scalar.ts';
import type { Sky } from '../render/time-of-day.ts';

const mixColor = (from: number[], to: number[], t: number) => from.map((channel: number, i: number) => lerp(channel, to[i], t));

const scaleColor = (color: number[], factor: number) => color.map((channel: number) => channel * factor);

export const cloudParamsByWeather = {
  clear: [1250, 2900, 0.42, 0.075, 0, 0.42, 0.6, 0],
  cloud: [1050, 3000, 0.63, 0.085, 0.25, 0.36, 0.4, 0.2],
  rain: [700, 2300, 0.74, 0.055, 0.55, 0.3, 0, 0.4],
  storm: [650, 4600, 0.67, 0.07, 0.15, 0.42, 0, 0.72],
  fog: [1250, 2500, 0.33, 0.05, 0.15, 0.36, 0.7, 0],
  snow: [700, 1800, 0.86, 0.03, 1, 0.15, 0, 0.25],
  aurora: [1500, 2600, 0.17, 0.03, 0, 0.36, 0.12, 0],
};

/** по названию времени суток: облачность и сдвиг узора */
export const cloudParamsByTimeOfDay: Record<string, [cloudParams: number[], offset: number[]]> = {
  Рассвет: [
    [1700, 2500, 0.3, 0.05, 0.2, 0.5, 1, 0],
    [41000, -9000],
  ],
  День: [
    [1250, 2900, 0.375, 0.075, 0, 0.42, 0.4, 0],
    [-23000, 17000],
  ],
  Осень: [
    [1050, 2600, 0.44, 0.07, 0.2, 0.55, 0.8, 0],
    [63000, 31000],
  ],
  'Белая ночь': [
    [1800, 2500, 0.37, 0.045, 0.65, 0.45, 0.95, 0],
    [-52000, -38000],
  ],
  Ночь: [
    [1250, 2700, 0.35, 0.06, 0.1, 0.42, 0.5, 0],
    [15000, 72000],
  ],
  'Зимний вечер': [
    [800, 1500, 0.42, 0.05, 0.8, 0.34, 0.3, 0],
    [88000, -61000],
  ],
  'Зимний день': [
    [800, 1500, 0.47, 0.05, 0.8, 0.34, 0.6, 0],
    [-77000, 54000],
  ],
};

/** пасмурный мокрый вариант пресета неба */
const makeRainySky = (preset: Sky, brightness = 1) => {
  const night = preset.night;
  const level = (night > 0.9 ? 0.035 : night > 0.2 ? 0.3 : preset.elevationDegrees < 20 ? 0.36 : 0.5) * brightness;
  return {
    ...preset,
    wet: 1,
    sun: scaleColor(preset.sun, night > 0.9 ? 0.2 : 0.07),
    zenith: mixColor(preset.zenith, [0.72 * level, 0.8 * level, 0.92 * level], 0.9),
    horizon: mixColor(preset.horizon, [0.98 * level, 1.02 * level, 1.08 * level], night > 0.9 ? 0.5 : 0.9),
    glow: scaleColor(preset.glow, 0.12),
    top: night > 0.9 ? preset.top : mixColor(preset.top, [0.98 * level, 1.06 * level, 1.2 * level], 0.8),
    bottom: night > 0.9 ? preset.bottom : mixColor(preset.bottom, [0.5 * level, 0.5 * level, 0.5 * level], 0.6),
    fog: night > 0.9 ? 0.0004 : 0.0005,
    exp: preset.exp * (night > 0.9 ? 1.05 : 1.12),
    lit: Math.max(preset.lit, 0.3),
    night: Math.max(night, preset.elevationDegrees < 20 ? 0.45 : 0.22),
    scat: 0,
    mist: preset.mist * 0.3 + 0.0004,
    key: preset.key * 0.85,
    highlightTint: [1, 1, 1],
    shadowTint: [0.95, 1, 1.07],
  };
};

const luminance = (color: number[]) => color[0] * 0.3 + color[1] * 0.59 + color[2] * 0.11;

/** как каждая погода меняет пресет неба */
export type WeatherKind = keyof typeof cloudParamsByWeather;

export const weatherSkyModifiers = {
  clear: (preset: Sky): Sky => preset,
  cloud: (preset: Sky): Sky => {
    const gray = luminance(preset.horizon);
    return {
      ...preset,
      sun: scaleColor(preset.sun, 0.5),
      glow: scaleColor(preset.glow, 0.2),
      scat: preset.scat * 0.3,
      horizon: mixColor(preset.horizon, [gray * 0.92, gray * 0.98, gray * 1.06], 0.45),
      zenith: mixColor(preset.zenith, [gray * 0.42, gray * 0.5, gray * 0.64], 0.35),
      fog: preset.fog * 1.5,
    };
  },
  rain: (preset: Sky): Sky => makeRainySky(preset),
  storm: (preset: Sky): Sky => {
    const rainy = makeRainySky(preset, preset.night > 0.9 ? 0.8 : 0.46);
    return {
      ...rainy,
      horizon: rainy.horizon.map((channel: number, i: number) => channel * [0.86, 1.02, 1.04][i]),
      night: Math.max(rainy.night, 0.55),
      lit: Math.max(rainy.lit, 0.42),
      fog: rainy.fog * 1.1,
      key: rainy.key * 0.62,
    };
  },
  fog: (preset: Sky): Sky => {
    const isNight = preset.night > 0.9;
    const gray = luminance(preset.horizon);
    const fogColor = mixColor(scaleColor([1, 1.02, 1.05], gray), preset.horizon, 0.6);
    return {
      ...preset,
      sun: scaleColor(preset.sun, isNight ? 0.6 : 0.5),
      glow: scaleColor(preset.glow, 0.8),
      zenith: mixColor(preset.zenith, scaleColor(fogColor, 0.6), 0.3),
      horizon: scaleColor(fogColor, isNight ? 1.25 : 0.95),
      top: mixColor(preset.top, scaleColor(fogColor, 1.05), 0.45),
      bottom: mixColor(preset.bottom, scaleColor(fogColor, 0.6), 0.5),
      fog: isNight ? 0.0004 : 0.00042,
      mist: isNight ? 0.024 : 0.042,
      mistHeight: 14,
      scat: Math.max(preset.scat, isNight ? 0 : 0.05),
      wet: 0.1,
      lit: Math.max(preset.lit, 0.3),
      night: Math.max(preset.night, 0.12),
    };
  },
  snow: (preset: Sky): Sky => {
    const isNight = preset.night > 0.9;
    const gray = isNight ? luminance(preset.horizon) * 1.35 : luminance(preset.horizon) * 1.08;
    const snowColor = scaleColor([0.98, 1, 1.05], gray);
    return {
      ...preset,
      sun: scaleColor(preset.sun, isNight ? 0.3 : 0.1),
      glow: scaleColor(preset.glow, 0.2),
      zenith: mixColor(preset.zenith, scaleColor(snowColor, 0.85), 0.85),
      horizon: snowColor,
      top: mixColor(preset.top, scaleColor(snowColor, 1.1), isNight ? 0.3 : 0.6),
      bottom: mixColor(preset.bottom, scaleColor(snowColor, 0.7), 0.4),
      fog: isNight ? 0.002 : 0.0021,
      mist: 0.0009,
      mistHeight: 30,
      exp: preset.exp * (isNight ? 1 : 1.3),
      highlightTint: isNight ? preset.highlightTint : [1, 1, 1.03],
      key: preset.key * (isNight ? 1 : 1.35),
      lit: Math.max(preset.lit, 0.35),
      night: Math.max(preset.night, 0.2),
    };
  },
  aurora: (preset: Sky): Sky => ({
    ...preset,
    sun: scaleColor(preset.sun, 0.4),
    zenith: mixColor(preset.zenith, [0.004, 0.012, 0.022], 0.7),
    horizon: mixColor(preset.horizon, [0.018, 0.05, 0.05], 0.6),
    top: preset.top.map((channel: number, i: number) => channel * 0.8 + [0, 0.03, 0.018][i]),
    fog: preset.fog * 0.6,
  }),
};
