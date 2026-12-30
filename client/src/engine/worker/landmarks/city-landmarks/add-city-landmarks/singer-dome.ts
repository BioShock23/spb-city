import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
import type { CityLandmarkOptions } from '../add-city-landmarks.ts';
/** купол дома Зингера с глобусом */
export function addSingerDome(options: CityLandmarkOptions, mesh: MeshBuilder) {
  const [singerX, singerY] = options.singer || [566.3, -377.6];
  mesh
    .at(singerX, singerY, -12)
    .lathe(
      0,
      18,
      0,
      [
        [4.6, 0],
        [4.6, 9.4],
        [5.4, 9.8],
        [5.4, 10.5],
      ],
      15,
      [150, 140, 134],
      {
        segments: 8,
        flat: 1,
      },
    )
    .lathe(
      0,
      28.4,
      0,
      [
        [5.2, 0],
        [4.9, 3.5],
        [3.9, 7],
        [2.4, 10],
        [1.4, 12],
      ],
      18,
      [90, 120, 130],
      {
        segments: 16,
      },
    )
    .lathe(
      0,
      40.4,
      0,
      [
        [1.4, -0.4],
        [2.2, 0],
        [2.2, 0.6],
        [1.2, 0.7],
        [1.2, 1.5],
      ],
      23,
      [70, 96, 88],
      {
        segments: 12,
      },
    )
    .ball(0, 43.2, 0, 1.4, 1.4, 1.4, 18, [120, 170, 180]);
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    let previous = [5.25, 28.4];
    for (const ringPoint of [
      [4.95, 31.9],
      [3.95, 35.4],
      [2.45, 38.4],
      [1.45, 40.4],
    ]) {
      mesh.bar(
        Math.cos(angle) * previous[0],
        previous[1],
        Math.sin(angle) * previous[0],
        Math.cos(angle) * ringPoint[0],
        ringPoint[1],
        Math.sin(angle) * ringPoint[0],
        0.14,
        23,
        [70, 96, 88],
      );
      previous = ringPoint;
    }
  }
  mesh.man(1.7, 41, 0, 1.4, 23, [70, 96, 88]);
}
