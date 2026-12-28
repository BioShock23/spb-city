import { choose, load, runLegacy } from '../load.js';

export const loadDrive = () => choose({
  legacy() {
    runLegacy('drive');
    return window.__drive;
  },
  modules: () => load('src/car/drive.js'),
});
