import { bankPlinth, wroughtIron } from '../../arches-and-bank.ts';
import { addInscription } from '../../../../shared/geometry/lettering.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** бюст Кваренги на постаменте */
const addQuarenghiBust = (mesh: MeshBuilder) => {
  mesh
    .box(0.6, 0, -27.9, 2.2, 0.14, 2.2, 2, bankPlinth)
    .box(0.6, 0.14, -27.9, 0.72, 2.5, 0.62, 2, [186, 180, 170])
    .solid(0.6, -27.9, 0.9, 0.8);
  const bustColor = [58, 55, 52];
  const addBustPart = (rings: number[][], sides = 14) =>
    mesh.tube(
      rings.map(([x, y, z, rx, rz]) => [0.6 + x * 1.2, 2.64 + y * 1.2, -27.9 + z * 1.2, (rz ?? rx) * 1.2, rx * 1.2]),
      23,
      bustColor,
      {
        segments: sides,
        sub: 3,
        referenceAxis: [0, 0, 1],
      },
    );
  addBustPart(
    [
      [0, 0.02, 0, 0.2, 0.13],
      [0, 0.1, 0, 0.27, 0.16],
      [0, 0.24, 0, 0.31, 0.17],
      [0, 0.33, -0.01, 0.25, 0.14],
      [0, 0.39, -0.01, 0.13, 0.11],
      [0, 0.47, 0.01, 0.088, 0.095],
      [0, 0.56, 0.02, 0.088, 0.1],
    ],
    18,
  );
  addBustPart(
    [
      [0, 0.52, 0.05, 0.055, 0.07],
      [0, 0.58, 0.055, 0.095, 0.115],
      [0, 0.68, 0.045, 0.118, 0.14],
      [0, 0.78, 0.03, 0.122, 0.145],
      [0, 0.87, 0.01, 0.1, 0.12],
      [0, 0.92, 0, 0.05, 0.06],
    ],
    16,
  );
  addBustPart(
    [
      [0, 0.745, 0.165, 0.014, 0.014],
      [0, 0.7, 0.185, 0.02, 0.02],
      [0, 0.665, 0.198, 0.026, 0.022],
      [0, 0.65, 0.18, 0.02, 0.014],
    ],
    7,
  );
  addBustPart(
    [
      [0, 0.6, 0.165, 0.045, 0.014],
      [0, 0.612, 0.17, 0.045, 0.014],
    ],
    7,
  );
  addBustPart(
    [
      [0, 0.555, 0.15, 0.045, 0.03],
      [0, 0.575, 0.155, 0.04, 0.025],
    ],
    7,
  );
  for (const side of [-1, 1]) {
    addBustPart(
      [
        [side * 0.05, 0.752, 0.165, 0.035, 0.018],
        [side * 0.05, 0.77, 0.166, 0.035, 0.016],
      ],
      7,
    );
    addBustPart(
      [
        [side * 0.12, 0.65, 0.03, 0.014, 0.028],
        [side * 0.128, 0.71, 0.02, 0.018, 0.034],
        [side * 0.12, 0.755, 0.02, 0.012, 0.024],
      ],
      7,
    );
    addBustPart(
      [
        [side * 0.1, 0.62, -0.05, 0.03, 0.06],
        [side * 0.115, 0.74, -0.05, 0.035, 0.08],
        [side * 0.09, 0.86, -0.03, 0.03, 0.06],
      ],
      8,
    );
  }
  addInscription(mesh, 'КВАРЕНГИ', [0.6, 2.2, -27.57], [1, 0, 0], [0, 0, 1], 0.1, 23, [70, 66, 60]);
};

/** фонари вдоль дорожки */
const addCourtLamps = (mesh: MeshBuilder) => {
  for (const [lampX, lampZ] of [
    [-6.4, -9],
    [7.6, -9],
    [-6.4, -33],
    [7.6, -33],
  ]) {
    mesh
      .lathe(
        lampX,
        0,
        lampZ,
        [
          [0.16, 0],
          [0.12, 0.4],
          [0.05, 0.6],
          [0.045, 3.1],
          [0.13, 3.2],
        ],
        23,
        wroughtIron,
        {
          segments: 7,
        },
      )
      .lathe(
        lampX,
        3.2,
        lampZ,
        [
          [0.13, 0],
          [0.2, 0.42],
        ],
        19,
        [255, 220, 160],
        {
          segments: 6,
          flat: 1,
        },
      )
      .lathe(
        lampX,
        3.62,
        lampZ,
        [
          [0.26, 0],
          [0.08, 0.2],
          [0.01, 0.34],
        ],
        23,
        wroughtIron,
        {
          segments: 6,
        },
      );
  }
};

/** двор перед главным корпусом, строится в координатах комплекса */
export const addCourtyard = (mesh: MeshBuilder) => {
  addQuarenghiBust(mesh);
  addCourtLamps(mesh);
};
