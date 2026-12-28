import { choose, load, runLegacy } from '../load.js';

export const loadAim = () => choose({
  legacy() {
    runLegacy('aim');
    return window.__aim;
  },
  modules: () => load('src/weapon/aim.js'),
});
