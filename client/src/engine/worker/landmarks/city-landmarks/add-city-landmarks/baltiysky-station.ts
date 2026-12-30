import { plasterWhite } from './colors.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** Балтийский вокзал */
export function addBaltiyskyStation(mesh: MeshBuilder) {
  mesh.at(-946.85, -3524.8, 177.2);
  const stationCream = [232, 214, 166];
  const stationRoof = [96, 108, 104];
  const stationGlass = [52, 60, 70];
  const towerSides = [
    [-1, 21.4],
    [1, -21.4],
  ];
  for (const [sign, towerX] of towerSides) {
    mesh
      .box(towerX, 8.6, -13, 13.4, 6.4, 27, 15, stationCream)
      .box(towerX, 8.2, -13, 14, 0.6, 27.6, 15, plasterWhite)
      .box(towerX, 15, -13, 14.4, 0.9, 28, 15, plasterWhite)
      .lathe(
        towerX,
        15.9,
        -13,
        [
          [1, 0],
          [0.62, 3],
        ],
        3,
        stationRoof,
        {
          segments: 4,
          flat: 1,
          startAngle: Math.PI / 4,
          scaleX: 9.6,
          scaleZ: 18.8,
        },
      )
      .box(towerX, 18.8, -13, 8.4, 0.15, 16.4, 3, stationRoof);
    for (const offset of [-4, 0, 4]) {
      mesh
        .box(towerX + offset, 10, 0.6, 1.7, 3.8, 0.2, 18, stationGlass)
        .box(towerX + offset, 9.6, 0.7, 2.3, 0.3, 0.3, 15, plasterWhite)
        .box(towerX + offset, 14, 0.7, 2.3, 0.35, 0.3, 15, plasterWhite);
    }
    for (let i = 0; i < 5; i++) {
      mesh
        .box(towerX - sign * 0 + 6.8, 10, -23 + i * 5, 0.2, 3.8, 1.6, 18, stationGlass)
        .box(towerX - 6.8, 10, -23 + i * 5, 0.2, 3.8, 1.6, 18, stationGlass);
    }
  }
  mesh
    .arch(0, 0, -1.2, 29.6, 18.4, 2.6, 24, 16, 15, stationCream)
    .box(0, 18.4, -1.2, 30.4, 0.7, 3.4, 15, plasterWhite)
    .box(0, 19.1, -1.2, 20, 1.7, 2.4, 15, stationCream)
    .box(0, 20.8, -1.2, 21, 0.6, 3.2, 15, plasterWhite)
    .box(0, 21.4, -1.2, 9, 1.4, 2.2, 15, stationCream)
    .box(0, 22.8, -1.2, 9.8, 0.5, 3, 15, plasterWhite);
  for (const side of [1, -1]) {
    mesh.box(side * 13.4, 0, 0.3, 2.2, 18.4, 0.7, 15, plasterWhite);
  }
  for (let i = 0; i < 24; i++) {
    const x = -11.5 + i;
    const vaultHeight = 4 + Math.sqrt(Math.max(0, 144 - x * x));
    mesh.box(x, 0, -1.7, 1.02, vaultHeight - 0.05, 0.12, 18, [74, 92, 108]);
  }
  for (let i = 1; i < 12; i++) {
    const angle = (i / 12) * Math.PI;
    mesh.bar(
      Math.cos(angle) * 3.4,
      4 + Math.sin(angle) * 3.4,
      -1.45,
      Math.cos(angle) * 12,
      4 + Math.sin(angle) * 12,
      -1.45,
      0.11,
      15,
      plasterWhite,
    );
  }
  for (const radius of [3.4, 7.6, 11.9]) {
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI;
      const nextAngle = ((i + 1) / 24) * Math.PI;
      mesh.bar(
        Math.cos(angle) * radius,
        4 + Math.sin(angle) * radius,
        -1.45,
        Math.cos(nextAngle) * radius,
        4 + Math.sin(nextAngle) * radius,
        -1.45,
        0.12,
        15,
        plasterWhite,
      );
    }
  }
  mesh.box(0, 3.8, -1.3, 24, 0.6, 0.5, 15, plasterWhite);
  for (let i = -3; i <= 3; i++) {
    mesh.box(i * 3.4, 0, -1.4, 0.35, 4, 0.4, 15, plasterWhite);
  }
  for (let i = -4; i <= 4; i++) {
    const halfChord = Math.sqrt(1 - (i / 4.6) ** 2) * 1.5;
    mesh.box(0, 8.2 + i * 0.33, -1.25, halfChord * 2, 0.34, 0.14, 19, [240, 234, 214]);
  }
  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * 6.2832;
    const nextAngle = ((i + 1) / 20) * 6.2832;
    mesh.bar(
      Math.cos(angle) * 1.6,
      8.35 + Math.sin(angle) * 1.6,
      -1.12,
      Math.cos(nextAngle) * 1.6,
      8.35 + Math.sin(nextAngle) * 1.6,
      -1.12,
      0.13,
      23,
      [60, 58, 54],
    );
  }
  mesh.bar(0, 8.35, -1.1, -0.6, 9, -1.1, 0.09, 17, [30, 30, 32]).bar(0, 8.35, -1.1, 0.8, 9.2, -1.1, 0.06, 17, [30, 30, 32]);
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI;
    const nextAngle = ((i + 1) / 16) * Math.PI;
    const from = [Math.cos(angle) * 14, 8.6 + Math.sin(angle) * 8.4];
    const to = [Math.cos(nextAngle) * 14, 8.6 + Math.sin(nextAngle) * 8.4];
    const midAngle = (angle + nextAngle) / 2;
    const vaultVertex = (spot: number[], z: number) =>
      mesh.addVertex(
        spot[0],
        spot[1],
        z,
        Math.cos(midAngle),
        Math.sin(midAngle),
        0,
        i > 3 && i < 12 ? 18 : 3,
        i > 3 && i < 12 ? [92, 112, 124] : stationRoof,
        spot == from ? 0 : 1,
        z,
      );
    mesh.addQuad(vaultVertex(from, -2.4), vaultVertex(from, -26), vaultVertex(to, -26), vaultVertex(to, -2.4));
    mesh.addQuad(vaultVertex(to, -2.4), vaultVertex(to, -26), vaultVertex(from, -26), vaultVertex(from, -2.4));
  }
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 16; j++) {
      const angle = (j / 16) * Math.PI;
      const nextAngle = ((j + 1) / 16) * Math.PI;
      const z = -2.6 - i * 4.6;
      mesh.bar(
        Math.cos(angle) * 14.05,
        8.6 + Math.sin(angle) * 8.45,
        z,
        Math.cos(nextAngle) * 14.05,
        8.6 + Math.sin(nextAngle) * 8.45,
        z,
        0.13,
        15,
        plasterWhite,
      );
    }
  }
  mesh.solid(0, -1.2, 29.6, 2.6);
}
