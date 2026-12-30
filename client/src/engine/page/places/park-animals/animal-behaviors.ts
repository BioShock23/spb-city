import {
  PARK_PI,
  easeAnimalPose,
  lookAngleTo,
  parkAbs,
  parkAtan2,
  parkCos,
  parkHypot,
  parkMax,
  parkMin,
  parkRandom,
  parkSin,
  wrapAngle,
} from './kit.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { Vec2 } from '../../../shared/math/vec3.ts';

/** место, где живут звери одного вида */
export interface Habitat {
  kind: string;
  x: number;
  y: number;
  r: number;
  animalCount: number;
  /** высота и курс зверя, который стоит на месте */
  z?: number;
  a?: number;
  isFixed?: Flag;
  /** живут ли здесь сейчас */
  on?: () => boolean;
  /** кто сейчас живёт; null: никого */
  animals?: ParkAnimal[] | null;
}

/** ствол, по которому лазает белка */
export interface HomeTree {
  x: number;
  y: number;
  z: number;
  r: number;
  leanX: number;
  leanY: number;
  id: number;
}

/** живой зверь в парке */
export interface ParkAnimal {
  kind: string;
  habitat: Habitat;
  /** середина и радиус места */
  homeArea: number[];
  seed: number;
  elapsed: number;
  stateTimer: number;
  state: string;
  poseAngles: number[];
  gaitPhase: number;
  up: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** сколько секунд ещё боится или не встаёт */
  cool: number;
  coat: number;
  to?: number[] | null;
  hopCount?: number;
  isEating?: boolean;
  tree?: HomeTree;
  /** с какой стороны ствола, угол */
  b?: number;
  perchHeight?: number;
  hasNut?: Flag;
}

/** что звери знают об игроке и месте */
export interface AnimalWorld {
  x: number;
  y: number;
  playerSpeed: number;
  playerHeight: number;
  water: (x: number, y: number) => unknown;
  getWaterLevel: () => number;
  /** свободное место рядом с точкой */
  spot: (animal: ParkAnimal, x: number, y: number) => number[] | null;
  /** белка взяла орех */
  took: (animal: ParkAnimal) => void;
  /** звери замирают */
  hold?: unknown;
}

type AnimalBehavior = (animal: ParkAnimal, world: AnimalWorld, dt: number) => void;

const moveAnimalToward = (animal: ParkAnimal, x: number, y: number, speed: number, dt: number, turnRate = 8) => {
  const dx = x - animal.x;
  const dy = y - animal.y;
  const distance = parkHypot(dx, dy);
  if (distance < 0.07) {
    return true;
  }
  const turn = wrapAngle(parkAtan2(dx, -dy) - animal.yaw);
  animal.yaw += turn * parkMin(1, dt * turnRate);
  const step = parkMin(distance, speed * dt * (parkAbs(turn) > 1 ? 0.25 : 1));
  animal.x += (dx / distance) * step;
  animal.y += (dy / distance) * step;
  return false;
};

/** поведение зайца, белки и утки */
export const animalBehaviors: Record<string, AnimalBehavior> = {
  hare(animal, world, dt: number) {
    const distance = parkHypot(world.x - animal.x, world.y - animal.y);
    animal.stateTimer -= dt;
    let frontLegAngle = 0.2;
    let hindLegAngle = -0.2;
    let headPitch = 0.05;
    let headYaw = 0;
    let earAngle = 0.12;
    let gaitAmount = 0;
    if (animal.state != 'run' && (distance < 4.6 || (distance < 8 && world.playerSpeed > 3.4))) {
      animal.state = 'run';
      animal.hopCount = 0;
      animal.to = null;
    }
    if (animal.state == 'run' || animal.state == 'hop') {
      const isRunning = animal.state == 'run';
      const speed = isRunning ? 6.2 : 1.5;
      const hopPeriod = isRunning ? 0.34 : 0.42;
      if (!animal.to) {
        const heading = isRunning ? parkAtan2(animal.x - world.x, animal.y - world.y) + (parkRandom() - 0.5) * 1.5 : parkRandom() * 6.28;
        const hopLength = isRunning ? 3 + parkRandom() * 2.5 : 0.8 + parkRandom() * 1.6;
        animal.to = world.spot(animal, animal.x + parkSin(heading) * hopLength, animal.y + parkCos(heading) * hopLength) ||
          world.spot(animal, animal.x + (animal.homeArea[0] - animal.x) * 0.3, animal.y + (animal.homeArea[1] - animal.y) * 0.3) || [
            animal.x,
            animal.y,
          ];
      }
      animal.gaitPhase += (dt / hopPeriod) * 2 * PARK_PI;
      const hopWave = parkSin(animal.gaitPhase);
      gaitAmount = isRunning ? 0.95 : 0.6;
      animal.up = parkMax(0, parkCos(animal.gaitPhase + 0.6)) * (isRunning ? 0.16 : 0.09);
      frontLegAngle = -hopWave * (isRunning ? 0.2 : 0.14) + 0.04;
      hindLegAngle = 0;
      earAngle = isRunning ? 1.15 : 0.5;
      headPitch = -frontLegAngle * 0.6;
      if (
        moveAnimalToward(animal, ...(animal.to as Vec2), speed * (0.55 + 0.9 * parkMax(0, parkCos(animal.gaitPhase + 0.6))), dt, isRunning ? 11 : 6)
      ) {
        animal.to = null;
        if (isRunning ? ++animal.hopCount! >= 2 && distance > 9 : parkRandom() < 0.55) {
          animal.state = 'sit';
          animal.stateTimer = isRunning ? 5 + parkRandom() * 4 : 3 + parkRandom() * 7;
          animal.up = 0;
          animal.isEating = !isRunning && parkRandom() < 0.6;
        }
      }
    } else {
      animal.up = 0;
      if (distance < 9) {
        frontLegAngle = 0.42;
        hindLegAngle = -0.42;
        headPitch = -0.1;
        headYaw = lookAngleTo(animal, world, 1.2);
        earAngle = -0.05;
        animal.stateTimer = parkMax(animal.stateTimer, 1.2);
      } else if (animal.isEating) {
        frontLegAngle = 0;
        hindLegAngle = -0.02;
        headPitch = -0.72 + 0.05 * parkSin(animal.elapsed * 9);
        earAngle = 0.45;
      } else {
        headYaw = 0.7 * parkSin(animal.elapsed * 0.4 + animal.seed * 9) * (parkSin(animal.elapsed * 0.23) > 0 ? 1 : 0.2);
        earAngle = 0.12 + 0.1 * parkSin(animal.elapsed * 0.9);
      }
      if (animal.stateTimer < 0) {
        if (parkRandom() < 0.35) {
          animal.isEating = !animal.isEating;
          animal.stateTimer = 4 + parkRandom() * 6;
        } else {
          animal.state = 'hop';
          animal.to = null;
        }
      }
    }
    easeAnimalPose(animal, dt, isHopping(animal) ? 16 : 7, frontLegAngle, gaitAmount, hindLegAngle, headPitch, headYaw, earAngle);
  },
  squirrel(animal, world, dt: number) {
    const distance = parkHypot(world.x - animal.x, world.y - animal.y);
    const tree = animal.tree!;
    animal.stateTimer -= dt;
    let bodyPitch = 0;
    let armAngle = 0;
    let headPitch = 0;
    let headYaw = 0;
    let tailCurl = 9;
    let gaitAmount = 0;
    const isPlayerCalm = world.playerSpeed < 1.1 && world.playerHeight < 3;
    const isThreatened = (distance < 6 && world.playerSpeed > 3) || distance < 0.55;
    const climbTo = (targetZ: number, speed: number) => {
      const direction = Math.sign(targetZ - animal.z);
      const step = parkMin(parkAbs(targetZ - animal.z), speed * dt);
      animal.z += direction * step;
      if (step > 0.0001) {
        animal.gaitPhase += dt * 21;
        gaitAmount = 0.55;
      }
      return parkAbs(targetZ - animal.z) < 0.02;
    };
    const clingToTrunk = (isHeadUp: Flag) => {
      const trunkRadius = tree.r + 0.012;
      const rise = animal.z - tree.z;
      const trunkX = tree.x + tree.leanX * rise;
      const trunkY = tree.y + tree.leanY * rise;
      animal.x = trunkX + parkSin(animal.b!) * trunkRadius;
      animal.y = trunkY - parkCos(animal.b!) * trunkRadius;
      animal.yaw = isHeadUp ? animal.b! : animal.b! + PARK_PI;
      animal.poseAngles[0] = bodyPitch = isHeadUp ? -PARK_PI / 2 : PARK_PI / 2;
      tailCurl = 2;
    };
    if (animal.state == 'tree') {
      const treeDistance = parkHypot(world.x - tree.x, world.y - tree.y);
      if (treeDistance < 11 && treeDistance > 1.4 && isPlayerCalm && animal.cool <= 0) {
        animal.b! += wrapAngle(parkAtan2(world.x - tree.x, -(world.y - tree.y)) - animal.b!) * parkMin(1, dt * 5);
        const isAtBottom = climbTo(tree.z + 0.16, 1.25);
        clingToTrunk(1);
        headPitch = 0.7;
        if (isAtBottom) {
          animal.state = 'come';
          animal.x += parkSin(animal.b!) * 0.12;
          animal.y -= parkCos(animal.b!) * 0.12;
          animal.z = tree.z;
          animal.poseAngles[0] = 0;
          animal.hasNut = 0;
        }
      } else {
        if (treeDistance < 9) {
          animal.b! +=
            wrapAngle(parkAtan2(world.x - tree.x, -(world.y - tree.y)) + 0.6 * parkSin(animal.seed * 40) - animal.b!) * parkMin(1, dt * 2);
        }
        const perchZ = tree.z + animal.perchHeight!;
        const isGoingUp = perchZ > animal.z;
        const isPerched = climbTo(perchZ, 0.9);
        clingToTrunk(!isGoingUp);
        if (isPerched) {
          headYaw = 0.8 * parkSin(animal.elapsed * 0.8 + animal.seed * 20);
          if (animal.stateTimer < 0) {
            animal.stateTimer = 2 + parkRandom() * 5;
            animal.perchHeight = animal.cool > 0 && treeDistance < 8 ? 2.6 + parkRandom() * 1.2 : 0.7 + parkRandom() * 2.6;
            if (treeDistance > 12) {
              animal.b! += (parkRandom() - 0.5) * 1.6;
            }
          }
        }
      }
    } else if (animal.state == 'come' || animal.state == 'home' || animal.state == 'roam') {
      const isGoingHome = animal.state == 'home';
      const goalX = isGoingHome
        ? tree.x + parkSin(animal.b!) * (tree.r + 0.15)
        : animal.state == 'roam'
          ? animal.to![0]
          : world.x + ((animal.x - world.x) / distance) * 2.4;
      const goalY = isGoingHome
        ? tree.y - parkCos(animal.b!) * (tree.r + 0.15)
        : animal.state == 'roam'
          ? animal.to![1]
          : world.y + ((animal.y - world.y) / distance) * 2.4;
      if (!isGoingHome && animal.elapsed % 2.6 > 1.9) {
        bodyPitch = 0.75;
        armAngle = 0.9;
        tailCurl = 13;
        headPitch = -0.4;
        headYaw = lookAngleTo(animal, world, 1);
      } else {
        animal.gaitPhase += dt * 19;
        gaitAmount = 0.95;
        bodyPitch = -0.16 * parkSin(animal.gaitPhase);
        tailCurl = 2.2 + 1.2 * parkSin(animal.gaitPhase + 1);
        animal.z = tree.z + parkMax(0, parkSin(animal.gaitPhase)) * 0.05;
        if (moveAnimalToward(animal, goalX, goalY, isGoingHome && isThreatened ? 5.5 : 2.6, dt, 12)) {
          animal.z = tree.z;
          if (isGoingHome) {
            animal.state = 'tree';
            animal.z = tree.z + 0.1;
            animal.stateTimer = 0;
            animal.perchHeight = 1.2 + parkRandom() * 2;
          } else if (animal.state == 'roam') {
            animal.state = 'sit';
            animal.stateTimer = 2 + parkRandom() * 4;
            animal.hasNut = parkRandom() < 0.5 ? 1 : 0;
          } else {
            animal.state = 'beg';
            animal.stateTimer = 1.1;
          }
        }
      }
      if (!isGoingHome && isThreatened) {
        animal.state = 'home';
        animal.b = parkAtan2(animal.x - tree.x, -(animal.y - tree.y));
        animal.cool = 6;
      }
      if (animal.state == 'come' && distance > 13) {
        animal.state = 'sit';
        animal.stateTimer = 1.5;
      }
    } else if (animal.state == 'beg') {
      bodyPitch = 0.95;
      armAngle = 1.15;
      tailCurl = 14;
      headPitch = -0.45;
      headYaw = lookAngleTo(animal, world, 0.9);
      animal.yaw += lookAngleTo(animal, world, 2) * parkMin(1, dt * 5);
      animal.z = tree.z;
      if (isThreatened && world.playerSpeed > 3) {
        animal.state = 'home';
        animal.cool = 6;
      } else if (distance > 3.4) {
        animal.state = 'come';
      } else if (animal.stateTimer < 0) {
        animal.hasNut = 1;
        animal.state = 'sit';
        animal.stateTimer = 6.5;
        world.took(animal);
      }
    } else if (
      ((animal.z = tree.z),
      (bodyPitch = 0.95),
      (armAngle = animal.hasNut ? 1.75 + 0.12 * parkSin(animal.elapsed * 24) : 1.1),
      (tailCurl = 14),
      (headPitch = animal.hasNut ? -1 + 0.07 * parkSin(animal.elapsed * 24 + 1) : -0.6),
      (headYaw = animal.hasNut ? 0 : 0.8 * parkSin(animal.elapsed * 0.9)),
      isThreatened || animal.stateTimer < 0)
    ) {
      animal.hasNut = 0;
      if (!isThreatened && parkRandom() < 0.35 && parkHypot(animal.x - tree.x, animal.y - tree.y) < 9) {
        const angle = parkRandom() * 6.28;
        const spot = world.spot(animal, tree.x + parkSin(angle) * 3, tree.y + parkCos(angle) * 3);
        if (spot) {
          animal.state = 'roam';
          animal.to = spot;
        } else {
          animal.state = 'home';
        }
      } else {
        animal.state = 'home';
      }
      animal.b = parkAtan2(animal.x - tree.x, -(animal.y - tree.y));
      if (animal.state == 'home') {
        animal.cool = isThreatened ? 8 : 14 + parkRandom() * 10;
      }
    }
    animal.cool -= dt;
    easeAnimalPose(animal, dt, animal.state == 'tree' ? 9 : 11, bodyPitch, gaitAmount, armAngle, headPitch, headYaw, tailCurl);
  },
  duck(animal, world, dt: number) {
    const distance = parkHypot(world.x - animal.x, world.y - animal.y);
    const pond = animal.homeArea;
    animal.stateTimer -= dt;
    if (!animal.to || animal.stateTimer < 0) {
      const angle = parkRandom() * 6.28;
      const radius = pond[2] * Math.sqrt(parkRandom());
      animal.to = [pond[0] + parkSin(angle) * radius, pond[1] + parkCos(angle) * radius];
      animal.stateTimer = 6 + parkRandom() * 9;
      if (distance < 16 && distance > 3 && world.playerSpeed < 1 && parkRandom() < 0.6) {
        const ratio = 2.6 / distance;
        animal.to = [
          world.x + (animal.x - world.x) * ratio * (1 + animal.seed),
          world.y + (animal.y - world.y) * ratio * (1 + animal.seed),
        ];
      }
    }
    if (!world.water(animal.to![0], animal.to![1])) {
      animal.to = [pond[0], pond[1]];
      animal.stateTimer = 5;
    }
    const speed = distance < 2.2 && world.playerSpeed > 2 ? 1.1 : 0.32;
    const previousX = animal.x;
    const previousY = animal.y;
    const isArrived = moveAnimalToward(animal, ...(animal.to as Vec2), speed, dt, 1.6);
    if (!world.water(animal.x + parkSin(animal.yaw) * 0.25, animal.y - parkCos(animal.yaw) * 0.25)) {
      animal.x = previousX;
      animal.y = previousY;
      animal.to = null;
      animal.yaw += dt * 2;
    }
    const isDabbling = animal.elapsed % 17 > 14.6 ? 1 : 0;
    animal.z = world.getWaterLevel() + 0.008 * parkSin(animal.elapsed * 2.1 + animal.seed * 30);
    easeAnimalPose(
      animal,
      dt,
      4,
      0.03 * parkSin(animal.elapsed * 1.7),
      0,
      0,
      isArrived && isDabbling ? -1.2 : 0.06 * parkSin(animal.elapsed * 4),
      isArrived ? 0.8 * parkSin(animal.elapsed * 0.5 + animal.seed * 7) : 0,
      0,
    );
  },
};

const isHopping = (animal: ParkAnimal) => animal.state == 'run' || animal.state == 'hop';
