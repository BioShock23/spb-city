import { vectorLength } from '../../../shared/math/vector-length.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import { canBoatBeAt } from '../../water/flood.ts';
import { boatModeState } from '../boat-mode.ts';
import { isInsideBuilding, pushOutOfWalls } from '../collision.ts';
import { player } from '../placement.ts';
import type { Vec2 } from '../../../shared/math/vec3.ts';

/** точки корпуса, по которым видно берег: вперёд, вбок */
const HULL_POINTS = [
  [0, 0],
  [3.6, 0],
  [-3, 1.2],
  [-3, -1.2],
  [1, 1.3],
  [1, -1.3],
];

/** Корпус катера: курс, новое место и сколько его точек на суше. */
export interface BoatPose {
  sin: number;
  cos: number;
  x: number;
  y: number;
  blockedPoints: number;
}

const hullPointAt = (hull: BoatPose, x: number, y: number, [along, across]: number[]): Vec2 => [x + hull.sin * along + hull.cos * across, y + hull.cos * along - hull.sin * across];

/** сколько точек корпуса оказалось на суше, если поставить катер в x, y; hull хранит sin и cos курса */
export const countBlockedPoints = (hull: BoatPose, x: number, y: number) =>
  HULL_POINTS.reduce((blockedCount, hullPoint) => blockedCount + (!canBoatBeAt(...hullPointAt(hull, x, y, hullPoint)) as unknown as number), 0);

/** в наводнение катер ходит по улицам: отталкивает корпус от стен */
export function pushBoatOffWalls(hull: BoatPose, dt: number) {
  let pushX = 0;
  let pushY = 0;
  for (const hullPoint of HULL_POINTS) {
    const worldPoint = hullPointAt(hull, hull.x, hull.y, hullPoint);
    const pushedPoint = pushOutOfWalls(worldPoint[0], worldPoint[1], 0.56);
    pushX += pushedPoint[0] - worldPoint[0];
    pushY += pushedPoint[1] - worldPoint[1];
  }
  const pushLength = vectorLength(pushX, pushY);
  const pushScale = pushLength > 0.25 ? 0.25 / pushLength : 1;
  if (pushLength > 0.0001 && !isInsideBuilding(hull.x + pushX * pushScale, hull.y + pushY * pushScale)) {
    const blockedAfterPush = countBlockedPoints(hull, hull.x + pushX * pushScale, hull.y + pushY * pushScale);
    if (blockedAfterPush <= hull.blockedPoints) {
      hull.x += pushX * pushScale;
      hull.y += pushY * pushScale;
      hull.blockedPoints = blockedAfterPush;
      boatModeState.boatSpeed *= 1 - Math.min(1, dt * 1.5);
    }
  }
}

const sumDirectionsToWater = (hull: BoatPose) => {
  let shoreX = 0;
  let shoreY = 0;
  for (const hullPoint of HULL_POINTS) {
    const worldPoint = hullPointAt(hull, hull.x, hull.y, hullPoint);
    if (!canBoatBeAt(...worldPoint)) {
      t: for (const probeRadius of [0.5, 1, 2, 4]) {
        for (let probeIndex = 0; probeIndex < 12; probeIndex++) {
          const probeX = Math.cos(probeIndex * 0.5236) * probeRadius;
          const probeY = Math.sin(probeIndex * 0.5236) * probeRadius;
          if (canBoatBeAt(worldPoint[0] + probeX, worldPoint[1] + probeY)) {
            shoreX += probeX;
            shoreY += probeY;
            break t;
          }
        }
      }
    }
  }

  return [shoreX, shoreY];
};

/** ведёт катер вдоль берега: убирает ход в берег, доворачивает нос, отталкивает корпус */
export function slideAlongShore(hull: BoatPose, dt: number, sideways: number) {
  const [shoreX, shoreY] = sumDirectionsToWater(hull);
  const shoreLength = vectorLength(shoreX, shoreY);
  if (shoreLength > 0.001) {
    const smoothing = player.side && player.shoreNormal ? Math.exp(-dt * 9) : 0;
    let normalX = lerp(shoreX / shoreLength, player.shoreNormal?.[0] || 0, smoothing);
    let normalY = lerp(shoreY / shoreLength, player.shoreNormal?.[1] || 0, smoothing);
    {
      const normalLength = vectorLength(normalX, normalY) || 1;
      normalX /= normalLength;
      normalY /= normalLength;
      player.shoreNormal = [normalX, normalY];
    }
    {
      const intoShore = (hull.x - player.x) * normalX + (hull.y - player.y) * normalY;
      if (intoShore < 0) {
        hull.x -= normalX * intoShore;
        hull.y -= normalY * intoShore;
      }
    }
    const headingAlongNormal = hull.sin * normalX + hull.cos * normalY;
    const turnSide =
      (hull.sin - normalX * headingAlongNormal + normalX * 0.5) * hull.cos -
      (hull.cos - normalY * headingAlongNormal + normalY * 0.5) * hull.sin;
    if (!player.side) {
      player.side = Math.abs(turnSide) > 0.12 ? Math.sign(turnSide) : Math.sign(sideways) || 1;
    }
    if (boatModeState.boatSpeed > 0 && headingAlongNormal < 0.1) {
      const turnStep = player.side * dt * 1.3;
      player.boatYaw! += turnStep;
      player.yaw += turnStep;
    }
    const pushStep = Math.min(dt * 1.1, shoreLength);
    hull.blockedPoints = countBlockedPoints(hull, hull.x, hull.y);
    if (hull.blockedPoints && countBlockedPoints(hull, hull.x + normalX * pushStep, hull.y + normalY * pushStep) <= hull.blockedPoints) {
      hull.x += normalX * pushStep;
      hull.y += normalY * pushStep;
      hull.blockedPoints = countBlockedPoints(hull, hull.x, hull.y);
    }
    if (headingAlongNormal < 0) {
      boatModeState.boatSpeed *= Math.exp(-dt * 2.2 * -headingAlongNormal);
    }
  }
}
