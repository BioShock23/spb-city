// @ts-nocheck
import { load } from '../load.ts';
import type { Car } from '../../../src/car/index.ts';

/** Машина с настоящей физикой. Люди, столкновения и звук приходят снаружи, чтобы тест видел обращения к ним. */
export const startCar = async (game: object, { people, crash, createCarSound }: Record<string, unknown>): Promise<Car> => (await load('src/car/index.ts')).startCar({ game, people, crash, createCarSound });
