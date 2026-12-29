// @ts-nocheck
import { everyFrame } from '../shared/frame.ts';
import { createGuard } from '../shared/guard.ts';
import { startAir } from './air/index.ts';
import { startBots } from './bots/index.ts';
import { startGarage } from './garage/index.ts';
import { startLoot } from './loot/index.ts';
import { createRound } from './round.ts';
import { startStory } from './story/index.ts';
import { startZone } from './zone/index.ts';

const LONGEST_STEP = 0.1;

/**
 * Батл-рояль: общее состояние боя и части, которые на него смотрят.
 * Части не знают друг о друге, у каждой необязательные receive(message), step(now, dt), pause() при обрыве связи, draw(kit), drawMap(canvas, scale, edge), drawCityMap(kit).
 */
export const startBattle = (game, { net, ...rest }) => {
  const guard = createGuard();
  const round = createRound();
  const kit = { round, net, now: net.clock.now, ...rest };
  const parts = Object.entries({ startAir, startZone, startGarage, startLoot, startBots, startStory }).map(([title, start]) => ({ title, ...guard(title, () => start(game, kit)) }));
  const each = (name: string) => (...args) => {
    for (const part of parts) if (part[name]) guard(`${part.title}.${name}`, () => part[name](...args));
  };

  const [step, pause] = [each('step'), each('pause')];
  let online = false;
  let previous = performance.now();
  everyFrame((now: number) => {
    const dt = Math.min(LONGEST_STEP, Math.max(0, now - previous) / 1000);
    previous = now;
    if (net.link?.ready) step(now, dt);
    else if (online) pause();
    online = Boolean(net.link?.ready);
  });

  const tell = each('receive');
  return {
    round,
    receive(message) {
      round.receive(message);
      tell(message);
    },
    draw: each('draw'),
    drawMap: each('drawMap'),
    drawCityMap: each('drawCityMap'),
  };
};
