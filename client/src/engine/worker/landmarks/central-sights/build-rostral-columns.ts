import { addRostrum } from './add-rostrum.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { QuadCorners } from '../../tiles/tile-geometry.ts';

/** две ростральные колонны с носами кораблей */
export function buildRostralColumns(builder: MeshBuilder) {
  const brickColor = [138, 74, 60];
  const bronzeColor = [92, 114, 102];
  for (const [x, y] of [
    [-496.3, 451.6],
    [-600.5, 626.2],
  ]) {
    const firstVertex = builder.vertexCount;
    builder.at(x, y, 31);
    const graniteColor = [166, 156, 146];
    builder
      .box(0, 0, 0, 14, 0.6, 14, 2, graniteColor)
      .box(0, 0.6, 0, 13, 0.6, 13, 2, graniteColor)
      .box(0, 1.2, 0, 8, 2.4, 8, 2, graniteColor)
      .box(0, 3.6, 0, 6.4, 2.8, 6.4, 2, graniteColor)
      .box(0, 6.2, 0, 6.9, 0.4, 6.9, 2, graniteColor)
      .lathe(
        0,
        6.6,
        0,
        [
          [2.6, 0],
          [2.5, 0.6],
          [2.15, 0.9],
          [1.85, 19.6],
          [2, 19.8],
          [2.1, 20.4],
        ],
        15,
        brickColor,
        {
          segments: 24,
        },
      )
      .box(0, 27, 0, 4.8, 0.5, 4.8, 15, bronzeColor)
      .box(0, 27.5, 0, 5.6, 0.45, 5.6, 15, bronzeColor);
    for (let side = 0; side < 4; side++) {
      builder.at(x, y, 31 + side * 90);
      for (let i = 0; i <= 6; i++) {
        builder.bar((i - 3) * 0.87, 28, 2.6, (i - 3) * 0.87, 29, 2.6, 0.05, 23, bronzeColor);
      }
      builder.bar(-2.65, 29, 2.6, 2.65, 29, 2.6, 0.06, 23, bronzeColor);
    }
    builder.at(x, y, 31).lathe(
      0,
      28,
      0,
      [
        [1.1, 0],
        [0.5, 0.5],
        [0.4, 1.6],
        [1.4, 2.6],
        [1.7, 3.6],
        [1.5, 3.7],
        [0.1, 3.2],
      ],
      23,
      bronzeColor,
      {
        segments: 16,
      },
    );
    const addRostraPair = (y2: number, turn: number, scale: number) => {
      builder.at(x, y, 31 + turn);
      addRostrum(builder, y2, scale, bronzeColor);
    };
    for (const [tier, y] of [
      [0, 10],
      [1, 14.4],
      [0, 18.8],
      [1, 23.2],
    ]) {
      for (const turn of [0, 180]) {
        addRostraPair(y, tier * 90 + turn, 1);
      }
    }
    for (const turn of [45, 135, 225, 315]) {
      addRostraPair(4.4, turn, 1.35);
    }
    for (const y2 of [12.4, 17]) {
      for (const turn of [0, 180]) {
        builder.at(x, y, 31 + turn + (y2 > 13 ? 0 : 90));
        builder
          .bar(0, y2, 2.05, 0, y2 + 1.6, 2.05, 0.08, 23, bronzeColor)
          .bar(-0.6, y2 + 0.5, 2, 0, y2, 2.1, 0.08, 23, bronzeColor)
          .bar(0.6, y2 + 0.5, 2, 0, y2, 2.1, 0.08, 23, bronzeColor)
          .bar(-0.4, y2 + 1.3, 2.05, 0.4, y2 + 1.3, 2.05, 0.06, 23, bronzeColor);
      }
    }
    for (const turn of [0, 180]) {
      builder.at(x, y, 31 + turn).box(0, 1.2, 5, 3.2, 2.2, 2.6, 2, graniteColor);
      builder
        .hero(0, 4.95, 4.9, 2.7, Math.PI / 2, 15, [214, 210, 200], {
          seat: 1,
          robe: 1,
          arm: 1,
          beard: 1,
        })
        .bar(-1.3, 3.3, 5.9, -1.45, 9.2, 5.7, 0.07, 23, bronzeColor);
    }
    builder.at(x, y, 31).solid(0, 0, 13, 13);
    for (let i = firstVertex; i < builder.vertexCount; i++) {
      if (builder.positions[i * 4 + 1] > 6) {
        builder.colors[i * 4 + 3] = 236;
      }
    }
    for (let k = 0; k < 4; k++) {
      const angle = (k * Math.PI) / 4;
      const dx = Math.cos(angle) * 1.9;
      const dz = Math.sin(angle) * 1.9;
      const quad = [
        [-1, 0],
        [1, 0],
        [1, 1],
        [-1, 1],
      ].map(([sx, sy]) => builder.addVertex(sx * dx, 31.2 + sy * 6.4, sx * dz, dz, 0.3, -dx, 32, [255, 160, 60], sx, sy)) as QuadCorners;
      builder.addQuad(...quad);
      builder.addQuad(quad[1], quad[0], quad[3], quad[2]);
    }
  }
  return builder;
}
