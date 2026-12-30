import { ivoryWhite, spireGold, windowSlate } from './kit.ts';
import { addBalustrade, addColumn, addPediment, addWindow, archOutline } from '../facade-kit/kit.ts';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { Vec2 } from '../../../shared/math/vec3.ts';

/** пятиглавый жёлтый собор с колокольней, вероятно Владимирский */
export function addVladimirCathedral(mesh: MeshBuilder, unused?: unknown) {
  const facadeYellow = [236, 208, 136];
  const domeDark = [66, 62, 62];
  const cathedralCenter: Vec2 = [1813.5, -1208.9];
  const cathedralTurn = 143.3;
  const placeFacade = (x: number, z: number, turn = 0) => {
    mesh.at(...cathedralCenter, cathedralTurn);
    const world = mesh.w(x, z);
    mesh.at(world[0], -world[1], cathedralTurn + turn);
  };
  placeFacade(0, 0);
  mesh
    .box(0, 0, 0, 42, 16, 18, 15, facadeYellow)
    .box(-2, 0, 0, 22, 16, 30, 15, facadeYellow)
    .box(0, 16, 0, 43.2, 1.2, 19.2, 15, ivoryWhite)
    .box(-2, 16, 0, 23.2, 1.2, 31.2, 15, ivoryWhite)
    .box(0, 5.4, 0, 42.4, 0.5, 18.4, 15, ivoryWhite)
    .box(-2, 5.4, 0, 22.4, 0.5, 30.4, 15, ivoryWhite);
  for (const [turn, unusedOffset, faceDistance] of [
    [0, 22, 15],
    [180, 22, 15],
  ]) {
    placeFacade(-2, 0, turn);
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 4.2;
      addWindow(mesh, x, 1.6, 1.6, 3, faceDistance, {
        frameColor: ivoryWhite,
        uv: [2, 3],
      });
      addWindow(mesh, x, 7, 1.7, 4.6, faceDistance, {
        r: 0.85,
        frameColor: ivoryWhite,
        uv: [2, 5],
      });
      addMedallion(mesh, x, 13.8, faceDistance, 0.7, 0.7, windowSlate, 0.05, 12);
    }
    for (let i = 0; i <= 5; i++) {
      addColumn(mesh, (i - 2.5) * 4.2, 5.9, faceDistance + 0.4, 0.4, 10, ivoryWhite, ivoryWhite, 7);
    }
  }
  for (const armX of [-13.2, 10]) {
    for (const turn of [0, 180]) {
      placeFacade(armX + 0, 0, turn);
      for (const x of [-3, 3]) {
        addWindow(mesh, x, 1.6, 1.5, 3, 9, {
          frameColor: ivoryWhite,
          uv: [2, 3],
        });
        addWindow(mesh, x, 7, 1.6, 4.6, 9, {
          r: 0.8,
          frameColor: ivoryWhite,
          uv: [2, 5],
        });
      }
    }
  }
  for (const turn of [90, -90]) {
    placeFacade(0, 0, turn);
    const faceDistance = 21;
    for (const x of [-5.6, 0, 5.6]) {
      addWindow(mesh, x, 7, 1.9, 4.4, faceDistance, {
        r: 0.95,
        frameColor: ivoryWhite,
        uv: [3, 5],
      });
      addFlatPolygon(mesh, archOutline(x, 0.3, 2, 4.2, x ? 0 : 1), faceDistance + 0.15, x ? [70, 74, 78] : [96, 60, 40]);
      addMedallion(mesh, x, 13.6, faceDistance, 0.8, 0.8, ivoryWhite, 0.1, 12);
      addMedallion(mesh, x, 13.6, faceDistance + 0.12, 0.55, 0.55, windowSlate, 0.05, 12);
      addWallSlab(mesh, x, 5.5, 3.2, 0.4, faceDistance - 0.2, faceDistance + 1, ivoryWhite);
      addBalustrade(mesh, x - 1.4, x + 1.4, 5.9, faceDistance + 0.7, [60, 62, 64], 0.9, 0.4);
    }
    for (const x of [-8, -6.9, -3.4, -2.3, 2.3, 3.4, 6.9, 8]) {
      addColumn(mesh, x, 5.9, faceDistance + 0.6, 0.42, 10, ivoryWhite, ivoryWhite, 8);
    }
    mesh.addPediment(0, 17.2, faceDistance - 2, 20.4, 4.8, 6, 15, facadeYellow);
    addPediment(mesh, 0, 17.2, 20.8, 5, faceDistance + 0.9, faceDistance + 1.3, ivoryWhite);
    for (let i = -4; i <= 4; i++) {
      addMedallion(mesh, i * 1.3, 18.9, faceDistance + 1.02, 0.7, 1.5 - Math.abs(i) * 0.22, ivoryWhite, 0.2, 8);
    }
  }
  const addDrum = (x: number, z: number, radius: number, drumHeight: number, baseY = 17.2) => {
    mesh.lathe(
      x,
      baseY,
      z,
      [
        [radius * 1.15, 0],
        [radius * 1.15, 0.6],
        [radius, 0.8],
        [radius, drumHeight],
        [radius * 1.18, drumHeight + 0.3],
        [radius * 1.18, drumHeight + 0.9],
        [radius * 0.9, drumHeight + 1.1],
      ],
      15,
      facadeYellow,
      {
        segments: 16,
      },
    );
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * 6.2832;
      const columnAngle = angle + 0.3927;
      mesh.lathe(
        x,
        baseY + 1.7,
        z,
        [
          [radius * 1.02, 0],
          [radius * 1.02, drumHeight - 2.8],
        ],
        18,
        windowSlate,
        {
          segments: 2,
          startAngle: angle - 0.16,
          arc: 0.32,
        },
      );
      mesh.lathe(
        x + Math.cos(columnAngle) * radius * 1.04,
        baseY + 0.6,
        z + Math.sin(columnAngle) * radius * 1.04,
        [
          [radius * 0.13, 0],
          [radius * 0.09, 0.3],
          [radius * 0.09, drumHeight - 0.8],
          [radius * 0.14, drumHeight - 0.4],
        ],
        15,
        ivoryWhite,
        {
          segments: 6,
        },
      );
    }
  };
  placeFacade(0, 0);
  for (const sideX of [1, -1]) {
    for (const sideZ of [1, -1]) {
      addDrum(-2 + sideX * 8, sideZ * 9.6, 2.7, 6.4);
      mesh.onion(-2 + sideX * 8, 24.5, sideZ * 9.6, 3.2, 6.6, 17, domeDark);
    }
  }
  addDrum(-2, 0, 5, 9.6);
  mesh.dome(-2, 27.6, 0, 5.4, 5, 17, domeDark, {
    segments: 24,
  });
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + 0.785;
    mesh.ball(-2 + Math.cos(angle) * 4.6, 30, Math.sin(angle) * 4.6, 0.8, 0.8, 0.8, 15, ivoryWhite, 8);
  }
  addDrum(-2, 0, 2.3, 4.4, 32);
  mesh.onion(-2, 37.2, 0, 2.9, 5.6, 17, domeDark);
  mesh.solid(0, 0, 42, 18).solid(-2, 0, 22, 30);
  const belfryCenter: Vec2 = [1823.5, -1151.2];
  const belfryTurn = 24.5;
  mesh
    .at(...belfryCenter, belfryTurn)
    .box(0, 0, 0, 11, 14, 11, 15, facadeYellow)
    .box(0, 0, 0, 11.6, 1.2, 11.6, 2, [160, 150, 140])
    .box(0, 5, 0, 11.5, 0.5, 11.5, 15, ivoryWhite)
    .box(0, 13.4, 0, 12.6, 0.9, 12.6, 15, ivoryWhite);
  for (let i = 0; i < 4; i++) {
    mesh.at(...belfryCenter, belfryTurn + i * 90);
    addWindow(mesh, 0, 6.2, 2.4, 5.2, 5.5, {
      r: 1.2,
      frameColor: ivoryWhite,
      uv: [3, 5],
    });
    addWindow(mesh, 0, 1.4, 1.4, 2.6, 5.5, {
      frameColor: ivoryWhite,
      uv: [2, 3],
    });
    for (const x of [-4.9, -3.6, 3.6, 4.9]) {
      addColumn(mesh, x, 5.5, 5.8, 0.36, 7.8, ivoryWhite, ivoryWhite, 7);
    }
    addPediment(mesh, 0, 14.3, 6, 1.5, 5, 6.2, ivoryWhite);
  }
  mesh.at(...belfryCenter, belfryTurn);
  for (const [baseY, radius, tierHeight] of [
    [14.4, 4.9, 9.6],
    [24.9, 4.3, 8.6],
  ]) {
    mesh.lathe(
      0,
      baseY,
      0,
      [
        [radius + 0.5, baseY > 20 ? -0.6 : 0],
        [radius + 0.5, 1.2],
        [radius - 1, 1.3],
        [radius - 1, tierHeight - 1.6],
        [radius + 0.5, tierHeight - 1.5],
        [radius + 0.5, tierHeight - 0.9],
        [radius + 1, tierHeight - 0.7],
        [radius + 1, tierHeight],
        [radius, tierHeight + 0.5],
      ],
      15,
      facadeYellow,
      {
        segments: 24,
      },
    );
    for (let i = 0; i < 8; i++) {
      const angle = i * 0.7854;
      mesh.lathe(
        0,
        baseY + 1.5,
        0,
        [
          [radius - 0.95, 0],
          [radius - 0.95, tierHeight - 3.6],
        ],
        18,
        [30, 32, 36],
        {
          segments: 3,
          startAngle: angle - 0.22,
          arc: 0.44,
        },
      );
      for (const side of [1, -1]) {
        const columnAngle = angle + side * 0.3;
        mesh.lathe(
          Math.cos(columnAngle) * radius,
          baseY + 1.2,
          Math.sin(columnAngle) * radius,
          [
            [0.42, 0],
            [0.32, 0.4],
            [0.28, tierHeight - 3.3],
            [0.45, tierHeight - 2.7],
          ],
          15,
          ivoryWhite,
          {
            segments: 7,
          },
        );
      }
    }
  }
  mesh
    .dome(0, 33.8, 0, 4.7, 4.6, 17, domeDark, {
      segments: 24,
    })
    .lathe(
      0,
      38.2,
      0,
      [
        [1.3, 0],
        [1.1, 0.4],
        [1.1, 2.2],
        [1.5, 2.5],
      ],
      15,
      facadeYellow,
      {
        segments: 12,
      },
    )
    .onion(0, 40.7, 0, 1.3, 2.8, 11, spireGold)
    .solid(0, 0, 13, 13);
  return mesh;
}
