import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { wrapAngle } from './reactions.ts';
import type { IsWalkable, Walker } from '../../walkers/kit.ts';

/** спутник держится рядом с ведущим и обходит непроходимое */
export function followLeader(follower: Walker, dt: number, isWalkable: IsWalkable) {
  const leader = follower.leader as Walker;
  const sin = Math.sin(leader.yaw || 0);
  const cos = Math.cos(leader.yaw || 0);
  let targetX = leader.x + cos * follower.off! - sin * follower.backOffset!;
  let targetY = leader.y - sin * follower.off! - cos * follower.backOffset!;
  if (isWalkable(targetX, targetY)) {
    follower.tight = 0;
  } else {
    targetX = leader.x - sin * 0.95;
    targetY = leader.y - cos * 0.95;
    if (!isWalkable(targetX, targetY)) {
      targetX = leader.x - sin * 0.35;
      targetY = leader.y - cos * 0.35;
    }
    follower.tight = 1;
  }
  if (follower.x === undefined) {
    follower.x = targetX;
    follower.y = targetY;
    follower.yaw = leader.yaw;
  }
  const k = Math.min(1, dt * (follower.tight ? 2.5 : 4.5));
  {
    const nextX = follower.x + (targetX - follower.x) * k;
    const nextY = follower.y + (targetY - follower.y) * k;
    if (isWalkable(nextX, nextY) || !isWalkable(follower.x, follower.y) || vectorLength(targetX - follower.x, targetY - follower.y) > 2.4) {
      follower.x = nextX;
      follower.y = nextY;
    } else if (isWalkable(nextX, follower.y)) {
      follower.x = nextX;
    } else if (isWalkable(follower.x, nextY)) {
      follower.y = nextY;
    }
  }
  follower.z = leader.z;
  const heading = follower.act && follower.act.yaw !== undefined ? follower.act.yaw : leader.yaw || 0;
  follower.yaw += wrapAngle(heading - follower.yaw) * Math.min(1, dt * 5);
  follower.isOnRoad = leader.isOnRoad;
  follower.speed = leader.speed;
  const handHeld = follower.tight || follower.act || leader.act ? 0 : follower.handSide;
  follower.hand = handHeld;
  if (leader.handCompanion === follower) {
    leader.hand = -handHeld!;
  }
  if (handHeld && leader.gaitPhase !== undefined && follower.walkAmount! > 0.3) {
    follower.gaitPhase = leader.gaitPhase;
  }
}

/** с кем идёт прохожий: ребёнок, пара или друзья, чаще никого */
export function makeCompanions(leader: Walker, random: () => number) {
  const roll = random();
  const companions: Walker[] = [];
  if (roll > 0.4) {
    return companions;
  }
  const sex = random() < 0.5 ? 1 : 0;
  const isWithChild = roll < 0.05;
  const isCouple = roll < 0.21;
  const count = isWithChild || isCouple || roll < 0.31 ? 1 : 2;
  if (isWithChild) {
    leader.isFemale = leader.isWithChild = 1;
  } else if (isCouple) {
    leader.isFemale = sex;
  } else {
    leader.pal2 = 1;
  }
  for (let i = 0; i < count; i++) {
    const side = i ? -1 : random() < 0.5 ? 1 : -1;
    const companion = ({
      r: leader.r,
      segmentIndex: leader.segmentIndex,
      segmentDistance: leader.segmentDistance,
      side: leader.side,
      lateralOffset: leader.lateralOffset,
      dir: leader.dir,
      leader,
      off: side * (isWithChild ? 0.44 : isCouple ? 0.58 : 0.74),
      backOffset: isCouple || isWithChild ? 0 : 0.12 + random() * 0.35,
      seed: random(),
      heightScale: isWithChild ? 0.6 + random() * 0.14 : leader.heightScale,
      speed: leader.speed,
      walkSpeed: leader.walkSpeed,
      handSide: (isCouple && random() < 0.75) || isWithChild ? (side > 0 ? 1 : -1) : 0,
      yaw: null,
    } as unknown) as Walker;
    if (isCouple) {
      companion.isFemale = 1 - sex;
    }
    if (isWithChild) {
      companion.kid = 1;
    }
    if (companion.handSide) {
      leader.handCompanion = companion;
    }
    if (!i) {
      leader.mate = companion;
    }
    companions.push(companion);
  }
  return companions;
}
