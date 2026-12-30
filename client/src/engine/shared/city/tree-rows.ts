import { gardenCarpets, gardenTreeRows } from './garden-plantings.ts';

export const treeRows = [
  [2165, 1641, 2174, 1674, 1],
  [2233, 1613, 2244, 1656, 1],
  [479, -9775, 476, -9701],
  [475, -9659, 473, -9578],
  [2252, 1664, 2268, 1724],
  [2246, 1665, 2263, 1726],
  [2178, 1684, 2194, 1744],
  [2170, 1686, 2195, 1782],
  ...gardenTreeRows,
];

export const shrubBeds = [
  ...[-9585, -9606, -9627, -9648].map((y) => [311.5, y, 1.1, 1.1]),
  ...[-9713, -9733, -9753, -9773].map((y) => [317.6, y, 1.1, 1.1]),
  ...[-9751.5, -9738.5, -9726.5, -9713].map((y) => [473, y, 1.2, 2.8]),
  ...[-9644, -9630, -9617, -9603].map((y) => [469.6, y, 1.2, 2.8]),
];

/** клумба: чаша, шар или ковёр с поворотом и размерами */
export type Flowerbed = [kind: string, x: number, y: number, angle?: number, carpetLength?: number, carpetWidth?: number];

export const flowerbeds: Flowerbed[] = [
  ...[30, 44, 58].flatMap((offset): Flowerbed[] => [
    ['bowl', 367, -9681 + offset],
    ['bowl', 367, -9681 - offset],
  ]),
  ...[-9585, -9606, -9627, -9648].map((y): Flowerbed => ['ball', 311.5, y]),
  ...[-9713, -9733, -9753, -9773].map((y): Flowerbed => ['ball', 317.6, y]),
  ['carpet', 2202.8, 1640.8, 72.3, 26.4, 8.6],
  ...gardenCarpets,
];
