import { vectorLength } from '../../shared/math/vector-length.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { Vec2, Vec3 } from '../../shared/math/vec3.ts';
import type { AddBox } from '../geometry/facades.ts';
import type { SubTileMeshBuilder } from '../tiles/tile-geometry.ts';

/** есть ли помеха ближе radius */
type NearTest = (x: number, y: number, radius: number) => unknown;

/** площадка двора: место, поворот, половины сторон и случайное число */
export type YardPlot = [x: number, y: number, yaw: number, halfLength: number, halfWidth: number, roll: number];

interface YardFinderParts {
  hash: (a: number, b: number) => number;
  tileSize: number;
  hits: {
    hitsSquare: (tile: number, x: number, y: number, half: number) => unknown;
    ray: (tile: number, x: number, y: number, dirX: number, dirY: number, distance: number, minHeight: number) => number;
  };
  inWat: (tile: number, x: number, y: number) => unknown;
  far: (originX: number, originY: number) => boolean;
  free: (tile: number) => NearTest;
  busy: (tile: number) => NearTest;
}

/** что нужно предметам двора от набора уличной мелочи */
interface YardKitBase {
  primitives: {
    addCylinder(
      x: number, y: number, z: number, bottomRadius: number, topRadius: number, height: number, sides: number, color: number[], material?: number, hasCap?: number,
    ): void;
    pan(x: number, y: number, yaw: number, halfWidth: number, bottom: number, topZ: number, depthOffset: number, color: number[], material?: number): void;
    bar(from: number[], to: number[], radius: number, color: number[]): void;
    ring: unknown;
    blob(x: number, y: number, z: number, radius: number, height: number, color: number[], material: number, seed: number, sides: number): void;
  };
  /** вазоны плитки, по пять чисел */
  vases?: number[];
}

type DrawYardProp = (x: number, y: number, z: number, yaw: number, seed: number, ...extraArgs: number[]) => void;

type YardPropKind = 'tyres' | 'swan' | 'wash' | 'rug' | 'domino' | 'doves' | 'shells' | 'booth' | 'hoop' | 'bins';

interface FurnishYardsParts {
  far: Flag;
  yardPlots: YardPlot[];
  hash: (a: number, b: number) => number;
  originX: number;
  originY: number;
  tileSize: number;
  ok: NearTest;
  propKit: Record<YardPropKind, DrawYardProp>;
  road: NearTest;
  lawn: (x: number, y: number) => unknown;
  ray: (x: number, y: number, dirX: number, dirY: number, distance: number) => number;
  isObstructed: NearTest;
}

/** ищет во дворах свободные прямоугольные площадки, с кэшем */
export function createYardFinder({
  hash,
  tileSize,
  hits: collision,
  inWat: isInWater,
  far: isFar,
  free: createRoadCheck,
  busy: createBusyCheck,
}: YardFinderParts) {
  const cache = new Map<number, YardPlot[]>();
  return (tileKey: number, originX: number, originY: number) => {
    let yards = cache.get(tileKey);
    if (
      yards ||
      ((yards = []), cache.set(tileKey, yards), cache.size > 400 && cache.delete(cache.keys().next().value!), isFar(originX, originY))
    ) {
      return yards;
    }
    const cellSize = 13;
    const isNearRoad = createRoadCheck(tileKey);
    const isNearBusy = createBusyCheck(tileKey);
    for (let row = 0; ((row < tileSize / cellSize) as unknown as number) | 0; row++) {
      for (let col = 0; ((col < tileSize / cellSize) as unknown as number) | 0; col++) {
        const roll = hash(originX + col * 7, originY + row * 5);
        const x = originX + 10 + col * cellSize + roll * 8;
        const y = originY + 10 + row * cellSize + hash(originX + col * 3, originY - row * 7) * 8;
        if (
          roll > 0.94 ||
          isNearRoad(x, y, 6.5) ||
          isNearBusy(x, y, 5) ||
          collision.hitsSquare(tileKey, x, y, 4) ||
          isInWater(tileKey, x, y)
        ) {
          continue;
        }
        let wallDistance = 70;
        let wallAngle = -1;
        for (let k = 0; k < 8; k++) {
          const angle = (k * Math.PI) / 4 + 0.2;
          const distance = collision.ray(tileKey, x, y, Math.cos(angle), Math.sin(angle), 70, 2);
          if (distance < wallDistance) {
            wallDistance = distance;
            wallAngle = angle;
          }
        }
        if (wallAngle < 0 || wallDistance < 6) {
          continue;
        }
        const wallPoints = [wallAngle - 0.08, wallAngle + 0.08].map((angle) => {
          const distance = collision.ray(tileKey, x, y, Math.cos(angle), Math.sin(angle), 90, 2);
          return [Math.cos(angle) * distance, Math.sin(angle) * distance];
        });
        const yaw = Math.atan2(wallPoints[1][1] - wallPoints[0][1], wallPoints[1][0] - wallPoints[0][0]);
        const cosYaw = Math.cos(yaw);
        const sinYaw = Math.sin(yaw);
        const castRay = (dirX: number, dirY: number, maxDistance: number) => collision.ray(tileKey, x, y, dirX, dirY, maxDistance, 1);
        let halfLength = Math.min(13, castRay(cosYaw, sinYaw, 18) - 4, castRay(-cosYaw, -sinYaw, 18) - 4);
        let halfWidth = Math.min(8, castRay(-sinYaw, cosYaw, 14) - 4, castRay(sinYaw, -cosYaw, 14) - 4);
        halfLength = Math.min(halfLength, 7 + roll * 7);
        halfWidth = Math.min(halfWidth, 4.4 + roll * 4);
        if (halfWidth < 4 || halfLength < 4.4) {
          continue;
        }
        const toWorld = (along: number, across: number) => [x + cosYaw * along - sinYaw * across, y + sinYaw * along + cosYaw * across];
        const isYardClear = () => {
          for (let step = -1; step <= 1; step += 0.25) {
            for (const [along, across] of [
              [step * halfLength, -halfWidth],
              [step * halfLength, halfWidth],
              [-halfLength, step * halfWidth],
              [halfLength, step * halfWidth],
            ]) {
              const [x, y] = toWorld(along, across);
              if (
                x < originX + 1 ||
                y < originY + 1 ||
                x > originX + tileSize - 1 ||
                y > originY + tileSize - 1 ||
                isNearRoad(x, y, 2.2) ||
                isNearBusy(x, y, 1.4) ||
                collision.hitsSquare(tileKey, x, y, 2) ||
                isInWater(tileKey, x, y)
              ) {
                return false;
              }
            }
          }
          return true;
        };
        let isClear = isYardClear();
        if (!isClear) {
          halfLength = Math.max(4.4, halfLength * 0.6);
          halfWidth = Math.max(4, halfWidth * 0.7);
          isClear = isYardClear();
        }
        if (!(
          !isClear ||
          yards.some((other: number[]) => {
            if (vectorLength(other[0] - x, other[1] - y) > other[3] + halfLength + 12) {
              return false;
            }
            for (let step = -1; step <= 1; step += 0.5) {
              for (const [along, across] of [
                [step * halfLength, -halfWidth],
                [step * halfLength, halfWidth],
                [-halfLength, step * halfWidth],
                [halfLength, step * halfWidth],
                [0, 0],
              ]) {
                const [x, y] = toWorld(along, across);
                const dx = x - other[0];
                const dy = y - other[1];
                const cosOther = Math.cos(other[2]);
                const sinOther = Math.sin(other[2]);
                if (Math.abs(dx * cosOther + dy * sinOther) < other[3] + 3.6 && Math.abs(dy * cosOther - dx * sinOther) < other[4] + 3.6) {
                  return true;
                }
              }
            }
            return false;
          })
        )) {
          yards.push([x, y, yaw, halfLength, halfWidth, roll]);
        }
      }
    }
    return yards;
  };
}

/** рисует площадки дворов и тропинки на 2D холсте */
export function drawYardsOnMap(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, yards: YardPlot[], groundStyle: string, pathStyle: string) {
  ctx.save();
  ctx.lineJoin = 'round';
  for (const [x, y, yaw, halfLength, halfWidth, roll] of yards) {
    const cosYaw = Math.cos(yaw);
    const sinYaw = Math.sin(yaw);
    const toMap = (along: number, across: number): Vec2 => [x + cosYaw * along - sinYaw * across, y + sinYaw * along + cosYaw * across];
    const cornerRadius = 1.6;
    ctx.fillStyle = ctx.strokeStyle = groundStyle;
    ctx.lineWidth = cornerRadius * 2;
    ctx.beginPath();
    ([
      [-halfLength + cornerRadius, -halfWidth + cornerRadius],
      [halfLength - cornerRadius, -halfWidth + cornerRadius],
      [halfLength - cornerRadius, halfWidth - cornerRadius],
      [-halfLength + cornerRadius, halfWidth - cornerRadius],
    ] as Vec2[]).forEach((corner, i) => (i ? ctx.lineTo(...toMap(...corner)) : ctx.moveTo(...toMap(...corner))));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (halfLength > 7 && (roll * 31) % 1 < 0.4) {
      ctx.strokeStyle = pathStyle;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(...toMap(-halfLength * 0.7, -halfWidth));
      ctx.quadraticCurveTo(...toMap(0, halfWidth * 0.3), ...toMap(halfLength * 0.6, halfWidth));
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** предметы двора: шины, лебедь, бельё, гаражи, голубятня, кольцо */
export const createYardKit = (builder: SubTileMeshBuilder, addBox: AddBox, kit: YardKitBase) => {
  const { addCylinder, pan: addPanel, bar: addBar, ring: addRing, blob: addFoliage } = kit.primitives;
  const addFineDetail = (drawDetail: () => void) => (builder.fn ? builder.fn(drawDetail) : drawDetail());
  const localFrame = (originX: number, originY: number, yaw: number) => {
    const cosYaw = Math.cos(yaw);
    const sinYaw = Math.sin(yaw);
    return (along: number, across: number): Vec2 => [originX + cosYaw * along - sinYaw * across, originY + sinYaw * along + cosYaw * across];
  };
  const tyreColors = [
    [232, 196, 60],
    [70, 140, 190],
    [220, 92, 70],
    [90, 160, 96],
    [236, 232, 224],
  ];
  const flowerColors = [
    [206, 58, 74],
    [232, 176, 52],
    [226, 120, 160],
    [236, 232, 226],
    [150, 84, 180],
  ];
  const addTyreArch = (x: number, y: number, z: number, yaw: number, color: number[]) => {
    const frame = localFrame(x, y, yaw);
    const segments = 7;
    let previous: number[][] | null = null;
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const section = [
        [0.34, -0.11],
        [0.34, 0.11],
        [0.2, 0.11],
        [0.2, -0.11],
      ].map(([radius, across]) => [...frame(cosA * radius, across), z + sinA * radius - 0.02]);
      if (previous) {
        for (let face = 0; face < 3; face++) {
          const normal =
            face == 0
              ? [cosA * Math.cos(yaw), sinA, -cosA * Math.sin(yaw)]
              : face == 1
                ? [-Math.sin(yaw), 0.1, -Math.cos(yaw)]
                : [Math.sin(yaw), 0.1, Math.cos(yaw)];
          const edgePair = face == 0 ? [0, 1] : face == 1 ? [1, 2] : [3, 0];
          const tyreVertex = (point: number[]) => builder.addVertex(point[0], point[2], -point[1], 9, ...(normal as Vec3), ...(color as Vec3));
          builder.quad(
            tyreVertex(previous[edgePair[0]]),
            tyreVertex(previous[edgePair[1]]),
            tyreVertex(section[edgePair[1]]),
            tyreVertex(section[edgePair[0]]),
          );
          builder.quad(
            tyreVertex(section[edgePair[0]]),
            tyreVertex(section[edgePair[1]]),
            tyreVertex(previous[edgePair[1]]),
            tyreVertex(previous[edgePair[0]]),
          );
        }
      }
      previous = section;
    }
  };
  return {
    tyres(x: number, y: number, z: number, yaw: number, seed: number) {
      for (let i = 0; i < 9; i++) {
        const angle = (i / 9) * 2 * Math.PI;
        addTyreArch(
          x + Math.cos(angle) * 1.25,
          y + Math.sin(angle) * 1.25,
          z,
          angle + Math.PI / 2,
          tyreColors[(i + ((seed * 5) | 0)) % (seed < 0.5 ? 2 : 5)],
        );
      }
      addCylinder(x, y, z, 1.15, 1, 0.14, 9, [66, 52, 40]);
      for (let i = 0; i < 7; i++) {
        const angle = i * 2.4;
        const radius = 0.25 + 0.1 * i;
        addFoliage(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, z + 0.1, 0.2, 0.36, [58, 92, 44], 29, seed + i, 5);
        addFoliage(
          x + Math.cos(angle) * radius,
          y + Math.sin(angle) * radius,
          z + 0.44,
          0.09,
          0.12,
          flowerColors[(i + ((seed * 9) | 0)) % 5],
          29,
          seed * 3 + i,
          4,
        );
      }
      for (let i = 0; i < 3; i++) {
        const angle = i * 2.09 + seed * 5;
        (kit.vases ||= []).push(x + Math.cos(angle) * 0.5, -(y + Math.sin(angle) * 0.5), z + 0.12, 0.45, (seed * 7 + i * 0.31) % 1);
      }
    },
    swan(x: number, y: number, z: number, yaw: number, seed: number) {
      const frame = localFrame(x, y, yaw);
      const plumageColor = seed < 0.75 ? [238, 238, 234] : [52, 54, 58];
      const beakColor = [210, 70, 40];
      addCylinder(x, y, z, 0.42, 0.5, 0.22, 10, plumageColor, 9, 0);
      addCylinder(x, y, z + 0.22, 0.5, 0.36, 0.1, 10, plumageColor);
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          addBar(
            [...frame(0.1 - 0.16 * i, side * (0.4 + 0.02 * i)), z + 0.2],
            [...frame(-0.3 - 0.17 * i, side * (0.52 + 0.05 * i)), z + 0.52 + 0.05 * i],
            0.055,
            plumageColor,
          );
        }
      }
      const neckCurve = [
        [0.4, 0.2],
        [0.62, 0.42],
        [0.62, 0.72],
        [0.48, 0.98],
        [0.52, 1.18],
        [0.7, 1.2],
      ];
      for (let i = 0; i < 5; i++) {
        addBar(
          [...frame(neckCurve[i][0], 0), z + neckCurve[i][1]],
          [...frame(neckCurve[i + 1][0], 0), z + neckCurve[i + 1][1]],
          i < 4 ? 0.055 : 0.075,
          plumageColor,
        );
      }
      addBar([...frame(0.7, 0), z + 1.19], [...frame(0.9, 0), z + 1.12], 0.03, beakColor);
      addFoliage(x, y, z + 0.25, 0.3, 0.38, [78, 118, 58], 29, seed, 6);
      addFoliage(x, y, z + 0.52, 0.2, 0.2, flowerColors[((seed * 17) % 5) | 0], 29, seed + 3, 5);
    },
    rug(x: number, y: number, z: number, yaw: number, seed: number) {
      const frame = localFrame(x, y, yaw);
      const metalColor = seed < 0.5 ? [70, 110, 130] : [150, 150, 140];
      for (const post of [-1.15, 1.15]) {
        addBar([...frame(post, 0), z], [...frame(post, 0), z + 1.75], 0.035, metalColor);
        addBar([...frame(post, -0.45), z], [...frame(post, 0), z + 0.9], 0.025, metalColor);
      }
      for (const barHeight of [1.75, 1.35]) {
        addBar([...frame(-1.15, 0), z + barHeight], [...frame(1.15, 0), z + barHeight], 0.03, metalColor);
      }
      if ((seed * 7) % 1 < 0.55) {
        const rugColor = (seed * 13) % 1 < 0.5 ? [118, 30, 34] : [84, 38, 60];
        for (const side of [-1, 1]) {
          addPanel(...frame(0.05, side * 0.05), yaw + (side > 0 ? Math.PI : 0), 0.75, z + 0.5 + 0.18 * side, z + 1.79, 0.01, rugColor, 29);
          addPanel(
            ...frame(0.05, side * 0.05),
            yaw + (side > 0 ? Math.PI : 0),
            0.6,
            z + 0.68 + 0.18 * side,
            z + 1.7,
            0.03,
            [214, 178, 120],
            29,
          );
          addPanel(...frame(0.05, side * 0.05), yaw + (side > 0 ? Math.PI : 0), 0.48, z + 0.78 + 0.18 * side, z + 1.62, 0.05, rugColor, 29);
          addPanel(...frame(0.05, side * 0.05), yaw + (side > 0 ? Math.PI : 0), 0.2, z + 1 + 0.18 * side, z + 1.42, 0.07, [40, 60, 96], 29);
        }
      }
    },
    wash(x: number, y: number, z: number, yaw: number, seed: number) {
      const frame = localFrame(x, y, yaw);
      const poleColor = [96, 110, 112];
      const clothColors = [
        [240, 240, 236],
        [150, 190, 220],
        [236, 200, 110],
        [214, 120, 130],
        [120, 160, 130],
        [70, 84, 120],
      ];
      for (const end of [-2.6, 2.6]) {
        addBar([...frame(end, 0), z], [...frame(end, 0), z + 2.05], 0.04, poleColor);
        addBar([...frame(end, -0.7), z + 2], [...frame(end, 0.7), z + 2], 0.03, poleColor);
      }
      for (const line of [-0.6, 0, 0.6]) {
        addBar([...frame(-2.6, line), z + 2], [...frame(2.6, line), z + 1.98], 0.006, [200, 200, 196]);
      }
      for (const line of [-0.6, 0.6]) {
        let along = -2.2;
        for (let i = 0; along < 1.9 && i < 7; i++) {
          const roll = (seed * (i * 3 + 5 + line) * 11) % 1;
          const halfWidth = 0.28 + roll * 0.42;
          const clothLength = roll < 0.3 ? 0.55 : roll < 0.6 ? 0.8 : 1.25;
          const spot = frame(along + halfWidth, line + 0.03 * Math.sin(i * 2));
          const color = clothColors[(i * 5 + ((seed * 31) | 0) + (line > 0 ? 2 : 0)) % 6];
          const hangCloth = (spot: Vec2, halfWidth: number, bottom: number, topZ: number) => {
            for (const turn of [0, Math.PI]) {
              addPanel(...spot, yaw + turn, halfWidth, z + bottom, z + topZ, 0.008, color, 29);
            }
          };
          if (clothLength < 1 && halfWidth < 0.42) {
            if (roll < 0.3) {
              hangCloth(spot, 0.26, 1.36, 1.99);
              hangCloth(spot, 0.42, 1.72, 1.95);
            } else {
              hangCloth(spot, 0.24, 1.62, 1.99);
              for (const legOffset of [-0.13, 0.13]) {
                hangCloth(frame(along + halfWidth + legOffset, line + 0.03 * Math.sin(i * 2)), 0.1, 0.98, 1.66);
              }
            }
          } else {
            hangCloth(spot, halfWidth, 2 - clothLength, 1.99);
          }
          along += halfWidth * 2 + 0.12 + roll * 0.3;
        }
      }
    },
    domino(x: number, y: number, z: number, yaw: number, seed: number) {
      const frame = localFrame(x, y, yaw);
      const woodColor = [136, 100, 66];
      const metalColor = [84, 92, 88];
      addBox(builder, x, y, z + 0.7, yaw, 0.95, 0.36, 0.05, seed < 0.5 ? [60, 96, 120] : woodColor);
      for (const legAlong of [-0.7, 0.7]) {
        addBox(builder, ...frame(legAlong, 0), z, yaw, 0.05, 0.26, 0.7, metalColor);
      }
      for (const benchAcross of [-0.75, 0.75]) {
        addBox(builder, ...frame(0, benchAcross), z + 0.42, yaw, 0.95, 0.15, 0.05, woodColor);
        for (const legAlong of [-0.7, 0.7]) {
          addBox(builder, ...frame(legAlong, benchAcross), z, yaw, 0.05, 0.12, 0.42, metalColor);
        }
      }
      addFineDetail(() => {
        for (let i = 0; i < 7; i++) {
          addBox(
            builder,
            ...frame(-0.4 + i * 0.13, 0.05 * Math.sin(i * 2 + seed * 9)),
            z + 0.75,
            yaw + (i % 3) * 0.8,
            0.045,
            0.02,
            0.012,
            [240, 238, 228],
            29,
          );
        }
      });
    },
    shells(x: number, y: number, z: number, yaw: number, seed: number, garageCount: number) {
      const frame = localFrame(x, y, yaw);
      const garageColors = [
        [92, 112, 98],
        [122, 92, 74],
        [86, 104, 122],
        [148, 146, 138],
        [108, 74, 60],
      ];
      for (let i = 0; i < garageCount; i++) {
        const along = (i - (garageCount - 1) / 2) * 3.15;
        const roll = (seed * (i + 3) * 13) % 1;
        const color = garageColors[(roll * 5) | 0];
        const darkColor = color.map((channel) => channel * 0.7);
        const height = 2.15 + roll * 0.2;
        const frontSpot = (offset: number) => frame(along + offset, -2.9);
        addBox(builder, ...frame(along, 0), z, yaw, 1.5, 2.9, height, color);
        addBox(builder, ...frame(along, 0), z + height, yaw, 1.56, 3, 0.08, darkColor);
        for (const leafOffset of [-0.7, 0.7]) {
          addPanel(
            ...frontSpot(leafOffset),
            yaw,
            0.66,
            z + 0.1,
            z + height - 0.14,
            0.03,
            color.map((channel) => Math.min(255, channel * 1.18)),
          );
          addFineDetail(() => {
            for (const ribZ of [0.5, 1.5]) {
              addPanel(...frontSpot(leafOffset), yaw, 0.62, z + ribZ, z + ribZ + 0.05, 0.045, darkColor);
            }
          });
        }
        addPanel(...frontSpot(0), yaw, 0.012, z + 0.1, z + height - 0.14, 0.05, [30, 32, 32]);
        addPanel(...frontSpot(0.16), yaw, 0.07, z + 1.02, z + 1.14, 0.06, [60, 60, 58]);
        addFineDetail(() => {
          addPanel(...frontSpot(-0.5), yaw, 0.1, z + 1.55, z + 1.78, 0.05, [232, 230, 222]);
          addPanel(...frame(along + (roll - 0.5), -2.9), yaw, 0.3, z + 0.02, z + 0.24 + roll * 0.3, 0.036, [128, 72, 42]);
        });
      }
    },
    booth(x: number, y: number, z: number, yaw: number, seed: number) {
      const frame = localFrame(x, y, yaw);
      const wallColor = seed < 0.4 ? [172, 120, 92] : seed < 0.7 ? [206, 196, 170] : [196, 190, 186];
      addBox(builder, x, y, z, yaw, 2.6, 2, 0.4, [120, 118, 114]);
      addBox(builder, x, y, z + 0.4, yaw, 2.5, 1.9, 2.9, wallColor);
      addBox(builder, x, y, z + 3.3, yaw, 2.75, 2.15, 0.16, [104, 104, 100]);
      for (const doorAlong of [-1.1, 1.1]) {
        const doorSpot = frame(doorAlong, -1.9);
        addPanel(...doorSpot, yaw, 0.72, z + 0.42, z + 2.5, 0.02, [60, 64, 62]);
        addPanel(...doorSpot, yaw, 0.67, z + 0.46, z + 2.45, 0.035, [104, 116, 112]);
        addPanel(...doorSpot, yaw, 0.012, z + 0.46, z + 2.45, 0.05, [40, 44, 42]);
        const signVertex = (offsetX: number, offsetZ: number) =>
          builder.addVertex(
            ...(([px, py]): Vec3 => [px, z + offsetZ, -py])(frame(doorAlong + offsetX, -1.96)),
            9,
            Math.sin(yaw),
            0,
            Math.cos(yaw),
            236,
            196,
            40,
          );
        const firstVertex = signVertex(-0.17, 1.55);
        signVertex(0.17, 1.55);
        signVertex(0, 1.86);
        builder.indices.push(firstVertex, firstVertex + 1, firstVertex + 2);
        addFineDetail(() => {
          for (let i = 0; i < 5; i++) {
            addPanel(...doorSpot, yaw, 0.4, z + 0.75 + i * 0.07, z + 0.785 + i * 0.07, 0.045, [60, 64, 62]);
          }
        });
      }
      for (const side of [-1, 1]) {
        addPanel(...frame(side * 2.5, 0.2), yaw + (side * Math.PI) / 2, 0.5, z + 2.3, z + 2.8, 0.02, [50, 54, 54]);
      }
    },
    doves(x: number, y: number, z: number, yaw: number, seed: number) {
      const frame = localFrame(x, y, yaw);
      const houseColor = seed < 0.5 ? [78, 122, 146] : [112, 140, 92];
      const white = [232, 230, 222];
      for (const [legAlong, legAcross] of [
        [-1, -0.8],
        [1, -0.8],
        [-1, 0.8],
        [1, 0.8],
      ]) {
        addBar([...frame(legAlong, legAcross), z], [...frame(legAlong, legAcross), z + 1.9], 0.07, [92, 80, 66]);
      }
      addBox(builder, x, y, z + 1.9, yaw, 1.25, 1.05, 0.12, [112, 96, 76]);
      addBox(builder, x, y, z + 2.02, yaw, 1.15, 0.95, 1.7, houseColor);
      addBox(builder, x, y, z + 3.72, yaw, 1.4, 1.2, 0.1, [96, 92, 88]);
      addPanel(...frame(0, -0.95), yaw, 0.95, z + 2.7, z + 3.55, 0.02, [38, 42, 44]);
      for (let k = -3; k <= 3; k++) {
        addPanel(...frame(k * 0.28, -0.95), yaw, 0.015, z + 2.7, z + 3.55, 0.035, white);
      }
      addPanel(...frame(0, -0.95), yaw, 0.98, z + 2.62, z + 2.7, 0.04, white);
      addBar([...frame(-1.1, -1.35), z + 2.5], [...frame(1.1, -1.35), z + 2.5], 0.03, white);
      for (const rail of [-0.3, 0.3]) {
        addBar([...frame(1.35 + 0.5, rail), z], [...frame(1.3, rail), z + 2], 0.03, [120, 104, 84]);
      }
      addFineDetail(() => {
        for (let i = 1; i < 6; i++) {
          addBar([...frame(1.85 - 0.09 * i, -0.3), z + i * 0.33], [...frame(1.85 - 0.09 * i, 0.3), z + i * 0.33], 0.022, [120, 104, 84]);
        }
      });
      for (let i = 0; i < 4; i++) {
        const along = -0.9 + i * 0.55 + seed * 0.2;
        addBox(builder, ...frame(along, -1.35), z + 2.53, yaw + Math.PI / 2, 0.12, 0.05, 0.1, i & 1 ? white : [140, 146, 156]);
        addBox(builder, ...frame(along, -1.45), z + 2.6, yaw, 0.035, 0.035, 0.08, i & 1 ? white : [140, 146, 156]);
      }
    },
    hoop(x: number, y: number, z: number, yaw: number, seed: number) {
      const frame = localFrame(x, y, yaw);
      const metalColor = [86, 92, 96];
      addBar([...frame(0, 0), z], [...frame(0, 0), z + 3.1], 0.06, metalColor);
      addBar([...frame(0, 0), z + 3.05], [...frame(0, -0.8), z + 3.25], 0.045, metalColor);
      for (const turn of [0, Math.PI]) {
        addPanel(...frame(0, -0.82), yaw + turn, 0.85, z + 2.85, z + 3.9, 0.02, [232, 230, 224]);
      }
      addPanel(...frame(0, -0.82), yaw, 0.3, z + 3, z + 3.05, 0.03, [190, 50, 40]);
      addPanel(...frame(0, -0.82), yaw, 0.3, z + 3.4, z + 3.45, 0.03, [190, 50, 40]);
      for (const side of [-0.29, 0.29]) {
        addPanel(...frame(side, -0.82), yaw, 0.025, z + 3, z + 3.45, 0.03, [190, 50, 40]);
      }
      const rimCenter = frame(0, -1.12);
      for (let i = 0; i < 9; i++) {
        const fromAngle = (i / 9) * 2 * Math.PI;
        const toAngle = ((i + 1) / 9) * 2 * Math.PI;
        addBar(
          [rimCenter[0] + Math.cos(fromAngle) * 0.23, rimCenter[1] + Math.sin(fromAngle) * 0.23, z + 3.02],
          [rimCenter[0] + Math.cos(toAngle) * 0.23, rimCenter[1] + Math.sin(toAngle) * 0.23, z + 3.02],
          0.014,
          [214, 90, 40],
        );
      }
    },
  };
};

/** расставляет предметы по дворовым площадкам и у стен */
export function furnishYards({
  far: isFar,
  yardPlots: yards,
  hash,
  originX,
  originY,
  tileSize,
  ok: claimSpot,
  propKit: kit,
  road: isOnRoad,
  lawn: isOnLawn,
  ray: castRay,
  isObstructed: isOnSquare,
}: FurnishYardsParts) {
  const yardToWorld = (yard: number[], along: number, across: number) => {
    const cosYaw = Math.cos(yard[2]);
    const sinYaw = Math.sin(yard[2]);
    return [yard[0] + cosYaw * along - sinYaw * across, yard[1] + sinYaw * along + cosYaw * across];
  };
  if (!yards.length && isFar) {
    for (let attempt = 0, foundCount = 0; attempt < 160 && foundCount < 26; attempt++) {
      const roll = hash(originX + attempt * 17, originY - attempt * 5);
      const x = originX + 10 + (tileSize - 20) * hash(originX - attempt * 3, originY + attempt * 11);
      const y = originY + 10 + (tileSize - 20) * hash(originY - attempt * 5, originX + attempt * 3);
      if (
        [
          [0, 0],
          [3, 0],
          [-3, 0],
          [0, 3],
          [0, -3],
        ].some(([offsetX, offsetY]) => !isOnLawn(x + offsetX, y + offsetY)) ||
        isOnRoad(x, y, 3) ||
        isOnSquare(x, y, 2.5)
      ) {
        continue;
      }
      let wallDistance = 26;
      let wallAngle = 0;
      for (let k = 0; k < 8; k++) {
        const angle = (k * Math.PI) / 4 + 0.2;
        const distance = castRay(x, y, Math.cos(angle), Math.sin(angle), 26);
        if (distance < wallDistance) {
          wallDistance = distance;
          wallAngle = angle;
        }
      }
      if (wallDistance > 25 || wallDistance < 5) {
        continue;
      }
      const wallPoints = [wallAngle - 0.08, wallAngle + 0.08].map((angle) => {
        const distance = castRay(x, y, Math.cos(angle), Math.sin(angle), 50);
        return [Math.cos(angle) * distance, Math.sin(angle) * distance];
      });
      foundCount++;
      yards.push([x, y, Math.atan2(wallPoints[1][1] - wallPoints[0][1], wallPoints[1][0] - wallPoints[0][0]), 4.5, 4.5, roll]);
    }
  }
  for (const yard of yards) {
    const kindRoll = (yard[5] * 17) % 1;
    const seed = (yard[5] * 41) % 1;
    const yaw = yard[2] + ((yard[5] * 67) % 1 < 0.5 ? Math.PI : 0);
    const placeProp = (kind: YardPropKind, along: number, across: number, radius: number, ...extraArgs: number[]) => {
      const [x, y] = yardToWorld(yard, along, across);
      if (claimSpot(x, y, radius)) {
        kit[kind](x - originX, y - originY, 0.15, yaw, seed, ...extraArgs);
      }
    };
    if (kindRoll < 0.22) {
      placeProp('tyres', yard[3] * 0.4, 0, 1.3);
      if (seed < 0.35) {
        placeProp('swan', -yard[3] * 0.45, yard[4] * 0.3, 0.6);
      }
    } else if (kindRoll < 0.25) {
      placeProp('swan', yard[3] * 0.5, -yard[4] * 0.4, 0.6);
    } else if (kindRoll < 0.47) {
      placeProp('wash', 0, 0, 2.6);
    } else if (kindRoll < 0.6) {
      placeProp('rug', yard[3] * 0.3, yard[4] * 0.2, 1.2);
    } else if (kindRoll < 0.74) {
      placeProp('domino', -yard[3] * 0.3, 0, 1.2);
    } else if (kindRoll < 0.8 && yard[4] > 4.4) {
      placeProp('doves', 0, 0, 1.8);
    } else if (kindRoll < 0.9) {
      placeProp('tyres', -yard[3] * 0.4, yard[4] * 0.2, 1.3);
    }
  }
  for (let attempt = 0; attempt < 130; attempt++) {
    const roll = hash(originX + attempt * 13, originY + attempt * 7);
    const x = originX + 8 + (tileSize - 16) * hash(originX + attempt * 3, originY - attempt * 11);
    const y = originY + 8 + (tileSize - 16) * hash(originY + attempt * 5, originX - attempt * 3);
    if (isOnRoad(x, y, 7) || isOnLawn(x, y)) {
      continue;
    }
    let wallDistance = 16;
    let wallAngle = -1;
    for (let k = 0; k < 8; k++) {
      const angle = (k * Math.PI) / 4 + 0.13;
      const distance = castRay(x, y, Math.cos(angle), Math.sin(angle), 16);
      if (distance < wallDistance) {
        wallDistance = distance;
        wallAngle = angle;
      }
    }
    if (wallAngle < 0 || wallDistance < 3.4) {
      continue;
    }
    const wallPoints = [wallAngle - 0.08, wallAngle + 0.08].map((angle) => {
      const distance = castRay(x, y, Math.cos(angle), Math.sin(angle), 40);
      return [Math.cos(angle) * distance, Math.sin(angle) * distance];
    });
    const wallYaw = Math.atan2(wallPoints[1][1] - wallPoints[0][1], wallPoints[1][0] - wallPoints[0][0]);
    const cosWall = Math.cos(wallAngle);
    const sinWall = Math.sin(wallAngle);
    let faceYaw = wallYaw;
    if (Math.sin(faceYaw) * cosWall - Math.cos(faceYaw) * sinWall > 0) {
      faceYaw += Math.PI;
    }
    const placeByWall = (kind: YardPropKind, halfLength: number, halfWidth: number, ...extraArgs: number[]) => {
      const x2 = x + cosWall * (wallDistance - halfLength);
      const y2 = y + sinWall * (wallDistance - halfLength);
      const halfSpan = extraArgs.length ? extraArgs[0] * 1.6 : halfWidth;
      const cosYaw = Math.cos(faceYaw);
      const sinYaw = Math.sin(faceYaw);
      for (const along of [-halfSpan, -halfSpan / 2, 0, halfSpan / 2, halfSpan]) {
        for (const across of [-halfWidth, 0, halfWidth]) {
          if (
            isOnSquare(x2 + cosYaw * along - sinYaw * across, y2 + sinYaw * along + cosYaw * across, 0.3) ||
            isOnLawn(x2 + cosYaw * along - sinYaw * across, y2 + sinYaw * along + cosYaw * across) ||
            isOnRoad(x2 + cosYaw * along - sinYaw * across, y2 + sinYaw * along + cosYaw * across, 1.5)
          ) {
            return;
          }
        }
      }
      if (claimSpot(x2, y2, Math.max(halfSpan, halfWidth))) {
        kit[kind](x2 - originX, y2 - originY, 0.15, faceYaw, (roll * 37) % 1, ...extraArgs);
      }
    };
    if (roll < 0.2) {
      placeByWall('shells', 3.6, 3, 3 + (((roll * 20) | 0) % 3));
    } else if (roll < 0.3) {
      placeByWall('booth', 3.4, 2.4);
    } else if (roll < 0.4) {
      placeByWall('hoop', 1, 0.8);
    } else if (roll < 0.5) {
      placeByWall('rug', 2.4, 1.3);
    } else if (roll < 0.58) {
      placeByWall('bins', 2.4, 2);
    }
  }
}
