import { vectorLength } from '../../shared/math/vector-length.ts';
import {
  BRIDGE_PIER_STEP,
  bridgeDeckHeight,
  bridgeDeckWidth,
  bridgeFarEndU,
  bridgeFirstPierU,
  bridgeHeightAtStart,
  bridgeSideShift,
  bridgeStairStations,
  fromBridgeLocal,
  nevskyBridgeAxis,
  toBridgeLocal,
} from '../../shared/landmarks/nevsky-bridge.ts';
import { clamp01 } from '../../shared/math/scalar.ts';
import type { MeshBuilder } from '../../shared/geometry/mesh-builder.ts';
import type { AddBox } from '../geometry/facades.ts';
import type { Road } from '../../shared/city/decode/roads-and-water.ts';
import type { TileMeshBuilder, QuadCorners } from '../tiles/tile-geometry.ts';
import type { Vec3 } from '../../shared/math/vec3.ts';

export const bridgeRoadsideWidth = (road: Road, x: number, y: number) =>
  road.in! > 1 ? 0.1 : ((along) => bridgeDeckWidth(along) - bridgeSideShift(along) - 10.9)(toBridgeLocal(x, y)[0]);

export const bridgeDeckDepth = (x: number, y: number) => {
  const along = toBridgeLocal(x, y)[0];
  if (along > bridgeFirstPierU) {
    return 1.2 + 2.3 * (1 - clamp01((along - bridgeFirstPierU) / 3.6)) ** 2;
  }
  const spanPhase =
    along > bridgeFarEndU + BRIDGE_PIER_STEP * 11
      ? (along - bridgeFarEndU - BRIDGE_PIER_STEP * 11) / (bridgeFirstPierU - bridgeFarEndU - BRIDGE_PIER_STEP * 11)
      : ((along - bridgeFarEndU) / BRIDGE_PIER_STEP) % 1;
  const archT = Math.abs(spanPhase * 2 - 1);
  return 1.1 + 2.4 * archT * archT;
};

const isFarFromBridge = (x: number, y: number) => Math.abs(x - 4800) > 220 || Math.abs(y + 1350) > 150;

export const isOnBridgeApproach = (x: number, y: number, margin = 0) => {
  if (isFarFromBridge(x, y)) {
    return false;
  }
  const [along, across] = toBridgeLocal(x, y);
  return (
    (along > -58 - margin && along < 172 + margin && across > -9.3 - margin && across < 26.8 + margin) ||
    (along > 12.5 - margin && along < 34.4 + margin && across > -12.2 - margin && across < 29.6 + margin)
  );
};

export const capHeightNearBridge = (x: number, y: number, height: number) => {
  if (height > 6.7 || isFarFromBridge(x, y)) {
    return height;
  }
  const [along, across] = toBridgeLocal(x, y);
  const distance = Math.max(-58 - along, along, -9 - across, across - 26.4, 0);
  return Math.min(height, 4.6 + Math.max(0, distance - 0.5) * 0.07);
};

export const tileTouchesBridgeApproach = (originX: number, originY: number, tileSize: number) =>
  originX < 4960 && originX + tileSize > 4600 && originY < -1200 && originY + tileSize > -1480;

const approachRailingLines = [
  [4732, -1302, 4782, -1286],
  [4736.5, -1316.8, 4786, -1301.6],
  [4770, -1407, 4818, -1383.4],
  [4777, -1421.8, 4824, -1398.2],
];

/** строит съезд моста, подпорные стены, лестницы и перила */
export function buildBridgeApproach(builder: TileMeshBuilder, addBox: AddBox, originX: number, originY: number, tileSize: number) {
  if (!tileTouchesBridgeApproach(originX, originY, tileSize)) {
    return;
  }
  const isInTile = (x: number, y: number) => x >= originX && x < originX + tileSize && y >= originY && y < originY + tileSize;
  const stoneColor: Vec3 = [158, 148, 136];
  const asphaltColor: Vec3 = [70, 71, 74];
  const sidewalkColor: Vec3 = [150, 146, 138];
  const bridgeAngle = Math.atan2(nevskyBridgeAxis[1], nevskyBridgeAxis[0]);
  const bridgeVertex = (along: number, across: number, z: number, material: number, normal: Vec3, color: Vec3, u: number, v: number) => {
    const worldPoint = fromBridgeLocal(along, across);
    return builder.addVertex(worldPoint[0] - originX, z, -(worldPoint[1] - originY), material, ...normal, ...color, u, v);
  };
  const leftNormal: Vec3 = [-nevskyBridgeAxis[1], 0, -nevskyBridgeAxis[0]];
  const rightNormal: Vec3 = [nevskyBridgeAxis[1], 0, nevskyBridgeAxis[0]];
  const addBridgeBox = (along: number, across: number, bottom: number, halfLength: number, halfWidth: number, height: number, color = stoneColor, material = 2) => {
    const worldPoint = fromBridgeLocal(along, across);
    if (isInTile(...worldPoint)) {
      addBox(
        builder,
        worldPoint[0] - originX,
        worldPoint[1] - originY,
        bottom,
        bridgeAngle,
        halfLength,
        halfWidth,
        height,
        color,
        material,
      );
    }
  };
  for (let along = 0; along < 178; along += along < 150 ? 6 : 4) {
    const nextAlong = along + (along < 150 ? 6 : 4);
    const midPoint = fromBridgeLocal((along + nextAlong) / 2, 8);
    if (!isInTile(...midPoint)) {
      continue;
    }
    const deckHeight = bridgeDeckHeight(along);
    const nextDeckHeight = bridgeDeckHeight(nextAlong);
    const slope = (nextDeckHeight - deckHeight) / (nextAlong - along);
    const slopeLength = vectorLength(1, slope);
    const deckNormal: Vec3 = [(-nevskyBridgeAxis[0] * slope) / slopeLength, 1 / slopeLength, (nevskyBridgeAxis[1] * slope) / slopeLength];
    const addDeckStrip = (nearAcross: number, farAcross: number, nextNearAcross: number, nextFarAcross: number, lift: number, material: number, color: Vec3) =>
      builder.quad(
        bridgeVertex(along, nearAcross, deckHeight + lift, material, deckNormal, color, along, nearAcross),
        bridgeVertex(nextAlong, nextNearAcross, nextDeckHeight + lift, material, deckNormal, color, nextAlong, nextNearAcross),
        bridgeVertex(nextAlong, nextFarAcross, nextDeckHeight + lift, material, deckNormal, color, nextAlong, nextFarAcross),
        bridgeVertex(along, farAcross, deckHeight + lift, material, deckNormal, color, along, farAcross),
      );
    addDeckStrip(5.42, bridgeDeckWidth(along) - 5.42, 5.42, bridgeDeckWidth(nextAlong) - 5.42, 0.045, 0, asphaltColor);
    for (const side of [-1, 1]) {
      const sideAcross = (along: number, offset: number) => (side < 0 ? -5.5 - offset : bridgeDeckWidth(along) + 5.5 + offset);
      const outwardNormal = side < 0 ? rightNormal : leftNormal;
      const inwardNormal = side < 0 ? leftNormal : rightNormal;
      const addSideWall = (offset: number, bottom: number, topRise: number, normal: Vec3, fromAlong: number, unusedAlong: number, toAlong = nextAlong) => {
        const deckHeightAt = (along: number) => bridgeDeckHeight(along);
        const corners: QuadCorners = [
          bridgeVertex(
            fromAlong,
            sideAcross(fromAlong, offset),
            bottom < -5 ? -0.1 : deckHeightAt(fromAlong) + bottom,
            2,
            normal,
            stoneColor,
            fromAlong,
            bottom < -5 ? -0.1 : deckHeightAt(fromAlong) + bottom,
          ),
          bridgeVertex(
            toAlong,
            sideAcross(toAlong, offset),
            bottom < -5 ? -0.1 : deckHeightAt(toAlong) + bottom,
            2,
            normal,
            stoneColor,
            toAlong,
            bottom < -5 ? -0.1 : deckHeightAt(toAlong) + bottom,
          ),
          bridgeVertex(
            toAlong,
            sideAcross(toAlong, offset),
            deckHeightAt(toAlong) + topRise,
            2,
            normal,
            stoneColor,
            toAlong,
            deckHeightAt(toAlong) + topRise,
          ),
          bridgeVertex(
            fromAlong,
            sideAcross(fromAlong, offset),
            deckHeightAt(fromAlong) + topRise,
            2,
            normal,
            stoneColor,
            fromAlong,
            deckHeightAt(fromAlong) + topRise,
          ),
        ];
        if (normal === rightNormal) {
          builder.quad(...corners);
        } else {
          builder.quad(corners[1], corners[0], corners[3], corners[2]);
        }
      };
      if (side < 0) {
        addDeckStrip(
          sideAcross(along, 3.1),
          sideAcross(along, 0),
          sideAcross(nextAlong, 3.1),
          sideAcross(nextAlong, 0),
          0.2,
          1,
          sidewalkColor,
        );
      } else {
        addDeckStrip(
          sideAcross(along, 0),
          sideAcross(along, 3.1),
          sideAcross(nextAlong, 0),
          sideAcross(nextAlong, 3.1),
          0.2,
          1,
          sidewalkColor,
        );
      }
      addSideWall(0, 0.04, 0.2, inwardNormal, along, nextAlong);
      if (!(along >= 156)) {
        addSideWall(3.5, -9, 0.16, outwardNormal, along, 0, nextAlong);
        for (const [fromAlong, toAlong] of along == 30
          ? [
              [along, bridgeStairStations[1]],
              [bridgeStairStations[2], nextAlong],
            ]
          : [[along, nextAlong]]) {
          addSideWall(3.5, 0.16, 1.02, outwardNormal, fromAlong, 0, toAlong);
          addSideWall(3.1, 0.2, 1.02, inwardNormal, fromAlong, 0, toAlong);
          const copingEdge = (offset: number, rise: number) => [
            bridgeVertex(
              fromAlong,
              sideAcross(fromAlong, offset),
              bridgeDeckHeight(fromAlong) + rise,
              2,
              deckNormal,
              stoneColor,
              fromAlong,
              offset,
            ),
            bridgeVertex(
              toAlong,
              sideAcross(toAlong, offset),
              bridgeDeckHeight(toAlong) + rise,
              2,
              deckNormal,
              stoneColor,
              toAlong,
              offset,
            ),
          ];
          const [innerFrom, innerTo] = copingEdge(3.04, 1.02);
          const [outerFrom, outerTo] = copingEdge(3.6, 1.02);
          if (side < 0) {
            builder.quad(outerFrom, outerTo, innerTo, innerFrom);
          } else {
            builder.quad(innerFrom, innerTo, outerTo, outerFrom);
          }
        }
        {
          const ledgeEdge = (offset: number, rise: number) => [
            bridgeVertex(along, sideAcross(along, offset), deckHeight + rise, 2, deckNormal, stoneColor, along, offset),
            bridgeVertex(nextAlong, sideAcross(nextAlong, offset), nextDeckHeight + rise, 2, deckNormal, stoneColor, nextAlong, offset),
          ];
          const [ledgeFrom, ledgeTo] = ledgeEdge(3.5, 0.16);
          const [lipFrom, lipTo] = ledgeEdge(3.68, 0.16);
          if (side < 0) {
            builder.quad(lipFrom, lipTo, ledgeTo, ledgeFrom);
          } else {
            builder.quad(ledgeFrom, ledgeTo, lipTo, lipFrom);
          }
          addSideWall(3.68, -0.12, 0.16, outwardNormal, along, 0, nextAlong);
        }
        if (deckHeight > 0.5) {
          addBridgeBox(along, sideAcross(along, 3.45), -0.1, 0.3, 0.24, deckHeight + 1.3);
        }
      }
    }
  }
  {
    const abutmentHeight = bridgeHeightAtStart - 0.35;
    const endNormal: Vec3 = [-nevskyBridgeAxis[0], 0, nevskyBridgeAxis[1]];
    const midPoint = fromBridgeLocal(0, 9);
    if (isInTile(...midPoint)) {
      for (let across = -9; across < 26.4; across += 5.9) {
        builder.quad(
          bridgeVertex(0.04, across + 5.9, -0.1, 2, endNormal, stoneColor, across + 5.9, -0.1),
          bridgeVertex(0.04, across, -0.1, 2, endNormal, stoneColor, across, -0.1),
          bridgeVertex(0.04, across, abutmentHeight, 2, endNormal, stoneColor, across, abutmentHeight),
          bridgeVertex(0.04, across + 5.9, abutmentHeight, 2, endNormal, stoneColor, across + 5.9, abutmentHeight),
        );
      }
    }
  }
  for (const lampAlong of [46, 58, 118 / 2 + 24]) {
    for (const side of [-1, 1]) {
      addBridgeBox(lampAlong, side < 0 ? -9.02 : bridgeDeckWidth(lampAlong) + 9.02, 0.05, 0.65, 0.05, 2.1, [74, 82, 84], 9);
    }
  }
  const landingHeight = bridgeDeckHeight(32) + 0.2;
  const stepCount = 30;
  const treadLength = (bridgeStairStations[1] - bridgeStairStations[0] - 3.2) / stepCount;
  const railColor: Vec3 = [52, 56, 58];
  for (const [stairAcross, outwardSign] of [
    [-10.5, -1],
    [28, 1],
  ]) {
    let stepAlong = bridgeStairStations[1];
    addBridgeBox(
      (bridgeStairStations[1] + bridgeStairStations[2]) / 2,
      stairAcross,
      -0.1,
      (bridgeStairStations[2] - bridgeStairStations[1]) / 2,
      1.45,
      landingHeight + 0.1,
    );
    for (let step = 1; step < stepCount; step++) {
      const treadSize = step % 10 == 0 ? treadLength + 1.6 : treadLength;
      addBridgeBox(
        stepAlong - treadSize / 2,
        stairAcross,
        -0.1,
        treadSize / 2,
        1.2,
        landingHeight * (1 - step / stepCount) + 0.1,
        [166, 158, 148],
      );
      stepAlong -= treadSize;
    }
    const railAcross = stairAcross + outwardSign * 1.12;
    const stairRailHeight = (along: number) =>
      along > bridgeStairStations[1]
        ? landingHeight
        : landingHeight * clamp01((along - bridgeStairStations[0]) / (bridgeStairStations[1] - bridgeStairStations[0]));
    for (let balusterAlong = bridgeStairStations[0] + 0.2; balusterAlong < bridgeStairStations[2]; balusterAlong += 1.63) {
      addBridgeBox(balusterAlong, railAcross, stairRailHeight(balusterAlong) - 0.1, 0.03, 0.03, 1.1, railColor, 9);
    }
    const midPoint = fromBridgeLocal(24, railAcross);
    if (isInTile(...midPoint)) {
      for (const railLift of [0.5, 0.98]) {
        for (const [fromAlong, toAlong] of [
          [bridgeStairStations[0] + 0.2, bridgeStairStations[1]],
          [bridgeStairStations[1], bridgeStairStations[2] - 0.05],
        ]) {
          const addRailFace = (acrossA: number, acrossB: number, normal: Vec3) =>
            builder.quad(
              bridgeVertex(fromAlong, railAcross + acrossA, stairRailHeight(fromAlong) + railLift, 9, normal, railColor, 0, 0),
              bridgeVertex(toAlong, railAcross + acrossA, stairRailHeight(toAlong) + railLift, 9, normal, railColor, 1, 0),
              bridgeVertex(
                toAlong,
                railAcross + acrossB,
                stairRailHeight(toAlong) + railLift + (acrossA == acrossB ? 0.06 : 0),
                9,
                normal,
                railColor,
                1,
                1,
              ),
              bridgeVertex(
                fromAlong,
                railAcross + acrossB,
                stairRailHeight(fromAlong) + railLift + (acrossA == acrossB ? 0.06 : 0),
                9,
                normal,
                railColor,
                0,
                1,
              ),
            );
          addRailFace(-0.03, -0.03, rightNormal);
          builder.indices.push(...builder.indices.end(6).reverse());
          addRailFace(-0.03, -0.03, rightNormal);
          addRailFace(-0.03, 0.03, [0, 1, 0]);
        }
      }
    }
    addBridgeBox(bridgeStairStations[2] - 0.04, stairAcross, landingHeight + 0.9, 0.03, 1.15, 0.06, railColor, 9);
    addBridgeBox(bridgeStairStations[2] - 0.04, stairAcross, landingHeight + 0.4, 0.03, 1.15, 0.05, railColor, 9);
  }
  for (const [x0, y0, x1, y1] of approachRailingLines) {
    const lineLength = vectorLength(x1 - x0, y1 - y0);
    const postCount = Math.round(lineLength / 2.5);
    const lineAngle = Math.atan2(y1 - y0, x1 - x0);
    const metalColor = [176, 180, 182];
    for (let k = 0; k <= postCount; k++) {
      const x = x0 + ((x1 - x0) * k) / postCount;
      const y = y0 + ((y1 - y0) * k) / postCount;
      if (isInTile(x, y) && (addBox(builder, x - originX, y - originY, 0.1, lineAngle, 0.035, 0.035, 1, metalColor), k < postCount)) {
        for (const railHeight of [0.45, 0.75, 1.05]) {
          addBox(
            builder,
            x + (x1 - x0) / postCount / 2 - originX,
            y + (y1 - y0) / postCount / 2 - originY,
            railHeight,
            lineAngle,
            lineLength / postCount / 2,
            0.025,
            0.05,
            metalColor,
          );
        }
      }
    }
  }
}
