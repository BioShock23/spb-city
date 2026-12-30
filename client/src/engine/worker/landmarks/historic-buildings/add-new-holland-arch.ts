import { addFlatPolygon, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import { addRoundPanel, darkGlass } from './kit.ts';
import { archOutline } from '../facade-kit/kit.ts';
import { alignToEdge } from '../famous-buildings/kit.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

/** арка Новой Голландии и кирпичные корпуса по бокам */
export function addNewHollandArch(mesh: MeshBuilder) {
  const brick = [132, 82, 68];
  const stone = [128, 120, 112];
  const darkBrick = [104, 62, 52];
  mesh.at(-1403.2, -1190.6, -17.9);
  mesh.arch(0, -2.4, -2, 16.6, 24.8, 13, 8.4, 18.6, 15, brick, {
    in: [118, 68, 56],
  });
  for (const [offset, side] of [
    [4.5, 1],
    [-8.5, -1],
  ]) {
    const heading = -17.9 + (side > 0 ? 0 : 180);
    mesh.at(-1403.2, -1190.6, -17.9);
    const point = mesh.w(0, offset);
    mesh.at(point[0], -point[1], heading);
    for (let i = 0; i <= 14; i++) {
      const angle = (i / 15) * Math.PI;
      const nextAngle = ((i + 1) / 15) * Math.PI;
      const innerRadius = 4.25;
      const outerRadius = 5.05;
      const springY = 12;
      addFlatPolygon(
        mesh,
        [
          [Math.cos(angle) * innerRadius, springY + Math.sin(angle) * innerRadius],
          [Math.cos(angle) * outerRadius, springY + Math.sin(angle) * outerRadius],
          [Math.cos(nextAngle) * outerRadius, springY + Math.sin(nextAngle) * outerRadius],
          [Math.cos(nextAngle) * innerRadius, springY + Math.sin(nextAngle) * innerRadius],
        ],
        0.12,
        [170, 152, 118],
      );
    }
    addWallSlab(mesh, 0, 16.1, 0.9, 1.3, 0, 0.4, [170, 152, 118]);
    for (const side of [1, -1]) {
      for (const x of [6, 10.2]) {
        mesh.col(side * x, -0.2, 1.5, 0.95, 17, 16, stone);
      }
      addWallSlab(mesh, side * 8.1, -2.6, 6.6, 2.4, -2, 2.8, [150, 140, 130], 2);
      if (side) {
        addWallSlab(mesh, side * 9.4, -0.2, 8.8, 20.6, -4.6, 0.1, brick);
      }
      addRoundPanel(mesh, side * 8.1, 13, 0.14, 1.05, stone);
      addRoundPanel(mesh, side * 8.1, 13, 0.18, 0.8, darkBrick);
      addFlatPolygon(mesh, archOutline(side * 8.1, 4, 1.7, 4, 0.85), 0.14, darkBrick);
      addWallSlab(mesh, side * 8.1, 9.4, 3, 0.35, 0, 0.4, stone);
      mesh.col(side * 4.9, -0.2, 0.6, 0.4, 11.4, 16, stone);
      addWallSlab(mesh, side * 4.75, 11.2, 1.7, 0.7, -0.4, 1.3, stone, 2);
      addWallSlab(mesh, side * 8.1, 16.8, 6.9, 0.8, -1.5, 2.7, stone, 2);
      addWallSlab(mesh, side * 8.1, 17.6, 6.6, 2.4, -1.5, 2.5, brick);
      for (const x of [-2.4, 0, 2.4]) {
        addWallSlab(mesh, side * 8.1 + x, 17.6, 1, 2.4, 2.4, 2.62, stone);
      }
      addWallSlab(mesh, side * 8.1, 20, 8, 0.8, -1.5, 3.4, stone, 2);
      addWallSlab(mesh, side * 8.1, 20.8, 6.8, 1.5, -1.5, 2.6, brick);
      addWallSlab(mesh, side * 8.1, 22.3, 7.2, 0.4, -1.5, 2.9, stone, 2);
    }
    if (side > 0) {
      addWallSlab(mesh, 15.2, -0.2, 3.2, 20.6, -4.6, -0.05, brick);
    }
    addWallSlab(mesh, 0, 17.6, 9.6, 0.3, -0.5, 0.5, stone, 2);
    for (const x of [-3.6, -1.2, 1.2, 3.6]) {
      addWallSlab(mesh, x, 17.9, 0.9, 2.1, 0, 0.3, stone);
    }
    addWallSlab(mesh, 0, 20, 9.6, 0.8, -0.5, 1.3, stone, 2);
  }
  for (const [from, to] of [
    [
      [-1524, -1136.6],
      [-1415.4, -1187.4],
    ],
    [
      [-1387.4, -1196.6],
      [-1264.8, -1215.4],
    ],
  ]) {
    const wallLength = alignToEdge(mesh, from, to);
    const count = Math.round(wallLength / 8.6);
    const bayWidth = wallLength / count;
    addWallSlab(mesh, 0, 0, wallLength, 19.6, -0.1, 0.3, brick);
    addWallSlab(mesh, 0, 0, wallLength, 1.1, 0.2, 0.5, [150, 140, 130], 2);
    addWallSlab(mesh, 0, 18.6, wallLength, 0.5, 0.2, 0.7, darkBrick);
    addWallSlab(mesh, 0, 19.5, wallLength + 0.4, 0.6, -0.3, 1, brick);
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5 - count / 2) * bayWidth;
      addFlatPolygon(mesh, archOutline(x, 1.4, 6, 14.8, 3, 8), 0.34, darkBrick);
      addFlatPolygon(mesh, archOutline(x, 1.4, 5.2, 14.4, 2.6, 8), 0.38, darkGlass, 18, [5, 12]);
      for (const y of [5.4, 10.2]) {
        addWallSlab(mesh, x, y, 5.2, 0.9, 0.36, 0.46, brick);
      }
      for (const side of [1, -1]) {
        addWallSlab(mesh, x + side * 0.95, 1.4, 0.5, 12.2, 0.36, 0.44, brick, 15, 1);
      }
      addWallSlab(mesh, x - bayWidth / 2, 1.1, 1, 17.5, 0.25, 0.42, [124, 76, 63], 15, 1);
    }
  }
  return mesh;
}
