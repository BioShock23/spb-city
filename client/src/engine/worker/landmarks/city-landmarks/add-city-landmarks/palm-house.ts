import { pedestalGranite } from '../kit.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** Пальмовая оранжерея Ботанического сада */
export function addPalmHouse(mesh: MeshBuilder) {
  mesh.at(459, 3417, 20);
  const glassTeal = [176, 206, 206];
  const frameWhite = [234, 238, 236];
  const sides = 10;
  mesh
    .lathe(
      0,
      0,
      0,
      [
        [19, 0],
        [19, 0.9],
      ],
      2,
      pedestalGranite,
      {
        segments: sides,
      },
    )
    .lathe(
      0,
      0.9,
      0,
      [
        [18.8, 0],
        [18.8, 9.6],
      ],
      18,
      glassTeal,
      {
        segments: sides,
        alpha: 240,
      },
    )
    .lathe(
      0,
      10.5,
      0,
      [
        [18.8, 0],
        [7.5, 6.6],
      ],
      18,
      glassTeal,
      {
        segments: sides,
        alpha: 240,
      },
    )
    .lathe(
      0,
      17.1,
      0,
      [
        [7.5, 0],
        [7.5, 2.6],
      ],
      18,
      glassTeal,
      {
        segments: sides,
        alpha: 240,
      },
    )
    .lathe(
      0,
      19.7,
      0,
      [
        [7.8, 0],
        [0.3, 3.6],
      ],
      18,
      glassTeal,
      {
        segments: sides,
        alpha: 240,
      },
    )
    .lathe(
      0,
      10.2,
      0,
      [
        [19, 0],
        [19.2, 0.2],
        [19.1, 0.5],
      ],
      17,
      frameWhite,
      {
        segments: sides,
      },
    )
    .lathe(
      0,
      19.4,
      0,
      [
        [7.7, 0],
        [7.9, 0.4],
      ],
      17,
      frameWhite,
      {
        segments: sides,
      },
    );
  for (let i = 0; i < sides * 4; i++) {
    const angle = (i / 40) * Math.PI * 2;
    const polygonReach = i % 4 ? Math.cos(Math.PI / sides) / Math.cos((((i % 4) / 4 - 0.5) * 2 * Math.PI) / sides) : 1;
    const cosA = Math.cos(angle) * polygonReach;
    const sinA = Math.sin(angle) * polygonReach;
    const ribSize = i % 4 ? 0.09 : 0.2;
    mesh
      .bar(cosA * 18.9, 0.9, sinA * 18.9, cosA * 18.9, 10.5, sinA * 18.9, ribSize, 17, frameWhite)
      .bar(cosA * 18.9, 10.6, sinA * 18.9, cosA * 7.6, 17.2, sinA * 7.6, ribSize, 17, frameWhite)
      .bar(cosA * 7.6, 17.1, sinA * 7.6, cosA * 7.6, 19.7, sinA * 7.6, ribSize, 17, frameWhite);
    if (!(i % 4)) {
      mesh.bar(cosA * 7.8, 19.8, sinA * 7.8, 0, 23.3, 0, 0.14, 17, frameWhite);
    }
  }
  mesh.round(0, 0, 19);
}
