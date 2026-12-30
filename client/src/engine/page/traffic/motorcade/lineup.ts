import type { TrafficCar } from '../cars/car-record.ts';

export const MOTORCADE_SPEED = 16.5;

export const MOTORCADE_SPACING = 14;

/** машины кортежа по порядку: вид, цвет, рост, длина и ширина */
export const motorcadeLineup = [
  [5, 0.9, 1.03, 1.03, 1],
  [0, 0.14, 1.04, 1.13, 1.05],
  [1, 0.15, 1.07, 1.08, 1.05],
  [0, 0.16, 1.05, 1.24, 1.06],
  [1, 0.17, 1.07, 1.08, 1.05],
  [4, 0.18, 0.93, 0.95, 1],
  [7, 0.8, 1.03, 1, 1],
];

export const isInMotorcade = (car: Pick<TrafficCar, 'convoyPlace'>) => car.convoyPlace !== undefined;
