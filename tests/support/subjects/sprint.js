import { choose, load, runLegacy } from '../load.js';

export const loadSprint = () => choose({
  legacy() {
    runLegacy('sprint');
    return window.__sprint;
  },
  modules: () => load('src/weapon/sprint.js'),
});
