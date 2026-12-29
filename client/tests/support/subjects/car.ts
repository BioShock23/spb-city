// @ts-nocheck
import { load } from '../load.ts';

/** Машина с настоящей физикой. Люди, столкновения и звук приходят снаружи, чтобы тест видел обращения к ним. */
export const startCar = async (game, { people, crash, createCarSound }) => (await load('src/car/index.ts')).startCar({ game, people, crash, createCarSound });
