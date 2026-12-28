import { choose, load, runLegacy } from '../load.js';

export const loadPoliceChase = () => choose({
  legacy() {
    runLegacy('police-roads', 'police-driver', 'police-chase');
    return { createChase: window.__createChase };
  },
  modules: () => load('src/police/chase/index.js'),
});
