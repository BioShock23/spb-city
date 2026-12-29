// @ts-nocheck
import { load } from '../load.ts';

const createQuietChase = () => ({ units: [], active: false, step() {}, hold() {}, dismiss() {}, lights() {} });

/** start(game, { weapon, health, clock, createChase }) запускает полицию и отдаёт её публичный объект: state, cops, witness, drawMap, lights. Без createChase машин нет. */
export const loadPolice = async () => {
  const { startPolice } = await load('src/police/index.ts');
  return {
    start(game, { weapon, health, clock, crowded, onShot, rivals, createChase = createQuietChase }) {
      clock.frame(200);
      return startPolice(game, { weapon, health, crowded, onShot, rivals, createChase });
    },
  };
};
