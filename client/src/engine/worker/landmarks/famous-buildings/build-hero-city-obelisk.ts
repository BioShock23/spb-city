import { DEG_PAGE_AND_WORKER } from '../../../shared/geometry/relief-primitives.ts';
import { spireGold } from './kit.ts';
import { addRoofStatue } from '../facade-kit/build-winter-palace-facades.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';

/** обелиск городу-герою с золотой звездой */
export function buildHeroCityObelisk(builder: MeshBuilder) {
  builder.at(2569.1, -903.7, 14);
  const graniteColor = [166, 156, 150];
  const bronzeColor = [92, 82, 58];
  const starOutline = (innerRadius: number, outerRadius: number, turn = 0) =>
    Array.from(
      {
        length: 10,
      },
      (unused, i) => {
        const angle = (i * 36 + 90 + turn) * DEG_PAGE_AND_WORKER;
        const radius = i & 1 ? innerRadius : outerRadius;
        return [Math.cos(angle) * radius, Math.sin(angle) * radius];
      },
    );
  const baseStar = starOutline(1.55, 2.5);
  const topStar = starOutline(0.92, 1.5);
  builder.lathe(
    0,
    0.6,
    0,
    [
      [4.6, 0],
      [4.6, 0.9],
      [3.6, 1],
      [3.6, 2],
      [3, 2.1],
      [3, 3.2],
    ],
    2,
    [150, 134, 126],
    {
      segments: 5,
      flat: 1,
      startAngle: 54 * DEG_PAGE_AND_WORKER,
    },
  );
  for (let i = 0; i < 10; i++) {
    const next = (i + 1) % 10;
    const normal: Vec3 = [baseStar[i][0] + baseStar[next][0], 0, baseStar[i][1] + baseStar[next][1]];
    builder.face(
      [
        [baseStar[next][0], 3.6, baseStar[next][1]],
        [baseStar[i][0], 3.6, baseStar[i][1]],
        [topStar[i][0], 32.4, topStar[i][1]],
        [topStar[next][0], 32.4, topStar[next][1]],
      ],
      normal,
      16,
      graniteColor,
    );
  }
  builder.lathe(
    0,
    32.4,
    0,
    [
      [1.55, 0],
      [1.7, 0.4],
      [1.1, 1],
    ],
    11,
    spireGold,
    {
      segments: 10,
    },
  );
  builder.lathe(
    0,
    3.6,
    0,
    [
      [2.75, 0],
      [2.75, 0.4],
      [2.6, 0.5],
      [2.6, 3.4],
      [2.8, 3.6],
      [2.8, 4],
    ],
    23,
    bronzeColor,
    {
      segments: 20,
    },
  );
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * 6.2832;
    builder.at(2569.1, -903.7, 14 + angle / DEG_PAGE_AND_WORKER);
    addRoofStatue(builder, 0, 4.05, 2.65, 1.65, bronzeColor, i % 3);
  }
  builder.at(2569.1, -903.7, 14);
  {
    const ringPath = [];
    for (let i = 0; i <= 20; i++) {
      const angle = (i / 20) * 6.2832;
      ringPath.push([Math.cos(angle) * 2.35, 13.2, Math.sin(angle) * 2.35, 0.42, 0.42]);
    }
    builder.tube(ringPath, 23, bronzeColor, {
      segments: 6,
      sub: 1,
    });
  }
  const goldStar = starOutline(0.8, 2);
  for (const side of [1, -1]) {
    builder.at(2569.1, -903.7, 14 + (side > 0 ? 0 : 180));
    const centerVertex = builder.addVertex(0, 35.4, 0.62, 0, 0, 1, 11, spireGold, 0, 0);
    for (let i = 0; i < 10; i++) {
      const next = (i + 1) % 10;
      const a = goldStar[i];
      const b = goldStar[next];
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const normal: Vec3 = [mid[0] * 0.5, mid[1] * 0.5, 1];
      builder.indices.push(
        builder.addVertex(0, 35.4, 0.62, ...normal, 11, spireGold, 0, 0),
        builder.addVertex(a[0], 35.4 + a[1], 0, ...normal, 11, spireGold, 0, 0),
        builder.addVertex(b[0], 35.4 + b[1], 0, ...normal, 11, spireGold, 0, 0),
      );
    }
  }
  builder.at(2569.1, -903.7, 14).bar(0, 32.6, 0, 0, 35.2, 0, 0.16, 11, spireGold).round(0, 0, 4.6);
  return builder;
}
