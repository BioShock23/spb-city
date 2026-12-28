import { choose, load, runLegacy } from '../load.js';

export const loadPoliceRoads = () => choose({
  legacy() {
    runLegacy('police-roads');
    return { createRoads: window.__createPoliceRoads };
  },
  modules: () => load('src/police/chase/roads.js'),
});
