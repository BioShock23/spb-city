import { ESCALATOR_SPACING } from '../metro-station/build-metro-station.ts';
import { trainDoorPositions } from '../metro-station/kit.ts';
import type { MetroPlace } from '../metro-ride.ts';
import type { Passenger } from './passengers.ts';

const { random } = Math;

export const randomDoorZ = (side: number) => trainDoorPositions[(2 + random() * 20) | 0] * side;

export const chooseWaitingSpot = (metro: MetroPlace, waiter: Passenger) => {
  waiter.g = random() < 0.5 ? 1 : -1;
  waiter.doorZ = randomDoorZ(waiter.g);
  waiter.waitX = waiter.g * (metro.trackShift ? 4.3 + random() * 0.9 : 7.3 + random() * 1.2);
  waiter.waitZ = waiter.doorZ + (random() < 0.5 ? -1 : 1) * (0.95 + random() * 1.1);
};

/** ближайший проход между колоннами */
const snapToGap = (aroundZ: number) =>
  -54 + 12 * Math.max(0, Math.min(9, Math.round((aroundZ + 54) / 12 + (random() - 0.5) * 0.6))) + (random() - 0.5) * 1.1;

/** путь от входа к месту ожидания */
export const routeToSpot = (metro: MetroPlace, arriving: Passenger, startZ: number) => {
  const gapZ = snapToGap((arriving.waitZ + startZ) / 2);
  const crossX = (random() - 0.5) * 4;
  arriving.w = metro.trackShift
    ? [
        [crossX + Math.sign(crossX) * 1.2, gapZ],
        [arriving.waitX, arriving.waitZ],
      ]
    : [
        [crossX, gapZ],
        [arriving.g * 7, gapZ + (random() - 0.5) * 0.6],
        [arriving.waitX, arriving.waitZ],
      ];
};

/** путь от поезда к эскалатору или к дверям наземной станции */
export const routeToExit = (metro: MetroPlace, leaving: Passenger) => {
  const exitGapZ = snapToGap(leaving.z);
  const midX = (random() - 0.5) * 3 + (metro.trackShift ? 1.9 * Math.sign(random() - 0.5) : 0);
  const exitLane = random() < 0.5 ? 0 : ESCALATOR_SPACING;
  leaving.w = metro.out
    ? [
        [leaving.g * 7, exitGapZ],
        [leaving.g * 3, exitGapZ],
        [midX, Math.max(exitGapZ, 40)],
        [[-2.1, 0, 2.1][(random() * 3) | 0], 59.7],
      ]
    : metro.trackShift
      ? [
          [midX, leaving.z + 4 * random()],
          [midX, 54],
          [exitLane, 62.6],
        ]
      : [
          [leaving.g * 7, exitGapZ],
          [leaving.g * 3, exitGapZ],
          [midX, Math.max(exitGapZ, 40)],
          [midX * 0.4 + exitLane * 0.6, 58],
          [exitLane, 62.6],
        ];
  leaving.state = 'up';
};
