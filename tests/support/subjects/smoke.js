import { choose, load, runLegacy } from '../load.js';

export const loadSmoke = () => choose({
  legacy() {
    runLegacy('smoke');
    return window.__smoke;
  },
  modules: () => load('src/weapon/smoke.js'),
});
