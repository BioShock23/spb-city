import { pedestalGranite } from '../kit.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** укротители коней на Аничковом мосту */
export function addAnichkovHorseTamers(mesh: MeshBuilder) {
  for (const [tamerX, tamerY, tamerTurn] of [
    [1507.8, -657.6, 166],
    [1514, -620, 166],
    [1559.2, -670.6, -14],
    [1568.7, -631.6, -14],
  ]) {
    mesh
      .at(tamerX, tamerY, tamerTurn)
      .box(0, -4, 0, 4.8, 4.2, 3, 2, pedestalGranite)
      .box(0, 0, 0, 4.2, 2.6, 2.4, 2, pedestalGranite)
      .box(0, 2.6, 0, 4.6, 0.3, 2.8, 2, pedestalGranite)
      .horse(-0.45, 2.9, -0.1, 1.6, tamerX < 1540 ? 0.55 : 0.4, 23, [54, 52, 43], {
        rein: [1.05, 0.98, 0.42],
      })
      .hero(1.15, 2.9, 0.72, 1.5, tamerX < 1540 ? -0.5 : -2.4, 23, [54, 52, 43], {
        arm: tamerX < 1540 ? 'up' : 1,
        arm2: tamerX < 1540 ? 1 : 'up',
        stride: 1,
        nude: 1,
        cloth: 1,
      })
      .solid(0, 0, 4.4, 2.4);
  }
}
