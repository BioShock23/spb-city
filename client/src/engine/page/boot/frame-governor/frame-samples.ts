import type { FrameSamples, Governor } from './governor-state.ts';

/** серединное значение, для пустого списка 0 */
export const median = (samples: number[]) => {
  if (!samples.length) {
    return 0;
  }
  const sorted = samples.slice().sort((a: number, b: number) => a - b);
  return sorted[sorted.length >> 1];
};

/** добавляет замер и забывает самый старый, если их больше limit */
export const pushLimited = (samples: number[], sample: number, limit: number) => {
  samples.push(sample);
  if (samples.length > limit) {
    samples.shift();
  }
};

export const sumOf = (samples: number[]) => samples.reduce((sum, ms) => sum + ms, 0);

/** большинство кадров длится столько, сколько на экране с 30 кадрами в секунду */
export const isMostly30 = (samples: number[], share = 0.7) => samples.filter((ms: number) => ms > 29 && ms < 38).length > samples.length * share;

/** серединное время видеокарты, 0 пока замеров мало */
export const gpuMedian = (samples: FrameSamples) => (samples.gpu.length > 5 ? median(samples.gpu) : 0);

/** забывает замеры после перемены настроек и пропускает кадры, пока картинка устаканивается */
export const discardSamples = (governor: Governor, pauseMs: number) => {
  const { samples } = governor;
  samples.window.length = samples.gpu.length = samples.cpu.length = 0;
  samples.windowMs = samples.goodWindows = samples.badWindows = 0;
  samples.ignoreUntil = performance.now() + pauseMs;
};

export const clearWindow = (samples: FrameSamples) => {
  samples.window.length = 0;
  samples.windowMs = samples.badWindows = samples.goodWindows = 0;
};
