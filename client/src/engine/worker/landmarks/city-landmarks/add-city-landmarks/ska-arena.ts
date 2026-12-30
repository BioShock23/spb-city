import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
/** СКА Арена */
export function addSkaArena(mesh: MeshBuilder) {
  mesh.at(1415, -7782, 0);
  const roofWhite = [214, 220, 226];
  mesh
    .lathe(
      0,
      0,
      0,
      [
        [139, 0],
        [139, 6.6],
      ],
      18,
      [70, 88, 104],
      {
        alpha: 240,
        segments: 120,
        uv: 'turn',
        uRepeats: 200,
        vRepeats: 2,
      },
    )
    .lathe(
      0,
      6.4,
      0,
      [
        [139, 0],
        [141, 0.3],
        [141, 1.6],
        [139.4, 1.8],
        [80, 2],
      ],
      2,
      [190, 190, 186],
      {
        segments: 120,
      },
    )
    .lathe(
      0,
      8,
      0,
      [
        [88, 0],
        [98, 27],
      ],
      18,
      [74, 104, 134],
      {
        alpha: 240,
        segments: 120,
        uv: 'turn',
        uRepeats: 160,
        vRepeats: 7,
      },
    )
    .lathe(
      0,
      35,
      0,
      [
        [98, 0],
        [101, 1.2],
        [102.5, 4],
        [100, 7.4],
        [90, 11],
        [70, 15.2],
        [45, 18],
        [20, 19.3],
        [0.01, 19.6],
      ],
      17,
      roofWhite,
      {
        segments: 96,
      },
    );
  for (let i = 0; i < 60; i++) {
    const angle = (i / 60) * Math.PI * 2;
    const topAngle = angle + 0.0524 * 2;
    mesh.bar(
      Math.cos(angle) * 88.3,
      8,
      Math.sin(angle) * 88.3,
      Math.cos(topAngle) * 99,
      35.6,
      Math.sin(topAngle) * 99,
      0.42,
      17,
      roofWhite,
    );
  }
  for (let i = 0; i < 40; i++) {
    const angle = (i / 40) * Math.PI * 2;
    mesh.bar(
      Math.cos(angle) * 139.6,
      0,
      Math.sin(angle) * 139.6,
      Math.cos(angle) * 139.6,
      7,
      Math.sin(angle) * 139.6,
      0.4,
      2,
      [200, 200, 196],
    );
  }
  mesh.lathe(
    0,
    33,
    0,
    [
      [97.6, 0],
      [98.3, 1.8],
    ],
    19,
    [60, 120, 255],
    {
      segments: 96,
    },
  );
  mesh.lathe(
    0,
    47.2,
    0,
    [
      [84.6, 0],
      [85.2, 0.5],
      [82.8, 0.9],
    ],
    17,
    [60, 96, 160],
    {
      segments: 96,
    },
  );
  mesh.round(0, 0, 139.5);
}
