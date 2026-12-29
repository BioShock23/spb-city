import { pedestalGranite } from '../kit.js';
import { addColumn, addPediment, addWindow, archOutline } from '../../facade-kit/kit.js';
import { addFlatPolygon, addWallSlab } from '../../../../shared/geometry/relief-primitives.js';
import { addRoofStatue } from '../../facade-kit/build-winter-palace-facades.js';
import { addCarvedDoor } from '../../central-sights.js';
import { lampGold } from './colors.js';

/** Исаакиевский собор */
export function addSaintIsaacsCathedral(mesh) {
  mesh.at(-538.5, -552.3, 36.6);
  const isaacStone = [190, 186, 176];
  const isaacPlinth = [182, 177, 166];
  const isaacRedGranite = [104, 72, 64];
  const isaacBronze = [84, 88, 76];
  const isaacBodyHeight = 30;
  mesh.box(0, 0, 0, 100, 1.6, 88, 2, pedestalGranite);
  for (let i = 0; i < 4; i++) {
    mesh.box(0, 0.1 + i * 0.4, 0, 104 - i * 1, 0.4, 92 - i * 1, 2, pedestalGranite);
  }
  mesh
    .box(0, 1.6, 0, 78, isaacBodyHeight, 50, 2, isaacStone)
    .box(0, 1.6, 0, 78.8, 2.6, 50.8, 2, isaacPlinth)
    .box(0, 24.4, 0, 79, 1, 51, 15, isaacPlinth)
    .box(0, 27.6, 0, 80.2, 0.7, 52.2, 15, isaacPlinth)
    .box(0, 28.3, 0, 81.4, 0.8, 53.4, 15, isaacPlinth)
    .box(0, 1.6 + isaacBodyHeight, 0, 70, 9.4, 42, 2, isaacStone)
    .box(0, 32, 0, 71, 1, 43, 15, isaacPlinth)
    .box(0, 39.9, 0, 71.4, 0.6, 43.4, 15, isaacPlinth)
    .box(0, 40.5, 0, 72.6, 0.8, 44.6, 15, isaacPlinth);
  for (const turn of [0, 180]) {
    mesh.at(-538.5, -552.3, 36.6 + turn);
    for (const side of [1, -1]) {
      addWindow(mesh, side * 30.6, 6.2, 3.6, 9.4, 25, {
        r: 1.8,
        uv: [4, 8],
        frameColor: isaacPlinth,
        frameWidth: 0.5,
        depth: 0.3,
        segments: 6,
      });
      for (const columnSide of [1, -1]) {
        addColumn(mesh, side * 30.6 + columnSide * 2.9, 5.2, 25.5, 0.42, 10.8, isaacPlinth, isaacPlinth);
      }
      addWallSlab(mesh, side * 30.6, 16, 8, 0.9, 25, 26.4, isaacPlinth);
      addPediment(mesh, side * 30.6, 16.9, 8.6, 2, 25, 26.5, isaacPlinth);
      addWallSlab(mesh, side * 30.6, 4.2, 7.6, 1, 25, 26.2, isaacPlinth);
      addWallSlab(mesh, side * 30.6, 20.4, 6, 2.6, 25, 25.15, isaacPlinth);
      for (const pilasterX of [23.8, 26, 35.4, 37.8]) {
        addWallSlab(mesh, side * pilasterX, 4.2, 1.7, 17.6, 25, 25.4, isaacPlinth);
        addWallSlab(mesh, side * pilasterX, 21.8, 2, 2.4, 25, 25.65, isaacBronze);
      }
      for (const shaftX of [24.4, 31.4]) {
        addWallSlab(mesh, side * shaftX, 33, 1.7, 6.9, 21, 21.3, isaacPlinth);
      }
      mesh.box(side * 33.4, 41.3, 19.6, 3.4, 1.4, 3.4, 2, isaacStone);
      mesh
        .hero(side * 33.4 - 1, 42.7, 19.6, 1.9, side > 0 ? 0.6 : 2.5, 23, isaacBronze, {
          wing: 1,
          robe: 1,
          arm: 1,
        })
        .hero(side * 33.4 + 1.2, 42.7, 19.6, 1.9, side > 0 ? 0.6 : 2.5, 23, isaacBronze, {
          wing: 1,
          robe: 1,
        })
        .lathe(
          side * 33.4,
          42.7,
          21,
          [
            [0.5, 0],
            [0.2, 0.5],
            [0.2, 2.6],
            [0.7, 3.2],
            [0.1, 4],
          ],
          23,
          isaacBronze,
          {
            segments: 7,
          },
        );
      for (const statueX of [21.6, 38.6]) {
        mesh.box(side * statueX, 29.1, 25.6, 1.8, 1.2, 1.8, 2, isaacStone).man(side * statueX, 30.3, 25.6, 2.3, 23, isaacBronze);
      }
    }
    const addGraniteColumn = (x, z) => {
      mesh.shaft(x, 1.6, z, 1, 17.4, 16, isaacRedGranite, {
        baseMaterial: 23,
        baseColor: isaacBronze,
        capitalMaterial: 23,
        capitalColor: isaacBronze,
        cap: 2.5,
      });
    };
    for (let i = 0; i < 8; i++) {
      addGraniteColumn(-20 + (i * 40) / 7, 38.5);
    }
    for (const x of [20, -20]) {
      for (const z of [33, 28]) {
        addGraniteColumn(x, z);
      }
    }
    for (const x of [8.6, 2.9, -2.9, -8.6]) {
      addGraniteColumn(x, 33);
    }
    mesh
      .box(0, 19, 32.8, 43.2, 1.6, 13.4, 15, isaacStone)
      .box(0, 20.6, 32.8, 43, 1.7, 13.2, 15, isaacStone)
      .box(0, 22.3, 32.8, 45.4, 0.9, 15.6, 15, isaacPlinth);
    addWallSlab(mesh, 0, 20.95, 26, 0.95, 39.4, 39.5, [206, 168, 82], 11, 0);
    addPediment(mesh, 0, 23.2, 45.8, 8.2, 21, 40.8, isaacPlinth);
    addFlatPolygon(
      mesh,
      [
        [-20.6, 23.9],
        [20.6, 23.9],
        [0, 30.5],
      ],
      40.84,
      [74, 80, 68],
      23,
    );
    for (let i = -8; i <= 8; i++) {
      const figureHeight = (1 - Math.abs(i) / 9.6) * 2.9;
      addRoofStatue(mesh, i * 1.9, 23.9, 41, figureHeight * (i ? 1 : 1.12), isaacBronze, (i + 8) % 3);
    }
    for (const x of [-21.6, 0, 21.6]) {
      mesh.box(x, x ? 24 : 31.2, 39.6, 2, 1.2, 2, 2, isaacStone).man(x, x ? 25.2 : 32.4, 39.6, 2.7, 23, isaacBronze);
    }
    addCarvedDoor(mesh, 0, 1.6, 5.4, 10.6, 25.05, 5, isaacPlinth);
    for (const side of [1, -1]) {
      addCarvedDoor(mesh, side * 13, 1.6, 3.4, 7.2, 25.05, 4, isaacPlinth);
    }
    mesh.at(-538.5, -552.3, 36.6 + turn + 90);
    for (let i = 0; i < 8; i++) {
      addGraniteColumn(-17.5 + i * 5, 46);
    }
    addWallSlab(mesh, 0, 19, 38.4, 3.3, 37, 47.2, isaacStone);
    addWallSlab(mesh, 0, 22.3, 40.6, 0.9, 37, 48.4, isaacPlinth);
    addWallSlab(mesh, 0, 20.95, 24, 0.95, 47.2, 47.3, [206, 168, 82], 11, 0);
    addPediment(mesh, 0, 23.2, 41, 7.4, 33, 48.6, isaacPlinth);
    addFlatPolygon(
      mesh,
      [
        [-18.4, 23.9],
        [18.4, 23.9],
        [0, 29.7],
      ],
      48.64,
      [74, 80, 68],
      23,
    );
    for (let i = -7; i <= 7; i++) {
      const figureHeight = (1 - Math.abs(i) / 8.6) * 2.6;
      addRoofStatue(mesh, i * 1.9, 23.9, 48.8, figureHeight, isaacBronze, (i + 8) % 3);
    }
    for (const x of [-19.4, 0, 19.4]) {
      mesh.box(x, x ? 24 : 30.4, 47.4, 2, 1.2, 2, 2, isaacStone).man(x, x ? 25.2 : 31.6, 47.4, 2.7, 23, isaacBronze);
    }
    addCarvedDoor(mesh, 0, 1.6, 5, 10, 39.05, 5, isaacPlinth);
    mesh.at(-538.5, -552.3, 36.6);
    for (const towerSide of [1, -1]) {
      const towerX = (turn ? 1 : -1) * 25;
      const towerZ = towerSide * 16;
      mesh
        .at(-538.5, -552.3, 36.6)
        .box(towerX, 41.3, towerZ, 9, 2.2, 9, 2, isaacStone)
        .box(towerX, 43.5, towerZ, 5.6, 7.4, 5.6, 2, isaacStone)
        .box(towerX, 50.4, towerZ, 8.8, 0.9, 8.8, 15, isaacPlinth)
        .box(towerX, 51.3, towerZ, 7, 1.1, 7, 2, isaacStone);
      for (const dx of [-1, 1]) {
        for (const dz of [-1, 1]) {
          mesh.col(towerX + dx * 3.6, 43.5, towerZ + dz * 3.6, 0.42, 6.9, 16, isaacRedGranite);
        }
      }
      const towerWorldX = -538.5 + towerX * Math.cos((36.6 * Math.PI) / 180) + towerZ * Math.sin((36.6 * Math.PI) / 180);
      const towerWorldY = -552.3 + towerX * Math.sin((36.6 * Math.PI) / 180) - towerZ * Math.cos((36.6 * Math.PI) / 180);
      for (let i = 0; i < 4; i++) {
        mesh.at(towerWorldX, towerWorldY, 36.6 + i * 90);
        addFlatPolygon(mesh, archOutline(0, 43.9, 2.4, 5.4, 1.2, 6), 2.84, [44, 46, 48]);
        addPediment(mesh, 0, 51.3, 8.6, 1.9, 3, 4.4, isaacPlinth);
        mesh.lathe(
          0,
          46,
          2.86,
          [
            [0.12, 0],
            [0.7, 0.1],
            [0.45, 0.8],
            [0.1, 1.3],
          ],
          23,
          [120, 104, 70],
          {
            segments: 8,
          },
        );
      }
      mesh.at(towerWorldX, towerWorldY, 36.6);
      mesh
        .lathe(
          0,
          52.4,
          0,
          [
            [3.3, 0],
            [3.3, 0.8],
          ],
          15,
          isaacPlinth,
          {
            segments: 16,
          },
        )
        .dome(0, 53.2, 0, 3.2, 3.4, 11, lampGold)
        .lathe(
          0,
          56.4,
          0,
          [
            [0.8, 0],
            [0.8, 1.6],
            [0.1, 2.8],
          ],
          11,
          lampGold,
          {
            segments: 12,
          },
        )
        .cross(0, 59, 0, 1.3);
    }
  }
  mesh.at(-538.5, -552.3, 36.6);
  mesh.lathe(
    0,
    42,
    0,
    [
      [19.5, 0],
      [19.5, 3],
      [13.3, 3],
    ],
    15,
    isaacStone,
    {
      segments: 48,
    },
  );
  mesh.box(0, 42, 0, 70.6, 0.1, 42.6, 3, [132, 140, 134]).box(0, 31.6, 0, 77.4, 0.08, 49.4, 3, [132, 140, 134]);
  mesh
    .lathe(
      0,
      46.02,
      0,
      [
        [19.24, 0],
        [19.24, 0.07],
        [19.36, 0.07],
        [19.36, 0],
      ],
      23,
      [34, 36, 38],
      {
        segments: 72,
        hard: 1,
      },
    )
    .lathe(
      0,
      45.12,
      0,
      [
        [19.27, 0],
        [19.27, 0.05],
        [19.33, 0.05],
        [19.33, 0],
      ],
      23,
      [34, 36, 38],
      {
        segments: 72,
        hard: 1,
      },
    );
  for (let i = 0; i < 240; i++) {
    const angle = (i / 240) * Math.PI * 2;
    const isMajor = i % 10 == 0;
    mesh.bar(
      Math.cos(angle) * 19.3,
      45,
      Math.sin(angle) * 19.3,
      Math.cos(angle) * 19.3,
      isMajor ? 46.2 : 46.04,
      Math.sin(angle) * 19.3,
      isMajor ? 0.045 : 0.014,
      23,
      [34, 36, 38],
    );
  }
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    mesh.shaft(Math.cos(angle) * 16.9, 45, Math.sin(angle) * 16.9, 0.74, 14, 16, isaacRedGranite, {
      baseMaterial: 23,
      baseColor: isaacBronze,
      capitalMaterial: 23,
      capitalColor: isaacBronze,
    });
    mesh.man(Math.cos(angle) * 17, 62.6, Math.sin(angle) * 17, 2);
  }
  mesh.lathe(
    0,
    45,
    0,
    [
      [13.4, 0],
      [13.4, 14],
    ],
    15,
    isaacStone,
    {
      segments: 48,
    },
  );
  for (let i = 0; i < 12; i++) {
    const angle = ((i + 0.5) / 12) * Math.PI * 2;
    mesh.lathe(
      0,
      47,
      0,
      [
        [13.5, 0],
        [13.5, 8],
      ],
      18,
      [50, 54, 60],
      {
        segments: 3,
        startAngle: angle - 0.09,
        arc: 0.18,
      },
    );
  }
  mesh.lathe(
    0,
    59,
    0,
    [
      [17.8, 0],
      [18.4, 1.4],
      [18.4, 2.2],
      [17.6, 2.4],
      [17.6, 3.6],
      [14, 3.6],
      [13.6, 4],
      [13.6, 14.5],
      [14.6, 15.2],
      [14.6, 16.2],
      [13.4, 16.4],
    ],
    15,
    isaacStone,
    {
      segments: 48,
    },
  );
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    mesh.lathe(
      0,
      65,
      0,
      [
        [13.7, 0],
        [13.7, 5.4],
      ],
      18,
      [50, 54, 60],
      {
        segments: 2,
        startAngle: angle - 0.05,
        arc: 0.1,
      },
    );
  }
  const domeProfile = [];
  for (let i = 0; i <= 16; i++) {
    const angle = (i / 16) * 1.42;
    domeProfile.push([Math.cos(angle) * 13.2, Math.sin(angle) * 15.6]);
  }
  mesh.lathe(0, 75.2, 0, domeProfile, 11, lampGold, {
    segments: 48,
  });
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    for (let j = 0; j < 11; j++) {
      const fromLat = (j / 12) * 1.42;
      const toLat = ((j + 1) / 12) * 1.42;
      mesh.bar(
        Math.cos(angle) * Math.cos(fromLat) * 13.25,
        75.2 + Math.sin(fromLat) * 15.6,
        Math.sin(angle) * Math.cos(fromLat) * 13.25,
        Math.cos(angle) * Math.cos(toLat) * 13.25,
        75.2 + Math.sin(toLat) * 15.6,
        Math.sin(angle) * Math.cos(toLat) * 13.25,
        0.17,
        11,
        lampGold,
      );
    }
  }
  mesh
    .lathe(
      0,
      90.3,
      0,
      [
        [2.9, 0],
        [2.9, 0.6],
        [2.3, 0.7],
        [2.3, 5],
        [2.9, 5.3],
        [2.6, 5.8],
        [1.9, 7.2],
        [0.5, 8.4],
        [0.2, 9],
      ],
      11,
      lampGold,
      {
        segments: 20,
      },
    )
    .cross(0, 98.9, 0, 2.6)
    .solid(0, 0, 82, 54)
    .solid(0, 0, 48, 80);
}
