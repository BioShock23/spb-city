import { plasterWhite } from './colors.ts';
import { addColumnShaft } from '../../../../shared/landmarks/statues.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** портик Академии художеств на Университетской набережной */
export function addAcademyOfArts(mesh: MeshBuilder) {
  mesh.at(-1414.6, -190.2, 30.3);
  const academyOchre = [232, 216, 178];
  mesh.box(0, 6.4, 4.6, 20.6, 0.9, 3.6, 15, plasterWhite);
  for (let i = 0; i < 4; i++) {
    mesh.box(-8.7 + i * 5.8, 0, 5, 2.1, 6.4, 2.6, 2, [176, 168, 156]);
  }
  for (let i = 0; i < 4; i++) {
    addColumnShaft(mesh, -8.7 + i * 5.8, 7.3, 5, 0.78, 11.6, 15, [238, 232, 216], {
      isFluted: 1,
    });
  }
  for (let i = 0; i < 26; i++) {
    mesh.box((i - 12.5) * 0.8, 20.75, 6.35, 0.4, 0.35, 0.3, 15, plasterWhite);
  }
  mesh
    .box(0, 18.9, 2.6, 21, 2.2, 7.4, 15, academyOchre)
    .box(0, 21.1, 2.6, 22.4, 0.7, 8.6, 15, plasterWhite)
    .addPediment(0, 21.8, 2.6, 22, 4.6, 8.4, 15, academyOchre);
  mesh
    .box(0, 19, -9, 18, 4.4, 16, 15, academyOchre)
    .box(0, 23.4, -9, 19, 0.7, 17, 15, plasterWhite)
    .lathe(
      0,
      24.1,
      -9,
      [
        [8.2, 0],
        [8.2, 2.2],
        [8.7, 2.4],
        [8.7, 3],
      ],
      15,
      academyOchre,
      {
        segments: 32,
      },
    )
    .dome(0, 27.1, -9, 8.2, 5.2, 3, [104, 146, 126])
    .box(0, 31.8, -9, 3.4, 1.6, 3.4, 2, [150, 142, 132])
    .man(0, 33.4, -9, 4, 23, [70, 88, 78], {
      arm: 1,
    });
  for (const side of [1, -1]) {
    mesh
      .lathe(
        side * 14.5,
        0,
        1.2,
        [
          [1, 0],
          [1, 1.4],
          [0.7, 1.5],
        ],
        2,
        [150, 142, 132],
        {
          segments: 14,
        },
      )
      .man(side * 14.5, 1.5, 1.2, 2.6, 15, plasterWhite);
  }
  mesh.solid(0, 5, 20, 2.6);
}
