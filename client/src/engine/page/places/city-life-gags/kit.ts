// @ts-nocheck
import { clampUnit } from '../../../shared/math/scalar.ts';

export const cityLifeNoise = (seed: number) => {
  const hashed = Math.sin(seed * 127.1 + 3.7) * 43758.5;
  return hashed - Math.floor(hashed);
};

export const cityLifePhase = (time: number, start: number, end: number) => clampUnit((time - start) / (end - start));
