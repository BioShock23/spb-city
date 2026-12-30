import { BENCH_TREES, MONUMENT, PERGOLA } from '../../../shared/city/izhevsk-square.ts';
import { addInscription } from '../../../shared/geometry/lettering.ts';
import { addFlatPolygon, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import { standAt } from './kit.ts';
import type { Kiosk } from '../../../shared/city/izhevsk-square.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

const STEEL = [38, 40, 43];
const WOOD = [178, 118, 62];
const CONCRETE = [150, 146, 140];

/** Стеклянный павильон в чёрной раме: вывеска, прилавок, свет внутри. */
export function addKiosk(mesh: MeshBuilder, kiosk: Kiosk) {
  const { width, depth, sign, color } = kiosk;
  standAt(mesh, kiosk).solid(0, 0, width, depth);
  mesh
    .box(0, -3, 0, width, 3.12, depth, 2, CONCRETE)
    .box(0, 0.12, -0.05, width - 0.16, 2.9, depth - 0.3, 15, [58, 66, 70])
    .box(0, 0.12, -depth / 2 + 0.1, width, 2.9, 0.2, 15, STEEL)
    .box(0, 3, 0, width + 0.5, 0.28, depth + 0.9, 15, STEEL);
  const posts = Math.max(2, Math.round(width / 2.2));
  for (let i = 0; i <= posts; i++) mesh.box(-width / 2 + (width * i) / posts, 0.12, depth / 2 - 0.08, 0.1, 2.9, 0.12, 15, STEEL);
  const front = depth / 2;
  addFlatPolygon(mesh, [[-width / 2, 0.2], [width / 2, 0.2], [width / 2, 2.4], [-width / 2, 2.4]], front - 0.14, [92, 116, 124], 18, [posts, 1], 191);
  addWallSlab(mesh, 0, 2.35, width, 0.66, front - 0.05, front + 0.14, color);
  addInscription(mesh, sign, [0, 2.48, front + 0.16], [1, 0, 0], [0, 0, 1], 0.42, 15, [255, 252, 244]);
  const hatch = Math.min(2.4, width * 0.5);
  addWallSlab(mesh, -width * 0.18, 1.1, hatch, 1.15, front - 0.12, front + 0.02, [255, 214, 150], 34);
  mesh.box(-width * 0.18, 0.95, front + 0.22, hatch + 0.3, 0.09, 0.5, 15, WOOD);
  addWallSlab(mesh, width * 0.3, 0.14, 1, 2.1, front - 0.1, front + 0.03, [30, 34, 38], 18);
}

const addRoundBench = (mesh: MeshBuilder, x: number, y: number) => {
  mesh.at(x, y).lathe(0, 0, 0, [[1.55, 0.36], [1.6, 0.36], [1.6, 0.5], [0.85, 0.5], [0.85, 0.34]], 15, WOOD, { segments: 18 });
  for (let i = 0; i < 6; i++) mesh.box(Math.cos(i * 1.047) * 1.25, -0.2, Math.sin(i * 1.047) * 1.25, 0.18, 0.56, 0.18, 15, STEEL);
  mesh.round(0, 0, 1.4);
};

const addRing = (mesh: MeshBuilder, x: number, y: number, z: number, radius: number, color: number[]) => {
  const at = (i: number) => [x + Math.cos((i / 28) * Math.PI * 2) * radius, z + Math.sin((i / 28) * Math.PI * 2) * radius] as const;
  for (let i = 0; i < 28; i++) mesh.bar(at(i)[0], y, at(i)[1], at(i + 1)[0], y, at(i + 1)[1], 0.17, 15, color);
};

/** Чёрная решётчатая галерея с красными кольцами на западном краю площади. */
export function addPergola(mesh: MeshBuilder) {
  standAt(mesh, PERGOLA);
  const [columns, rows, step, height] = [5, 4, 11, 6.4];
  const x = (i: number) => (i - (columns - 1) / 2) * step;
  const z = (i: number) => (i - (rows - 1) / 2) * step;
  for (let i = 0; i < columns; i++)
    for (let j = 0; j < rows; j++) {
      mesh.box(x(i), -1.5, z(j), 0.28, height + 1.5, 0.28, 15, STEEL).solid(x(i), z(j), 0.3, 0.3);
      if (i) mesh.box(x(i) - step / 2, height - 0.28, z(j), step, 0.28, 0.2, 15, STEEL);
      if (j) mesh.box(x(i), height - 0.28, z(j) - step / 2, 0.2, 0.28, step, 15, STEEL);
    }
  addRing(mesh, -6, height - 1.1, 2, 9, [206, 34, 32]);
  addRing(mesh, 10, height - 0.8, -4, 6, [206, 34, 32]);
}

/** «Навеки с Россией»: два бетонных пилона над прудом, наверху разведённые, как крылья. */
export function addMonument(mesh: MeshBuilder) {
  standAt(mesh, MONUMENT).solid(0, 0, 9, 6);
  mesh.box(0, -4, 0, 13, 4.5, 10, 2, [112, 74, 68]).box(0, 0.5, 0, 10, 0.5, 7, 2, [128, 90, 82]);
  for (const side of [-1, 1]) {
    for (let rib = 0; rib < 5; rib++) mesh.beam(side * 2.4 + (rib - 2) * 0.62, 1, 0, side * 2.4 + (rib - 2) * 0.62, 41, 0, 0.24, 2.3 - Math.abs(rib - 2) * 0.12, 0.24, 2.1 - Math.abs(rib - 2) * 0.12, 15, CONCRETE);
    mesh.beam(side * 2.4, 1, 0, side * 2.4, 41, 0, 1.4, 1.9, 1.4, 1.7, 15, [132, 128, 122]);
    for (let i = 0; i < 5; i++) mesh.beam(side * (2.4 + i * i * 0.07), 41 + i * 1.1, 0, side * (2.4 + (i + 1) ** 2 * 0.07), 42.1 + i * 1.1, 0, 1.4 - i * 0.22, 1.7, 1.18 - i * 0.22, 1.6, 15, CONCRETE);
  }
  for (let i = 0; i < 12; i++) mesh.box(0, 8 + i * 2.6, 0.2, 1.9, 1.6, 1.5, 23, i % 3 ? [70, 62, 48] : [120, 96, 48]);
  mesh.lathe(0, 33, 0, [[0.01, -0.9], [1.6, -0.9], [1.6, 0.9], [0.01, 0.9]], 11, [202, 146, 46], { segments: 20 });
}

export const addBenches = (mesh: MeshBuilder) => {
  for (const [x, y] of BENCH_TREES) addRoundBench(mesh, x, y);
};
