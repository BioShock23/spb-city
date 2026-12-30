import { vectorLength } from '../../../shared/math/vector-length.ts';
import { clamp, lerp } from '../../../shared/math/scalar.ts';
import { streetTrafficState } from '../../traffic/street-traffic.ts';
import { canBoatBeAt, floodState } from '../../water/flood.ts';
import { boatModeState, freeWaterAhead, pushBoatOffShips } from '../boat-mode.ts';
import { isInsideBuilding } from '../collision.ts';
import { player } from '../placement.ts';
import { countBlockedPoints, pushBoatOffWalls, slideAlongShore } from './boat-shore.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { createPlayerMovement } from '../on-foot.ts';

/** курс, по которому впереди больше всего открытой воды */
const findOpenHeading = () => {
  let bestRun = 0;
  let bestHeading = player.boatYaw!;
  for (let i = 0; i < 24; i++) {
    const heading = i * 0.2618;
    const run = freeWaterAhead(player.x, player.y, heading, 90) + 4 * Math.cos(heading - player.boatYaw!);
    if (run > bestRun) {
      bestRun = run;
      bestHeading = heading;
    }
  }

  return bestHeading;
};

/** катер долго жмёт вперёд и стоит: запоминает курс к открытой воде в player.escape на 3,5 секунды */
const noticeStuckBoat = (dt: number, forward: number) => {
  if (!forward || vectorLength(player.x - (player.stuckCheckX ?? 1000000000), player.y - player.stuckCheckY!) > 2.5) {
    player.stuckCheckX = player.x;
    player.stuckCheckY = player.y;
    player.boatStuckTime = 0;
  } else if ((player.boatStuckTime = (player.boatStuckTime || 0) + dt) > 1.2) {
    player.escapeCourse = [findOpenHeading(), 3.5];
    player.boatStuckTime = 0;
  }
};

/** разворачивает застрявший катер к открытой воде; возвращает поворот за кадр */
const turnToOpenWater = (dt: number, forward: number) => {
  const turnLeft = Math.atan2(Math.sin(player.escapeCourse![0] - player.boatYaw!), Math.cos(player.escapeCourse![0] - player.boatYaw!));
  const turn = clamp(turnLeft, -dt * 1.7, dt * 1.7);
  player.escapeCourse![1] -= dt;
  if (player.escapeCourse![1] < 0 || !forward) {
    player.escapeCourse = null;
  } else if (Math.abs(turnLeft) < 0.5) {
    const aheadX = player.x + Math.sin(player.boatYaw!) * dt * 4;
    const aheadY = player.y + Math.cos(player.boatYaw!) * dt * 4;
    if (canBoatBeAt(aheadX, aheadY) && !isInsideBuilding(aheadX, aheadY)) {
      player.x = aheadX;
      player.y = aheadY;
    }
    boatModeState.boatSpeed = Math.max(boatModeState.boatSpeed, 2);
  } else {
    boatModeState.boatSpeed *= Math.exp(-dt * 4);
  }

  return turn;
};

/** кадр на катере: ход, поворот, берег, удары о суда */
export function steerBoat(dt: number, forward: number, sideways: number, isFast: Flag, locomotion: ReturnType<typeof createPlayerMovement>) {
  boatModeState.boatSpeed += (forward * (isFast ? 17 : 9) - boatModeState.boatSpeed) * Math.min(1, dt * 0.7);
  const previousSpeed = boatModeState.boatSpeed;
  player.boatYaw = player.boatYaw ?? player.yaw;
  let turn =
    dt *
    (player.boatTurnRate = lerp(
      player.boatTurnRate || 0,
      sideways * 0.85 * clamp(Math.abs(boatModeState.boatSpeed) / 4, 0.6, 1),
      1 - Math.exp(-dt * 8),
    ));
  noticeStuckBoat(dt, forward);
  if (player.escapeCourse) {
    turn = turnToOpenWater(dt, forward);
  }
  player.boatYaw += turn;
  player.yaw += turn;
  const hull = { sin: Math.sin(player.boatYaw!), cos: Math.cos(player.boatYaw!), x: 0, y: 0, blockedPoints: 0 };
  hull.x = player.x + hull.sin * boatModeState.boatSpeed * dt;
  hull.y = player.y + hull.cos * boatModeState.boatSpeed * dt;
  hull.blockedPoints = countBlockedPoints(hull, hull.x, hull.y);
  if (hull.blockedPoints && floodState.waterLevel > 0.9) {
    pushBoatOffWalls(hull, dt);
  }
  if (hull.blockedPoints && floodState.waterLevel < 0.9) {
    slideAlongShore(hull, dt, sideways);
  } else {
    player.side = 0;
  }
  if (!hull.blockedPoints || (hull.blockedPoints <= countBlockedPoints(hull, player.x, player.y) && !isInsideBuilding(hull.x, hull.y))) {
    player.x = hull.x;
    player.y = hull.y;
  } else {
    boatModeState.boatSpeed *= floodState.waterLevel > 0.9 ? -0.35 : Math.exp(-dt * 3);
  }
  const isHit = pushBoatOffShips(dt) || hull.blockedPoints;
  const impactSpeed = isHit && !player.hitCooldown ? Math.abs(previousSpeed) : 0;
  player.hitCooldown = isHit ? 0.4 : Math.max(0, (player.hitCooldown || 0) - dt);
  if (impactSpeed > 3) {
    boatModeState.boatSpeed = -previousSpeed * 0.22;
  }
  locomotion.boat(dt, boatModeState.boatSpeed, sideways, impactSpeed, streetTrafficState.ships);
}
