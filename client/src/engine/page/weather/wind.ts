// @ts-nocheck
export const windSample = {
  x: 0,
  y: 0,
  gust: 0,
  speed: 0,
};

let windBaseSpeed = 3.1;

let windGustSpeed = 3.4;

const WIND_DIR_X = 0.86;

const WIND_DIR_Y = 0.51;

export function setWindStrength(wetness: number, isFlood: number, isStorm = 0) {
  windBaseSpeed = 3.1 + wetness * 2.4 + isFlood * 4 + isStorm * 1.8;
  windGustSpeed = 3.4 + wetness * 4.4 + isFlood * 6 + isStorm * 4;
}

/** ветер в точке и времени с порывами */
export function sampleWind(x: number, y: number, time: number) {
  const along = x * WIND_DIR_X + y * WIND_DIR_Y;
  const across = -x * WIND_DIR_Y + y * WIND_DIR_X;
  const longWave = Math.sin(along * 0.052 - time * 0.46 + Math.sin(across * 0.021 + time * 0.11) * 1.7);
  const slowWave = Math.sin(along * 0.021 - time * 0.173 + across * 0.013 + 1.3);
  const ripple = Math.sin(along * 0.31 - time * 2.3 + across * 0.17);
  let gust = Math.max(0, longWave * 0.62 + slowWave * 0.55 + 0.05);
  gust = gust > 1 ? 1 : gust;
  const speed = windBaseSpeed * (0.55 + 0.25 * slowWave) + windGustSpeed * gust * gust * 1.5 + ripple * 0.35 * (1 + gust);
  const swing = Math.sin(across * 0.034 + time * 0.23) * 0.42 + ripple * 0.07 * (1 + gust);
  const cosSwing = Math.cos(swing);
  const sinSwing = Math.sin(swing);
  windSample.x = (WIND_DIR_X * cosSwing - WIND_DIR_Y * sinSwing) * speed;
  windSample.y = (WIND_DIR_Y * cosSwing + WIND_DIR_X * sinSwing) * speed;
  windSample.gust = gust;
  windSample.speed = speed;
  return windSample;
}
