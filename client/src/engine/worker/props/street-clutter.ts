import { vectorLength } from '../../shared/math/vector-length.ts';
import type { AddBox } from '../geometry/facades.ts';
import type { Road } from '../../shared/city/decode/roads-and-water.ts';
import type { TileMeshBuilder, SubTileMeshBuilder } from '../tiles/tile-geometry.ts';
import type { Vec2, Vec3 } from '../../shared/math/vec3.ts';

/** рисует предмет: точка в плитке, поворот, случайное число */
export type DrawStreetProp = (x: number, y: number, z: number, yaw: number, seed: number) => void;

/** занимает круг, если он свободен */
export type ClaimSpot = (x: number, y: number, radius: number, margin?: number) => boolean;

/** общее для расстановки предметов вдоль улиц плитки */
export interface StreetScatter {
  roads: Road[];
  hash: (a: number, b: number) => number;
  originX: number;
  originY: number;
  tileSize: number;
  ok: ClaimSpot;
  road: (x: number, y: number) => unknown;
}

export interface StreetPrimitives {
  addCylinder: (
    x: number, y: number, z: number, bottomRadius: number, topRadius: number, height: number, sides: number, color: number[], material?: number, hasCap?: number,
  ) => void;
  pan: (
    x: number, y: number, yaw: number, halfWidth: number, bottom: number, topZ: number, depthOffset: number, color: number[], material?: number, isTwoSided?: number, uShift?: number,
  ) => void;
  disc: (x: number, y: number, z: number, yaw: number, radius: number, depthOffset: number, color: number[], segments?: number) => void;
}

export type StreetKit = Record<'litterBin' | 'sign' | 'advertColumn' | 'lit' | 'cab' | 'parkingMeter' | 'kick' | 'bins', DrawStreetProp> & {
  heap: (x: number, y: number, z: number, yaw: number, seed: number, heapLength: number) => void;
  primitives: StreetPrimitives;
};

/** набор уличной мелочи: урны, знаки, тумбы, шкафы, самокаты */
export const createStreetKit = (builder: SubTileMeshBuilder, addBox: AddBox, snowBuilder: TileMeshBuilder) => {
  const addCylinder = (x: number, y: number, z: number, bottomRadius: number, topRadius: number, height: number, sides: number, color: number[], material = 9, hasCap = 1) => {
    const rings = [];
    for (let i = 0; i <= sides; i++) {
      const angle = (i / sides) * 2 * Math.PI;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      rings.push([
        builder.addVertex(
          x + cosA * bottomRadius,
          z,
          -(y + sinA * bottomRadius),
          material,
          cosA,
          0.05,
          -sinA,
          ...(color as Vec3),
          (i / sides) * 4,
          0,
        ),
        builder.addVertex(
          x + cosA * topRadius,
          z + height,
          -(y + sinA * topRadius),
          material,
          cosA,
          0.05,
          -sinA,
          ...(color as Vec3),
          (i / sides) * 4,
          height,
        ),
      ]);
    }
    for (let i = 0; i < sides; i++) {
      builder.quad(rings[i][0], rings[i + 1][0], rings[i + 1][1], rings[i][1]);
    }
    if (hasCap && topRadius > 0.02) {
      const capCenter = builder.addVertex(x, z + height, -y, material, 0, 1, 0, ...(color as Vec3));
      for (let i = 0; i < sides; i++) {
        const capRim = (k: number) => {
          const angle = (k / sides) * 2 * Math.PI;
          return builder.addVertex(
            x + Math.cos(angle) * topRadius,
            z + height,
            -(y + Math.sin(angle) * topRadius),
            material,
            0,
            1,
            0,
            ...(color as Vec3),
          );
        };
        builder.indices.push(capCenter, capRim(i), capRim(i + 1));
      }
    }
  };
  const addPanel = (x: number, y: number, yaw: number, halfWidth: number, bottom: number, topZ: number, depthOffset: number, color: number[], material = 9, isTwoSided = 0, uShift = 0) => {
    const cosYaw = Math.cos(yaw);
    const sinYaw = Math.sin(yaw);
    for (const face of isTwoSided ? [1, -1] : [1]) {
      const normalX = sinYaw * face;
      const normalY = -cosYaw * face;
      const centerX = x + normalX * depthOffset;
      const centerY = y + normalY * depthOffset;
      const panelVertex = (along: number, z: number) =>
        builder.addVertex(
          centerX + cosYaw * along * face,
          z,
          -(centerY + sinYaw * along * face),
          material,
          normalX,
          0,
          -normalY,
          ...(color as Vec3),
          uShift + (along + halfWidth) / (2 * halfWidth),
          (z - bottom) / (topZ - bottom),
        );
      builder.quad(
        panelVertex(-halfWidth, bottom),
        panelVertex(halfWidth, bottom),
        panelVertex(halfWidth, topZ),
        panelVertex(-halfWidth, topZ),
      );
    }
  };
  const addDisc = (x: number, y: number, z: number, yaw: number, radius: number, depthOffset: number, color: number[], segments = 10) => {
    const cosYaw = Math.cos(yaw);
    const sinYaw = Math.sin(yaw);
    const normalX = sinYaw;
    const normalY = -cosYaw;
    const centerX = x + normalX * depthOffset;
    const centerY = y + normalY * depthOffset;
    const discVertex = (along: number, up: number) =>
      builder.addVertex(centerX + cosYaw * along, z + up, -(centerY + sinYaw * along), 9, normalX, 0, -normalY, ...(color as Vec3));
    const centerVertex = discVertex(0, 0);
    const rim = [];
    for (let i = 0; i < segments; i++) {
      rim.push(discVertex(Math.cos((i / segments) * 2 * Math.PI) * radius, Math.sin((i / segments) * 2 * Math.PI) * radius));
    }
    for (let i = 0; i < segments; i++) {
      builder.indices.push(centerVertex, rim[i], rim[(i + 1) % segments]);
    }
  };
  const poleColor = [92, 96, 98];
  const kit = {
    litterBin(x: number, y: number, z: number, yaw: number, seed: number) {
      const urnColor = seed < 0.5 ? [44, 48, 48] : [84, 88, 86];
      addCylinder(x, y, z, 0.17, 0.24, 0.72, 7, urnColor, 9, 0);
      addCylinder(
        x,
        y,
        z + 0.72,
        0.26,
        0.26,
        0.05,
        7,
        urnColor.map((channel) => channel * 0.7),
      );
    },
    sign(x: number, y: number, z: number, yaw: number, seed: number) {
      addBox(builder, x, y, z, yaw, 0.03, 0.03, 2.75, poleColor);
      const signZ = z + 2.45;
      if (seed < 0.62) {
        addDisc(x, y, signZ, yaw + Math.PI, 0.31, -0.04, [120, 122, 122], 14);
        addDisc(x, y, signZ, yaw, 0.31, 0.04, [186, 34, 34], 14);
        addDisc(x, y, signZ, yaw, 0.25, 0.06, [34, 72, 158], 14);
        const cosYaw = Math.cos(yaw);
        const sinYaw = Math.sin(yaw);
        const addStroke = (fromAlong: number, fromUp: number, toAlong: number, toUp: number) => {
          const strokeLength = vectorLength(toAlong - fromAlong, toUp - fromUp);
          const offsetAlong = (-(toUp - fromUp) / strokeLength) * 0.03;
          const offsetUp = ((toAlong - fromAlong) / strokeLength) * 0.03;
          const strokeVertex = (along: number, up: number) =>
            builder.addVertex(
              x + cosYaw * along + sinYaw * 0.08,
              signZ + up,
              -(y + sinYaw * along - cosYaw * 0.08),
              9,
              sinYaw,
              0,
              cosYaw,
              186,
              34,
              34,
            );
          builder.quad(
            strokeVertex(fromAlong - offsetAlong, fromUp - offsetUp),
            strokeVertex(toAlong - offsetAlong, toUp - offsetUp),
            strokeVertex(toAlong + offsetAlong, toUp + offsetUp),
            strokeVertex(fromAlong + offsetAlong, fromUp + offsetUp),
          );
        };
        addStroke(-0.17, 0.17, 0.17, -0.17);
        if (seed < 0.4) {
          addStroke(-0.17, -0.17, 0.17, 0.17);
        }
      } else {
        addPanel(x, y, yaw + Math.PI, 0.31, signZ - 0.31, signZ + 0.31, -0.04, [120, 122, 122]);
        addPanel(x, y, yaw, 0.31, signZ - 0.31, signZ + 0.31, 0.04, [30, 74, 168]);
        const letterColor = [238, 240, 240];
        const cosYaw = Math.cos(yaw);
        const sinYaw = Math.sin(yaw);
        const addLetterBar = (along: number, bottom: number, halfWidth: number, height: number) =>
          addPanel(x + cosYaw * along, y + sinYaw * along, yaw, halfWidth, signZ + bottom, signZ + bottom + height, 0.06, letterColor);
        addLetterBar(-0.1, -0.2, 0.035, 0.4);
        addLetterBar(0, 0.13, 0.1, 0.07);
        addLetterBar(0, -0.03, 0.1, 0.07);
        addLetterBar(0.1, -0.03, 0.035, 0.23);
      }
      if ((seed * 7) % 1 < 0.4) {
        addPanel(x, y, yaw, 0.3, signZ - 0.56, signZ - 0.35, 0.04, [232, 234, 232]);
      }
    },
    advertColumn(x: number, y: number, z: number, yaw: number, seed: number) {
      addCylinder(x, y, z, 0.82, 0.82, 0.35, 12, [70, 74, 72]);
      addCylinder(x, y, z + 0.35, 0.72, 0.72, 2.35, 12, [(seed * 255) | 0, ((seed * 907) % 255) | 0, ((seed * 3301) % 255) | 0], 33, 0);
      addCylinder(x, y, z + 2.7, 0.86, 0.86, 0.16, 12, [48, 56, 52]);
      addCylinder(x, y, z + 2.86, 0.8, 0.2, 0.5, 12, [48, 56, 52]);
    },
    lit(x: number, y: number, z: number, yaw: number, seed: number) {
      addBox(builder, x, y, z, yaw, 0.22, 0.09, 0.55, [58, 62, 64]);
      addBox(builder, x, y, z + 0.55, yaw, 0.68, 0.1, 1.95, [58, 62, 64]);
      addPanel(x, y, yaw, 0.6, z + 0.63, z + 2.42, 0.12, [(seed * 255) | 0, ((seed * 907) % 255) | 0, ((seed * 3301) % 255) | 0], 33, 1);
    },
    cab(x: number, y: number, z: number, yaw: number, seed: number) {
      const cabinetColor = seed < 0.4 ? [120, 128, 122] : seed < 0.7 ? [166, 166, 158] : [96, 108, 104];
      addBox(builder, x, y, z, yaw, 0.42 + seed * 0.2, 0.2, 1.15 + seed * 0.3, cabinetColor);
      {
        const halfWidth = 0.42 + seed * 0.2;
        const height = 1.15 + seed * 0.3;
        const cosYaw = Math.cos(yaw);
        const sinYaw = Math.sin(yaw);
        const toWorld = (along: number, across: number): Vec2 => [x + cosYaw * along - sinYaw * across, y + sinYaw * along + cosYaw * across];
        const trimColor = cabinetColor.map((channel) => channel * 0.8);
        const darkColor = [44, 48, 46];
        addBox(builder, x, y, z, yaw, halfWidth + 0.05, 0.25, 0.09, [92, 90, 86]);
        addBox(builder, x, y, z + height, yaw, halfWidth + 0.05, 0.25, 0.05, trimColor);
        for (const turn of [0, Math.PI]) {
          const faceSign = turn ? -1 : 1;
          const faceSpot = (along: number, across: number) => toWorld(along * faceSign, -across * faceSign);
          addPanel(
            ...faceSpot(0, 0.2),
            yaw + turn,
            halfWidth - 0.04,
            z + 0.16,
            z + height - 0.05,
            0.012,
            cabinetColor.map((channel) => Math.min(255, channel * 1.07)),
          );
          addPanel(...faceSpot(0, 0.214), yaw + turn, 0.007, z + 0.16, z + height - 0.05, 0.004, darkColor);
          for (let k = 0; k < 4; k++) {
            for (const sideOffset of [-0.5, 0.5]) {
              addPanel(
                ...faceSpot(sideOffset * halfWidth, 0.214),
                yaw + turn,
                halfWidth * 0.3,
                z + height - 0.2 - k * 0.05,
                z + height - 0.18 - k * 0.05,
                0.004,
                darkColor,
              );
            }
          }
          addPanel(...faceSpot(0.05, 0.214), yaw + turn, 0.014, z + height * 0.5, z + height * 0.5 + 0.13, 0.02, darkColor);
          addPanel(
            ...faceSpot(-halfWidth * 0.5, 0.214),
            yaw + turn,
            0.1,
            z + height * 0.42,
            z + height * 0.42 + 0.14,
            0.004,
            seed < 0.5 ? [222, 196, 60] : [214, 214, 208],
          );
          if ((seed * 7) % 1 > 0.4) {
            addPanel(...faceSpot(halfWidth * 0.45, 0.214), yaw + turn, 0.14, z + 0.42, z + 0.6, 0.004, [232, 228, 214]);
          }
          addPanel(...faceSpot(0, 0.214), yaw + turn, halfWidth - 0.05, z + 0.16, z + 0.22, 0.003, [104, 74, 52]);
        }
      }
    },
    parkingMeter(x: number, y: number, z: number, yaw: number, seed) {
      addBox(builder, x, y, z, yaw, 0.17, 0.14, 1.55, [40, 58, 96]);
      addPanel(x, y, yaw, 0.13, z + 0.95, z + 1.4, 0.16, [196, 204, 210]);
      addBox(builder, x, y, z + 1.55, yaw, 0.03, 0.03, 0.5, poleColor);
      addPanel(x, y, yaw, 0.17, z + 2.05, z + 2.39, 0.04, [30, 74, 168], 9, 1);
      for (const face of [0, Math.PI]) {
        const cosYaw = Math.cos(yaw + face);
        const sinYaw = Math.sin(yaw + face);
        const letterColor = [238, 240, 240];
        const addLetterBar = (along: number, bottom: number, halfWidth: number, height: number) =>
          addPanel(
            x + cosYaw * along,
            y + sinYaw * along,
            yaw + face,
            halfWidth,
            z + 2.22 + bottom,
            z + 2.22 + bottom + height,
            0.06,
            letterColor,
          );
        addLetterBar(-0.05, -0.11, 0.02, 0.22);
        addLetterBar(0.005, 0.07, 0.055, 0.04);
        addLetterBar(0.005, -0.02, 0.055, 0.04);
        addLetterBar(0.06, -0.02, 0.02, 0.13);
      }
    },
    kick(x: number, y: number, z: number, yaw: number, seed: number) {
      const scooterCount = 2 + ((seed * 4) | 0);
      const cosYaw = Math.cos(yaw);
      const sinYaw = Math.sin(yaw);
      for (let i = 0; i < scooterCount; i++) {
        const scooterX = x + cosYaw * i * 0.48;
        const scooterY = y + sinYaw * i * 0.48;
        const scooterYaw = yaw + Math.PI / 2 + (((seed * (i + 3) * 7) % 1) - 0.5) * 0.3;
        const cosScooter = Math.cos(scooterYaw);
        const sinScooter = Math.sin(scooterYaw);
        const scooterColor = seed < 0.7 ? [236, 190, 30] : [214, 216, 214];
        addBox(builder, scooterX, scooterY, z + 0.12, scooterYaw, 0.48, 0.075, 0.07, [28, 29, 32], 29);
        addBox(builder, scooterX + cosScooter * 0.5, scooterY + sinScooter * 0.5, z + 0.15, scooterYaw, 0.025, 0.025, 1, scooterColor, 29);
        addBox(
          builder,
          scooterX + cosScooter * 0.5,
          scooterY + sinScooter * 0.5,
          z + 1.12,
          scooterYaw,
          0.025,
          0.24,
          0.04,
          [28, 29, 32],
          29,
        );
        for (const wheelOffset of [-0.5, 0.52]) {
          addBox(
            builder,
            scooterX + cosScooter * wheelOffset,
            scooterY + sinScooter * wheelOffset,
            z,
            scooterYaw,
            0.11,
            0.025,
            0.2,
            [22, 22, 24],
            29,
          );
        }
      }
    },
    bins(x: number, y: number, z: number, yaw: number, seed: number) {
      const cosYaw = Math.cos(yaw);
      const sinYaw = Math.sin(yaw);
      const binCount = 3 + ((seed * 2.9) | 0);
      const halfWidth = binCount * 0.72 + 0.3;
      const wallColor = seed < 0.5 ? [74, 104, 84] : [136, 140, 142];
      const toWorld = (along: number, across: number): Vec2 => [x + cosYaw * along - sinYaw * across, y + sinYaw * along + cosYaw * across];
      addBox(builder, ...toWorld(0, 0.95), z, yaw, halfWidth, 0.04, 1.7, wallColor);
      for (const side of [-1, 1]) {
        addBox(builder, ...toWorld(side * halfWidth, 0.1), z, yaw, 0.04, 0.85, 1.7, wallColor);
      }
      {
        const darkWallColor = wallColor.map((channel) => channel * 0.72);
        const lightWallColor = wallColor.map((channel) => Math.min(255, channel * 1.2));
        const slatCount = Math.round(halfWidth / 0.17);
        for (let i = 0; i < slatCount; i++) {
          addPanel(
            ...toWorld(((i + 0.5) / slatCount) * 2 * halfWidth - halfWidth, 0.995),
            yaw + Math.PI,
            0.035,
            z + 0.06,
            z + 1.62,
            0.004,
            i % 2 ? darkWallColor : lightWallColor,
          );
        }
        for (const side of [-1, 1]) {
          for (let i = 0; i < 5; i++) {
            addPanel(
              ...toWorld(side * (halfWidth + 0.045), -0.6 + i * 0.34),
              yaw + (side * Math.PI) / 2,
              0.035,
              z + 0.06,
              z + 1.62,
              0.004,
              i % 2 ? darkWallColor : lightWallColor,
            );
          }
        }
        addBox(builder, ...toWorld(0, 0.95), z + 1.7, yaw, halfWidth + 0.05, 0.07, 0.06, darkWallColor);
        for (const side of [-1, 1]) {
          addBox(builder, ...toWorld(side * halfWidth, 0.95), z, yaw, 0.07, 0.07, 1.84, darkWallColor);
          addBox(builder, ...toWorld(side * halfWidth, -0.75), z, yaw, 0.05, 0.05, 1.84, darkWallColor);
        }
        addPanel(
          ...toWorld(halfWidth * (seed - 0.5), 1),
          yaw + Math.PI,
          0.2,
          z + 0.95,
          z + 1.45,
          0.02,
          (seed * 9) % 1 < 0.5 ? [206, 200, 184] : [214, 196, 92],
        );
      }
      for (let i = 0; i < binCount; i++) {
        const along = (i - (binCount - 1) / 2) * 1.42;
        const binRoll = (seed * (i + 2) * 5) % 1;
        const binColor = i == binCount - 1 ? [42, 86, 150] : binRoll < 0.6 ? [60, 92, 70] : [112, 116, 116];
        addBox(builder, ...toWorld(along, 0.25), z + 0.12, yaw, 0.58, 0.44, 0.98, binColor);
        addBox(builder, ...toWorld(along, 0.27), z + 1.1, yaw, 0.6, 0.47, 0.09 + binRoll * 0.12, binRoll < 0.5 ? [34, 38, 38] : binColor);
        if (binRoll > 0.55) {
          addBox(builder, ...toWorld(along + 0.1, -0.55), z, yaw + binRoll, 0.24, 0.2, 0.34, [26, 27, 30]);
        }
      }
    },
    heap(x: number, y: number, z: number, yaw: number, seed: number, heapLength: number) {
      const cosYaw = Math.cos(yaw);
      const sinYaw = Math.sin(yaw);
      const sliceCount = 6;
      const snowColor = [176 + seed * 30, 182 + seed * 28, 190 + seed * 30];
      const snowVertex = (along: number, across: number, up: number) =>
        snowBuilder.addVertex(
          x + cosYaw * along - sinYaw * across,
          z + up,
          -(y + sinYaw * along + cosYaw * across),
          30,
          -sinYaw * across * 1.4,
          0.8,
          -cosYaw * across * 1.4,
          ...(snowColor as Vec3),
        );
      for (let i = 0, previousRing; i <= sliceCount; i++) {
        const along = (i / sliceCount - 0.5) * heapLength;
        const taper = Math.sin((i / sliceCount) * Math.PI) ** 0.6;
        const halfWidth = 0.35 + 0.4 * taper + 0.16 * Math.sin(i * 2.7 + seed * 40);
        const height = (0.3 + 0.5 * seed) * taper * (1 + 0.35 * Math.sin(i * 3.9 + seed * 90)) + 0.02;
        const ring = [
          snowVertex(along, -halfWidth, 0),
          snowVertex(along, -halfWidth * 0.45, height * 0.8),
          snowVertex(along + 0.12, halfWidth * 0.15, height),
          snowVertex(along, halfWidth, 0),
        ];
        if (previousRing) {
          for (let k = 0; k < 3; k++) {
            snowBuilder.quad(previousRing[k], ring[k], ring[k + 1], previousRing[k + 1]);
          }
        }
        previousRing = ring;
      }
    },
  } as Omit<StreetKit, 'primitives'> as StreetKit;
  kit.primitives = {
    addCylinder,
    pan: addPanel,
    disc: addDisc,
  };
  return kit;
};

/** расставляет уличную мелочь вдоль тротуаров плитки */
export function scatterStreetClutter({
  roads,
  parkOf: isParkingStreet,
  hash,
  originX,
  originY,
  tileSize,
  ok: claimSpot,
  propKit: kit,
  road: isOnRoad,
}: StreetScatter & { parkOf: (road: Road) => unknown; propKit: StreetKit }) {
  for (const road of roads) {
    if (road.roadClass < 1 || road.roadClass > 4 || road.isBridge || road.z || road.w < 5 || !road.nameIndex) {
      continue;
    }
    const path = road.points;
    const isCentral = vectorLength(originX + 250, originY + 250) < 5400;
    const isMainRoad = road.roadClass < 3;
    const hasPaidParking = isParkingStreet(road);
    for (const side of [1, -1]) {
      let along = 6 + hash(road.index, side + 40) * 18;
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
        for (; along < segmentLength; along += isCentral ? 15.5 : 24) {
          const kindRoll = hash(road.index * 31 + i, along * 7 + side);
          const seed = hash(road.index * 17 + i, along * 5 + side + 9);
          const x = path[i] + dirX * along;
          const y = path[i + 1] + dirY * along;
          if (x < originX || x >= originX + tileSize || y < originY || y >= originY + tileSize) {
            continue;
          }
          const claimAt = (offset: number, radius: number): false | Vec3 => {
            const spotX = x + normalX * (road.w / 2 + offset);
            const spotY = y + normalY * (road.w / 2 + offset);
            return (
              !isOnRoad(spotX + normalX * 1.6, spotY + normalY * 1.6) &&
              claimSpot(spotX, spotY, radius) && [spotX - originX, spotY - originY, 0.16]
            );
          };
          const faceYaw = yaw + ((side > 0) as boolean, 0);
          let spot;
          if (kindRoll < 0.26) {
            if ((spot = claimAt(0.75, 0.3))) {
              kit.litterBin(...spot, yaw, seed);
            }
          } else if (kindRoll < 0.42) {
            if ((spot = claimAt(0.55, 0.3))) {
              kit.sign(...spot, Math.atan2(-dirX * side, dirY * side) + Math.PI, seed);
            }
          } else if (kindRoll < 0.47 && isMainRoad && isCentral) {
            if ((spot = claimAt(1.5, 1.1))) {
              kit.advertColumn(...spot, yaw, seed);
            }
          } else if (kindRoll < 0.53 && isMainRoad) {
            if ((spot = claimAt(1.1, 0.9))) {
              kit.lit(...spot, yaw + Math.PI / 2, seed);
            }
          } else if (kindRoll < 0.6) {
            if (vectorLength(x + 150, y) > 430 && (spot = claimAt(0.8, 0.6))) {
              kit.cab(...spot, yaw, seed);
            }
          } else if (kindRoll < 0.65 && isCentral && hasPaidParking) {
            if ((spot = claimAt(0.7, 0.35))) {
              kit.parkingMeter(...spot, yaw, seed);
            }
          } else if (kindRoll < 0.7 && isCentral && (spot = claimAt(1, 1.2))) {
            kit.kick(...spot, yaw, seed);
          }
          const heapAlong = along + 7;
          if (seed < 0.16 && heapAlong < segmentLength) {
            const heapX = x + dirX * 7 + normalX * (road.w / 2 + 0.55);
            const heapY = y + dirY * 7 + normalY * (road.w / 2 + 0.55);
            if (!isOnRoad(heapX + normalX * 1.6, heapY + normalY * 1.6) && claimSpot(heapX, heapY, 0.25, 3)) {
              kit.heap(heapX - originX, heapY - originY, 0.14, yaw, seed / 0.62, 3 + kindRoll * 7);
            }
          }
        }
        along -= segmentLength;
      }
    }
  }
}
