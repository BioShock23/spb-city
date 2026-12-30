import { vectorLength } from '../../../shared/math/vector-length.ts';
import type { Road } from '../../../shared/city/decode/roads-and-water.ts';
import type { CarGame } from '../car-drive.ts';
import type { WallSegment } from '../collision.ts';

/** режет стены там, где сквозь них идёт проезжая дорога: арки и ворота */
export function cutWallsAtRoads(walls: WallSegment[], roads: Iterable<Road>) {
  const roadSegments: number[] = [];
  for (const road of roads) {
    if (road.roadClass <= 3 && road.w >= 4) {
      for (let points = road.points, i = 0; i < points.length - 2; i += 2) {
        roadSegments.push(points[i], points[i + 1], points[i + 2], points[i + 3], road.w / 2 + 0.4);
      }
    }
  }
  const clipped: WallSegment[] = [];
  for (const wall of walls) {
    const minX = Math.min(wall[0], wall[2]);
    const maxX = Math.max(wall[0], wall[2]);
    const minY = Math.min(wall[1], wall[3]);
    const maxY = Math.max(wall[1], wall[3]);
    const dx = wall[2] - wall[0];
    const dy = wall[3] - wall[1];
    const wallLength = vectorLength(dx, dy) || 1;
    let gaps: number[][] | null = null;
    for (let i = 0; i < roadSegments.length; i += 5) {
      const ax = roadSegments[i];
      const ay = roadSegments[i + 1];
      const bx = roadSegments[i + 2];
      const by = roadSegments[i + 3];
      if (Math.max(ax, bx) < minX || Math.min(ax, bx) > maxX || Math.max(ay, by) < minY || Math.min(ay, by) > maxY) {
        continue;
      }
      const sideA = dx * (ay - wall[1]) - dy * (ax - wall[0]);
      const sideB = dx * (by - wall[1]) - dy * (bx - wall[0]);
      const roadDx = bx - ax;
      const roadDy = by - ay;
      const sideStart = roadDx * (wall[1] - ay) - roadDy * (wall[0] - ax);
      const sideEnd = roadDx * (wall[3] - ay) - roadDy * (wall[2] - ax);
      if (sideA * sideB < 0 && sideStart * sideEnd < 0) {
        const crossAlong = (sideStart / (sideStart - sideEnd)) * wallLength;
        const halfGap =
          roadSegments[i + 4] / Math.max(0.3, Math.abs(dx * roadDy - dy * roadDx) / (wallLength * (vectorLength(roadDx, roadDy) || 1)));
        (gaps ||= []).push([crossAlong - halfGap, crossAlong + halfGap]);
      }
    }
    if (!gaps) {
      clipped.push(wall);
      continue;
    }
    gaps.sort((a, b) => a[0] - b[0]);
    let cursor = 0;
    const keepPiece = (from: number, to: number) => {
      if (to - from > 0.5) {
        clipped.push([
          wall[0] + (dx * from) / wallLength,
          wall[1] + (dy * from) / wallLength,
          wall[0] + (dx * to) / wallLength,
          wall[1] + (dy * to) / wallLength,
          wall[4],
          wall[5],
        ]);
      }
    };
    for (const [gapStart, gapEnd] of gaps) {
      keepPiece(cursor, gapStart);
      cursor = Math.max(cursor, gapEnd);
    }
    keepPiece(cursor, wallLength);
  }
  return clipped;
}

export type WallsOffRoads = (tileKey: number, x: number, y: number) => WallSegment[];

/** стены клетки с проездами, результат на каждый набор стен считается один раз */
export function createWallsOffRoads(game: CarGame): WallsOffRoads {
  const clippedWallsCache = new WeakMap<WallSegment[], WallSegment[]>();
  return (tileKey, x, y) => {
    const walls = game.segs(tileKey);
    let clipped = clippedWallsCache.get(walls);
    if (!clipped) {
      clipped = cutWallsAtRoads(walls, game.roadsNear(x, y, 1));
      clippedWallsCache.set(walls, clipped);
    }
    return clipped;
  };
}
