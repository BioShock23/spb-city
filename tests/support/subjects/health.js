import { load } from '../load.js';

export const loadHealth = async () => {
  const { startHealth } = await load('src/player/health.js');
  const { holdControlsOfDead } = await load('src/player/health/controls.js');
  return {
    start(game, listeners) {
      holdControlsOfDead();
      return startHealth(game, listeners);
    },
  };
};
