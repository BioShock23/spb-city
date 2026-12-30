import { vectorLength } from '../../../shared/math/vector-length.ts';
import { DEG_TO_RAD } from '../../../shared/people/pose.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import { pointScratch } from '../../people/figure.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { Player } from '../../player/placement.ts';
import type { Placement } from './mesh-buffers.ts';
import type { Bone, Stage } from './stage.ts';

/** облачко с репликой: где висит и куда сдвинуто; заполняет движок */
export interface Bubble {
  /** кость, на которой висит табличка */
  b?: Bone;
  /** x, y, z, полуширина и высота на прошлом кадре */
  r?: number[];
  on?: Flag;
  peakScale?: number;
  shiftSide?: number;
  shiftUp?: number;
  targetShiftSide?: number;
  targetShiftUp?: number;
  layoutCamX?: number;
  layoutCamZ?: number;
  x?: number;
  z?: number;
  motionTrack?: number[];
}

/** ставит облачко над точкой, null: сейчас его не видно */
export type PlaceBubble = (
  bubble: Bubble,
  x: number,
  y: number,
  z: number,
  scale: number,
  boardWidth: number,
  boardHeight: number,
) => BubblePlace | null;

export type BubblePlace = Placement & { x: number; y: number; z: number; scale: number };

/** камера относительно площадки */
interface Eye {
  camX: number;
  camY: number;
  camZ: number;
  awayX: number;
  awayZ: number;
  sideX: number;
  sideZ: number;
}

interface BoardView extends Eye {
  distance: number;
  distanceScale: number;
  isPortrait: boolean;
  boardWidth: number;
  boardHeight: number;
}

interface ShiftView {
  distance: number;
  distanceScale: number;
  halfAngle: number;
  tallAngle: number;
  baseElevation: number;
  isInView: boolean;
  tanBearing: number;
  limitX: number;
  limitTop: number;
  pitch: number;
}

interface BubbleOptions {
  stage: Stage;
  baseZ: number;
  player: Player;
  getFov: () => number;
}

/** что загораживать нельзя: таблички, головы и другие облачка, в углах от глаз игрока */
const collectBlockers = (stage: Stage, bubble: Bubble, { camX, camY, camZ, awayX, awayZ, sideX, sideZ }: Eye) => {
  const bones = stage.mats;
  const blockers: number[][] = [];
  const addBlocker = (x: number, y: number, z: number, halfWidth: number, bottomOffset: number, topOffset: number, weight: number) => {
    const depth = (x - camX) * awayX + (z - camZ) * awayZ;
    if (depth < 0.8 || depth > 60) {
      return;
    }
    const lateral = ((x - camX) * sideX + (z - camZ) * sideZ) / depth;
    blockers.push([
      lateral - halfWidth / depth,
      lateral + halfWidth / depth,
      (y + bottomOffset - camY) / depth,
      (y + topOffset - camY) / depth,
      weight,
    ]);
  };
  for (const sign of stage.signs) {
    let center;
    if (sign.b) {
      center = pointScratch
        .set(0, sign.height / 2, 0)
        .applyMatrix4(sign.matrix)
        .applyMatrix4(bones[sign.b.boneIndex]);
      if (bones[sign.b.boneIndex].elements[0] ** 2 + bones[sign.b.boneIndex].elements[2] ** 2 < 0.04) {
        continue;
      }
    } else {
      center = pointScratch.set(0, sign.height / 2, 0).applyMatrix4(sign.matrix);
    }
    addBlocker(center.x, center.y, center.z, (sign.w / 2) * sign.facingFactor, -sign.height / 2, sign.height / 2, 2);
  }
  for (const man of stage.people) {
    const headPos = man.head();
    addBlocker(headPos.x, headPos.y, headPos.z, 0.17, -0.2, 0.12, 0.8);
  }
  for (const otherBubble of stage.bubbles) {
    if (otherBubble != bubble && otherBubble.on) {
      addBlocker(otherBubble.r![0], otherBubble.r![1], otherBubble.r![2], otherBubble.r![3], 0, otherBubble.r![4], 3);
    }
  }
  return blockers;
};

/** ищет сдвиг облачка с наименьшей ценой: не закрывать важное, не уходить далеко и за край экрана */
export const findBubbleShift = (
  blockers: number[][],
  bubble: Bubble,
  { distance, distanceScale, halfAngle, tallAngle, baseElevation, isInView, tanBearing, limitX, limitTop, pitch }: ShiftView,
) => {
  let bestCost = 1000000000;
  let bestShiftSide = 0;
  let bestShiftUp = 0;
  for (let j = -1; j < 8; j++) {
    for (let k = -6; k < 7; k++) {
      const shiftSide = k * 0.3 * distanceScale;
      const shiftUp = j * 0.28 * distanceScale;
      const u = shiftSide / distance;
      const v = baseElevation + shiftUp / distance;
      let cost =
        0.16 * Math.abs(shiftSide) +
        (j < 0 ? 0.5 : 0.13) * Math.abs(shiftUp) +
        (bubble.on ? 0.1 * (Math.abs(shiftSide - bubble.targetShiftSide!) + Math.abs(shiftUp - bubble.targetShiftUp!)) : 0);
      for (const blocker of blockers) {
        const overlapX = Math.min(u + halfAngle, blocker[1]) - Math.max(u - halfAngle, blocker[0]);
        const overlapY = Math.min(v + tallAngle, blocker[3]) - Math.max(v, blocker[2]);
        if (overlapX > 0 && overlapY > 0) {
          cost +=
            blocker[4] *
            (0.12 + (overlapX * overlapY) / Math.min((blocker[1] - blocker[0]) * (blocker[3] - blocker[2]), 4 * halfAngle * tallAngle));
        }
      }
      if (isInView) {
        cost += (5 * (Math.max(0, tanBearing + u + halfAngle - limitX) + Math.max(0, halfAngle - tanBearing - u - limitX))) / halfAngle;
        cost += (3 * Math.max(0, Math.tan(Math.atan(v + tallAngle) - pitch) - limitTop)) / tallAngle;
      }
      if (cost < bestCost) {
        bestCost = cost;
        bestShiftSide = shiftSide;
        bestShiftUp = shiftUp;
      }
    }
  }
  return [bestShiftSide, bestShiftUp];
};

/** ставит облачко с репликой так, чтобы его было видно с места игрока */
export function createBubblePlacement({ stage, baseZ, player, getFov }: BubbleOptions): PlaceBubble {
  const layOut = (bubble: Bubble, x: number, y: number, z: number, camera: BoardView) => {
    const { camX, camY, camZ, distance, distanceScale, isPortrait, boardWidth, boardHeight, sideX, sideZ } = camera;
    const halfAngle = (boardWidth * distanceScale * bubble.peakScale!) / 2 / distance;
    const tallAngle = (boardHeight * distanceScale * bubble.peakScale!) / distance;
    const baseElevation = (y - camY) / distance;
    const blockers = collectBlockers(stage, bubble, camera);
    const tanHalfFov = Math.tan((getFov() * DEG_TO_RAD) / 2);
    const worldPoint = stage.world(x, z);
    let bearing = Math.atan2(worldPoint[0] - player.x, worldPoint[1] - player.y) - player.yaw;
    bearing = Math.atan2(Math.sin(bearing), Math.cos(bearing));
    const isInView = Math.abs(bearing) < 0.95;
    const tanBearing = Math.tan(isInView ? bearing : 0);
    const limitX = ((tanHalfFov * innerWidth) / innerHeight) * 0.96;
    const limitTop = tanHalfFov * (isPortrait ? 0.6 : 0.68);
    const [bestShiftSide, bestShiftUp] = findBubbleShift(blockers, bubble, {
      distance,
      distanceScale,
      halfAngle,
      tallAngle,
      baseElevation,
      isInView,
      tanBearing,
      limitX,
      limitTop,
      pitch: player.pitch,
    });
    if (!bubble.on) {
      bubble.shiftSide = bestShiftSide;
      bubble.shiftUp = bestShiftUp;
    }
    bubble.on = 1;
    bubble.targetShiftSide = bestShiftSide;
    bubble.targetShiftUp = bestShiftUp;
    {
      const rect = bubble.r!;
      rect[0] = x + sideX * bestShiftSide;
      rect[1] = y + bestShiftUp;
      rect[2] = z + sideZ * bestShiftSide;
      rect[3] = halfAngle * distance;
      rect[4] = tallAngle * distance;
    }
    bubble.layoutCamX = camX;
    bubble.layoutCamZ = camZ;
    bubble.x = x;
    bubble.z = z;
  };
  return function placeBubble(bubble: Bubble, x: number, y: number, z: number, scale: number, boardWidth: number, boardHeight: number) {
    if (!bubble.r) {
      bubble.r = [0, 0, 0, 0, 0];
      stage.bubbles.push(bubble);
    }
    if (scale < 0.02) {
      bubble.on = 0;
      return null;
    }
    const [camX, camZ] = stage.at(player.x, player.y);
    const camY = player.eyeHeight - baseZ;
    const dx = x - camX;
    const dz = z - camZ;
    const distance = vectorLength(dx, dz) || 1;
    if (scale > (bubble.peakScale || 1)) {
      bubble.peakScale = scale;
    } else {
      bubble.peakScale ||= 1;
    }
    const isPortrait = innerWidth < innerHeight * 0.8;
    const distanceScale = lerp(1, 2.1, Math.max(0, Math.min(1, (distance / ((isPortrait ? 6.5 : 9.5) * bubble.peakScale) - 1) / 1.1)));
    if (distance < 2 || distance > 70) {
      return {
        x,
        y,
        z,
        scale: scale * distanceScale,
      };
    }
    const awayX = dx / distance;
    const awayZ = dz / distance;
    const sideX = -awayZ;
    const sideZ = awayX;
    if (
      !bubble.on ||
      vectorLength(camX - bubble.layoutCamX!, camZ - bubble.layoutCamZ!) > 1.5 ||
      vectorLength(x - bubble.x!, z - bubble.z!) > 0.9
    ) {
      layOut(bubble, x, y, z, {
        camX,
        camY,
        camZ,
        distance,
        distanceScale,
        isPortrait,
        boardWidth,
        boardHeight,
        awayX,
        awayZ,
        sideX,
        sideZ,
      });
    }
    bubble.shiftSide! += (bubble.targetShiftSide! - bubble.shiftSide!) * 0.07;
    bubble.shiftUp! += (bubble.targetShiftUp! - bubble.shiftUp!) * 0.07;
    return {
      x: x + sideX * bubble.shiftSide!,
      y: y + bubble.shiftUp!,
      z: z + sideZ * bubble.shiftSide!,
      scale: scale * distanceScale,
    };
  };
}
