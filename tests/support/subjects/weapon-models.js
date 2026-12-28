import { choose, load, runLegacy } from '../load.js';

export const loadWeaponModels = (gunModels) => choose({
  legacy() {
    window.__gunModels = gunModels;
    runLegacy('weapon-models');
    return window.__weaponModels;
  },
  modules: async () => (await load('src/weapon/models.js')).createWeaponModels(gunModels),
});
