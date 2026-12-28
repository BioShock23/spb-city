import { choose, load, runLegacy } from '../load.js';

/** start(game, { weapon, health, clock }) запускает полицию и отдаёт её публичный объект: state, cops, witness, drawMap. */
export const loadPolice = () => choose({
  legacy() {
    for (const name of ['__police', '__spb', '__weapon', '__health']) delete window[name];
    runLegacy('police-field', 'police-squad', 'police');
    return {
      start(game, { weapon, health, clock }) {
        Object.assign(window, { __spb: game, __weapon: weapon, __health: health });
        clock.frame(200);
        return window.__police;
      },
    };
  },
  async modules() {
    const { startPolice } = await load('src/police/index.js');
    return {
      start(game, { weapon, health, clock }) {
        clock.frame(200);
        return startPolice(game, { weapon, health });
      },
    };
  },
});
