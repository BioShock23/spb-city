import { PALACE } from '../../../shared/city/izhevsk-square.ts';
import { addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import { addBalustrade, addPediment } from '../facade-kit/kit.ts';
import { addBlock, addFlag, addHipRoof, addWindows, back, front, goToWall, left, right, standAt } from './kit.ts';
import type { Block, Row } from './kit.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

const OCHRE = [236, 192, 118];
const PINK_STONE = [164, 122, 114];
const WHITE = [244, 242, 236];
const ROOF = [62, 128, 98];
const STONE_TOP = 5;
const TOP = 15.4;
const ROWS: Row[] = [[1.2, 1.5, 2.6, 0.75], [6.6, 1.5, 2.9], [11.5, 1.4, 2]];

const BODY: Block = { x: 0.6, z: -9.2, width: 121, depth: 17.6, height: TOP };
const ENDS: Block[] = [-53, 54.2].map((x) => ({ x, z: -9.2, width: 14, depth: 19.6, height: TOP + 1 }));
const PORTICO: Block = { x: 4.4, z: -2, width: 17, depth: 8, height: TOP + 1 };

const dressWall = (mesh: MeshBuilder, length: number, height: number) => {
  addWallSlab(mesh, 0, -6, length + 0.3, 6 + STONE_TOP, 0, 0.25, PINK_STONE);
  for (let y = 0.7; y < STONE_TOP; y += 0.7) addWallSlab(mesh, 0, y, length + 0.3, 0.08, 0.25, 0.27, [128, 92, 86], 15, 0);
  addWallSlab(mesh, 0, STONE_TOP, length + 0.6, 0.5, 0, 0.5, WHITE);
  addWallSlab(mesh, 0, height - 0.9, length + 1, 0.9, 0, 0.8, WHITE);
};

/** Шесть или четыре белые колонны во два этажа и фронтон над ними. */
const addColumns = (mesh: MeshBuilder, width: number, count: number, reach: number, height: number) => {
  mesh.box(0, -6, reach / 2, width, 6 + STONE_TOP + 0.4, reach, 15, PINK_STONE).solid(0, reach / 2, width, reach);
  mesh.cols(-width / 2 + 0.9, reach - 0.9, width / 2 - 0.9, reach - 0.9, count, STONE_TOP + 0.4, 0.58, height - STONE_TOP - 1.3, 15, WHITE);
  mesh.box(0, height - 0.9, reach / 2, width + 0.6, 1.5, reach + 0.4, 15, WHITE);
  addPediment(mesh, 0, height + 0.6, width + 0.8, 3, -4, reach + 0.3, WHITE);
};

/** Резиденция Главы Удмуртии: охристый дворец с зелёным куполом. */
export function addPalace(mesh: MeshBuilder) {
  for (const block of [BODY, ...ENDS, PORTICO]) {
    addBlock(mesh, PALACE, block, block === BODY ? OCHRE : WHITE);
    addHipRoof(mesh, block, block === BODY ? 3.6 : 3, ROOF);
  }
  for (const side of [front, back]) {
    const length = goToWall(mesh, PALACE, BODY, side);
    dressWall(mesh, length, TOP);
    const middle = side === front ? 3.8 : -3.8;
    addWindows(mesh, -45.5, middle - 9, 11, ROWS, WHITE, 0.2);
    addWindows(mesh, middle + 9, 45.5, 11, ROWS, WHITE, 0.2);
    if (side === back) addWindows(mesh, middle - 8, middle + 8, 5, ROWS, WHITE, 0.2);
    for (const end of ENDS) {
      const width = goToWall(mesh, PALACE, end, side);
      dressWall(mesh, width, end.height);
      addWindows(mesh, -5.6, 5.6, 3, ROWS, WHITE, 0.2);
    }
  }
  for (const [end, side] of [[ENDS[0]!, left], [ENDS[1]!, right]] as const) {
    const length = goToWall(mesh, PALACE, end, side);
    dressWall(mesh, length, end.height);
    addWindows(mesh, -7.5, 7.5, 5, ROWS, WHITE, 0.2);
    addColumns(mesh, 15, 6, 2.6, end.height);
  }

  goToWall(mesh, PALACE, PORTICO, front);
  addWindows(mesh, -6.6, 6.6, 5, [[6.4, 1.6, 5.4, 0.8]], WHITE);
  addColumns(mesh, 17, 6, 6, PORTICO.height);
  for (const x of [-5.4, 0, 5.4]) addWallSlab(mesh, x, 0, 3.2, 4, 6, 6.06, [40, 34, 34]);

  standAt(mesh, PALACE);
  const [domeX, domeZ] = [PORTICO.x, -8.5];
  mesh.lathe(domeX, TOP + 1.5, domeZ, [[8.2, 0], [8.2, 3.4], [7.4, 3.6], [7.4, 7.6], [8, 7.8], [8, 8.5], [7.2, 8.6]], 15, WHITE, { segments: 28 });
  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * Math.PI * 2;
    mesh.box(domeX + Math.cos(angle) * 7.1, TOP + 5.7, domeZ + Math.sin(angle) * 7.1, 0.9, 2.8, 0.9, 18, [46, 58, 66]);
  }
  mesh.dome(domeX, TOP + 10, domeZ, 7.3, 5.4, 3, ROOF).bar(domeX, TOP + 15.2, domeZ, domeX, TOP + 21, domeZ, 0.16, 11, [202, 146, 46], 0.03);
  addFlag(mesh, domeX + 9, TOP + 1, 1, [[30, 30, 32], [245, 245, 245], [200, 36, 40]]);

  // балюстрада вдоль газона с проходом к крыльцу
  for (const [from, to] of [[-60, -10], [19, 61]] as const) {
    for (let x = from; x < to; x += 6) {
      const next = Math.min(to, x + 6);
      mesh.box(x, -1.5, 5.5, 0.7, 2.9, 0.7, 15, WHITE);
      addBalustrade(mesh, x + 0.4, next - 0.4, 0, 5.5, WHITE, 1.1, 0.6);
    }
    mesh.solid((from + to) / 2, 5.5, to - from, 0.5);
  }
}
