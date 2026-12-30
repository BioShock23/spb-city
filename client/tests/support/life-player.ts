// @ts-nocheck
import { createGame } from './game.ts';
import { loadHealth } from './subjects/health.ts';
import { createWorld } from './world.ts';
import type { Health, startHealth } from '../../src/player/health.ts';

export type PlayerDouble = Awaited<ReturnType<typeof createPlayer>>;

const PAGE = '<canvas id="snap"></canvas><div id="pl"></div>';

export const createPlayer = async (overrides: object = {}, listeners?: Parameters<typeof startHealth>[1]) => {
  const { clock, document } = createWorld({ html: PAGE });
  const { start } = await loadHealth();
  const game = createGame(overrides);
  const health: Health = start(game, listeners);
  const bar = document.querySelector('[role=meter]') as HTMLElement;
  const calls = (name: string) => game.log.filter(([called]) => called === name);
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
