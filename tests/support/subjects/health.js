import { choose, load, runLegacy } from '../load.js';

export const loadHealth = () => choose({
  legacy() {
    window.__spb = undefined;
    runLegacy('health');
    return {
      start(game, clock) {
        window.__spb = game;
        clock.frame(100);
        return window.__health;
      },
    };
  },
  async modules() {
    const { startHealth } = await load('src/player/health.js');
    return { start: (game) => startHealth(game) };
  },
});
