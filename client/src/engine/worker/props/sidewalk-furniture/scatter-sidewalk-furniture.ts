import { vectorLength } from '../../../shared/math/vector-length.ts';
import type { ExtendedStreetKit } from './extend-street-kit.ts';
import type { Road } from '../../../shared/city/decode/roads-and-water.ts';
import type { StreetScatter } from '../street-clutter.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';

/** расставляет киоски, клумбы, цепи, часы, ремонт */
export function scatterSidewalkFurniture({
  roads,
  hash,
  originX,
  originY,
  tileSize,
  ok: claimSpot,
  propKit: kit,
  road: isOnRoad,
  lawn: isOnLawn,
  isSquareRoad,
}: StreetScatter & {
  propKit: ExtendedStreetKit;
  lawn: (x: number, y: number) => unknown;
  isSquareRoad: (road: Road) => boolean;
}) {
  for (const road of roads) {
    if (road.roadClass < 1 || road.roadClass > 4 || road.isBridge || road.z || road.w < 5 || !road.nameIndex) {
      continue;
    }
    const path = road.points;
    const centerDistance = vectorLength(originX + 250, originY + 250);
    const isCentral = centerDistance < 5400;
    const isMainRoad = road.roadClass < 3;
    const isOnSquare = isSquareRoad(road);
    for (const side of [1, -1]) {
      let along = 11 + hash(road.index, side + 70) * 12;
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
        const yaw = Math.atan2(dirY * side, dirX * side);
        for (; along < segmentLength; along += isCentral ? 13 : 31) {
          const kindRoll = hash(road.index * 13 + i, along * 3 + side * 5);
          const seed = hash(road.index * 29 + i, along * 11 + side);
          const x = path[i] + dirX * along;
          const y = path[i + 1] + dirY * along;
          if (x < originX || x >= originX + tileSize || y < originY || y >= originY + tileSize) {
            continue;
          }
          const claimAt = (offset: number, radius: number): false | Vec3 => {
            const spotX = x + normalX * (road.w / 2 + offset);
            const spotY = y + normalY * (road.w / 2 + offset);
            return (
              spotX > originX &&
              spotY > originY &&
              spotX < originX + tileSize &&
              spotY < originY + tileSize &&
              !isOnRoad(spotX + normalX * 1.6, spotY + normalY * 1.6) &&
              !isOnLawn(spotX, spotY) &&
              !isOnLawn(spotX + dirX * radius, spotY + dirY * radius) &&
              !isOnLawn(spotX - dirX * radius, spotY - dirY * radius) &&
              claimSpot(spotX, spotY, radius) && [spotX - originX, spotY - originY, 0.16]
            );
          };
          const claimDeepest = (radius: number, minOffset = 3.3): Vec3 | 0 => {
            for (let offset = 11; offset >= minOffset + radius * 0.75; offset -= 0.8) {
              const spot = claimAt(offset, radius);
              if (spot) {
                return spot;
              }
            }
            return 0;
          };
          let spot;
          if (!isOnSquare) {
            if (isCentral) {
              if (kindRoll < 0.2) {
                if (kindRoll < 0.05 && (spot = claimDeepest(1))) {
                  kit.planter(...spot, yaw, seed);
                }
              } else if (kindRoll < 0.25) {
                if (kindRoll < 0.21 && isMainRoad && (spot = claimDeepest(1.5))) {
                  kit.kiosk(...spot, yaw, seed);
                }
              } else if (kindRoll < 0.36) {
                if ((spot = claimDeepest(0.5))) {
                  kit.aframe(...spot, yaw + Math.PI / 2 + (seed - 0.5) * 0.5, seed);
                }
              } else if (kindRoll < 0.46) {
                if ((spot = claimDeepest(0.6))) {
                  kit.vase(...spot, yaw, seed);
                }
              } else if (kindRoll < 0.5) {
                if ((spot = claimDeepest(1.7, 4))) {
                  kit.bed(...spot, yaw, seed);
                }
              } else if (kindRoll < 0.515 && isMainRoad) {
                if ((spot = claimDeepest(1.8, 4.5))) {
                  kit.vent(...spot, yaw, seed);
                }
              } else if (kindRoll < 0.57 && (spot = claimDeepest(0.5))) {
                kit.planter(...spot, yaw, seed);
              }
            } else if (kindRoll < 0.035) {
              if ((spot = claimDeepest(1.5))) {
                kit.kiosk(...spot, yaw, seed);
              }
            } else if (kindRoll >= 0.1 && kindRoll < 0.2 && (spot = claimDeepest(1.7, 4))) {
              kit.bed(...spot, yaw, seed);
            }
          }
          const secondShift = 6.2;
          const secondRoll = hash(road.index * 41 + i, along * 5 + side * 3);
          if (along + secondShift < segmentLength) {
            const claimShifted = (offset: number, radius: number): false | Vec3 => {
              const spotX = x + dirX * secondShift + normalX * (road.w / 2 + offset);
              const spotY = y + dirY * secondShift + normalY * (road.w / 2 + offset);
              return (
                spotX > originX &&
                spotY > originY &&
                spotX < originX + tileSize &&
                spotY < originY + tileSize &&
                !isOnRoad(spotX + normalX * 1.6, spotY + normalY * 1.6) &&
                claimSpot(spotX, spotY, radius) && [spotX - originX, spotY - originY, 0.16]
              );
            };
            if (isCentral && secondRoll < 0.22) {
              if (
                (spot = claimShifted(0.5, 0.5)) &&
                [-3.5, 3.5].every((alongOffset) =>
                  claimSpot(
                    x + dirX * (secondShift + alongOffset) + normalX * (road.w / 2 + 0.5),
                    y + dirY * (secondShift + alongOffset) + normalY * (road.w / 2 + 0.5),
                    0.3,
                  ),
                )
              ) {
                kit.chain(...spot, yaw, seed);
              }
            } else if (secondRoll < 0.32) {
              if ((spot = claimShifted(1.05, 1.4))) {
                kit.bikes(...spot, yaw, seed);
              }
            } else if (isCentral && secondRoll < 0.36) {
              if ((spot = claimShifted(0.8, 0.5))) {
                kit.clock(...spot, yaw + Math.PI / 2, seed);
              }
            } else if (secondRoll < 0.4) {
              if ((spot = claimShifted(0.7, 0.4))) {
                kit.post(...spot, yaw + Math.PI, seed);
              }
            } else if (secondRoll < 0.43 && (spot = claimShifted(1.35, 1.5))) {
              kit.roadworks(...spot, yaw, seed);
            }
            if (secondRoll > 0.86 && secondRoll < 0.93 && road.roadClass < 4 && road.w >= 6) {
              const laneOffset = road.w > 10 ? road.w / 2 - 1.75 - 3.4 : road.w / 4;
              kit.steam(x + normalX * laneOffset - originX, y + normalY * laneOffset - originY, 0.05, seed);
            }
          }
        }
        along -= segmentLength;
      }
    }
  }
}
