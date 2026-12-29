// @ts-nocheck
import { load } from '../load.ts';

export const loadHealth = async () => {
  const { startHealth } = await load('src/player/health.ts');
  const { holdControlsOfDead } = await load('src/player/health/controls.ts');
  return {
    start(game, listeners) {
      holdControlsOfDead();
      return startHealth(game, listeners);
    },
  };
};
