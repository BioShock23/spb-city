import { pedestalGranite } from '../kit.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** памятник Петру Первому у Михайловского замка */
export function addPeterMonument(mesh: MeshBuilder, monumentBronze: number[]) {
  mesh
    .at(1268, 18.5, -71)
    .box(0, 0, 0, 6.4, 0.6, 4, 2, pedestalGranite)
    .box(0, 0.6, 0, 4.8, 4.4, 2.5, 16, [150, 138, 132])
    .box(0, 1.6, 0, 3.4, 2.2, 2.6, 23, monumentBronze)
    .box(0, 5, 0, 5.6, 0.5, 3.1, 16, [170, 160, 152])
    .horse(0, 5.5, 0, 1.65, 0.02, 23, monumentBronze, {
      step: 1,
    })
    .hero(-0.3, 5.5 + 2.75, 0, 1.6, 0, 23, monumentBronze, {
      seat: 1,
      cloak: 1,
      arm: 1,
    })
    .solid(0, 0, 6, 4);
}

/** памятник Александру Третьему у Мраморного дворца */
export function addAlexanderThirdMonument(mesh: MeshBuilder, monumentBronze: number[]) {
  mesh
    .at(649.5, 706, 29.4)
    .box(0, 0, 0, 6, 0.8, 3.4, 2, [132, 66, 54])
    .box(0, 0.8, 0, 4.6, 2.2, 2.2, 2, [150, 76, 62])
    .horse(0, 3, 0, 1.6, 0, 23, monumentBronze)
    .hero(-0.3, 5.66, 0, 1.75, 0, 23, monumentBronze, {
      seat: 1,
    })
    .solid(0, 0, 5, 3);
}

/** памятник Александру Невскому */
export function addAlexanderNevskyMonument(mesh: MeshBuilder, monumentBronze: number[]) {
  mesh
    .at(3878.5, -1721.5, 120)
    .box(0, 0, 0, 7, 1, 4.6, 2, pedestalGranite)
    .box(0, 1, 0, 5, 5, 2.7, 2, [130, 92, 84])
    .horse(0, 6, 0, 1.7, 0.1, 23, monumentBronze, {
      step: 1,
    })
    .hero(-0.3, 8.85, 0, 1.7, 0, 23, monumentBronze, {
      seat: 1,
      cloak: 1,
      arm: 'up',
    })
    .solid(0, 0, 6, 4);
}
