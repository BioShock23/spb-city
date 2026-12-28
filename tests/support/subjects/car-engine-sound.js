import { choose, load, runLegacy } from '../load.js';

export const loadEngineSound = () => choose({
  legacy() {
    runLegacy('car-engine');
    return window.__carEngine;
  },
  modules: () => load('src/car/engine-sound.js'),
});
