import { THEATRE } from '../../../shared/city/izhevsk-square.ts';
import { addInscription } from '../../../shared/geometry/lettering.ts';
import { addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import { addBlock, back, front, goToWall, left, right, standAt } from './kit.ts';
import type { Block } from './kit.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

const LIMESTONE = [226, 215, 200];
const EDGE = [204, 192, 176];
const GLASS = [48, 64, 78];
const BRONZE = [40, 36, 34];
const STEP = [168, 164, 158];

const FOYER: Block = { x: 0, z: -4.5, width: 21, depth: 9, height: 15 };
const SIDE_FOYER: Block = { x: -1.5, z: -16, width: 44.6, depth: 15, height: 13.6 };
const HALL: Block = { x: -4.7, z: -34.5, width: 60.6, depth: 24, height: 15.6 };
const STAGE: Block = { x: -6, z: -50, width: 30, depth: 26, height: 26 };
const WORKSHOPS: Block = { x: -8, z: -60.5, width: 53, depth: 29, height: 12.5 };
const REAR: Block = { x: -13.8, z: -95, width: 61, depth: 10.5, height: 9 };

/** Узкая стена, которая выступает из фасада и держит бронзовую фигуру. */
const addFin = (mesh: MeshBuilder, x: number, height: number, reach: number, figure: number) => {
  mesh.box(x, -6, reach / 2, 0.75, height + 6, reach, 15, LIMESTONE).box(x, height, reach / 2, 1, 0.3, reach + 0.2, 15, EDGE);
  const y = height + 0.3;
  if (figure === 1) mesh.man(x, y, reach / 2, 2.5, 23, BRONZE);
  else if (figure === 2) {
    // лира
    for (const side of [-1, 1]) mesh.bar(x + side * 0.35, y, reach / 2, x + side * 0.85, y + 2.3, reach / 2, 0.13, 23, BRONZE);
    mesh.bar(x - 0.9, y + 2, reach / 2, x + 0.9, y + 2, reach / 2, 0.1, 23, BRONZE);
    for (const string of [-0.3, 0, 0.3]) mesh.bar(x + string, y + 0.2, reach / 2, x + string, y + 2, reach / 2, 0.04, 23, BRONZE);
  } else if (figure === 3) for (let pipe = 0; pipe < 5; pipe++) mesh.bar(x - 0.7 + pipe * 0.35, y, reach / 2, x - 0.7 + pipe * 0.35, y + 1.6 + pipe * 0.3, reach / 2, 0.15, 23, BRONZE);
};

const addGlassBand = (mesh: MeshBuilder, x: number, width: number, bottom: number, top: number) => {
  addWallSlab(mesh, x, bottom, width, top - bottom, 0, 0.12, GLASS, 18);
  const bars = Math.max(1, Math.round(width / 1.3));
  for (let i = 0; i <= bars; i++) addWallSlab(mesh, x - width / 2 + (width * i) / bars, bottom, 0.12, top - bottom, 0.12, 0.26, EDGE);
  for (let y = bottom + 2.6; y < top; y += 2.6) addWallSlab(mesh, x, y, width, 0.14, 0.12, 0.26, EDGE);
};

/** Театр оперы и балета имени Чайковского: светлые пилоны с бронзовыми фигурами смотрят на площадь. */
export function addTheatre(mesh: MeshBuilder) {
  for (const block of [FOYER, SIDE_FOYER, HALL, STAGE, WORKSHOPS, REAR]) {
    addBlock(mesh, THEATRE, block, LIMESTONE);
    mesh.box(block.x, block.height, block.z, block.width + 0.5, 0.35, block.depth + 0.5, 15, EDGE).box(block.x, block.height + 0.35, block.z, block.width - 0.6, 0.06, block.depth - 0.6, 4, [110, 108, 104]);
  }

  goToWall(mesh, THEATRE, FOYER, front);
  addGlassBand(mesh, 0, 20, 5.4, 14.4);
  addGlassBand(mesh, 0, 14, 0.4, 3.9);
  for (let i = 0; i < 7; i++) addFin(mesh, -10.1 + i * 3.37, 15.6, 2.7, [2, 1, 3, 1, 3, 1, 2][i]!);
  mesh.box(0, 4.1, 3.2, 24, 0.95, 6.4, 15, [238, 232, 222]);
  addInscription(mesh, 'ТЕАТР ОПЕРЫ И БАЛЕТА', [0, 4.28, 6.43], [1, 0, 0], [0, 0, 1], 0.62, 15, BRONZE);
  for (const x of [-10.6, 10.6]) mesh.box(x, -0.5, 5, 1.6, 4.6, 1.6, 15, LIMESTONE).solid(x, 5, 1.6, 1.6);
  for (let i = 0; i < 5; i++) mesh.box(0, -3, 4 + i * 0.25, 27 + (4 - i) * 0.9, 3.75 - i * 0.15, 8 + (4 - i) * 0.5, 2, STEP);

  goToWall(mesh, THEATRE, SIDE_FOYER, front);
  for (const [from, to] of [[-22.3, -9.5], [12.6, 22.3]] as const) {
    addFin(mesh, from, 14.4, 1.7, 2);
    addFin(mesh, to, 14.4, 1.7, 1);
    addFin(mesh, (from + to) / 2, 14.4, 1.7, 3);
    for (const x of [from * 0.75 + to * 0.25, from * 0.25 + to * 0.75]) addGlassBand(mesh, x, (to - from) / 2 - 2.6, 0.6, 12.8);
  }

  for (const side of [left, right]) {
    const length = goToWall(mesh, THEATRE, HALL, side);
    for (let i = 0; i < 5; i++) {
      const x = -length / 2 + (length * (i + 0.5)) / 5;
      addGlassBand(mesh, x, 2.6, 0.8, 13);
      addFin(mesh, x - length / 10, 15.6, 1.2, 0);
    }
    const back = goToWall(mesh, THEATRE, WORKSHOPS, side);
    for (let i = 0; i < 6; i++) for (const y of [1.2, 5, 8.8]) addWallSlab(mesh, -back / 2 + (back * (i + 0.5)) / 6, y, 2.4, 1.8, 0, 0.1, GLASS, 18);
  }
  const rear = goToWall(mesh, THEATRE, REAR, back);
  for (let i = 0; i < 14; i++) for (const y of [1.2, 5]) addWallSlab(mesh, -rear / 2 + (rear * (i + 0.5)) / 14, y, 1.8, 2, 0, 0.1, GLASS, 18);
  for (const side of [front, back, left, right]) {
    const length = goToWall(mesh, THEATRE, STAGE, side);
    for (let i = 0; i <= 6; i++) addWallSlab(mesh, -length / 2 + (length * i) / 6, 13, 0.5, 13, 0, 0.35, EDGE);
  }
  standAt(mesh, THEATRE);
}
