import { choose, load, runLegacy } from '../load.js';

export const loadHipfire = () => choose({
  legacy() {
    runLegacy('hipfire');
    return window.__hipfire;
  },
  modules: () => load('src/weapon/hipfire.js'),
});
