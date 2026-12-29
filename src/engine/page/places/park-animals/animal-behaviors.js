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
} from './kit.js';

const moveAnimalToward = (animal, x, y, speed, dt, turnRate = 8) => {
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
export const animalBehaviors = {
  hare(animal, world, dt) {
    const distance = parkHypot(world.x - animal.x, world.y - animal.y);
    animal.t -= dt;
    let frontLegAngle = 0.2;
    let hindLegAngle = -0.2;
    let headPitch = 0.05;
    let headYaw = 0;
    let earAngle = 0.12;
    let gaitAmount = 0;
    if (animal.st != 'run' && (distance < 4.6 || (distance < 8 && world.v > 3.4))) {
      animal.st = 'run';
      animal.n = 0;
      animal.to = null;
    }
    if (animal.st == 'run' || animal.st == 'hop') {
      const isRunning = animal.st == 'run';
      const speed = isRunning ? 6.2 : 1.5;
      const hopPeriod = isRunning ? 0.34 : 0.42;
      if (!animal.to) {
        const heading = isRunning ? parkAtan2(animal.x - world.x, animal.y - world.y) + (parkRandom() - 0.5) * 1.5 : parkRandom() * 6.28;
        const hopLength = isRunning ? 3 + parkRandom() * 2.5 : 0.8 + parkRandom() * 1.6;
        animal.to = world.spot(animal, animal.x + parkSin(heading) * hopLength, animal.y + parkCos(heading) * hopLength) ||
          world.spot(animal, animal.x + (animal.h[0] - animal.x) * 0.3, animal.y + (animal.h[1] - animal.y) * 0.3) || [animal.x, animal.y];
      }
      animal.f += (dt / hopPeriod) * 2 * PARK_PI;
      const hopWave = parkSin(animal.f);
      gaitAmount = isRunning ? 0.95 : 0.6;
      animal.up = parkMax(0, parkCos(animal.f + 0.6)) * (isRunning ? 0.16 : 0.09);
      frontLegAngle = -hopWave * (isRunning ? 0.2 : 0.14) + 0.04;
      hindLegAngle = 0;
      earAngle = isRunning ? 1.15 : 0.5;
      headPitch = -frontLegAngle * 0.6;
      if (moveAnimalToward(animal, ...animal.to, speed * (0.55 + 0.9 * parkMax(0, parkCos(animal.f + 0.6))), dt, isRunning ? 11 : 6)) {
        animal.to = null;
        if (isRunning ? ++animal.n >= 2 && distance > 9 : parkRandom() < 0.55) {
          animal.st = 'sit';
          animal.t = isRunning ? 5 + parkRandom() * 4 : 3 + parkRandom() * 7;
          animal.up = 0;
          animal.eat = !isRunning && parkRandom() < 0.6;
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
        animal.t = parkMax(animal.t, 1.2);
      } else if (animal.eat) {
        frontLegAngle = 0;
        hindLegAngle = -0.02;
        headPitch = -0.72 + 0.05 * parkSin(animal.k * 9);
        earAngle = 0.45;
      } else {
        headYaw = 0.7 * parkSin(animal.k * 0.4 + animal.s * 9) * (parkSin(animal.k * 0.23) > 0 ? 1 : 0.2);
        earAngle = 0.12 + 0.1 * parkSin(animal.k * 0.9);
      }
      if (animal.t < 0) {
        if (parkRandom() < 0.35) {
          animal.eat = !animal.eat;
          animal.t = 4 + parkRandom() * 6;
        } else {
          animal.st = 'hop';
          animal.to = null;
        }
      }
    }
    easeAnimalPose(animal, dt, isHopping(animal) ? 16 : 7, frontLegAngle, gaitAmount, hindLegAngle, headPitch, headYaw, earAngle);
  },
  squirrel(animal, world, dt) {
    const distance = parkHypot(world.x - animal.x, world.y - animal.y);
    const tree = animal.tr;
    animal.t -= dt;
    let bodyPitch = 0;
    let armAngle = 0;
    let headPitch = 0;
    let headYaw = 0;
    let tailCurl = 9;
    let gaitAmount = 0;
    const isPlayerCalm = world.v < 1.1 && world.h < 3;
    const isThreatened = (distance < 6 && world.v > 3) || distance < 0.55;
    const climbTo = (targetZ, speed) => {
      const direction = Math.sign(targetZ - animal.z);
      const step = parkMin(parkAbs(targetZ - animal.z), speed * dt);
      animal.z += direction * step;
      if (step > 0.0001) {
        animal.f += dt * 21;
        gaitAmount = 0.55;
      }
      return parkAbs(targetZ - animal.z) < 0.02;
    };
    const clingToTrunk = (isHeadUp) => {
      const trunkRadius = tree.r + 0.012;
      const rise = animal.z - tree.z;
      const trunkX = tree.x + tree.lx * rise;
      const trunkY = tree.y + tree.ly * rise;
      animal.x = trunkX + parkSin(animal.b) * trunkRadius;
      animal.y = trunkY - parkCos(animal.b) * trunkRadius;
      animal.yaw = isHeadUp ? animal.b : animal.b + PARK_PI;
      animal.q[0] = bodyPitch = isHeadUp ? -PARK_PI / 2 : PARK_PI / 2;
      tailCurl = 2;
    };
    if (animal.st == 'tree') {
      const treeDistance = parkHypot(world.x - tree.x, world.y - tree.y);
      if (treeDistance < 11 && treeDistance > 1.4 && isPlayerCalm && animal.cool <= 0) {
        animal.b += wrapAngle(parkAtan2(world.x - tree.x, -(world.y - tree.y)) - animal.b) * parkMin(1, dt * 5);
        const isAtBottom = climbTo(tree.z + 0.16, 1.25);
        clingToTrunk(1);
        headPitch = 0.7;
        if (isAtBottom) {
          animal.st = 'come';
          animal.x += parkSin(animal.b) * 0.12;
          animal.y -= parkCos(animal.b) * 0.12;
          animal.z = tree.z;
          animal.q[0] = 0;
          animal.nut = 0;
        }
      } else {
        if (treeDistance < 9) {
          animal.b +=
            wrapAngle(parkAtan2(world.x - tree.x, -(world.y - tree.y)) + 0.6 * parkSin(animal.s * 40) - animal.b) * parkMin(1, dt * 2);
        }
        const perchZ = tree.z + animal.up0;
        const isGoingUp = perchZ > animal.z;
        const isPerched = climbTo(perchZ, 0.9);
        clingToTrunk(!isGoingUp);
        if (isPerched) {
          headYaw = 0.8 * parkSin(animal.k * 0.8 + animal.s * 20);
          if (animal.t < 0) {
            animal.t = 2 + parkRandom() * 5;
            animal.up0 = animal.cool > 0 && treeDistance < 8 ? 2.6 + parkRandom() * 1.2 : 0.7 + parkRandom() * 2.6;
            if (treeDistance > 12) {
              animal.b += (parkRandom() - 0.5) * 1.6;
            }
          }
        }
      }
    } else if (animal.st == 'come' || animal.st == 'home' || animal.st == 'roam') {
      const isGoingHome = animal.st == 'home';
      const goalX = isGoingHome
        ? tree.x + parkSin(animal.b) * (tree.r + 0.15)
        : animal.st == 'roam'
          ? animal.to[0]
          : world.x + ((animal.x - world.x) / distance) * 2.4;
      const goalY = isGoingHome
        ? tree.y - parkCos(animal.b) * (tree.r + 0.15)
        : animal.st == 'roam'
          ? animal.to[1]
          : world.y + ((animal.y - world.y) / distance) * 2.4;
      if (!isGoingHome && animal.k % 2.6 > 1.9) {
        bodyPitch = 0.75;
        armAngle = 0.9;
        tailCurl = 13;
        headPitch = -0.4;
        headYaw = lookAngleTo(animal, world, 1);
      } else {
        animal.f += dt * 19;
        gaitAmount = 0.95;
        bodyPitch = -0.16 * parkSin(animal.f);
        tailCurl = 2.2 + 1.2 * parkSin(animal.f + 1);
        animal.z = tree.z + parkMax(0, parkSin(animal.f)) * 0.05;
        if (moveAnimalToward(animal, goalX, goalY, isGoingHome && isThreatened ? 5.5 : 2.6, dt, 12)) {
          animal.z = tree.z;
          if (isGoingHome) {
            animal.st = 'tree';
            animal.z = tree.z + 0.1;
            animal.t = 0;
            animal.up0 = 1.2 + parkRandom() * 2;
          } else if (animal.st == 'roam') {
            animal.st = 'sit';
            animal.t = 2 + parkRandom() * 4;
            animal.nut = parkRandom() < 0.5 ? 1 : 0;
          } else {
            animal.st = 'beg';
            animal.t = 1.1;
          }
        }
      }
      if (!isGoingHome && isThreatened) {
        animal.st = 'home';
        animal.b = parkAtan2(animal.x - tree.x, -(animal.y - tree.y));
        animal.cool = 6;
      }
      if (animal.st == 'come' && distance > 13) {
        animal.st = 'sit';
        animal.t = 1.5;
      }
    } else if (animal.st == 'beg') {
      bodyPitch = 0.95;
      armAngle = 1.15;
      tailCurl = 14;
      headPitch = -0.45;
      headYaw = lookAngleTo(animal, world, 0.9);
      animal.yaw += lookAngleTo(animal, world, 2) * parkMin(1, dt * 5);
      animal.z = tree.z;
      if (isThreatened && world.v > 3) {
        animal.st = 'home';
        animal.cool = 6;
      } else if (distance > 3.4) {
        animal.st = 'come';
      } else if (animal.t < 0) {
        animal.nut = 1;
        animal.st = 'sit';
        animal.t = 6.5;
        world.took(animal);
      }
    } else if (
      ((animal.z = tree.z),
      (bodyPitch = 0.95),
      (armAngle = animal.nut ? 1.75 + 0.12 * parkSin(animal.k * 24) : 1.1),
      (tailCurl = 14),
      (headPitch = animal.nut ? -1 + 0.07 * parkSin(animal.k * 24 + 1) : -0.6),
      (headYaw = animal.nut ? 0 : 0.8 * parkSin(animal.k * 0.9)),
      isThreatened || animal.t < 0)
    ) {
      animal.nut = 0;
      if (!isThreatened && parkRandom() < 0.35 && parkHypot(animal.x - tree.x, animal.y - tree.y) < 9) {
        const angle = parkRandom() * 6.28;
        const spot = world.spot(animal, tree.x + parkSin(angle) * 3, tree.y + parkCos(angle) * 3);
        if (spot) {
          animal.st = 'roam';
          animal.to = spot;
        } else {
          animal.st = 'home';
        }
      } else {
        animal.st = 'home';
      }
      animal.b = parkAtan2(animal.x - tree.x, -(animal.y - tree.y));
      if (animal.st == 'home') {
        animal.cool = isThreatened ? 8 : 14 + parkRandom() * 10;
      }
    }
    animal.cool -= dt;
    easeAnimalPose(animal, dt, animal.st == 'tree' ? 9 : 11, bodyPitch, gaitAmount, armAngle, headPitch, headYaw, tailCurl);
  },
  duck(animal, world, dt) {
    const distance = parkHypot(world.x - animal.x, world.y - animal.y);
    const pond = animal.h;
    animal.t -= dt;
    if (!animal.to || animal.t < 0) {
      const angle = parkRandom() * 6.28;
      const radius = pond[2] * Math.sqrt(parkRandom());
      animal.to = [pond[0] + parkSin(angle) * radius, pond[1] + parkCos(angle) * radius];
      animal.t = 6 + parkRandom() * 9;
      if (distance < 16 && distance > 3 && world.v < 1 && parkRandom() < 0.6) {
        const ratio = 2.6 / distance;
        animal.to = [world.x + (animal.x - world.x) * ratio * (1 + animal.s), world.y + (animal.y - world.y) * ratio * (1 + animal.s)];
      }
    }
    if (!world.water(animal.to[0], animal.to[1])) {
      animal.to = [pond[0], pond[1]];
      animal.t = 5;
    }
    const speed = distance < 2.2 && world.v > 2 ? 1.1 : 0.32;
    const previousX = animal.x;
    const previousY = animal.y;
    const isArrived = moveAnimalToward(animal, ...animal.to, speed, dt, 1.6);
    if (!world.water(animal.x + parkSin(animal.yaw) * 0.25, animal.y - parkCos(animal.yaw) * 0.25)) {
      animal.x = previousX;
      animal.y = previousY;
      animal.to = null;
      animal.yaw += dt * 2;
    }
    const isDabbling = animal.k % 17 > 14.6 ? 1 : 0;
    animal.z = world.wl() + 0.008 * parkSin(animal.k * 2.1 + animal.s * 30);
    easeAnimalPose(
      animal,
      dt,
      4,
      0.03 * parkSin(animal.k * 1.7),
      0,
      0,
      isArrived && isDabbling ? -1.2 : 0.06 * parkSin(animal.k * 4),
      isArrived ? 0.8 * parkSin(animal.k * 0.5 + animal.s * 7) : 0,
      0,
    );
  },
};

const isHopping = (animal) => animal.st == 'run' || animal.st == 'hop';
