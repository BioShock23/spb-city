import { DEG_TO_RAD } from '../../../shared/people/pose.ts';
import { addStrokeText } from '../city-landmarks/kit.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';

/** Морской вокзал со стеклянными фасадами и шпилем с корабликом */
export function addSeaTerminal(mesh: MeshBuilder) {
  const whiteColor = [178, 180, 176];
  const greyColor = [150, 153, 150];
  const glassColor = [34, 40, 46];
  const towerWidth = 97.5;
  const towerDepth = 54;
  mesh.at(-4516.5, -1440, -30.9);
  mesh
    .box(9.5, 0, 3, 112, 3.3, 58, 18, glassColor)
    .box(9.5, 3.3, 3.6, 119, 1.15, 66, 15, whiteColor)
    .box(0, 0, 35.5, 96, 3.3, 6, 18, glassColor)
    .box(9.8, 3.3, 35.4, 118, 1.05, 7.4, 15, whiteColor)
    .box(5, 4.4, 0.6, 106, 2.4, 56, 18, glassColor)
    .box(5, 6.7, 0.6, 109, 1.15, 58.6, 15, whiteColor)
    .solid(9.5, 3, 112, 58);
  for (let i = 0; i < 13; i++) {
    mesh.box(-47 + i * 9.4, 0, 38.3, 0.7, 3.3, 0.7, 15, greyColor);
  }
  for (let step = 0; step < 14; step++) {
    mesh.box(24, 0 + step * 0.32, 48 - step * 0.62, 7, 0.33, 0.7, 2, [150, 148, 142]);
  }
  mesh.box(0, 7.8, 0, towerWidth - 7, 17, towerDepth - 7, 18, glassColor, 191);
  for (const [sideAngle, sideWidth, sideOffset] of [
    [0, towerWidth - 6, towerDepth / 2],
    [180, towerWidth - 6, towerDepth / 2],
    [90, towerDepth - 6, towerWidth / 2],
    [270, towerDepth - 6, towerWidth / 2],
  ]) {
    const savedX = mesh.originX;
    const savedOrigin = mesh.w(0, 0);
    const angle = sideAngle * DEG_TO_RAD;
    const heading = -30.9;
    mesh.at(-4516.5 + 0, -1440, heading);
    const sideCenter = mesh.w(Math.sin(angle) * sideOffset, Math.cos(angle) * sideOffset);
    mesh.at(sideCenter[0], -sideCenter[1], heading + sideAngle);
    for (let floor = 0; floor < 4; floor++) {
      const floorY = 14 + floor * 2.75;
      mesh.box(0, floorY, -0.9, sideWidth + 2, 1.1, 2, 15, whiteColor).box(0, floorY + 2.62, -1.1, sideWidth + 2, 0.14, 1.5, 15, greyColor);
      const bays = Math.round(sideWidth / 3.9);
      const bayWidth = sideWidth / bays;
      for (let bay = 0; bay <= bays; bay++) {
        const x = -sideWidth / 2 + bay * bayWidth;
        mesh.box(x, floorY + 1.1, -1.1, 0.22, 1.55, 1.3, 15, greyColor);
        if (bay < bays) {
          mesh
            .face(
              [
                [x + 0.1, floorY + 2.7, -0.1],
                [x + bayWidth - 0.1, floorY + 2.7, -0.1],
                [x + bayWidth - 0.55, floorY + 1.75, 0.45],
                [x + 0.55, floorY + 1.75, 0.45],
              ],
              [0, 0.5, 1],
              15,
              whiteColor,
            )
            .face(
              [
                [x + 0.1, floorY + 2.7, -0.1],
                [x + bayWidth - 0.1, floorY + 2.7, -0.1],
                [x + bayWidth - 0.55, floorY + 1.75, 0.45],
                [x + 0.55, floorY + 1.75, 0.45],
              ],
              [0, -0.5, -1],
              15,
              [92, 96, 98],
            );
        }
      }
    }
    mesh.box(0, 25, -1.2, sideWidth + 2, 0.9, 2.6, 15, whiteColor);
    const sails = Math.round(sideWidth / 7.8);
    const sailWidth = sideWidth / sails;
    for (let i = 0; i < sails; i++) {
      const sailX = -sideWidth / 2 + (i + 0.5) * sailWidth;
      const rows = [];
      for (let k = 0; k <= 5; k++) {
        const t = k / 5;
        const halfWidth = sailWidth * (0.27 + 0.23 * Math.pow(t, 0.6));
        const bulge = -1.9 + 2.5 * Math.pow(t, 1.7);
        const rowPoints = [];
        for (let j = 0; j <= 4; j++) {
          const u = j / 2 - 1;
          rowPoints.push([sailX + u * halfWidth, 9.4 + t * 4.7, bulge + (1 - u * u) * (0.35 + 0.5 * t)]);
        }
        rows.push(rowPoints);
      }
      for (let k = 0; k < 5; k++) {
        for (let j = 0; j < 4; j++) {
          mesh.face(
            [rows[k][j], rows[k][j + 1], rows[k + 1][j + 1], rows[k + 1][j]],
            [0, -0.2, 1],
            15,
            k % 2 ? whiteColor : [170, 173, 170],
          );
        }
      }
    }
  }
  mesh.at(-4516.5, -1440, -30.9).box(0, 25, 0, towerWidth - 5, 0.8, towerDepth - 5, 15, [120, 122, 120]);
  const spireX = -11.6;
  const spireZ = 24.3;
  mesh.box(spireX, 7.8, spireZ, 6.4, 30.4, 7.6, 15, [188, 188, 182]).box(spireX, 38.2, spireZ, 5, 1.8, 6, 18, glassColor);
  for (const side of [1, -1]) {
    for (const side2 of [1, -1]) {
      mesh.beam(
        spireX + side * 2.2,
        37.8,
        spireZ + side2 * 2.8,
        spireX + side * 3,
        42.2,
        spireZ + side2 * 3.6,
        0.7,
        0.5,
        0.28,
        0.2,
        15,
        [188, 188, 182],
      );
    }
  }
  for (const side of [1, -1]) {
    mesh.beam(spireX + side * 0.95, 39, spireZ, spireX + side * 0.55, 76, spireZ, 0.38, 1, 0.2, 0.4, 17, [52, 56, 60]);
  }
  for (let rungY = 44; rungY < 76; rungY += 5) {
    mesh.box(spireX, rungY, spireZ, 1.6, 0.3, 0.7, 17, [52, 56, 60]);
  }
  const goldColor = [255, 190, 70];
  const shipY = 78;
  mesh.ball(spireX, shipY, spireZ, 0.95, 0.95, 0.95, 11, goldColor, 12);
  for (const [ringRadius, isUpright] of [
    [1.45, 0],
    [1.45, 1],
  ]) {
    let previous: Vec3 | null = null;
    for (let k = 0; k <= 16; k++) {
      const angle = (k / 8) * Math.PI;
      const point: Vec3 = isUpright
        ? [spireX + Math.cos(angle) * ringRadius * 0.5, shipY + Math.sin(angle) * ringRadius, spireZ + Math.cos(angle) * ringRadius * 0.85]
        : [
            spireX + Math.cos(angle) * ringRadius,
            shipY + Math.sin(angle) * ringRadius * 0.35,
            spireZ + Math.sin(angle) * ringRadius * 0.95,
          ];
      if (previous) {
        mesh.bar(...previous, ...point, 0.1, 11, goldColor);
      }
      previous = point;
    }
  }
  mesh.beam(spireX, shipY + 1.7, spireZ, spireX, shipY + 2.3, spireZ, 0.8, 0.18, 1.1, 0.3, 11, goldColor);
  for (const offsetX of [-0.7, 0, 0.7]) {
    mesh
      .bar(spireX + offsetX, shipY + 2.3, spireZ, spireX + offsetX, shipY + 4 - Math.abs(offsetX) * 0.5, spireZ, 0.04, 11, goldColor)
      .box(spireX + offsetX, shipY + 2.6, spireZ, 0.08, 1, 0.8, 11, goldColor);
  }
  mesh
    .box(-13, 25.8, -19, 6.2, 9.2, 15, 15, whiteColor)
    .box(-13, 30.5, -19, 6.4, 1.6, 12, 18, glassColor)
    .box(-13, 35, -19, 7, 0.5, 16, 15, greyColor);
  addStrokeText(mesh, 'МОРСКОЙ ВОКЗАЛ', 22, 26.3, -26.2, 2.3, 2.75, 0.15, 19, [232, 236, 240], -1);
  mesh.box(22, 26, -25.9, 40, 0.2, 0.2, 23, [70, 74, 78]);
}
