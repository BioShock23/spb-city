// @ts-nocheck
import { clampUnit } from '../../../shared/math/scalar.ts';

export const cityLifeNoise = (seed) => {
  const hashed = Math.sin(seed * 127.1 + 3.7) * 43758.5;
  return hashed - Math.floor(hashed);
};

export const cityLifePhase = (time, start, end) => clampUnit((time - start) / (end - start));
