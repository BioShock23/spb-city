import { choose, load, runLegacy } from '../load.js';

export const loadPoliceDriver = () => choose({
  legacy() {
    runLegacy('police-driver');
    return window.__policeDriver;
  },
  modules: () => load('src/police/chase/driver.js'),
});
