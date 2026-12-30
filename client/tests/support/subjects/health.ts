import { load } from '../load.ts';
import type { startHealth as Start } from '../../../src/player/health.ts';

export const loadHealth = async () => {
  const { startHealth } = await load('src/player/health.ts');
  const { holdControlsOfDead } = await load('src/player/health/controls.ts');
  return {
    start(game: Parameters<typeof Start>[0], listeners?: Parameters<typeof Start>[1]): ReturnType<typeof Start> {
      holdControlsOfDead();
      return startHealth(game, listeners);
    },
  };
};
