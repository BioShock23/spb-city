// @ts-nocheck
import { createGame } from './game.ts';
import { loadHealth } from './subjects/health.ts';
import { createWorld } from './world.ts';

const PAGE = '<canvas id="snap"></canvas><div id="pl"></div>';

export const createPlayer = async (overrides = {}, listeners?) => {
  const { clock, document } = createWorld({ html: PAGE });
  const { start } = await loadHealth();
  const game = createGame(overrides);
  const health = start(game, listeners);
  const bar = document.querySelector('[role=meter]');
  const calls = (name) => game.log.filter(([called]) => called === name);
  return {
    game,
    health,
    bar,
    body: document.body,
    advance: (seconds: number) => clock.frames(Math.round(seconds * 60)),
    clock,
    left: () => health.state.value,
    calls,
    die: () => health.hurt(100, 'Тест'),
  };
};
