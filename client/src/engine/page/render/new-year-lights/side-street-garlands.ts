import { sagLine } from './garland-builder.ts';
import type { StreetGarlands } from './nevsky-garlands.ts';

/** нити лампочек над пешеходными улицами у Невского */
export function* addSideStreetGarlands({ city, garland, distanceToWall }: StreetGarlands) {
  const { setOrigin, addWire, addBulbLine } = garland;
  for (const streetName of [
    'Малая Конюшенная улица',
    'улица Рубинштейна',
    'Большая Конюшенная улица',
    'Думская улица',
    'Караванная улица',
  ]) {
    const nameId = city.names.indexOf(streetName) + 1;
    let strandCounter = 0;
    for (const road of city.roads) {
      if (road.nameIndex != nameId || road.isBridge || (road.roadClass > 4 && !/Малая/.test(streetName))) {
        continue;
      }
      const points = road.points;
      for (let i = 0; i < points.length - 2; i += 2) {
        const dx = points[i + 2] - points[i];
        const dy = points[i + 3] - points[i + 1];
        const segmentLength = Math.hypot(dx, dy);
        if (!(segmentLength < 9)) {
          for (let walked = 4; walked < segmentLength - 3; walked += 11) {
            if (!(strandCounter++ & 3)) {
              yield;
            }
            const x = points[i] + (dx * walked) / segmentLength;
            const y = points[i + 1] + (dy * walked) / segmentLength;
            const directionX = dx / segmentLength;
            const directionY = dy / segmentLength;
            const leftDistance = distanceToWall(x, y, -directionY, directionX, 17);
            const rightDistance = distanceToWall(x, y, directionY, -directionX, 17);
            if (!leftDistance || !rightDistance) {
              continue;
            }
            setOrigin(x, y, Math.atan2(directionY, directionX));
            const height = 8.4 + 0.5 * (strandCounter & 1);
            const strand = sagLine([-3, height, -leftDistance], [3, height, rightDistance], 0.9, 8);
            const crossStrand = sagLine([3, height + 0.2, -leftDistance], [-3, height + 0.2, rightDistance], 0.7, 8);
            addWire(strand, 0.012);
            addBulbLine(strand, 0, {
              bulbSpacing: 0.5,
              mode: 0,
              w: 0.7,
            });
            if (strandCounter % 3 == 0) {
              addWire(crossStrand, 0.012);
              addBulbLine(crossStrand, /Рубин|Думск/.test(streetName) ? (walked: number) => [7, 6, 4, 0][(walked / 2) & 3] : 1, {
                bulbSpacing: 0.55,
                mode: 2,
              });
            }
          }
        }
      }
    }
  }
}
