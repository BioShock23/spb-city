import { vectorLength } from '../../../shared/math/vector-length.ts';
import { hash01 } from '../../../shared/city/grid.ts';
import { clamp } from '../../../shared/math/scalar.ts';
import { composeCatFrame } from './cat-frame.ts';
import { catPoses, catWashPose } from './cat-poses.ts';
import { CAT_DEGREE } from './constants.ts';
import type { WorldContext } from '../../player/on-foot.ts';
import type { LiveCat } from './population.ts';
import type { CatSpot } from './spawn-spot.ts';
import type { Surroundings } from './surroundings.ts';
import type { Vec2 } from '../../../shared/math/vec3.ts';

/** к какой позе и как быстро идёт кот */
export interface CatMotion {
  targetPose: number[];
  poseRate: number;
}

/** где игрок относительно кота */
export interface CatView {
  toPlayerX: number;
  toPlayerY: number;
  distance: number;
  heightDiff: number;
  isNoticing: boolean;
}

/** воробей: место, курс, сколько летит, время и охотник */
export type Sparrow = [x: number, y: number, heading: number, flight: number, time: number, hunterSpot: CatSpot];

interface CatBehaviorOptions extends Pick<WorldContext, 'player' | 'toast'>, Pick<Surroundings, 'isPathClear'> {
  getMode: WorldContext['mode'];
  sounds: WorldContext['citySound'];
}

const turnToward = (cat: LiveCat, heading: number, rate: number) => {
  const delta = Math.atan2(Math.sin(heading - cat.yaw), Math.cos(heading - cat.yaw));
  cat.yaw += delta * Math.min(1, rate);
  return Math.abs(delta);
};

const walkTo = (cat: LiveCat, x: number, y: number, speed: number, dt: number) => {
  const dx = x - cat.x;
  const dy = y - cat.y;
  const distance = vectorLength(dx, dy);
  if (distance < 0.06) {
    cat.speed = 0;
    return true;
  }
  const misalignment = turnToward(cat, Math.atan2(dx, -dy), dt * (speed > 2 ? 9 : 4));
  const step = Math.min(distance, speed * dt * (misalignment > 1 ? 0.15 : 1));
  cat.x += (dx / distance) * step;
  cat.y += (dy / distance) * step;
  cat.speed = speed;
  return false;
};

/** крадётся рывками, замирает, прыгает и умывается */
const stalkPrey = (cat: LiveCat, spot: CatSpot, dt: number, motion: CatMotion) => {
  const huntTime = (cat.go! += dt);
  const creepToward = (t: number, rate: number) => {
    const along = Math.min(1, Math.max(0, t));
    cat.x += (spot.x + (spot.to![0] - spot.x) * along - cat.x) * Math.min(1, dt * rate);
    cat.y += (spot.y + (spot.to![1] - spot.y) * along - cat.y) * Math.min(1, dt * rate);
  };
  if (huntTime < 9) {
    const creepStep = Math.floor(huntTime / 2.2);
    const stepPhase = Math.min(1, huntTime / 2.2 - creepStep);
    creepToward((creepStep + Math.min(1, stepPhase * 1.7)) * 0.13, 8);
    cat.speed = stepPhase < 0.55 ? 0.3 : 0;
    cat.yaw = spot.yaw;
  } else if (huntTime < 10.4) {
    cat.wiggle = Math.sin(huntTime * 26) * 5;
  } else if (huntTime < 11) {
    const leap = (huntTime - 10.4) / 0.6;
    cat.z = spot.z + Math.sin(leap * 3.14) * 0.42;
    creepToward(0.55 + leap * 0.45, 30);
    motion.targetPose = catPoses.trot;
    motion.poseRate = 20;
    cat.wiggle = 0;
  } else {
    cat.z = spot.z;
    motion.targetPose = huntTime < 13 ? catPoses.stand : huntTime < 16 ? catPoses.sit : huntTime % 8 < 5 ? catWashPose : catPoses.sit;
    cat.w = Math.sin(huntTime * 7);
  }
};

const listSparrows = (cat: LiveCat, spot: CatSpot, dt: number, sparrowList: Sparrow[]) => {
  for (let i = 0; i < 3; i++) {
    const angle = hash01(spot.seed * 10000, i) * 6.28;
    const radius = 0.25 + i * 0.28;
    const x = spot.to![0] + Math.cos(angle) * radius;
    const y = spot.to![1] + Math.sin(angle) * radius;
    sparrowList.push([
      x,
      y,
      angle + cat.elapsed * 0.1 * (i - 1),
      cat.go! > 10.55 + i * 0.07 || cat.scare ? ((cat.sparrowFlight = (cat.sparrowFlight || 0) + dt / 3), cat.sparrowFlight) : 0,
      cat.elapsed + i * 1.7,
      spot,
    ]);
  }
};

/** чем занят кот: дом, прогулка, охота, встреча с игроком, бегство */
export function createCatBehavior({ player, isPathClear, getMode, toast, sounds }: CatBehaviorOptions) {
  const motion: CatMotion = {
    targetPose: null as unknown as number[],
    poseRate: 5,
  };
  const view: CatView = {
    toPlayerX: 0,
    toPlayerY: 0,
    distance: 0,
    heightDiff: 0,
    isNoticing: false,
  };
  const behavior = {
    purrCooldown: 0,
    update: updateCat,
  };
  function purr() {
    behavior.purrCooldown = 9;
    toast('Мур');
    sounds.purr();
  }
  const strollHome = (cat: LiveCat, spot: CatSpot, dt: number) => {
    const walkCycle = cat.elapsed % 26;
    const isReturning = walkCycle > 13;
    const goalX = isReturning ? spot.x : spot.to![0];
    const goalY = isReturning ? spot.y : spot.to![1];
    motion.targetPose = catPoses.trot;
    if (walkCycle % 13 < 9) {
      if (walkTo(cat, goalX, goalY, 0.75, dt)) {
        motion.targetPose = catPoses.sit;
      }
    } else {
      motion.targetPose = catPoses.sit;
    }
  };
  const washHome = (cat: LiveCat) => {
    const isWashing = cat.elapsed % 9 < 5.5;
    motion.targetPose = isWashing ? catWashPose : catPoses.sit;
    if (isWashing) {
      cat.w = Math.sin(cat.elapsed * 7);
    }
  };
  const huntHome = (cat: LiveCat, spot: CatSpot, dt: number, sparrowList: Sparrow[]) => {
    motion.targetPose = catPoses.crouch;
    if (!cat.go && view.distance < 24 && view.distance > 2.2) {
      cat.go = 0.001;
    }
    if (cat.go) {
      stalkPrey(cat, spot, dt, motion);
      if (view.distance > 60) {
        cat.go = 0;
        cat.x = spot.x;
        cat.y = spot.y;
      }
    }
    listSparrows(cat, spot, dt, sparrowList);
    if (!cat.go && view.distance < 3) {
      cat.scare = 1;
    }
  };
  /** пугливый кот убегает, если есть куда, остальные здороваются */
  const meetPlayer = (cat: LiveCat, spot: CatSpot) => {
    cat.hasMetPlayer = 1;
    if (spot.seed % 0.1 < 0.045 && spot.kind != 'curl') {
      let escape: Vec2 | 0 = 0;
      for (let attempt = 0; attempt < 9 && !escape; attempt++) {
        const angle = Math.atan2(-view.toPlayerX, -view.toPlayerY) + (attempt % 2 ? 1 : -1) * Math.ceil(attempt / 2) * 0.5;
        const x = cat.x + Math.sin(angle) * 9;
        const y = cat.y + Math.cos(angle) * 9;
        if (isPathClear(cat.x, cat.y, x, y)) {
          escape = [x, y];
        }
      }
      if (escape) {
        cat.state = 'run';
        cat.to = escape;
      } else {
        cat.state = 'hi';
      }
    } else {
      cat.state = 'hi';
    }
  };
  const stayHome = (cat: LiveCat, spot: CatSpot, dt: number, sparrowList: Sparrow[]) => {
    const { kind } = spot;
    const isPerched = spot.z > 0.5;
    if (kind == 'walk') {
      strollHome(cat, spot, dt);
    } else if (kind == 'wash') {
      washHome(cat);
    } else if (kind == 'hunt') {
      huntHome(cat, spot, dt, sparrowList);
    }
    if (!isPerched && view.distance < 2.1 && view.heightDiff < 2 && !cat.hasMetPlayer) {
      meetPlayer(cat, spot);
    }
    if (isPerched && view.distance < 2.6 && behavior.purrCooldown <= 0 && view.heightDiff < 2.5 && getMode() != 'fly') {
      purr();
    }
  };
  const runAway = (cat: LiveCat, dt: number) => {
    cat.scare = 1;
    motion.targetPose = catPoses.trot;
    cat.z = 0.15;
    if (walkTo(cat, ...(cat.to as Vec2), 5.2, dt)) {
      cat.state = 'away';
      cat.at = cat.elapsed;
    }
  };
  const waitAway = (cat: LiveCat, dt: number) => {
    motion.targetPose = catPoses.sit;
    turnToward(cat, Math.atan2(view.toPlayerX, -view.toPlayerY), dt * 2);
    if (view.distance > 26 || (view.distance < 1.8 && cat.elapsed - cat.at! > 3)) {
      cat.hasMetPlayer = 0;
      cat.state = view.distance > 26 ? 'back' : 'home';
    }
  };
  const comeBack = (cat: LiveCat, spot: CatSpot, dt: number) => {
    motion.targetPose = catPoses.trot;
    if (walkTo(cat, spot.x, spot.y, 1, dt) || view.distance > 70) {
      cat.state = 'home';
      cat.x = spot.x;
      cat.y = spot.y;
      cat.yaw = spot.yaw;
      cat.scare = cat.go = cat.sparrowFlight = 0;
    }
  };
  const greet = (cat: LiveCat, kind: string, dt: number) => {
    motion.targetPose = kind == 'curl' ? catPoses.curl : catPoses.hello;
    if (kind != 'curl') {
      turnToward(cat, Math.atan2(view.toPlayerX, -view.toPlayerY), dt * 2.2);
    }
    if (behavior.purrCooldown <= 0 && view.distance < 2.4 && getMode() != 'fly') {
      purr();
    }
    if (view.distance > 5) {
      cat.state = 'home';
      if (view.distance > 5) {
        cat.hasMetPlayer = 0;
      }
      cat.back = 1;
    }
  };
  const turnHead = (cat: LiveCat, spot: CatSpot, dt: number) => {
    const { kind } = spot;
    let headTurn = 0;
    if (view.isNoticing && cat.speed < 0.5 && cat.state != 'run') {
      headTurn = Math.atan2(view.toPlayerX, -view.toPlayerY) - cat.yaw;
      headTurn = clamp(Math.atan2(Math.sin(headTurn), Math.cos(headTurn)), -1.45, 1.45) / CAT_DEGREE;
    } else if (cat.speed < 0.1 && kind != 'curl') {
      headTurn = Math.sin(cat.elapsed * 0.37 + spot.seed * 20) * 26 * (Math.sin(cat.elapsed * 0.21) > 0 ? 1 : 0.2);
    }
    cat.headYaw += (headTurn - cat.headYaw) * Math.min(1, dt * 4);
  };
  function updateCat(cat: LiveCat, dt: number, sparrowList: Sparrow[]) {
    const { spot } = cat;
    const { kind } = spot;
    view.toPlayerX = player.x - cat.x;
    view.toPlayerY = player.y - cat.y;
    view.distance = vectorLength(view.toPlayerX, view.toPlayerY);
    view.heightDiff = player.eyeHeight - 1.7 - cat.z;
    view.isNoticing = view.distance < 9 && view.heightDiff < 4;
    cat.elapsed += dt;
    motion.targetPose = catPoses[kind as keyof typeof catPoses] || catPoses.sit;
    motion.poseRate = 5;
    cat.speed = 0;
    if (cat.state == 'home') {
      stayHome(cat, spot, dt, sparrowList);
    } else if (cat.state == 'run') {
      runAway(cat, dt);
    } else if (cat.state == 'away') {
      waitAway(cat, dt);
    } else if (cat.state == 'back') {
      comeBack(cat, spot, dt);
    } else if (cat.state == 'hi') {
      greet(cat, kind, dt);
    }
    if (cat.state == 'home' && kind != 'walk' && kind != 'hunt') {
      turnToward(cat, spot.yaw, dt * 2);
    }
    turnHead(cat, spot, dt);
    return composeCatFrame(cat, motion, view, dt);
  }
  return behavior;
}
