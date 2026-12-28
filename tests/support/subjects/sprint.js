import { choose, load, runLegacy } from '../load.js';

export const loadSprint = () => choose({
  legacy() {
    runLegacy('sprint');
    return window.__sprint;
  },
  modules: async () => ({ ...await load('src/weapon/sprint.js'), ...await load('src/player/stride.js') }),
});
