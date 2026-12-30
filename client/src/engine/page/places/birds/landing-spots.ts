import { clamp } from '../../../shared/math/scalar.ts';
import type { Flock, Ledge } from './create-birds.ts';
import type { WorldContext } from '../../player/on-foot.ts';

/** ближайший к точке парапет набережной длиннее 6 метров, -1 если рядом нет */
const findNearestParapet = (parapets: ArrayLike<number>, x: number, y: number) => {
  let bestSegment = -1;
  let bestDistanceSq = 4900;
  for (let i = 0; i < parapets.length; i += 8) {
    const dx = parapets[i + 2] - parapets[i];
    const dy = parapets[i + 3] - parapets[i + 1];
    const manhattan = Math.abs(dx) + Math.abs(dy);
    const t = clamp(((x - parapets[i]) * dx + (y - parapets[i + 1]) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1);
    const distanceSq = (parapets[i] + dx * t - x) ** 2 + (parapets[i + 1] + dy * t - y) ** 2;
    if (distanceSq < bestDistanceSq && manhattan > 6) {
      bestDistanceSq = distanceSq;
      bestSegment = i;
    }
  }
  return bestSegment;
};

interface LandingSpotsOptions extends Pick<WorldContext, 'player' | 'city' | 'tileOf' | 'tiles'> {
  isInBuilding: WorldContext['isInsideBuilding'];
  groundAt: WorldContext['ground'];
  isWater: WorldContext['water'];
  isOnRoad: (x: number, y: number) => boolean;
}

/** где птицам сесть: карнизы домов, парапеты, открытая земля */
export function createLandingSpots({ player, city, tileOf, tiles, isInBuilding, groundAt, isWater, isOnRoad }: LandingSpotsOptions) {
  let bestLedge: Ledge | null = null;
  let bestScore = 1000000000;
  const checkLedges = (b: number, x: number, y: number, maxDistance: number) => {
    const buildings = city.buildings;
    const height = buildings.heightQuarters[b] / 4;
    if (buildings.baseHeightQuarters[b] > 1 || height < 5 || height > 27 || buildings.flags[b] & 1) {
      return;
    }
    const ringStart = buildings.ring[buildings.firstRing[b]];
    const ringEnd = buildings.ring[buildings.firstRing[b] + 1];
    if (!(Math.abs(buildings.pointX[ringStart] - x) > 90 || Math.abs(buildings.pointY[ringStart] - y) > 90)) {
      for (let k = ringStart; k < ringEnd; k++) {
        const nextK = k + 1 < ringEnd ? k + 1 : ringStart;
        const dx = buildings.pointX[nextK] - buildings.pointX[k];
        const dy = buildings.pointY[nextK] - buildings.pointY[k];
        const edgeLength = Math.sqrt(dx * dx + dy * dy);
        if (edgeLength < 11) {
          continue;
        }
        const midX = buildings.pointX[k] + dx / 2;
        const midY = buildings.pointY[k] + dy / 2;
        const distance = Math.sqrt((midX - x) ** 2 + (midY - y) ** 2);
        const normalX = dy / edgeLength;
        const normalY = -dx / edgeLength;
        if (distance > maxDistance || (player.x - midX) * normalX + (player.y - midY) * normalY < 3) {
          continue;
        }
        const score = distance + Math.random() * 25;
        if (score < bestScore && !isInBuilding(midX + normalX * 1.2, midY + normalY * 1.2)) {
          bestScore = score;
          bestLedge = [
            buildings.pointX[k] + (dx / edgeLength) * 0.8,
            buildings.pointY[k] + (dy / edgeLength) * 0.8,
            dx / edgeLength,
            dy / edgeLength,
            edgeLength - 1.6,
            height + 0.12,
            normalX,
            normalY,
          ];
        }
      }
    }
  };
  const findLedge = (x: number, y: number, maxDistance: number) => {
    const buildings = city.buildings;
    bestLedge = null;
    bestScore = 1000000000;
    for (let j = -1; j < 2; j++) {
      for (let i = -1; i < 2; i++) {
        const sampleX = x + i * 45;
        const sampleY = y + j * 45;
        const tileKey = tileOf(sampleX, sampleY);
        if ((i || j) && tileKey == tileOf(x, y)) {
          continue;
        }
        const firstBuilding = buildings.firstInTile[tileKey];
        if (firstBuilding >= 0) {
          for (let b = firstBuilding; b < firstBuilding + buildings.countInTile[tileKey]; b++) {
            checkLedges(b, x, y, maxDistance);
          }
        }
      }
    }
    return bestLedge;
  };
  const isOpenGround = (x: number, y: number) => groundAt(x, y, 1) !== null && !isWater(x, y) && !isOnRoad(x, y) && !isInBuilding(x, y);
  const landOnParapet = (flock: Flock, x: number, y: number) => {
    const tile = tiles.get(tileOf(x, y));
    const parapets = tile && tile.parapets;
    if (!parapets || !parapets.length) {
      return false;
    }
    const bestSegment = findNearestParapet(parapets, x, y);
    if (bestSegment < 0) {
      return false;
    }
    const dx = parapets[bestSegment + 2] - parapets[bestSegment];
    const dy = parapets[bestSegment + 3] - parapets[bestSegment + 1];
    const segmentLength = Math.sqrt(dx * dx + dy * dy);
    const along = clamp(
      ((player.x - parapets[bestSegment]) * dx + (player.y - parapets[bestSegment + 1]) * dy) / segmentLength +
        (Math.random() < 0.5 ? 14 : -14),
      4,
      Math.max(4, segmentLength - 4),
    );
    const halfSpread = Math.min(segmentLength, 8) / 2;
    flock.x = parapets[bestSegment] + (dx / segmentLength) * along;
    flock.y = parapets[bestSegment + 1] + (dy / segmentLength) * along;
    flock.ledgeOffset = clamp(along - halfSpread, 0, segmentLength - 2 * halfSpread);
    flock.ledge = [
      parapets[bestSegment] - (parapets[bestSegment + 6] * parapets[bestSegment + 4]) / 2,
      parapets[bestSegment + 1] - (parapets[bestSegment + 7] * parapets[bestSegment + 4]) / 2,
      dx / segmentLength,
      dy / segmentLength,
      segmentLength,
      parapets[bestSegment + 5] + 0.02,
      parapets[bestSegment + 6],
      parapets[bestSegment + 7],
    ];
    return true;
  };
  const placeFlock = (flock: Flock, minDistance: number, maxDistance: number) => {
    for (let attempt = 0; attempt < 14; attempt++) {
      const heading = player.yaw + (Math.random() - 0.5) * (attempt < 8 ? 1.7 : 6);
      const distance = minDistance + Math.random() * (maxDistance - minDistance);
      const x = player.x + Math.sin(heading) * distance;
      const y = player.y + Math.cos(heading) * distance;
      if (flock.g) {
        return landOnParapet(flock, x, y);
      }
      const clearance = attempt < 10 ? 5 : 2.2;
      if (
        isOpenGround(x, y) &&
        isOpenGround(x + clearance, y) &&
        isOpenGround(x - clearance, y) &&
        isOpenGround(x, y + clearance) &&
        isOpenGround(x, y - clearance)
      ) {
        flock.x = x;
        flock.y = y;
        return true;
      }
    }
    return false;
  };
  return { findLedge, placeFlock };
}
