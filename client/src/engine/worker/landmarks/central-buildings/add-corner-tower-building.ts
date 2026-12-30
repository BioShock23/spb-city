import { addPediment, addWindow } from '../facade-kit/kit.ts';
import { buildFacade } from '../facade-kit/build-facade.ts';
import { addMedallion, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { FacadeSpec } from '../facade-kit/build-facade.ts';

/** дом с угловой башней, зелёным куполом и шпилем */
export function addCornerTowerBuilding(mesh: MeshBuilder) {
  const stoneGrey = [186, 182, 166];
  const terracotta = [142, 82, 62];
  const copperGreen = [120, 176, 158];
  const facadeStyle = {
    wallHeight: 25,
    depth: 0.4,
    wallColor: stoneGrey,
    w: stoneGrey,
    bayWidth: 4.5,
    startMargin: 1.1,
    endMargin: 1.1,
    floorRows: [],
    roof: [84, 88, 90],
    back: 4,
    belt: [
      [4.7, 0.35, 0.25],
      [19.9, 0.3, 0.35],
      [24.1, 0.9, 0.9],
    ],
  } satisfies FacadeSpec;
  const addWing = (start: number[], end: number[]) => {
    const facade = buildFacade(mesh, [start, end], facadeStyle);
    for (const offset of facade.at) {
      facade.go(offset);
      addWindow(mesh, 0, 0.7, 3.3, 3.7, 0.4, {
        frameColor: stoneGrey,
        frameWidth: 0.12,
        uv: [4, 2],
      });
      for (const y of [5.3, 9.5]) {
        addWindow(mesh, 0, y, 3.2, 3.2, 0.4, {
          frameColor: stoneGrey,
          frameWidth: 0.12,
          uv: [4, 3],
        });
        addWallSlab(mesh, 0, y + 3.35, 3.3, 0.55, 0.4, 0.5, terracotta, 15, 0);
      }
      addWindow(mesh, 0, 13.6, 3.2, 3.9, 0.4, {
        r: 1.6,
        frameColor: stoneGrey,
        frameWidth: 0.14,
        uv: [4, 4],
      });
      for (const side of [1, -1]) {
        addWindow(mesh, side * 0.85, 20.5, 1.15, 2.7, 0.4, {
          r: 0.57,
          frameColor: stoneGrey,
          frameWidth: 0.12,
          uv: [2, 3],
        });
      }
      addPediment(mesh, 0, 25, 3, 1.1, -0.6, 0.9, stoneGrey, 1);
      addWallSlab(mesh, 2.25, 4.9, 0.55, 15.2, 0.4, 0.72, stoneGrey);
      addMedallion(mesh, 2.25, 18.9, 0.72, 0.5, 1.3, stoneGrey, 0.2, 8);
    }
    facade.go(facade.totalLength / 2);
    addWallSlab(mesh, 0, 25, 9.5, 1.5, -0.4, 1.1, terracotta, 15, 3);
  };
  addWing([-92.8, -668], [-62.4, -655.4]);
  addWing([-60.4, -645.4], [-90.2, -605.4]);
  mesh.at(-62.6, -650.6, 0).lathe(
    0,
    0,
    0,
    [
      [4.9, 0],
      [4.9, 24.1],
      [5.6, 24.4],
      [5.6, 25],
    ],
    15,
    stoneGrey,
    {
      segments: 8,
    },
  );
  for (let i = 0; i < 8; i++) {
    mesh.at(-62.6, -650.6, i * 45 + 22.5);
    const faceZ = 4.55;
    for (const y of [5.3, 9.5, 14.2, 19.8]) {
      addWindow(mesh, 0, y, 2.6, 3.1, faceZ, {
        frameColor: stoneGrey,
        frameWidth: 0.14,
        uv: [3, 3],
      });
    }
    for (const y of [8.7, 12.9]) {
      addWallSlab(mesh, 0, y, 2.8, 0.5, faceZ, faceZ + 0.15, terracotta, 15, 0);
    }
    addWallSlab(mesh, 0, 18.4, 3, 0.3, faceZ, faceZ + 1.2, stoneGrey);
    addWindow(mesh, 0, 0.6, 2.4, 3.7, faceZ, {
      frameColor: stoneGrey,
      uv: [2, 3],
    });
  }
  mesh
    .at(-62.6, -650.6, 0)
    .lathe(
      0,
      25,
      0,
      [
        [4.6, 0],
        [4.6, 2.2],
        [4.9, 2.4],
        [4.2, 2.9],
      ],
      17,
      copperGreen,
      {
        segments: 8,
      },
    )
    .lathe(
      0,
      27.9,
      0,
      [
        [3.9, 0],
        [4.1, 1.2],
        [4.05, 3.2],
        [3.5, 5.2],
        [2.4, 6.9],
        [1.5, 7.8],
        [1.25, 8.4],
      ],
      18,
      [96, 120, 118],
      {
        segments: 12,
      },
    );
  const ribProfile = [
    [3.95, 0],
    [4.15, 1.2],
    [4.1, 3.2],
    [3.55, 5.2],
    [2.45, 6.9],
    [1.55, 7.8],
  ];
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 + 0.39;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    for (let j = 0; j < 5; j++) {
      mesh.bar(
        cosA * ribProfile[j][0],
        27.9 + ribProfile[j][1],
        sinA * ribProfile[j][0],
        cosA * ribProfile[j + 1][0],
        27.9 + ribProfile[j + 1][1],
        sinA * ribProfile[j + 1][0],
        0.55,
        17,
        copperGreen,
      );
    }
  }
  mesh
    .lathe(
      0,
      30.6,
      0,
      [
        [4.12, 0],
        [4.22, 0.3],
        [4.1, 0.6],
      ],
      17,
      copperGreen,
      {
        segments: 12,
      },
    )
    .lathe(
      0,
      35.6,
      0,
      [
        [1.9, 0],
        [2.1, 0.4],
        [1.1, 1],
        [0.9, 3.2],
        [1.7, 3.7],
        [1.7, 4],
        [0.6, 4.4],
        [0.5, 7],
        [0.75, 7.3],
        [0.35, 7.7],
        [0.12, 13],
      ],
      17,
      copperGreen,
      {
        segments: 9,
      },
    );
  for (const side of [1, -1]) {
    mesh.bar(0, 48.2, 0, side * 1, 48.9, 0, 0.1, 17, copperGreen);
  }
  return mesh;
}
