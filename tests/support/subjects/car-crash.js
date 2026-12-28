import { choose, load, runLegacy } from '../load.js';

export const startCrash = (game, { people, createCrashSound }) => choose({
  legacy() {
    Object.assign(window, { __spb: game, __weapon: { people }, __crashSound: { createCrashSound } });
    runLegacy('crash');
    return window.__crash;
  },
  modules: async () => (await load('src/car/crash.js')).startCrash({ game, people, createCrashSound }),
});
