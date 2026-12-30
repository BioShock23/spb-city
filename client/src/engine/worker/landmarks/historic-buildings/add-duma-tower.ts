import { forEachTowerFace } from './kit.ts';
import { addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import { addPediment, addWindow } from '../facade-kit/kit.ts';
import { addClockFace } from '../famous-buildings/kit.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

const stoneTrim = [230, 222, 206];

/** пятигранная башня Городской думы с сигнальной мачтой */
export function addDumaTower(mesh: MeshBuilder) {
  const brickRed = [168, 58, 44];
  const rotation = -0.42;
  const addBelt = (radius: number, y: number, profile: number[][]) =>
    mesh.lathe(
      0,
      y,
      0,
      profile.map(([out, rise]) => [radius + out, rise]),
      15,
      stoneTrim,
      {
        segments: 5,
        flat: 1,
        startAngle: rotation,
      },
    );
  mesh.at(769.1, -484.1, 0);
  let tierY = 0;
  for (const [tierRadius, tierHeight, tier] of [
    [6, 14.5, 0],
    [5.6, 9, 1],
    [5.2, 8.2, 2],
    [3.7, 6.6, 3],
  ]) {
    mesh.at(769.1, -484.1, 0);
    mesh.lathe(
      0,
      tierY,
      0,
      [
        [tierRadius, 0],
        [tierRadius, tierHeight],
      ],
      15,
      brickRed,
      {
        segments: 5,
        flat: 1,
        startAngle: rotation,
      },
    );
    addBelt(tierRadius, tierY + tierHeight - 0.9, [
      [0.02, 0],
      [0.3, 0.25],
      [0.3, 0.5],
      [0.85, 0.75],
      [0.85, 1.05],
      [0, 1.1],
    ]);
    addBelt(tierRadius, tierY, [
      [0.28, 0],
      [0.28, 0.8],
      [0.05, 0.95],
    ]);
    forEachTowerFace(mesh, 769.1, -484.1, 5, tierRadius, rotation, (faceWidth: number) => {
      for (const side of [1, -1]) {
        addWallSlab(mesh, side * (faceWidth / 2 - 0.38), tierY + 0.8, 0.76, tierHeight - 1.7, -0.05, 0.17, stoneTrim, 15, 1);
      }
      const levelY = (offset: number) => tierY + offset;
      if (tier == 0) {
        for (const height of [1.2, 6, 10.2]) {
          for (const x of [-1.35, 1.35]) {
            addWindow(mesh, x, levelY(height), 1.25, height > 9 ? 2.2 : 2.9, 0, {
              frameColor: stoneTrim,
              uv: [2, 4],
              r: height > 9 ? 0.6 : 0,
              frameWidth: 0.22,
            });
          }
        }
        addWallSlab(mesh, 0, levelY(4.9), faceWidth, 0.4, 0, 0.25, stoneTrim);
      }
      if (tier == 1) {
        for (const x of [-1.25, 1.25]) {
          addWindow(mesh, x, levelY(2), 1.2, 3.6, 0, {
            frameColor: stoneTrim,
            uv: [2, 5],
            r: 0.6,
            frameWidth: 0.24,
          });
        }
        addPediment(mesh, 0, levelY(6.5), 3.4, 0.9, 0, 0.3, stoneTrim);
      }
      if (tier == 2) {
        addClockFace(mesh, 0, levelY(4.9), 0.06, 1.5);
        for (const x of [-1.1, 1.1]) {
          addWindow(mesh, x, levelY(0.9), 0.8, 1.7, 0, {
            frameColor: stoneTrim,
            uv: [2, 3],
            frameWidth: 0.16,
          });
        }
      }
      if (tier == 3) {
        addWindow(mesh, 0, levelY(1.2), 1.8, 3.4, 0, {
          frameColor: stoneTrim,
          uv: [2, 4],
          r: 0.9,
          frameWidth: 0.25,
        });
      }
      if (tier == 2) {
        for (let i = 0; i < 9; i++) {
          addWallSlab(mesh, ((i - 4) * faceWidth) / 8.4, levelY(tierHeight + 0.15), 0.07, 1, 0.8, 0.87, [40, 42, 44], 17, 1);
        }
        addWallSlab(mesh, 0, levelY(tierHeight + 1.1), faceWidth + 1, 0.09, 0.78, 0.88, [40, 42, 44], 17);
        addWallSlab(mesh, 0, levelY(tierHeight + 0.6), faceWidth + 1, 0.05, 0.78, 0.86, [40, 42, 44], 17);
      }
    });
    tierY += tierHeight + 0.1;
  }
  mesh.at(769.1, -484.1, 0);
  const ironColor = [42, 44, 46];
  mesh.lathe(
    0,
    tierY,
    0,
    [
      [3.9, 0],
      [3.5, 0.5],
      [0.2, 1.1],
    ],
    3,
    [92, 98, 100],
    {
      segments: 5,
      flat: 1,
      startAngle: rotation,
    },
  );
  for (let i = 0; i < 5; i++) {
    const angle = rotation + i * 1.2566;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    mesh.bar(cos * 2.4, tierY + 0.4, sin * 2.4, cos * 0.35, tierY + 9.4, sin * 0.35, 0.1, 23, ironColor);
  }
  for (const [ringY, ringRadius] of [
    [3, 1.75],
    [6, 1.05],
    [9.2, 0.4],
  ]) {
    for (let i = 0; i < 5; i++) {
      const angle = rotation + i * 1.2566;
      const nextAngle = angle + 1.2566;
      mesh.bar(
        Math.cos(angle) * ringRadius,
        tierY + ringY,
        Math.sin(angle) * ringRadius,
        Math.cos(nextAngle) * ringRadius,
        tierY + ringY,
        Math.sin(nextAngle) * ringRadius,
        0.06,
        23,
        ironColor,
      );
    }
  }
  mesh
    .lathe(
      0,
      tierY + 9.4,
      0,
      [
        [1.1, 0],
        [1.1, 0.12],
        [0.05, 0.14],
      ],
      23,
      ironColor,
      {
        segments: 10,
      },
    )
    .bar(0, tierY + 9.4, 0, 0, tierY + 14, 0, 0.07, 23, ironColor)
    .round(0, 0, 6);
  return mesh;
}
