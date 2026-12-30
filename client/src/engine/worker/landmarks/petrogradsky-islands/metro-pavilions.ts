import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
/** круглый вестибюль «Горьковской» */
export const addGorkovskayaPavilion = (mesh: MeshBuilder) => {
  mesh.at(165.3, 1904.8, 0);
  const brownColor = [122, 98, 80];
  const greyColor = [120, 120, 118];
  mesh
    .lathe(
      0,
      3.4,
      0,
      [
        [22.6, 0],
        [27.6, 1.5],
        [28.4, 2],
      ],
      43,
      greyColor,
      {
        segments: 60,
        uv: 'turn',
        uRepeats: 60,
        vRepeats: 3,
      },
    )
    .lathe(
      0,
      5.4,
      0,
      [
        [28.4, 0],
        [28.9, 0.5],
        [28.2, 1.3],
        [25.6, 2.1],
        [21.5, 2.8],
      ],
      43,
      brownColor,
      {
        segments: 60,
        uv: 'turn',
        uRepeats: 30,
        vRepeats: 2,
      },
    )
    .lathe(
      0,
      8.2,
      0,
      [
        [21.5, 0],
        [16.5, 0.9],
      ],
      18,
      [44, 50, 58],
      {
        segments: 60,
        uv: 'turn',
        uRepeats: 60,
        vRepeats: 1,
      },
    )
    .lathe(
      0,
      9.1,
      0,
      [
        [16.5, 0],
        [9, 0.9],
        [0.05, 1.3],
      ],
      43,
      greyColor,
      {
        segments: 48,
        uv: 'turn',
        uRepeats: 24,
        vRepeats: 5,
      },
    );
  for (let i = 0; i < 20; i++) {
    const angle = ((i + 0.5) * Math.PI) / 10;
    mesh.bar(
      Math.cos(angle) * 23.5,
      1.6,
      Math.sin(angle) * 23.5,
      Math.cos(angle) * 27.4,
      4.8,
      Math.sin(angle) * 27.4,
      0.28,
      17,
      greyColor,
      0.42,
    );
  }
};

/** шестиугольный вестибюль «Чёрной речки» */
export const addChernayaRechkaPavilion = (mesh: MeshBuilder) => {
  mesh.at(-832.5, 5171.5, 45);
  const pavilionStone = [178, 175, 168];
  mesh.lathe(
    0,
    3.4,
    0,
    [
      [15.6, 0],
      [16.4, 0.2],
      [16.4, 2.7],
      [15.9, 2.8],
      [0.05, 2.9],
    ],
    15,
    pavilionStone,
    {
      segments: 6,
      flat: 1,
      startAngle: Math.PI / 6,
    },
  );
  for (let i = 0; i < 9; i++) {
    mesh.box(-4.8 + i * 1.2, 3.4, 15.9, 0.14, 3.6, 0.2, 17, [150, 130, 90]);
  }
  mesh.box(0, 3.4, 13.6, 9.8, 3.5, 4.4, 18, [96, 104, 100]).box(0, 6.9, 13.5, 10.4, 0.4, 5, 15, pavilionStone);
};
