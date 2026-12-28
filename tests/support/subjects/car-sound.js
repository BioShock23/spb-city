import { choose, load, runLegacy } from '../load.js';

export const loadCarSound = () => choose({
  legacy() {
    runLegacy('car-engine', 'car-sound');
    return window.__carSound;
  },
  modules: () => load('src/car/sound.js'),
});
