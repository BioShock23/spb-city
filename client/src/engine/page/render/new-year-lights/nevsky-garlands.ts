import { hash01 } from '../../../shared/city/grid.ts';
import { sagLine } from './garland-builder.ts';
import { NEVSKY_MOTIFS } from './nevsky-motifs.ts';
import type { City } from '../../../shared/city/decode.ts';
import type { DistanceToWall } from './wall-distance.ts';
import type { GarlandBuilder } from './garland-builder.ts';

/** места перетяжек вдоль Невского: точка и направление улицы */
const findNevskySpans = (city: City) => {
  const nevskyNameId = city.names.indexOf('Невский проспект') + 1;
  const spans: number[][] = [];
  for (const road of city.roads) {
    if (road.nameIndex != nevskyNameId || road.isBridge || road.roadClass > 4 || road.w < 11) {
      continue;
    }
    const points = road.points;
    for (let i = 0; i < points.length - 2; i += 2) {
      const dx = points[i + 2] - points[i];
      const dy = points[i + 3] - points[i + 1];
      const segmentLength = Math.hypot(dx, dy);
      for (let walked = 3; walked < segmentLength; walked += 6) {
        const x = points[i] + (dx * walked) / segmentLength;
        const y = points[i + 1] + (dy * walked) / segmentLength;
        if (!(x < 240 || x > 2480 || spans.some((span) => Math.hypot(span[0] - x, span[1] - y) < 58))) {
          spans.push([x, y, dx / segmentLength, dy / segmentLength]);
        }
      }
    }
  }
  return spans;
};

/** расстояния до стен по обе стороны; где стены нет, перетяжке нужен столб */
const measureSpanSides = (distanceToWall: DistanceToWall, [x, y, directionX, directionY]: number[]) => {
  const wallSide = (sideX: number, sideY: number) => {
    const hit = distanceToWall(x, y, sideX, sideY, 36);
    return hit > 8 ? [hit, 0] : [0, 1];
  };
  const leftSide = wallSide(-directionY, directionX);
  const rightSide = wallSide(directionY, -directionX);
  if (leftSide[1] && rightSide[1]) {
    return null;
  }
  if (leftSide[1]) {
    leftSide[0] = Math.max(16, 37 - rightSide[0]);
  }
  if (rightSide[1]) {
    rightSide[0] = Math.max(16, 37 - leftSide[0]);
  }
  return [leftSide, rightSide];
};

/** растяжки с лампочками и свисающие с них нити */
const addGuyLines = ({ addWire, addBulbLine }: GarlandBuilder, motifHeight: number, halfSpan: number, spanIndex: number) => {
  for (const side of [1, -1]) {
    const guyLine = sagLine([0, motifHeight + 7, side * halfSpan], [0, motifHeight + 1.2, side * 10.6], 0.8, 8);
    addWire(guyLine);
    addBulbLine(guyLine, 0, {
      bulbSpacing: 0.45,
      mode: 2,
    });
    for (let i = 0; i < 7; i++) {
      const t = (i + 0.5) / 7;
      const z = side * (halfSpan + (10.6 - halfSpan) * t);
      const y = motifHeight + 7 - 5.8 * t - 3.2 * t * (1 - t);
      addBulbLine(
        [
          [0, y, z],
          [0, y - 1.3 - 1.1 * hash01(spanIndex, i), z],
        ],
        1,
        {
          bulbSpacing: 0.26,
          mode: 3,
          phase: hash01(spanIndex, i + 9),
          phasePerMeter: -0.25,
        },
      );
    }
  }
};

/** одна перетяжка: столбы, фигура и тросы; false, если крепить не к чему */
const addNevskyGarland = (garland: GarlandBuilder, distanceToWall: DistanceToWall, span: number[], spanIndex: number) => {
  const sides = measureSpanSides(distanceToWall, span);
  if (!sides) {
    return false;
  }
  const [x, y, directionX, directionY] = span;
  const normalX = -directionY;
  const normalY = directionX;
  const [[leftWidth, isLeftOpen], [rightWidth, isRightOpen]] = sides;
  const centerShift = (leftWidth - rightWidth) / 2;
  const halfSpan = (leftWidth + rightWidth) / 2;
  const motifHeight = 10.2;
  garland.setOrigin(x + normalX * centerShift, y + normalY * centerShift, Math.atan2(directionY, directionX));
  for (const [needsPole, side] of [
    [isLeftOpen, -1],
    [isRightOpen, 1],
  ]) {
    if (needsPole) {
      garland.builder.bar(0, 0, side * halfSpan, 0, motifHeight + 7.6, side * halfSpan, 0.13, 23, [52, 55, 60]);
      garland.builder.round(0, side * halfSpan, 0.25);
    }
  }
  NEVSKY_MOTIFS[spanIndex % 3](garland, motifHeight);
  garland.addWire(sagLine([0, motifHeight + 7.2, -halfSpan], [0, motifHeight + 7.2, halfSpan], 0.9, 8));
  addGuyLines(garland, motifHeight, halfSpan, spanIndex);
  garland.addWire(
    [
      [0, motifHeight - 0.3, -halfSpan],
      [0, motifHeight - 0.3, halfSpan],
    ],
    0.012,
  );
  return true;
};

/** перетяжки с фигурами поперёк Невского */
export interface StreetGarlands {
  city: City;
  garland: GarlandBuilder;
  distanceToWall: DistanceToWall;
}

export function* addNevskyGarlands({ city, garland, distanceToWall }: StreetGarlands) {
  let spanIndex = 0;
  for (const span of findNevskySpans(city)) {
    yield;
    if (addNevskyGarland(garland, distanceToWall, span, spanIndex)) {
      spanIndex++;
    }
  }
}
