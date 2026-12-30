import { lampGold } from './colors.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
import type { Vec3 } from '../../../../shared/math/vec3.ts';

/** Соборная мечеть */
export function addCathedralMosque(mesh: MeshBuilder) {
  const mosqueTile = [58, 150, 170];
  const mosqueTileLight = [96, 186, 196];
  const mosqueStone = [150, 146, 138];
  const addDomeRibs = (x: number, y: number, z: number, profile: number[][], ribCount: number, ribRadius: number, color: number[]) => {
    for (let i = 0; i < ribCount; i++) {
      const angle = (i / ribCount) * Math.PI * 2;
      mesh.tube(
        profile.map(([radius, height]) => [
          x + Math.cos(angle) * radius,
          y + height,
          z + Math.sin(angle) * radius,
          ribRadius * (0.25 + (0.75 * radius) / profile[1][0]),
          ribRadius * (0.25 + (0.75 * radius) / profile[1][0]),
        ]),
        15,
        color,
        {
          segments: 6,
          sub: 1,
          open: 1,
        },
      );
    }
  };
  mesh.at(455.1, 1792.3, 17);
  mesh
    .lathe(
      0,
      16,
      0,
      [
        [8.5, 0],
        [8.5, 9.6],
      ],
      21,
      mosqueTile,
      {
        segments: 40,
        uv: 'turn',
        uRepeats: 14,
        vRepeats: 3,
      },
    )
    .lathe(
      0,
      25.6,
      0,
      [
        [8.9, 0],
        [8.9, 0.9],
        [8.2, 1],
      ],
      15,
      mosqueTileLight,
      {
        segments: 40,
      },
    );
  const mainDomeProfile = [
    [8.1, 0],
    [8.7, 1.6],
    [8.6, 3.4],
    [7.7, 6],
    [5.9, 8.7],
    [3.6, 10.9],
    [1.5, 12.4],
    [0.15, 13.1],
  ];
  mesh.lathe(0, 26.6, 0, mainDomeProfile, 15, mosqueTile, {
    segments: 40,
  });
  addDomeRibs(0, 26.6, 0, mainDomeProfile, 36, 0.52, mosqueTileLight);
  mesh.lathe(
    0,
    39.6,
    0,
    [
      [0.25, 0],
      [0.12, 2.4],
      [0.4, 2.8],
      [0.05, 3.4],
    ],
    11,
    lampGold,
    {
      segments: 8,
    },
  );
  {
    const wallGranite = [158, 154, 148];
    const corniceGranite = [134, 130, 124];
    mesh.at(453.1, 1798.8, 17);
    mesh
      .box(0.5, 0, 3.8, 32, 17, 39, 2, wallGranite)
      .box(0.5, 0, 3.8, 32.8, 1.4, 39.8, 2, corniceGranite)
      .box(0.5, 15.2, 3.8, 32.3, 1.1, 39.3, 21, mosqueTile)
      .box(0.5, 16.6, 3.8, 33.2, 0.8, 40.2, 2, corniceGranite)
      .box(-17, 0, -12.5, 4, 13.5, 12, 2, wallGranite)
      .box(-17, 13.5, -12.5, 4.6, 0.5, 12.6, 2, corniceGranite)
      .solid(0.5, 3.8, 32, 39)
      .solid(-17, -12.5, 4, 12);
    const addArchedWindow = (x: number, y: number, z: number, windowWidth: number, windowHeight: number, isSideFace: number) => {
      const glassSize: Vec3 = isSideFace ? [0.24, windowHeight, windowWidth] : [windowWidth, windowHeight, 0.24];
      const frameSize: Vec3 = isSideFace ? [0.16, windowHeight + 0.5, windowWidth + 0.7] : [windowWidth + 0.7, windowHeight + 0.5, 0.16];
      mesh.box(x, y - 0.3, z, ...frameSize, 2, [158, 152, 144]).box(x, y, z, ...glassSize, 18, [34, 42, 50]);
      mesh.addPediment(x, y + windowHeight, z, windowWidth + 0.7, windowWidth * 0.95, 0.2, 18, [34, 42, 50], isSideFace ? Math.PI / 2 : 0);
    };
    for (const [y, windowHeight, windowWidth] of [
      [2, 2.6, 1.1],
      [6.6, 3, 1.1],
      [11.2, 2.4, 0.9],
    ]) {
      for (let i = 0; i < 8; i++) {
        for (const x of [-15.5, 16.5]) {
          const z = -13 + i * 4.7;
          if (!(x < 0 && z < -5 && z > -20)) {
            addArchedWindow(x, y, z, windowWidth, windowHeight, 1);
          }
        }
      }
      for (let i = 0; i < 6; i++) {
        addArchedWindow(-11.5 + i * 4.8, y, 23.3, windowWidth, windowHeight, 0);
      }
      for (let i = 0; i < 3; i++) {
        addArchedWindow(-19, y * 0.86, -16.2 + i * 3.7, windowWidth, windowHeight * 0.85, 1);
      }
    }
  }
  mesh.at(448.4, 1816.7, 15.7);
  mesh
    .arch(0, 0, -2.2, 13.6, 22.6, 3, 7.6, 17.6, 15, mosqueStone, {
      in: mosqueTile,
    })
    .box(0, 0, -0.5, 8, 18, 0.4, 21, mosqueTile)
    .box(0, 22.6, -2.2, 14.4, 0.8, 3.8, 15, [172, 168, 158]);
  for (const side of [1, -1]) {
    mesh.box(side * 5.2, 1.6, -3.75, 1.3, 19.6, 0.12, 21, mosqueTile);
  }
  mesh.box(0, 18.6, -3.75, 9, 2.6, 0.12, 21, mosqueTile);
}
