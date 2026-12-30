import { TV_TOWER } from '../../../shared/city/izhevsk-square.ts';
import { SUNK, standAt } from './kit.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

const RED = [142, 48, 42];
const WHITE = [196, 196, 194];
const STEEL = [74, 76, 80];

/** Пояса ствола: высота и половина ширины. Вверху решётка снова расходится под площадку. */
const BELTS = [
  [0, 6.6], [11, 5.7], [21, 5], [30, 4.4], [38, 3.9], [46, 3.4], [53, 3], [60, 2.6], [66, 2.25], [72, 1.95], [78, 1.7], [84, 1.5], [90, 1.5], [95, 2.4], [100, 5.4],
] as const;
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;

const addPlatform = (mesh: MeshBuilder, y: number, half: number) => {
  mesh.box(0, y, 0, half * 2, 0.25, half * 2, 23, STEEL);
  mesh.rail([[-half, -half], [half, -half], [half, half], [-half, half], [-half, -half]], y + 0.25, 1.1, STEEL);
};

/** Телевышка на Пушкинской, 1956 год, 110 метров: красно-белая решётка с площадкой наверху. */
export function addTvTower(mesh: MeshBuilder) {
  standAt(mesh, TV_TOWER);
  for (let i = 1; i < BELTS.length; i++) {
    const [[bottom, wide], [top, narrow]] = [BELTS[i - 1]!, BELTS[i]!];
    const color = i % 2 ? RED : WHITE;
    const leg = 0.26 - i * 0.009;
    CORNERS.forEach(([a, b], corner) => {
      const [c, d] = CORNERS[(corner + 1) % 4]!;
      mesh.bar(a * wide, bottom, b * wide, a * narrow, top, b * narrow, leg, 15, color);
      mesh.bar(a * narrow, top, b * narrow, c * narrow, top, d * narrow, 0.13, 15, color);
      mesh.bar(a * wide, bottom, b * wide, c * narrow, top, d * narrow, 0.09, 15, color);
      mesh.bar(c * wide, bottom, d * wide, a * narrow, top, b * narrow, 0.09, 15, color);
    });
  }
  for (const [a, b] of CORNERS) mesh.box(a * 6.6, -SUNK, b * 6.6, 2, SUNK + 0.7, 2, 2, [150, 146, 140]).solid(a * 6.6, b * 6.6, 2, 2);
  addPlatform(mesh, 46, 3.6);
  addPlatform(mesh, 100, 5.6);
  mesh.lathe(0, 87.4, 0, [[1.4, 0], [3.4, 0.4], [3.4, 1.7], [3.1, 1.7], [3.1, 0.6]], 23, STEEL, { segments: 16 });
  for (const [x, y, z] of [[2.9, 24, 5], [-4.6, 33, 2], [3.6, 41, 1], [-1, 56, 3], [2.6, 64, -1]] as const) mesh.box(x, y, z, 1, 2.2, 0.7, 15, WHITE);
  mesh.bar(0, 95, 0, 0, 107, 0, 0.32, 15, WHITE, 0.2).bar(0, 107, 0, 0, 110, 0, 0.12, 15, RED, 0.05);
  for (const [a, b] of CORNERS) mesh.bar(a * 5.4, 100, b * 5.4, a * 5.4, 103, b * 5.4, 0.1, 15, RED);
  mesh.dome(0, 110, 0, 0.3, 0.3, 34, [255, 60, 40], { segments: 8 });
}
