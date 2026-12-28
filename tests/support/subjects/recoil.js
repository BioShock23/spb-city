import { choose, load, runLegacy } from '../load.js';

export const loadRecoil = () => choose({
  legacy() {
    runLegacy('recoil');
    return { createRecoil: window.__createRecoil };
  },
  modules: () => load('src/weapon/recoil.js'),
});
