import { choose, load, runLegacy } from '../load.js';

export const loadGunSound = () => choose({
  legacy() {
    runLegacy('gun-sound');
    return window.__gunSound;
  },
  modules: () => load('src/weapon/gun-sound.js'),
});
