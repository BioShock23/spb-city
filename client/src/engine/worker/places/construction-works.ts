import { vectorLength } from '../../shared/math/vector-length.ts';
import { railwayBridgeLine, railwayBridgeSpan } from '../../shared/city/water-obstacles.ts';
import type { Vec3 } from '../../shared/math/vec3.ts';
import type { AddBox } from '../geometry/facades.ts';
import type { QuadCorners, TileMeshBuilder } from '../tiles/tile-geometry.ts';

interface RailwayBridgeTile {
  originX: number;
  originY: number;
  tileSize: number;
  wet: (x: number, y: number) => unknown;
}

interface SiteFenceTile {
  originX: number;
  originY: number;
  tileSize: number;
  find: (x: number, y: number) => { outline: number[]; height: number } | null | undefined;
  road: (x: number, y: number) => unknown;
  busy: (x: number, y: number, radius: number) => unknown;
}

/** пролёты железнодорожного моста через Неву и два крана */
export function buildRailwayBridge(builder: TileMeshBuilder, addBox: AddBox, { originX, originY, tileSize, wet: isWater }: RailwayBridgeTile) {
  const [x0, y0, x1, y1] = railwayBridgeLine;
  if (x1 + 300 < originX || x0 - 300 > originX + tileSize || y1 + 300 < originY || y0 - 300 > originY + tileSize) {
    return;
  }
  const { dirX, dirY, startAlong, endAlong, spanCount, halfWidth } = railwayBridgeSpan(isWater);
  const yaw = Math.atan2(dirY, dirX);
  const segmentCount = Math.round((endAlong - startAlong) / 12);
  const segmentLength = (endAlong - startAlong) / segmentCount;
  const middle = (startAlong + endAlong) / 2;
  const deckHeightAt = (along: number) => 7.2 + 4.6 * (1 - (((along - middle) / (endAlong - startAlong)) * 2) ** 2);
  const isInTile = (x: number, y: number) => x >= originX && x < originX + tileSize && y >= originY && y < originY + tileSize;
  const toTileLocal = (along: number, across: number) => [x0 + dirX * along - dirY * across - originX, y0 + dirY * along + dirX * across - originY];
  const steelColor = [92, 112, 124];
  const concreteColor = [158, 156, 150];
  const deckVertex = (along: number, across: number, z: number, normal: number[], color: number[], u: number, v: number) => {
    const point = toTileLocal(along, across);
    return builder.addVertex(point[0], z, -point[1], 9, ...(normal as Vec3), ...(color as Vec3), u, v);
  };
  for (let i = 0; i < segmentCount; i++) {
    const fromAlong = startAlong + i * segmentLength;
    const toAlong = fromAlong + segmentLength;
    const midAlong = (fromAlong + toAlong) / 2;
    if (!isInTile(x0 + dirX * midAlong, y0 + dirY * midAlong)) {
      continue;
    }
    const fromZ = deckHeightAt(fromAlong);
    const toZ = deckHeightAt(toAlong);
    const girderDepth = (along: number) => {
      const spanPhase = (((along - startAlong) / (endAlong - startAlong)) * spanCount) % 1;
      return 1.9 + 2.1 * (2 * Math.abs(spanPhase - 0.5)) ** 2;
    };
    const fromDepth = girderDepth(fromAlong);
    const toDepth = girderDepth(toAlong - 0.01);
    builder.quad(
      deckVertex(fromAlong, -halfWidth, fromZ, [0, 1, 0], concreteColor, 0, 0),
      deckVertex(toAlong, -halfWidth, toZ, [0, 1, 0], concreteColor, 1, 0),
      deckVertex(toAlong, halfWidth, toZ, [0, 1, 0], concreteColor, 1, 1),
      deckVertex(fromAlong, halfWidth, fromZ, [0, 1, 0], concreteColor, 0, 1),
    );
    builder.quad(
      deckVertex(fromAlong, halfWidth, fromZ - fromDepth, [0, -1, 0], steelColor, 0, 0),
      deckVertex(toAlong, halfWidth, toZ - toDepth, [0, -1, 0], steelColor, 1, 0),
      deckVertex(toAlong, -halfWidth, toZ - toDepth, [0, -1, 0], steelColor, 1, 1),
      deckVertex(fromAlong, -halfWidth, fromZ - fromDepth, [0, -1, 0], steelColor, 0, 1),
    );
    for (const side of [1, -1]) {
      const normal = [-dirY * side, 0, -dirX * side];
      const corners = [
        deckVertex(fromAlong, halfWidth * side, fromZ - fromDepth, normal, steelColor, 0, 0),
        deckVertex(toAlong, halfWidth * side, toZ - toDepth, normal, steelColor, 1, 0),
        deckVertex(toAlong, halfWidth * side, toZ, normal, steelColor, 1, 1),
        deckVertex(fromAlong, halfWidth * side, fromZ, normal, steelColor, 0, 1),
      ];
      if (side > 0) {
        builder.quad(corners[1], corners[0], corners[3], corners[2]);
      } else {
        builder.quad(...(corners as QuadCorners));
      }
      const railPoint = toTileLocal(midAlong, side * (halfWidth - 0.3));
      addBox(builder, railPoint[0], railPoint[1], (fromZ + toZ) / 2 + 0.95, yaw, segmentLength / 2, 0.04, 0.08, [214, 120, 40]);
      addBox(builder, railPoint[0], railPoint[1], (fromZ + toZ) / 2, yaw, 0.05, 0.05, 1, [214, 120, 40]);
    }
    if (i == 0 || i == segmentCount - 1) {
      const endPoint = toTileLocal(i ? endAlong : startAlong, 0);
      addBox(builder, endPoint[0], endPoint[1], -3, yaw, 1.6, halfWidth, (i ? toZ : fromZ) + 2.6, concreteColor);
      for (let across = -halfWidth + 1; across < halfWidth; across += 1.4) {
        const rebarPoint = toTileLocal(i ? endAlong + 1.2 : startAlong - 1.2, across);
        addBox(builder, rebarPoint[0], rebarPoint[1], (i ? toZ : fromZ) - 0.6, yaw, 0.05, 0.05, 1.5, [120, 66, 40]);
      }
    }
  }
  for (let span = 1; span < spanCount; span++) {
    const pierAlong = startAlong + ((endAlong - startAlong) * span) / spanCount;
    if (!isInTile(x0 + dirX * pierAlong, y0 + dirY * pierAlong)) {
      continue;
    }
    const pierPoint = toTileLocal(pierAlong, 0);
    addBox(builder, pierPoint[0], pierPoint[1], -4, yaw, 3.4, halfWidth + 2, 5.4, concreteColor);
    addBox(builder, pierPoint[0], pierPoint[1], 1.4, yaw, 2.2, halfWidth - 2, deckHeightAt(pierAlong) - 5.2, concreteColor);
  }
  for (const [craneAlong, craneAcross, mastHeight, jibYaw] of [
    [startAlong - 16, 30, 46, 0.9],
    [endAlong + 18, -30, 52, 3.6],
  ]) {
    if (!isInTile(x0 + dirX * craneAlong - dirY * craneAcross, y0 + dirY * craneAlong + dirX * craneAcross)) {
      continue;
    }
    const base = toTileLocal(craneAlong, craneAcross);
    const craneColor = [226, 176, 40];
    const cosJib = Math.cos(jibYaw);
    const sinJib = Math.sin(jibYaw);
    addBox(builder, base[0], base[1], 0, 0, 3, 3, 0.8, concreteColor);
    for (const legX of [-0.8, 0.8]) {
      for (const legY of [-0.8, 0.8]) {
        addBox(builder, base[0] + legX, base[1] + legY, 0.8, 0, 0.09, 0.09, mastHeight, craneColor);
      }
    }
    for (let braceZ = 2; braceZ < mastHeight; braceZ += 2.4) {
      for (const legOffset of [-0.8, 0.8]) {
        addBox(builder, base[0] + legOffset, base[1], braceZ, 0, 0.05, 0.8, 0.1, craneColor);
        addBox(builder, base[0], base[1] + legOffset, braceZ, 0, 0.8, 0.05, 0.1, craneColor);
      }
    }
    addBox(builder, base[0] + cosJib * 17, base[1] + sinJib * 17, mastHeight, jibYaw, 25, 0.5, 0.18, craneColor);
    addBox(builder, base[0] + cosJib * 17, base[1] + sinJib * 17, mastHeight + 1.3, jibYaw, 25, 0.08, 0.12, craneColor);
    for (let jibAlong = -7; jibAlong < 42; jibAlong += 3) {
      addBox(builder, base[0] + cosJib * jibAlong, base[1] + sinJib * jibAlong, mastHeight, jibYaw, 0.06, 0.06, 1.3, craneColor);
    }
    addBox(builder, base[0] - cosJib * 7, base[1] - sinJib * 7, mastHeight - 1.6, jibYaw, 1.6, 1, 1.7, [120, 120, 116]);
    addBox(
      builder,
      base[0] + cosJib * 1.6 - sinJib * 1.2,
      base[1] + sinJib * 1.6 + cosJib * 1.2,
      mastHeight - 1.8,
      jibYaw,
      0.8,
      0.7,
      1.7,
      [214, 216, 214],
    );
    addBox(builder, base[0], base[1], mastHeight, 0, 0.2, 0.2, 6, craneColor);
    addBox(builder, base[0] + cosJib * 26, base[1] + sinJib * 26, mastHeight - 22, 0, 0.03, 0.03, 22, [40, 40, 42]);
  }
}

/** стройки: f забор, l леса */
const constructionSites: [x: number, y: number, kind: string, offset: number][] = [
  [95, -3651, 'f', 5],
  [338, -8100, 'f', 5],
  [588, 262, 'l', 1.1],
  [599, 326, 'l', 1.1],
];

/** ставит заборы и строительные леса вокруг контура дома */
export function buildSiteFences(builder: TileMeshBuilder, addBox: AddBox, { originX, originY, tileSize, find: findBuilding, road: isOnRoad, busy: isBusy }: SiteFenceTile) {
  for (const [x, y, fenceKind, offset] of constructionSites) {
    if (x < originX || x >= originX + tileSize || y < originY || y >= originY + tileSize) {
      continue;
    }
    const building = findBuilding(x, y);
    if (!building) {
      continue;
    }
    const outline = building.outline;
    const cornerCount = outline.length / 2;
    const expanded: number[][] = [];
    for (let i = 0; i < cornerCount; i++) {
      const prevIndex = (i + cornerCount - 1) % cornerCount;
      const nextIndex = (i + 1) % cornerCount;
      const edgeNormal = (from: number, to: number) => {
        const dx = outline[to * 2] - outline[from * 2];
        const dy = outline[to * 2 + 1] - outline[from * 2 + 1];
        const edgeLength = vectorLength(dx, dy) || 1;
        return [dy / edgeLength, -dx / edgeLength];
      };
      const normalBefore = edgeNormal(prevIndex, i);
      const normalAfter = edgeNormal(i, nextIndex);
      const sumX = normalBefore[0] + normalAfter[0];
      const sumY = normalBefore[1] + normalAfter[1];
      const miter = Math.max(0.5, (sumX * sumX + sumY * sumY) / 2);
      expanded.push([outline[i * 2] + (sumX / miter) * offset, outline[i * 2 + 1] + (sumY / miter) * offset]);
    }
    let panelIndex = 0;
    for (let i = 0; i < cornerCount; i++) {
      const sideStart = expanded[i];
      const sideEnd = expanded[(i + 1) % cornerCount];
      const sideLength = vectorLength(sideEnd[0] - sideStart[0], sideEnd[1] - sideStart[1]);
      const panelCount = Math.max(1, Math.round(sideLength / 2.5));
      const angle = Math.atan2(sideEnd[1] - sideStart[1], sideEnd[0] - sideStart[0]);
      if (!(sideLength < 0.4)) {
        for (let k = 0; k < panelCount; k++, panelIndex++) {
          const t = (k + 0.5) / panelCount;
          const x = sideStart[0] + (sideEnd[0] - sideStart[0]) * t;
          const y = sideStart[1] + (sideEnd[1] - sideStart[1]) * t;
          const halfPanel = sideLength / panelCount / 2;
          if (isOnRoad(x, y) || isBusy(x, y, 0.3)) {
            continue;
          }
          const cosA = Math.cos(angle);
          const sinA = Math.sin(angle);
          const postX = x - cosA * halfPanel - originX;
          const postY = y - sinA * halfPanel - originY;
          if (fenceKind == 'f') {
            addBox(
              builder,
              x - originX,
              y - originY,
              0.25,
              angle,
              halfPanel - 0.03,
              0.025,
              1.9,
              panelIndex % 6 == 3 ? [214, 218, 220] : [52, 96, 142],
            );
            addBox(builder, postX, postY, 0.12, angle, 0.04, 0.04, 2.1, [150, 154, 156]);
            if (panelIndex % 2) {
              addBox(builder, postX + sinA * 0.35, postY - cosA * 0.35, 0.12, angle, 0.3, 0.3, 0.22, [158, 156, 150]);
            }
          } else {
            const scaffoldHeight = building.height + 1.2;
            addBox(builder, postX, postY, 0.12, angle, 0.04, 0.04, scaffoldHeight, [150, 150, 146]);
            for (let level = 2.1; level < scaffoldHeight; level += 2) {
              addBox(builder, x - originX, y - originY, level, angle, halfPanel, 0.5, 0.05, [140, 112, 76]);
              addBox(
                builder,
                x + sinA * 0.45 - originX,
                y - cosA * 0.45 - originY,
                level + 1,
                angle,
                halfPanel,
                0.025,
                0.05,
                [150, 150, 146],
              );
            }
            if ((panelIndex * 7) % 9 > 1) {
              addBox(
                builder,
                x + sinA * 0.55 - originX,
                y - cosA * 0.55 - originY,
                2.1,
                angle,
                halfPanel,
                0.015,
                scaffoldHeight - 2.3,
                [176, 190, 182],
              );
            }
          }
        }
      }
    }
  }
}
