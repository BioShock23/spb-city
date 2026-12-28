import { choose, load, runLegacy } from '../load.js';

export const loadPoliceField = () => choose({
  legacy() {
    runLegacy('police-field');
    return { createField: window.__createPoliceField };
  },
  modules: () => load('src/police/field.js'),
});
