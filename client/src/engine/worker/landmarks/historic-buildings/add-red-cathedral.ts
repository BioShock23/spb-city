import { alignToEdge } from '../famous-buildings/kit.ts';
import { DEG_TO_RAD } from '../../../shared/people/pose.ts';
import { addPediment, addWindow } from '../facade-kit/kit.ts';
import { darkGlass, gildingColor } from './kit.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

/** красный храм с белыми куполами, какой именно не ясно */
export function addRedCathedral(mesh: MeshBuilder) {
  const redWall = [126, 78, 64];
  const redShade = [100, 60, 50];
  const domeWhite = [232, 232, 228];
  const frontStart = [2684.6, 1583.2];
  const frontEnd = [2701, 1586.4];
  alignToEdge(mesh, frontStart, frontEnd);
  mesh
    .box(0, 0, -13.6, 43, 13, 21, 15, redWall)
    .box(0, 0, -12, 18, 17, 28.6, 15, redWall)
    .box(0, 0, -13.6, 44, 1, 22, 2, [120, 108, 100])
    .box(0, 12.6, -13.6, 44, 0.7, 22, 15, redShade);
  for (const z of [2.3, -26.3]) {
    mesh.addPediment(0, 17, z, 18.6, 5.2, 0.8, 15, redShade);
  }
  mesh.addPediment(0, 17, -12, 17, 4.8, 28, 15, redWall).addPediment(0, 17, -13.6, 17, 4.8, 34, 15, redWall, Math.PI / 2);
  const origin = mesh.w(0, 0);
  const heading = Math.atan2(frontEnd[1] - frontStart[1], frontEnd[0] - frontStart[0]) / DEG_TO_RAD;
  const placeAt = (x: number, z: number) => {
    mesh.at(origin[0], -origin[1], heading);
    const spot = mesh.w(x, z);
    mesh.at(spot[0], -spot[1], heading);
  };
  placeAt(0, 2.3);
  for (const x of [-5.6, 0, 5.6]) {
    addWindow(mesh, x, 3, 2.2, 5, 0, {
      r: 1.1,
      frameColor: redShade,
      uv: [2, 4],
    });
    addWindow(mesh, x, 10, x ? 1.6 : 2.4, x ? 4 : 6, 0, {
      r: x ? 0.8 : 1.2,
      frameColor: redShade,
      uv: [2, 4],
    });
  }
  for (let i = 0; i < 9; i++) {
    addPediment(mesh, (i - 4) * 1.9, 16.2, 1.9, 0.8, 0, 0.25, redShade, 1);
  }
  for (const side of [1, -1]) {
    placeAt(side * 15.2, -3.1);
    for (const x of [-4, 0, 4]) {
      for (const y of [2, 7.4]) {
        addWindow(mesh, x, y, 1.7, 3.4, 0, {
          r: 0.85,
          frameColor: redShade,
          uv: [2, 3],
        });
      }
    }
  }
  const addDomedTower = (x: number, z: number, y: number, radius: number, height: number) => {
    placeAt(x, z);
    mesh
      .lathe(
        0,
        y,
        0,
        [
          [radius, 0],
          [radius, height - 0.5],
          [radius * 1.12, height - 0.3],
          [radius * 1.12, height],
        ],
        15,
        redWall,
        {
          segments: radius > 3 ? 24 : 12,
        },
      )
      .dome(0, y + height, 0, radius * 1.06, radius * 1.05, 15, domeWhite, {
        segments: radius > 3 ? 28 : 14,
      })
      .lathe(
        0,
        y + height + radius,
        0,
        [
          [radius * 0.12, 0],
          [radius * 0.18, radius * 0.2],
          [radius * 0.04, radius * 0.35],
        ],
        11,
        gildingColor,
        {
          segments: 8,
        },
      )
      .cross(0, y + height + radius * 1.32, 0, radius * 0.3);
    const windows = radius > 3 ? 14 : 6;
    for (let i = 0; i < windows; i++) {
      const angle = ((i + 0.5) / windows) * 6.2832;
      mesh.lathe(
        0,
        y + height * 0.18,
        0,
        [
          [radius + 0.06, 0],
          [radius + 0.06, height * 0.55],
        ],
        18,
        darkGlass,
        {
          segments: 1,
          startAngle: angle - 1.1 / windows,
          arc: 2.2 / windows,
        },
      );
    }
  };
  addDomedTower(0, -13.6, 20, 7.2, 9);
  for (const sideX of [1, -1]) {
    for (const sideZ of [1, -1]) {
      addDomedTower(sideX * 8.4, -13.6 + sideZ * 8.4, 17, 2.1, 6.4);
    }
  }
  placeAt(0, -13.6);
  mesh.solid(0, 0, 43, 24);
  return mesh;
}
