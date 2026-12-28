import { choose, load, runLegacy } from '../load.js';

export const loadPools = () => choose({
  legacy() {
    runLegacy('pools');
    return {
      createPools(game) {
        const { add } = window.__createPools(game);
        return { add, draw: window.__drawPools };
      },
    };
  },
  modules: () => load('src/world/blood-pools.js'),
});
