import { ESCALATOR_SPACING } from '../metro-station/build-metro-station.ts';
import { coatColors, pickStationRandom, trainDoorPositions } from '../metro-station/kit.ts';
import { chooseWaitingSpot, randomDoorZ, routeToExit, routeToSpot } from './passenger-routes.ts';
import { stepPassenger } from './passenger-step.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { MetroPlace } from '../metro-ride.ts';
import type { MetroTrain } from './trains.ts';

const { random } = Math;

const CROWD_SIZE = 60;

/** пассажир станции; сторону, дверь и место в вагоне получает, когда появляется */
export interface Passenger {
  coatColor: number[];
  lookSeed: number;
  hairSeed: number;
  paceFactor: number;
  stepPhase: number;
  walkAmount: number;
  /** 0: сейчас не на станции */
  on: number;
  x: number;
  z: number;
  a: number;
  /** точки пути, которые осталось пройти */
  w: number[][];
  timer: number;
  /** 'wait', 'in', 'board', 'ride', 'up' или '' */
  state: string;
  /** сторона платформы: 1 или -1 */
  g: number;
  doorZ: number;
  waitX: number;
  waitZ: number;
  carX: number;
  carZ: number;
  targetCarX: number;
  targetCarZ: number;
}

const createPassenger = () =>
  ({
  coatColor: pickStationRandom(coatColors).map((channel: number) => channel * (0.8 + random() * 0.5)),
  lookSeed: random(),
  hairSeed: random() * random(),
  paceFactor: 0.93 + random() * 0.12,
  stepPhase: random() * 6,
  walkAmount: 0,
  on: 0,
  x: 0,
  z: 0,
  a: 0,
  w: [],
  timer: 0,
}) as unknown as Passenger;

const placeWaiting = (metro: MetroPlace, person: Passenger) => {
  chooseWaitingSpot(metro, person);
  person.x = person.waitX;
  person.z = person.waitZ;
  person.state = 'wait';
  person.a = (person.g * Math.PI) / 2 + (random() - 0.5) * 0.7;
};

const placeWalkingIn = (metro: MetroPlace, person: Passenger) => {
  chooseWaitingSpot(metro, person);
  person.z = 30 + random() * 32;
  person.x = (random() - 0.5) * 3 + (metro.trackShift ? 2 : 0);
  routeToSpot(metro, person, person.z);
  person.state = 'in';
};

const enterStation = (metro: MetroPlace, person: Passenger) => {
  chooseWaitingSpot(metro, person);
  person.on = 1;
  person.x = metro.out ? [-3.9, 3.9][(random() * 2) | 0] : -ESCALATOR_SPACING;
  person.z = metro.out ? 59.7 : 62.4;
  person.a = 0;
  routeToSpot(metro, person, person.z);
  person.state = 'in';
};

/** пассажиры станции: первая расстановка, появление у входа, посадка и высадка */
export const createPassengers = (metro: MetroPlace) => {
  const crowd: Passenger[] = [];

  const createAll = () => {
    for (let crowdIndex = 0; crowdIndex < CROWD_SIZE; crowdIndex++) {
      crowd.push(createPassenger());
    }
  };

  const spawnCrowd = (shouldKeepRiders?: Flag) => {
    for (const [spawnIndex, spawned] of crowd.entries()) {
      if (shouldKeepRiders && spawned.on && spawned.state == 'ride' && spawned.g == metro.in) {
        continue;
      }
      spawned.on = 1;
      spawned.timer = 0;
      spawned.w = [];
      if (spawnIndex < 24) {
        placeWaiting(metro, spawned);
      } else if (spawnIndex < 34) {
        placeWalkingIn(metro, spawned);
      } else {
        spawned.on = 0;
        spawned.state = '';
        spawned.timer = random() * 30;
      }
    }
  };

  const letRidersOut = (train: MetroTrain, leaveCount: number) => {
    for (const rider of crowd) {
      if (rider.on && rider.state == 'ride' && rider.g == train.g && random() < 0.45) {
        leaveCount--;
        const exitDoorZ =
          trainDoorPositions.reduce((closest, candidate) =>
            Math.abs(candidate - rider.carZ) < Math.abs(closest - rider.carZ) ? candidate : closest,
          ) * rider.g;
        routeToExit(metro, rider);
        rider.w.unshift(
          [rider.g * (10.8 - metro.trackShift), exitDoorZ],
          [rider.g * (8.3 - metro.trackShift), exitDoorZ + (random() - 0.5) * 0.4],
        );
      }
    }
    return leaveCount;
  };

  const addNewcomers = (train: MetroTrain, count: number) => {
    for (const [freeIndex, newcomer] of crowd.entries()) {
      if (!newcomer.on && freeIndex > 39 && count-- > 0) {
        newcomer.g = train.g;
        const doorZ = randomDoorZ(train.g);
        newcomer.on = 1;
        newcomer.x = train.g * (10.4 - metro.trackShift);
        newcomer.z = doorZ;
        newcomer.a = (-train.g * Math.PI) / 2;
        routeToExit(metro, newcomer);
        newcomer.w.unshift([train.g * (8.3 - metro.trackShift), doorZ + (random() - 0.5) * 0.4]);
      }
    }
  };

  /** один раз за стоянку выпускает часть пассажиров; кого не хватило, создаёт в дверях */
  const swapRiders = (train: MetroTrain) => {
    if (train.phase != 'open') {
      train.hasSwappedRiders = 0;
    } else if (!train.hasSwappedRiders && train.doorOpenness > 0.8) {
      train.hasSwappedRiders = 1;
      addNewcomers(train, letRidersOut(train, (5 + random() * 6) | 0));
    }
  };

  const updateCrowd = (dt: number) => {
    for (const [personIndex, person] of crowd.entries()) {
      if (person.on) {
        stepPassenger(metro, person, dt);
      } else if (personIndex < 40 && (person.timer -= dt) < 0) {
        enterStation(metro, person);
      } else {
        person.walkAmount = 0;
      }
    }
    for (const train of metro.trains) {
      swapRiders(train);
    }
  };

  return { crowd, createAll, spawnCrowd, updateCrowd };
};
