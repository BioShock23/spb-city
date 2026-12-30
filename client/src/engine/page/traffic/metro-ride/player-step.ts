import { canStandInTrain, canStandOnStation, distanceToDoor, platformEdge } from './walkable.ts';
import { trainOnSide } from './trains.ts';
import type { MetroPlace } from '../metro-ride.ts';

const stepInsideTrain = (metro: MetroPlace, stepX: number, stepZ: number) => {
  const side = metro.in;
  const train = trainOnSide(metro, side);
  const carPosition = metro.carPosition;
  const nextX = carPosition[0] + side * stepX;
  const nextZ = carPosition[1] + side * stepZ;
  if (canStandInTrain(nextX, nextZ, train)) {
    carPosition[0] = nextX;
    carPosition[1] = nextZ;
  } else if (canStandInTrain(carPosition[0], nextZ, train)) {
    carPosition[1] = nextZ;
  } else if (canStandInTrain(nextX, carPosition[1], train)) {
    carPosition[0] = nextX;
  }
  if (carPosition[0] < 9.75 - (metro.trackShift ? 0.2 : 0)) {
    metro.in = 0;
    metro.x = side * (8.85 - metro.trackShift);
    metro.z = side * (carPosition[1] + train.trackOffset);
  }
};

const canBoard = (metro: MetroPlace, side: number, x: number, z: number) => {
  const train = trainOnSide(metro, side);
  return (
    Math.abs(x) > platformEdge(metro) &&
    train.phase == 'open' &&
    train.doorOpenness > 0.65 &&
    distanceToDoor(side * z) < 0.42 &&
    Math.abs(z) < 56
  );
};

/** короткий шаг игрока по станции или вагону: скользит вдоль преград, входит и выходит в открытые двери */
export const stepPlayer = (metro: MetroPlace, stepX: number, stepZ: number) => {
  if (metro.in) {
    stepInsideTrain(metro, stepX, stepZ);
    return;
  }
  const nextX = metro.x + stepX;
  const nextZ = metro.z + stepZ;
  const side = nextX > 0 ? 1 : -1;
  if (canBoard(metro, side, nextX, nextZ)) {
    metro.in = side;
    metro.carPosition = [9.8, side * nextZ];
    return;
  }
  const wasStandable = canStandOnStation(metro, metro.x, metro.z);
  if (canStandOnStation(metro, nextX, nextZ) || (!wasStandable && Math.abs(nextX) < 8.9 - metro.trackShift && Math.abs(nextZ) < 59)) {
    metro.x = nextX;
    metro.z = nextZ;
  } else if (canStandOnStation(metro, metro.x, nextZ)) {
    metro.z = nextZ;
  } else if (canStandOnStation(metro, nextX, metro.z)) {
    metro.x = nextX;
  }
};
