import { choose, load, runLegacy } from '../load.js';

const createQuietChase = () => ({ units: [], active: false, step() {}, hold() {}, dismiss() {}, lights() {} });

/** start(game, { weapon, health, clock, createChase }) запускает полицию и отдаёт её публичный объект: state, cops, witness, drawMap, lights. Без createChase машин нет. */
export const loadPolice = () => choose({
  legacy() {
    for (const name of ['__police', '__spb', '__weapon', '__health', '__createChase']) delete window[name];
    runLegacy('police-field', 'police-squad', 'police');
    return {
      start(game, { weapon, health, clock, createChase = createQuietChase }) {
        Object.assign(window, { __spb: game, __weapon: weapon, __health: health, __createChase: createChase });
        clock.frame(200);
        return window.__police;
      },
    };
  },
  async modules() {
    const { startPolice } = await load('src/police/index.js');
    return {
      start(game, { weapon, health, clock, createChase = createQuietChase }) {
        clock.frame(200);
        return startPolice(game, { weapon, health, createChase });
      },
    };
  },
});
