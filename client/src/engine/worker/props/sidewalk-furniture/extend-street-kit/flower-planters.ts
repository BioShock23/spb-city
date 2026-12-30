import { flowerColors, foliageGreens } from './colors.ts';
import { localFrame } from './primitives.ts';
import type { StreetDrawing } from '../extend-street-kit.ts';

/** каменная ваза с цветами на постаменте */
export const createVase =
  ({ builder, kit, addBox, addCylinder, addFoliage }: StreetDrawing) =>
  (x: number, y: number, z: number, yaw: number, seed: number) => {
    (kit.vases ||= []).push(x, -y, z + 0.9, 0.55, seed);
    const stoneColor = seed < 0.5 ? [140, 96, 84] : [136, 134, 130];
    addBox(builder, x, y, z, yaw, 0.42, 0.42, 0.3, stoneColor);
    addCylinder(x, y, z + 0.3, 0.24, 0.15, 0.18, 10, stoneColor, 9, 0);
    addCylinder(x, y, z + 0.48, 0.16, 0.56, 0.34, 12, stoneColor, 9, 0);
    addCylinder(x, y, z + 0.82, 0.6, 0.6, 0.08, 12, stoneColor);
    addFoliage(x, y, z + 0.84, 0.42, 0.42, foliageGreens[(seed * 3) | 0], 29, seed, 7);
    for (let i = 0; i < 7; i++) {
      const angle = i * 0.898 + seed * 7;
      addFoliage(
        x + Math.cos(angle) * 0.49,
        y + Math.sin(angle) * 0.49,
        z + 0.74 + 0.06 * (i % 2),
        0.13,
        0.22,
        foliageGreens[(i + ((seed * 3) | 0)) % 3],
        29,
        seed + i,
        4,
      );
    }
    for (let i = 0; i < 7; i++) {
      const spread = Math.sqrt((i + 0.5) / 7);
      const angle = i * 2.4 + seed * 9;
      const radius = spread * 0.5;
      addFoliage(
        x + Math.cos(angle) * radius,
        y + Math.sin(angle) * radius,
        z + 1.16 - 0.3 * spread * spread,
        0.08,
        0.1,
        flowerColors[((seed * 5 + (i % 2)) % 5) | 0],
        29,
        seed + i,
        4,
      );
    }
    addCylinder(x, y, z + 0.9, 0.5, 0.25, 0.2, 8, [226, 230, 238], 30);
  };

/** прямоугольная клумба в каменном бортике */
export const createFlowerBed =
  ({ builder, kit, addBox, addFoliage }: StreetDrawing) =>
  (x: number, y: number, z: number, yaw: number, seed: number) => {
    const frame = localFrame(x, y, yaw);
    for (const along of [-1.1, 0, 1.1]) {
      (kit.vases ||= []).push(frame(along, 0)[0], -frame(along, 0)[1], z + 0.44, 0.34, seed);
    }
    addBox(builder, x, y, z, yaw, 1.7, 0.42, 0.42, [128, 124, 120]);
    addBox(builder, x, y, z + 0.42, yaw, 1.62, 0.34, 0.02, [62, 48, 36]);
    for (let i = 0; i < 9; i++) {
      const spot = frame(-1.44 + i * 0.36, 0.1 * Math.sin(i * 3 + seed * 9));
      addFoliage(...spot, z + 0.42, 0.23, 0.26, foliageGreens[i % 3], 29, seed + i, 5);
      addFoliage(spot[0], spot[1], z + 0.62, 0.13, 0.14, flowerColors[((seed * 5 + (i % 3 ? 1 : 0)) % 5) | 0], 29, seed * 3 + i, 4);
    }
    addBox(builder, x, y, z + 0.42, yaw, 1.6, 0.32, 0.12, [226, 230, 238], 30);
  };

/** круглая чаша с цветами */
export const createFlowerBowl =
  ({ kit, addCylinder, addFoliage }: StreetDrawing) =>
  (x: number, y: number, z: number, yaw: number, seed: number) => {
    for (let i = 0; i < 5; i++) {
      (kit.vases ||= []).push(x + Math.cos(i * 1.257) * 0.52, -y - Math.sin(i * 1.257) * 0.52, z + 0.6, 0.5, (seed + i * 0.13) % 1);
    }
    addCylinder(x, y, z, 0.4, 0.5, 0.14, 12, [132, 128, 124], 9, 0);
    addCylinder(x, y, z + 0.14, 0.42, 1.05, 0.42, 14, [142, 138, 132], 9, 0);
    addFoliage(x, y, z + 0.5, 0.95, 0.42, foliageGreens[0], 29, seed, 9);
    for (let i = 0; i < 13; i++) {
      const spread = Math.sqrt((i + 0.5) / 13);
      const angle = i * 2.4 + seed * 9;
      addFoliage(
        x + Math.cos(angle) * spread * 0.95,
        y + Math.sin(angle) * spread * 0.95,
        z + 0.82 - 0.34 * spread * spread,
        0.2,
        0.2,
        flowerColors[i % 4 ? 2 : 0],
        29,
        seed + i,
        5,
      );
    }
  };

/** кольцо белых цветов на земле */
export const createFlowerRing =
  ({ addFoliage }: StreetDrawing) =>
  (x: number, y: number, z: number, yaw: number, seed: number) => {
    for (let i = 0; i < 54; i++) {
      const angle = i * 0.1164 + seed;
      const radius = 2.45 + 0.17 * (i % 4);
      addFoliage(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, z + 0.02, 0.11, 0.17, flowerColors[3], 29, seed + i, 4);
    }
  };

/** кадка с деревцем */
export const createPlanter =
  ({ builder, addBox, addCylinder, addFoliage }: StreetDrawing) =>
  (x: number, y: number, z: number, yaw: number, seed: number) => {
    addBox(builder, x, y, z, yaw, 0.3, 0.3, 0.52, seed < 0.5 ? [92, 66, 46] : [60, 64, 66]);
    addCylinder(x, y, z + 0.5, 0.035, 0.03, 0.7, 5, [86, 66, 50], 9, 0);
    addFoliage(x, y, z + 1.05, 0.42, 0.8, [58, 92, 50], 9, seed, 7);
  };
