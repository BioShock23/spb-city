import { choose, load, runLegacy } from '../load.js';

export const loadMenu = () => choose({
  legacy() {
    window.__spb = undefined;
    window.__ui = undefined;
    runLegacy('ui');
    return {
      start(game, clock) {
        window.__spb = game;
        clock.frame(100);
        return window.__ui;
      },
    };
  },
  async modules() {
    const { startMenu } = await load('src/ui/menu.js');
    return { start: (game) => startMenu(game) };
  },
});
