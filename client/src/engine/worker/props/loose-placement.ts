import { vectorLength } from '../../shared/math/vector-length.ts';
import type { StreetScatter } from './street-clutter.ts';
import type { Vec2 } from '../../shared/math/vec3.ts';

export const createLooseKit = (loose: number[], originX: number, originY: number) => ({
  litterBin(x: number, y: number, z: number, yaw: number, seed: number) {
    loose.push(0, x + originX, y + originY, seed * 6.3, seed);
  },
  kick(x: number, y: number, z: number, yaw: number, seed: number) {
    const scooterCount = 3 + ((seed * seed * 8) | 0);
    const cosYaw = Math.cos(yaw);
    const sinYaw = Math.sin(yaw);
    for (let i = 0; i < scooterCount; i++) {
      const scooterYaw = yaw + Math.PI / 2 + (((seed * (i + 3) * 7) % 1) - 0.5) * 0.16;
      loose.push(1, x + originX + cosYaw * i * 0.52, y + originY + sinYaw * i * 0.52, Math.PI / 2 - scooterYaw, seed);
    }
  },
});

/** расставляет свободные предметы по улицам и дворам */
export function scatterLooseProps({
  roads,
  hash,
  originX,
  originY,
  tileSize,
  ok: claimSpot,
  looseProps: loose,
  road: isOnRoad,
  instances: yardPlacements,
  ray: castRay,
}: StreetScatter & {
  looseProps: number[];
  instances: Record<string, number[]>;
  ray: (x: number, y: number, dirX: number, dirY: number, reach: number) => number;
}) {
  const isInTile = (x: number, y: number) => x >= originX && x < originX + tileSize && y >= originY && y < originY + tileSize;
  const isCentral = vectorLength(originX + 250, originY + 250) < 5400;
  const canPlace = (x: number, y: number, radius: number) => !isOnRoad(x, y) && claimSpot(x, y, radius);
  for (const road of roads) {
    if (road.roadClass < 1 || road.roadClass > 4 || road.isBridge || road.z || road.w < 4 || !road.nameIndex) {
      continue;
    }
    const path = road.points;
    for (const side of [1, -1]) {
      let along = 11 + hash(road.index, side + 71) * 20;
      for (let i = 0; i < path.length - 2; i += 2) {
        const edgeX = path[i + 2] - path[i];
        const edgeY = path[i + 3] - path[i + 1];
        const segmentLength = vectorLength(edgeX, edgeY);
        if (segmentLength < 0.1) {
          continue;
        }
        const dirX = edgeX / segmentLength;
        const dirY = edgeY / segmentLength;
        const normalX = -dirY * side;
        const normalY = dirX * side;
        const alongYaw = Math.atan2(dirX, dirY);
        const outYaw = Math.atan2(normalX, normalY);
        for (; along < segmentLength; along += isCentral ? 13 : 26) {
          const kindRoll = hash(road.index * 13 + i, along * 3 + side);
          const seed = hash(road.index * 7 + i, along * 11 + side);
          const x = path[i] + dirX * along;
          const y = path[i + 1] + dirY * along;
          if (!isInTile(x, y)) {
            continue;
          }
          const roadsideSpot = (offset: number, shift = 0): Vec2 => [
            x + normalX * (road.w / 2 + offset) + dirX * shift,
            y + normalY * (road.w / 2 + offset) + dirY * shift,
          ];
          let spot: Vec2 | number;
          if (!(isCentral && kindRoll < 0.17)) {
            if (kindRoll < 0.27) {
              const coneCount = 3 + ((seed * 3) | 0);
              if (canPlace(...(spot = roadsideSpot(0.7)), 0.8)) {
                for (let k = 0; k < coneCount; k++) {
                  const point = roadsideSpot(0.45 + (k & 1) * 0.2, (k - coneCount / 2) * 1.25);
                  loose.push(2, point[0], point[1], alongYaw + k, seed);
                }
              }
            } else if (kindRoll < 0.4) {
              if (castRay(...roadsideSpot(2.2), normalX, normalY, 9) < 9 && canPlace(...(spot = roadsideSpot(2.2)), 0.75)) {
                loose.push(
                  6,
                  spot[0] - dirX * 0.33,
                  spot[1] - dirY * 0.33,
                  alongYaw + 0.1,
                  0.1 + seed * 0.2,
                  6,
                  spot[0] + dirX * 0.33,
                  spot[1] + dirY * 0.33,
                  alongYaw - 0.14,
                  0.4 + seed * 0.2,
                  6,
                  spot[0],
                  spot[1],
                  alongYaw + seed,
                  0.7 + seed * 0.3,
                );
                if (seed < 0.5) {
                  loose.push(6, spot[0] + normalX * 0.62, spot[1] + normalY * 0.62, alongYaw + seed * 3, seed);
                }
              }
            } else if (kindRoll < 0.47) {
              if (canPlace(...(spot = roadsideSpot(1.7)), 0.4)) {
                for (let k = 0; k < 3; k++) {
                  loose.push(
                    7,
                    spot[0] + dirX * k * 0.14 + normalX * (k & 1) * 0.1,
                    spot[1] + dirY * k * 0.14 + normalY * (k & 1) * 0.1,
                    seed * 6 + k,
                    (seed + k * 0.33) % 1,
                  );
                }
              }
            } else if (isCentral && kindRoll < 0.5) {
              spot = castRay(...roadsideSpot(1.6), normalX, normalY, 7);
              if (spot > 1.4 && spot < 7 && canPlace(...(spot = roadsideSpot(1 + spot)), 0.5)) {
                loose.push(8, (spot as Vec2)[0], (spot as Vec2)[1], outYaw + Math.PI, seed);
              }
            } else if (kindRoll > 0.9) {
              for (let k = 0; k < 2 + ((seed * 4) | 0); k++) {
                const point = roadsideSpot(0.7 + ((k * 5 + seed * 9) % 3) * 0.35, k * 0.42 - 0.8);
                if (canPlace(...point, 0.15)) {
                  loose.push(13, ...point, k, (seed + k * 0.3) % 1);
                }
              }
            } else if (kindRoll < 0.545 && canPlace(...(spot = roadsideSpot(2.6)), 0.8)) {
              loose.push(9, spot[0], spot[1], outYaw + Math.PI, seed);
            }
          }
          if (isCentral && road.roadClass < 4 && seed > 0.955 && side > 0) {
            loose.push(12, x, y, alongYaw, kindRoll);
          }
        }
        along -= segmentLength;
      }
    }
  }
  if (isInTile(60, -50)) {
    loose.push(5, 57, -47, 0, 0.1, 5, 61, -46, 0, 0.4, 5, 44, -44, 0, 0.75, 15, 84, -44, Math.PI * 1.5, 0.5);
    for (let pinRow = 0; pinRow < 4; pinRow++) {
      for (let k = 0; k <= pinRow; k++) {
        loose.push(17, 63 + pinRow * 0.44, -41 + (k - pinRow / 2) * 0.5, 0, 0.5);
      }
    }
    loose.push(16, 60.6, -41, 0, 0.5);
  }
  if (isCentral) {
    let placedCount = 0;
    for (let attempt = 0; attempt < 150 && placedCount < 7; attempt++) {
      const roll = hash(originX + attempt * 7, originY - attempt * 3);
      const x = originX + 500 * roll;
      const y = originY + 500 * hash(originY + attempt * 11, originX + attempt);
      if (isOnRoad(x, y) || !claimSpot(x, y, 1.9)) {
        continue;
      }
      let wallHits = 0;
      let nearestWall = 99;
      for (let k = 0; k < 8 && wallHits + 8 - k > 7; k++) {
        const distance = castRay(x, y, Math.cos((k * Math.PI) / 4), Math.sin((k * Math.PI) / 4), 30);
        if (distance < 30) {
          wallHits++;
        }
        if (distance < nearestWall) {
          nearestWall = distance;
        }
      }
      if (!(wallHits < 8 || nearestWall < 2.6)) {
        placedCount++;
        loose.push(11, x, y, roll * 6, roll, 5, x + Math.cos(roll * 9) * 3.4, y + Math.sin(roll * 9) * 3.4, 0, roll);
        if (roll > 0.5) {
          loose.push(9, x + Math.cos(roll * 9 + 2) * 3.6, y + Math.sin(roll * 9 + 2) * 3.6, roll * 20, roll);
        }
      }
    }
  }
  return () => {
    for (const [placementKind, isPlayground] of [
      ['play', 1],
      ['swing', 0],
    ] satisfies [placementKind: string, isPlayground: number][]) {
      for (let i = 0, placements = yardPlacements[placementKind] || []; i < placements.length; i += 8) {
        const x = placements[i] + originX;
        const y = originY - placements[i + 2];
        const roll = hash(Math.round(x), Math.round(y));
        for (let k = 0; k < 8; k++) {
          const angle = roll * 6 + k * 0.8;
          const spotX = x + Math.cos(angle) * (4.5 + k * 0.4);
          const spotY = y + Math.sin(angle) * (4.5 + k * 0.4);
          if (!(!isInTile(spotX, spotY) || !canPlace(spotX, spotY, 0.4))) {
            loose.push(5, spotX, spotY, angle, roll);
            if (isPlayground && roll < 0.6) {
              const goalSpot: Vec2 = [x + Math.cos(angle + 2) * 7, y + Math.sin(angle + 2) * 7];
              if (canPlace(...goalSpot, 1.6)) {
                loose.push(11, ...goalSpot, roll * 6, roll);
              }
            }
            if (roll > 0.45) {
              const extraSpot: Vec2 = [x + Math.cos(angle + 3.6) * 6, y + Math.sin(angle + 3.6) * 6];
              if (canPlace(...extraSpot, 0.8)) {
                loose.push(9, ...extraSpot, roll * 9, roll);
              }
            }
            break;
          }
        }
      }
    }
  };
}
