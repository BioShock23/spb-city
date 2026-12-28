import { choose, load, runLegacy } from '../load.js';

export const loadCrashSound = () => choose({
  legacy() {
    runLegacy('crash-sound');
    return window.__crashSound;
  },
  modules: () => load('src/car/crash-sound.js'),
});
