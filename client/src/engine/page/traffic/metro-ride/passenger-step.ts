import { vectorLength } from '../../../shared/math/vector-length.ts';
import { trainOnSide } from './trains.ts';
import { canStandOnStation, isInsidePylon } from './walkable.ts';
import type { MetroPlace } from '../metro-ride.ts';
import type { Passenger } from './passengers.ts';
import type { MetroTrain } from './trains.ts';

const { random } = Math;

const turnToward = (person: Passenger, yaw: number, share: number) => {
  person.a += Math.atan2(Math.sin(yaw - person.a), Math.cos(yaw - person.a)) * Math.min(1, share);
};

const stepRiding = (metro: MetroPlace, person: Passenger, train: MetroTrain, dt: number) => {
  if (train.phase == 'away') {
    person.on = 0;
    person.state = '';
    person.timer = 2 + random() * 20;
    return;
  }
  const toSeatX = person.targetCarX - person.carX;
  const toSeatZ = person.targetCarZ - person.carZ;
  const seatDistance = vectorLength(toSeatX, toSeatZ);
  if (seatDistance > 0.06) {
    const seatStep = Math.min(seatDistance, 1.1 * dt);
    person.carX += (toSeatX / seatDistance) * seatStep;
    person.carZ += (toSeatZ / seatDistance) * seatStep;
    person.stepPhase += seatStep * 4.1;
    person.walkAmount += (0.8 - person.walkAmount) * Math.min(1, dt * 6);
    turnToward(person, Math.atan2(person.g * toSeatX, -person.g * toSeatZ), dt * 6);
  } else {
    person.walkAmount = Math.max(0, person.walkAmount - dt * 4);
  }
  person.x = person.g * (person.carX - metro.trackShift);
  person.z = person.g * (person.carZ + train.trackOffset);
};

const stepWaiting = (metro: MetroPlace, person: Passenger, train: MetroTrain, dt: number) => {
  person.walkAmount = Math.max(0, person.walkAmount - dt * 4);
  turnToward(person, (person.g * Math.PI) / 2, dt * 3);
  if (
    train.phase == 'open' &&
    train.doorOpenness > 0.9 &&
    train.phaseTimer > 3.5 &&
    train.phaseTimer < 15.4 - person.paceFactor * 3 + random()
  ) {
    person.state = 'board';
    person.w = [
      [person.g * (8.7 - metro.trackShift), person.doorZ + (random() - 0.5) * 0.5],
      [person.g * (10.6 - metro.trackShift), person.doorZ + (random() - 0.5) * 0.3],
    ];
  }
};

/** возвращает true, если посадка закончилась: вошёл в вагон или не успел */
const finishBoarding = (metro: MetroPlace, person: Passenger, train: MetroTrain) => {
  if (Math.abs(person.x) > 9.9 - metro.trackShift || (train.phase != 'open' && Math.abs(person.x) > 9.3 - metro.trackShift)) {
    person.state = 'ride';
    person.w = [];
    person.carX = Math.abs(person.x) + metro.trackShift;
    person.carZ = person.g * person.z - train.trackOffset;
    person.targetCarX = 11 + random() * 0.7;
    person.targetCarZ = person.carZ + (random() < 0.5 ? -1 : 1) * (0.3 + random() * 1.9);
    return true;
  }
  if (train.phase != 'open') {
    person.state = 'wait';
    person.w = [];
    return true;
  }
  return false;
};

const finishRoute = (person: Passenger) => {
  if (person.state == 'in') {
    person.state = 'wait';
  } else {
    person.on = 0;
    person.timer = 4 + random() * 30;
    person.state = '';
  }
};

/** сдвигает вперёд, а перед пилоном уводит к проходу */
const advance = (metro: MetroPlace, person: Passenger, dirX: number, dirZ: number, speed: number, dt: number) => {
  let newX = person.x + dirX * speed * dt;
  let newZ = person.z + dirZ * speed * dt;
  if (metro.layout == 'pyl' && isInsidePylon(newX, newZ) && !isInsidePylon(person.x, person.z)) {
    const passageZ = Math.floor((person.z + 57) / 6) * 6 - 54;
    newX = person.x;
    newZ = person.z + Math.sign(passageZ - person.z) * Math.max(speed, 0.5) * dt;
  }
  person.x = newX;
  person.z = newZ;
};

const walkRoute = (metro: MetroPlace, person: Passenger, dt: number) => {
  const waypoint = person.w[0];
  if (!waypoint) {
    finishRoute(person);
    return;
  }
  const toX = waypoint[0] - person.x;
  const toZ = waypoint[1] - person.z;
  const remaining = vectorLength(toX, toZ);
  if (remaining < 0.25) {
    person.w.shift();
    return;
  }
  const dirX = toX / remaining;
  const dirZ = toZ / remaining;
  const toPlayerX = metro.x - person.x;
  const toPlayerZ = metro.z - person.z;
  const playerDistance = vectorLength(toPlayerX, toPlayerZ);
  const isBlocked = !metro.in && playerDistance < 1.3 && toPlayerX * dirX + toPlayerZ * dirZ > 0;
  const speed = isBlocked ? 0 : 1.35 * person.paceFactor;
  advance(metro, person, dirX, dirZ, speed, dt);
  if (isBlocked && (Math.abs(person.x) > 9 - metro.trackShift || canStandOnStation(metro, person.x + dirZ * 0.3, person.z - dirX * 0.3))) {
    person.x += dirZ * dt * 0.7;
    person.z -= dirX * dt * 0.7;
  }
  if (!metro.in && playerDistance < 0.8 && canStandOnStation(metro, person.x - toPlayerX * 0.2, person.z - toPlayerZ * 0.2)) {
    person.x -= toPlayerX * dt * 2.5;
    person.z -= toPlayerZ * dt * 2.5;
  }
  person.walkAmount += ((isBlocked ? 0.3 : 1) - person.walkAmount) * Math.min(1, dt * 6);
  person.stepPhase += speed * dt * 4.1;
  turnToward(person, Math.atan2(dirX, -dirZ), dt * 7);
};

/** шаг пассажира: едет, ждёт поезд, садится или идёт по своему пути */
export const stepPassenger = (metro: MetroPlace, person: Passenger, dt: number) => {
  const train = trainOnSide(metro, person.g);
  if (person.state == 'ride') {
    stepRiding(metro, person, train, dt);
  } else if (person.state == 'wait') {
    stepWaiting(metro, person, train, dt);
  } else if (person.state != 'board' || !finishBoarding(metro, person, train)) {
    walkRoute(metro, person, dt);
  }
};
