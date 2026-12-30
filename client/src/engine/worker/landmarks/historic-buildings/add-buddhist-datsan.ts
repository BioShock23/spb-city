import { addFlatPolygon, addMedallion, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import { archOutline } from '../facade-kit/kit.ts';
import { darkGlass, gildingColor } from './kit.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';

/** буддийский дацан: наклонные стены, фризы и портик */
export function addBuddhistDatsan(mesh: MeshBuilder) {
  const baseStone = [122, 106, 96];
  const redBand = [116, 58, 50];
  const darkRoof = [52, 52, 60];
  const blueTrim = [44, 84, 104];
  const ochreBand = [226, 190, 112];
  const whiteDot = [232, 230, 220];
  const gildingUnused = [214, 160, 60];
  const moveToLocal = (x: number, z: number) => {
    mesh.at(-3336.2, 4953.3, 1.5);
    const point = mesh.w(x, z);
    mesh.at(point[0], -point[1], 1.5);
  };
  const addSlopedWall = (x: number, z: number, width: number, depth: number, y: number, height: number, inset: number) => {
    moveToLocal(x, z);
    const corners = [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
    ];
    for (let i = 0; i < 4; i++) {
      const [ax, az] = corners[i];
      const [bx, bz] = corners[(i + 1) % 4];
      const normal: Vec3 = [(ax + bx) / 2, 0.05, (az + bz) / 2];
      const cornerVertex = (signX: number, signZ: number, y: number, shrink: number) => {
        const u = i % 2 ? signZ * (depth / 2 - shrink) : signX * (width / 2 - shrink);
        return mesh.addVertex(signX * (width / 2 - shrink), y, signZ * (depth / 2 - shrink), ...normal, 2, baseStone, u, y);
      };
      mesh.addQuad(
        cornerVertex(ax, az, y, 0),
        cornerVertex(bx, bz, y, 0),
        cornerVertex(bx, bz, y + height, inset),
        cornerVertex(ax, az, y + height, inset),
      );
    }
  };
  const addTempleFrieze = (x: number, z: number, width: number, depth: number, y: number, height: number, hiddenSides: number) => {
    moveToLocal(x, z);
    mesh
      .box(0, y, 0, width, 0.7, depth, 15, ochreBand)
      .box(0, y + 0.7, 0, width + 0.5, 0.55, depth + 0.5, 15, blueTrim)
      .box(0, y + 1.25, 0, width + 0.1, height, depth + 0.1, 15, redBand)
      .box(0, y + 1.25 + height, 0, width + 0.5, 0.5, depth + 0.5, 15, blueTrim)
      .box(0, y + 1.75 + height, 0, width + 1, 0.3, depth + 1, 15, darkRoof);
    const center = mesh.w(0, 0);
    for (let side = 0; side < 4; side++) {
      mesh.at(center[0], -center[1], 1.5 + side * 90);
      const sideLength = side % 2 ? depth : width;
      const halfDepth = (side % 2 ? width : depth) / 2;
      const dotCount = Math.round(sideLength / 1.1);
      if (hiddenSides & (1 << side)) {
        continue;
      }
      for (let i = 0; i < dotCount; i++) {
        for (const dotY of [y + 0.97, y + 1.5 + height]) {
          addFlatPolygon(
            mesh,
            Array.from(
              {
                length: 6,
              },
              (unused, k) => [
                ((i + 0.5 - dotCount / 2) * sideLength) / dotCount + Math.cos(k * 1.047) * 0.17,
                dotY + Math.sin(k * 1.047) * 0.17,
              ],
            ),
            halfDepth + 0.28,
            whiteDot,
          );
        }
      }
      const medallionCount = Math.max(2, Math.round(sideLength / 4));
      for (let i = 0; i < medallionCount; i++) {
        addMedallion(
          mesh,
          ((i + 0.5 - medallionCount / 2) * sideLength) / medallionCount,
          y + 1.25 + height / 2,
          halfDepth + 0.06,
          height * 0.3,
          height * 0.3,
          [214, 162, 62],
          0.08,
          12,
        );
      }
    }
    moveToLocal(x, z);
  };
  const addTempleWindow = (x: number, y: number, width: number, height: number, z: number) => {
    const surround = [
      [x - width / 2 - 0.45, y - 0.4],
      [x + width / 2 + 0.45, y - 0.4],
      [x + width / 2 + 0.3, y + height + 0.3],
      [x - width / 2 - 0.3, y + height + 0.3],
    ];
    addFlatPolygon(mesh, surround, z + 0.1, darkRoof);
    addFlatPolygon(mesh, archOutline(x, y, width, height), z + 0.14, darkGlass, 18, [2, 4]);
    addWallSlab(mesh, x, y + height + 0.3, width + 1.1, 0.32, z - 0.1, z + 0.4, redBand);
    addWallSlab(mesh, x, y + height + 0.62, width + 1.4, 0.14, z - 0.1, z + 0.55, darkRoof);
  };
  addSlopedWall(0, 0, 21.4, 19.6, 0, 12.6, 0.5);
  addTempleFrieze(0, 0, 20.8, 19, 12.4, 1.7, 0);
  addSlopedWall(0, -9.4, 16, 11, 0, 18, 0.6);
  addTempleFrieze(0, -9.4, 15.4, 10.4, 17.8, 1.9, 0);
  moveToLocal(0, -9.4);
  mesh
    .box(0, 21.9, 0, 9, 1.7, 7, 15, redBand)
    .box(0, 23.6, 0, 9.6, 0.4, 7.6, 15, blueTrim)
    .box(0, 24, 0, 10.2, 0.25, 8.2, 15, darkRoof)
    .lathe(
      0,
      24.2,
      0,
      [
        [0.7, 0],
        [1.1, 0.5],
        [1.15, 1],
        [0.6, 1.5],
        [0.45, 2],
        [0.75, 2.3],
        [0.35, 2.9],
        [0.4, 3.4],
        [0.08, 4.6],
      ],
      11,
      gildingColor,
      {
        segments: 12,
      },
    );
  for (let side = 0; side < 4; side++) {
    mesh.at(-3336.2, 4953.3, 1.5 + side * 90);
    const faceZ = side % 2 ? 10.5 : side ? 14.7 : 9.65;
    if (side % 2) {
      for (const x of [-6.6, -2.2, 2.2, 6.6]) {
        addTempleWindow(x, 1.6, 1, 2, faceZ);
        addTempleWindow(x, 7, 1.1, 3, faceZ - 0.12);
      }
    } else if (side) {
      for (const x of [-5.6, 0, 5.6]) {
        addTempleWindow(x, 2, 1, 2, faceZ);
        addTempleWindow(x, 8.4, 1.2, 3.6, faceZ - 0.15);
        addTempleWindow(x, 14.4, 1, 2, faceZ - 0.3);
      }
    } else {
      for (const side of [1, -1]) {
        addTempleWindow(side * 8.6, 1.6, 1, 2.2, faceZ);
        addTempleWindow(side * 8.6, 7, 1.1, 3, faceZ - 0.1);
      }
    }
  }
  moveToLocal(0, 0);
  for (let step = 0; step < 5; step++) {
    mesh.box(0, 0, 12.6, 16.6 - step * 0.7, 0.28 + step * 0.28, 8.4 - step * 1.1, 2, [150, 130, 122]);
  }
  const porchZ = 14.4;
  for (const x of [-5.4, -1.8, 1.8, 5.4]) {
    mesh
      .box(x, 1.4, porchZ, 0.85, 5.2, 0.85, 16, [150, 124, 116])
      .box(x, 1.4, porchZ, 1.05, 0.5, 1.05, 16, [150, 124, 116])
      .box(x, 1.9, porchZ, 0.98, 0.16, 0.98, 11, gildingColor)
      .box(x, 6.6, porchZ, 1.15, 0.35, 1.15, 11, gildingColor)
      .box(x, 6.95, porchZ, 1.9, 0.4, 1.1, 15, blueTrim)
      .box(x, 7.35, porchZ, 2.8, 0.35, 1.1, 11, gildingColor)
      .solid(x, porchZ, 1, 1);
  }
  addTempleFrieze(0, 12.1, 13, 5.2, 7.7, 1.3, 4);
  moveToLocal(0, 0);
  for (const x of [-3.6, 0, 3.6]) {
    addWallSlab(mesh, x, 1.4, 2.3, 4.9, 9.4, 9.75, darkRoof);
    addFlatPolygon(mesh, archOutline(x, 1.4, 1.8, 4.4), 9.8, redBand);
    for (const side of [1, -1]) {
      for (let i = 0; i < 3; i++) {
        addMedallion(mesh, x + side * 0.45, 2.2 + i * 1.3, 9.82, 0.2, 0.2, [214, 162, 62], 0.05, 6);
      }
    }
  }
  mesh.tube(
    Array.from(
      {
        length: 17,
      },
      (unused, i) => [Math.cos(i * 0.3927) * 0.95, 12.6 + Math.sin(i * 0.3927) * 0.95, 14.2, 0.13, 0.13],
    ),
    11,
    gildingColor,
    {
      segments: 5,
      sub: 1,
    },
  );
  for (let i = 0; i < 4; i++) {
    const offsetX = Math.cos(i * 0.785) * 0.95;
    const offsetY = Math.sin(i * 0.785) * 0.95;
    mesh.bar(-offsetX, 12.6 - offsetY, 14.2, offsetX, 12.6 + offsetY, 14.2, 0.06, 11, gildingColor);
  }
  mesh.lathe(
    0,
    11.2,
    14.2,
    [
      [0.8, 0],
      [0.3, 0.45],
    ],
    11,
    gildingColor,
    {
      segments: 8,
    },
  );
  for (const side of [1, -1]) {
    mesh
      .ball(side * 2.2, 11.75, 14.2, 0.62, 0.34, 0.3, 11, gildingColor, 6)
      .bar(side * 1.75, 11.9, 14.2, side * 1.5, 12.6, 14.2, 0.13, 11, gildingColor)
      .ball(side * 1.42, 12.7, 14.2, 0.24, 0.15, 0.13, 11, gildingColor, 6);
  }
  for (const x of [-9.4, 9.4]) {
    for (const z of [9, -1]) {
      mesh.lathe(
        x,
        16.1,
        z - 1,
        [
          [0.5, 0],
          [0.62, 1.2],
          [0.3, 1.7],
          [0.35, 2],
          [0.05, 2.6],
        ],
        11,
        gildingColor,
        {
          segments: 10,
        },
      );
    }
  }
  moveToLocal(0, 0);
  mesh.solid(0, -2.4, 21, 24);
  return mesh;
}
