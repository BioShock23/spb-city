// @ts-nocheck
import { vectorLength } from '../../shared/math/vector-length.ts';

export const isAtNewStationSite = (x: number, y: number) =>
  [
    [-3066, -751],
    [-3032, -713],
    [-4771, -8926],
    [-4748, -8915],
    [-2818, -6679],
    [-2806, -6687],
    [2473.5, -827.5],
    [2512, -834],
  ].some((spot) => vectorLength(spot[0] - x, spot[1] - y) < 6);
