import { addArcLettering, placeAlongArc } from './kit.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

/** новое здание Российской национальной библиотеки */
export function addNationalLibrary(mesh: MeshBuilder) {
  const stoneColor = [206, 194, 174];
  const trimColor = [176, 164, 146];
  const glassColor = [40, 48, 54];
  const libraryX = 141;
  const libraryY = -8195;
  const heading = 91.5;
  mesh.at(libraryX, libraryY, heading);
  mesh
    .box(0, 0, -56, 74, 18.4, 144, 2, stoneColor)
    .box(0, 18.4, -56, 75, 0.6, 145, 15, trimColor)
    .box(0, 0, -56, 76, 1.2, 146, 16, [120, 108, 100])
    .solid(0, -56, 74, 144);
  for (const side of [1, -1]) {
    for (let i = 0; i < 34; i++) {
      const z = 12 - i * 4;
      if (!(z < -24 && z > -94)) {
        mesh.box(side * 37, 2.4, z, 0.2, 13.4, 1.5, 18, glassColor, 191).box(side * 37.2, 1.2, z + 2, 0.7, 16.4, 0.8, 15, stoneColor);
      }
    }
  }
  for (const side of [1, -1]) {
    for (let i = 0; i < 3; i++) {
      const z = -75.5 + i * 24;
      mesh.lathe(
        side * 37,
        0,
        z,
        [
          [11.6, 0],
          [11.6, 18.4],
          [12, 18.4],
          [12, 19.2],
          [0.01, 19.4],
        ],
        2,
        stoneColor,
        {
          segments: 24,
        },
      );
      const bastionSpot = mesh.w(side * 37, z);
      placeAlongArc(
        mesh,
        bastionSpot[0],
        -bastionSpot[1],
        11.65,
        (side > 0 ? 0 : Math.PI) - 1.2,
        (side > 0 ? 0 : Math.PI) + 1.2,
        8,
        (windowMesh) => windowMesh.box(0, 2.4, 0, 1.4, 13.4, 0.2, 18, glassColor, 191).box(1.6, 1.2, 0.1, 0.6, 16.6, 0.6, 15, stoneColor),
      );
      mesh.at(libraryX, libraryY, heading);
    }
  }
  for (const side of [1, -1]) {
    mesh
      .box(side * 34.4, 0, 17, 11.4, 19.6, 9, 2, stoneColor)
      .box(side * 34.4, 19.6, 17, 11.8, 0.7, 9.4, 15, trimColor)
      .solid(side * 34.4, 17, 11.4, 9);
    for (let i = 0; i < 4; i++) {
      mesh.box(side * (30.3 + i * 2.75), 0, 22.2, 0.8, 13.6, 1.4, 15, stoneColor);
    }
    for (let i = 0; i < 3; i++) {
      mesh.box(side * (31.7 + i * 2.75), 1.2, 21.6, 1.7, 12.2, 0.2, 18, glassColor, 191);
    }
  }
  mesh
    .lathe(
      0,
      13,
      0,
      [
        [25.4, 0],
        [30.8, 0],
        [30.8, 7.2],
        [30.3, 7.2],
        [30.3, 8.1],
        [30.9, 8.1],
        [30.9, 11.2],
        [30, 11.4],
        [30, 10.4],
        [0.01, 11.6],
      ],
      2,
      stoneColor,
      {
        segments: 72,
        hard: 1,
      },
    )
    .lathe(
      0,
      20.25,
      0,
      [
        [30.36, 0],
        [30.36, 0.8],
      ],
      15,
      [70, 64, 58],
      {
        segments: 72,
      },
    )
    .lathe(
      0,
      1.2,
      0,
      [
        [26, 0],
        [26, 11.8],
      ],
      18,
      glassColor,
      {
        segments: 72,
      },
    )
    .lathe(
      0,
      0,
      0,
      [
        [33.4, 0],
        [33.4, 0.4],
        [32.2, 0.4],
        [32.2, 0.8],
        [31, 0.8],
        [31, 1.2],
        [0.01, 1.2],
      ],
      16,
      [150, 138, 126],
      {
        segments: 72,
        hard: 1,
      },
    )
    .round(0, 0, 26);
  placeAlongArc(mesh, libraryX, libraryY, 29.4, Math.PI / 2 - 1.12, Math.PI / 2 + 1.12, 17, (bayMesh, bayIndex) => {
    for (const offsetX of [-0.75, 0.75]) {
      bayMesh.box(offsetX, 1.2, 0, 0.55, 11.9, 2.3, 15, stoneColor);
    }
    bayMesh.box(0, 1.2, -3.2, 2.1, 11.8, 0.2, 17, [70, 64, 58]);
  });
  addArcLettering(
    mesh,
    'РОССИЙСКАЯ НАЦИОНАЛЬНАЯ БИБЛИОТЕКА',
    libraryX,
    libraryY,
    31.1,
    Math.PI / 2,
    0.0345,
    15.6,
    1,
    0.075,
    15,
    [84, 74, 66],
  );
  mesh.at(219.5, -8193.2, 91.5);
  for (const [poolWidth, poolDepth, poolY, poolHeight] of [
    [24, 13, 0, 0.75],
    [17, 9, 0.75, 0.8],
    [11, 6, 1.55, 0.75],
  ]) {
    mesh
      .box(0, poolY, 0, poolWidth, poolHeight, poolDepth, 16, [96, 88, 84])
      .box(0, poolY + poolHeight - 0.02, 0, poolWidth - 0.8, 0.05, poolDepth - 0.8, 18, [86, 112, 124]);
  }
  mesh.solid(0, 0, 24, 13);
}
