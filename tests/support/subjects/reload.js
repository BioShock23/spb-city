import { choose, load, runLegacy } from '../load.js';

export const loadReload = () => choose({
  legacy() {
    runLegacy('reload');
    return window.__reloads;
  },
  modules: () => load('src/weapon/reload.js'),
});
