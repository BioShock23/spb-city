import { choose, load, runLegacy } from '../load.js';

export const loadShells = () => choose({
  legacy() {
    runLegacy('shells');
    return {
      createShells(game, options) {
        const { add, step } = window.__createShells(game, options);
        return { add, step, draw: window.__drawShells };
      },
    };
  },
  modules: () => load('src/weapon/shells.js'),
});
