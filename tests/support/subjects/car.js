import { choose, load, runLegacy } from '../load.js';

/** Машина с настоящей физикой. Люди, столкновения и звук приходят снаружи, чтобы тест видел обращения к ним. */
export const startCar = (game, { people, crash, createCarSound }) => choose({
  legacy() {
    Object.assign(window, { __spb: game, __weapon: { people }, __crash: crash, __carSound: { createCarSound } });
    runLegacy('drive', 'car');
    return window.__car;
  },
  modules: async () => (await load('src/car/index.js')).startCar({ game, people, crash, createCarSound }),
});
