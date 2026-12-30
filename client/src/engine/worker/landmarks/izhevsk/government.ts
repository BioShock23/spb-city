import { GOVERNMENT } from '../../../shared/city/izhevsk-square.ts';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import { addBalustrade } from '../facade-kit/kit.ts';
import { addBlock, addFlag, addWindows, back, front, goToWall, left, right, standAt } from './kit.ts';
import type { Block, Row } from './kit.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

const CREAM = [236, 228, 206];
const BLUE_STONE = [178, 194, 202];
const WHITE = [240, 238, 230];
const BRONZE_GLASS = [70, 48, 34];
const HEIGHT = 18.5;
const STONE_TOP = 8.4;
const ROWS: Row[] = [[1.4, 1.7, 2.1], [5.2, 1.7, 2.1], [9.6, 1.7, 2.3], [13.6, 1.7, 2.2]];

const MAIN: Block = { x: 0, z: -9, width: 73.4, depth: 18, height: HEIGHT };
const WINGS: Block[] = [-28.8, 28.8].map((x) => ({ x, z: -32, width: 15.9, depth: 30, height: HEIGHT }));
const CENTER: Block = { x: 0, z: -1.2, width: 24, depth: 4, height: HEIGHT + 3.4 };

const dressWall = (mesh: MeshBuilder, length: number) => {
  addWallSlab(mesh, 0, -6, length, 6 + STONE_TOP, 0, 0.18, BLUE_STONE);
  for (let y = 0.9; y < STONE_TOP; y += 0.95) addWallSlab(mesh, 0, y, length, 0.09, 0.18, 0.2, [146, 162, 172], 15, 0);
  addWallSlab(mesh, 0, STONE_TOP, length + 0.4, 0.45, 0, 0.5, WHITE);
  addWallSlab(mesh, 0, HEIGHT - 1.3, length + 0.6, 0.35, 0, 0.45, WHITE);
  addWallSlab(mesh, 0, HEIGHT - 0.5, length + 1.2, 0.5, 0, 0.9, WHITE);
  addBalustrade(mesh, -length / 2, length / 2, HEIGHT, 0.2, WHITE, 1.1, 0.9);
};

/** Герб республики: белый круг и лебедь с красными и чёрными крыльями. */
const addEmblem = (mesh: MeshBuilder, y: number, z: number) => {
  addMedallion(mesh, 0, y, z, 1.75, 1.75, [250, 250, 248], 0.12, 20);
  addFlatPolygon(mesh, [[0, y - 1.2], [0.35, y - 0.3], [1.15, y + 0.75], [0.3, y + 0.35], [0, y + 0.6]], z + 0.16, [30, 30, 32]);
  addFlatPolygon(mesh, [[0, y - 1.2], [0, y + 0.6], [-0.3, y + 0.35], [-1.15, y + 0.75], [-0.35, y - 0.3]], z + 0.16, [196, 32, 36]);
};

/** Дом Правительства Удмуртии: замыкает площадь с востока. */
export function addGovernment(mesh: MeshBuilder) {
  for (const block of [MAIN, ...WINGS, CENTER]) addBlock(mesh, GOVERNMENT, block, CREAM);

  const length = goToWall(mesh, GOVERNMENT, MAIN, front);
  dressWall(mesh, length);
  for (const side of [-1, 1]) {
    addWindows(mesh, side * 12.4, side * 27.6, 5, ROWS, WHITE, 0.18);
    for (let i = 0; i <= 5; i++) addWallSlab(mesh, side * (12.4 + i * 3.04), STONE_TOP + 0.4, 0.62, HEIGHT - STONE_TOP - 1.7, 0, 0.42, WHITE);
    // лестничные клетки: стекло во всю высоту между глухими углами
    addWallSlab(mesh, side * 29.6, 0.8, 2.7, HEIGHT - 2.4, 0.1, 0.24, BRONZE_GLASS, 18);
    for (let y = 2.4; y < HEIGHT - 2; y += 1.5) addWallSlab(mesh, side * 29.6, y, 2.7, 0.12, 0.24, 0.34, WHITE);
  }

  goToWall(mesh, GOVERNMENT, CENTER, front);
  addWallSlab(mesh, 0, -6, CENTER.width, 6 + STONE_TOP, 0, 0.18, BLUE_STONE);
  addWindows(mesh, -11.4, 11.4, 7, [[5.2, 1.7, 2.1], [9.6, 1.7, 2.3], [13.6, 1.7, 3, 0.85]], WHITE, 0.18);
  for (let i = 0; i <= 7; i++) addWallSlab(mesh, -11.4 + i * 3.257, STONE_TOP + 0.3, 0.6, HEIGHT - STONE_TOP + 0.2, 0, 0.55, WHITE);
  addWallSlab(mesh, 0, STONE_TOP, CENTER.width + 0.4, 0.4, 0, 0.6, WHITE);
  addWallSlab(mesh, 0, CENTER.height - 0.6, CENTER.width + 0.8, 0.6, -0.3, 0.8, WHITE);
  addWallSlab(mesh, 0, CENTER.height, 8.5, 1.2, -1, 0.6, CREAM);
  addEmblem(mesh, HEIGHT + 1.1, 0.62);

  mesh.box(0, 4.1, 2.6, 17, 0.7, 5.6, 15, WHITE).box(0, -6, 2.4, 19, 6.35, 6.4, 2, [150, 146, 140]);
  mesh.box(0, 0.3, 0.3, 14, 3.5, 0.4, 18, [44, 50, 56]);
  for (const x of [-8, -4.8, 4.8, 8]) mesh.box(x, 0.3, 4.8, 0.8, 3.9, 0.8, 2, [120, 74, 66]).solid(x, 4.8, 0.8, 0.8);
  addFlag(mesh, -3.4, CENTER.height, -1.5, [[245, 245, 245], [40, 70, 160], [200, 36, 40]]);
  addFlag(mesh, 3, CENTER.height, -1.5, [[30, 30, 32], [245, 245, 245], [200, 36, 40]]);

  for (const [i, wing] of WINGS.entries()) {
    const outer = { ...wing, z: (wing.z + MAIN.z) / 2 - 3.5, depth: 47 };
    for (const [block, side] of [[outer, i ? right : left], [wing, back]] as const) {
      const wall = goToWall(mesh, GOVERNMENT, block, side);
      dressWall(mesh, wall);
      addWindows(mesh, -wall / 2 + 1, wall / 2 - 1, Math.round(wall / 3.4), ROWS, WHITE, 0.18);
    }
  }
  goToWall(mesh, GOVERNMENT, MAIN, back);
  addWindows(mesh, -20, 20, 12, ROWS, WHITE);
  standAt(mesh, GOVERNMENT);
}
