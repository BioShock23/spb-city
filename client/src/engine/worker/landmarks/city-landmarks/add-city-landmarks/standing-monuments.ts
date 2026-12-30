import { pedestalGranite } from '../kit.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** памятник Пушкину на площади Искусств */
export function addPushkinMonument(mesh: MeshBuilder, monumentBronze: number[]) {
  mesh
    .at(882, -199.5, -103)
    .box(0, 0, 0, 4.6, 0.4, 4.6, 2, pedestalGranite)
    .box(0, 0.4, 0, 2.7, 3.6, 2.7, 16, [104, 74, 70])
    .box(0, 4, 0, 3, 0.3, 3, 16, [104, 74, 70])
    .hero(0, 4.3, 0, 2.1, 0, 23, monumentBronze, {
      cloak: 1,
      arm: 1,
    })
    .solid(0, 0, 3, 3);
}

/** памятник Ленину на Московской площади */
export function addLeninMonument(mesh: MeshBuilder) {
  mesh
    .at(405, -9681, 180)
    .box(0, 0, 0, 16, 0.5, 16, 2, pedestalGranite)
    .box(0, 0.5, 0, 11, 0.5, 11, 2, pedestalGranite)
    .box(0, 1, 0, 4.6, 6.6, 4.6, 16, [128, 84, 78])
    .box(0, 7.6, 0, 5.2, 0.5, 5.2, 16, [128, 84, 78])
    .hero(0, 8.1, 0, 4.3, 0, 23, [70, 72, 66], {
      cloak: 1,
      arm: 1,
    })
    .solid(0, 0, 5, 5);
}
