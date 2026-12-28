import { choose, load, runLegacy } from '../load.js';

export const loadAmmo = () => choose({
  legacy() {
    runLegacy('ammo');
    return {
      createAmmo(game, options) {
        const { step, nearest, distance } = window.__createAmmo(game, options);
        return { step, nearest, distance, draw: window.__drawAmmo };
      },
    };
  },
  modules: () => load('src/weapon/ammo.js'),
});
