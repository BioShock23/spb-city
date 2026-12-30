import { addEagleStatue } from '../../../facade-kit.ts';
import type { MeshBuilder } from '../../../../../shared/geometry/mesh-builder.ts';

const chariotBronze = [106, 104, 80];

/** шестёрка коней */
export const addChariotHorses = (mesh: MeshBuilder) => {
  const cosTurn = Math.cos((36.2 * Math.PI) / 180);
  const sinTurn = Math.sin((36.2 * Math.PI) / 180);
  for (let i = 0; i < 6; i++) {
    const along = (i - 2.5) * 2.25;
    const forward = i == 2 || i == 3 ? 2.6 : 1.9;
    mesh
      .at(81 + along * cosTurn - sinTurn * forward, -109 + along * sinTurn + cosTurn * forward, 126.2 + (i - 2.5) * -5)
      .horse(0, 29.5, 0, 1.95, 0.22, 23, chariotBronze, {
        step: 1,
      });
  }
};

/** воины, колесница и Слава с орлом на древке */
export const addChariotRiders = (mesh: MeshBuilder) => {
  mesh.at(81, -109, 36.2 + 180);
  for (const side of [1, -1]) {
    mesh
      .hero(side * 7.4, 29.5, 2.4, 2.3, side > 0 ? Math.PI * 0.85 : Math.PI * 0.15, 23, chariotBronze, {
        arm: side < 0,
        arm2: side > 0,
        cloak: 1,
        stride: 1,
      })
      .bar(side * 8.3, 29.4, 2.6, side * 8.7, 35.4, 2.4, 0.07, 23, chariotBronze, 0.05)
      .ball(side * 7.4, 33.8, 2.4, 0.28, 0.38, 0.42, 23, chariotBronze, 8);
  }
  mesh
    .lathe(
      0,
      29.5,
      -1.4,
      [
        [1.5, 0],
        [1.6, 0.4],
        [1.35, 0.6],
        [1.5, 2],
        [1.7, 2.3],
      ],
      23,
      chariotBronze,
      {
        segments: 14,
      },
    )
    .hero(0, 31.6, -1.4, 2.5, Math.PI / 2, 23, chariotBronze, {
      wing: 1,
      arm: 1,
      arm2: 'up',
      robe: 1,
    })
    .bar(0.8, 33, -1, 0.8, 38, -1, 0.07, 23, chariotBronze)
    .lathe(
      0.8,
      37,
      -1,
      [
        [0.05, 0],
        [0.5, 0.05],
        [0.5, 0.25],
        [0.05, 0.3],
      ],
      23,
      chariotBronze,
      {
        segments: 8,
      },
    );
  addEagleStatue(mesh, 0.8, 37.7, -1, 1.9, 23, chariotBronze);
};
