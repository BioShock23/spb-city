import { everyFrame } from '../shared/frame.js';
import { startAir } from './air/index.js';
import { startBots } from './bots/index.js';
import { startGarage } from './garage/index.js';
import { startLoot } from './loot/index.js';
import { createRound } from './round.js';
import { startStory } from './story/index.js';
import { startZone } from './zone/index.js';

const LONGEST_STEP = 0.1;

/**
 * Батл-рояль: общее состояние боя и части, которые на него смотрят.
 * Части не знают друг о друге, у каждой необязательные receive(message), step(now, dt), draw(kit), drawMap(canvas, scale, edge), drawCityMap(kit).
 */
export const startBattle = (game, { net, ...rest }) => {
  const round = createRound();
  const kit = { round, net, now: net.clock.now, ...rest };
  const parts = [startAir, startZone, startGarage, startLoot, startBots, startStory].map((start) => start(game, kit) ?? {});
  const each = (name) => (...args) => {
    for (const part of parts) part[name]?.(...args);
  };

  const step = each('step');
  let previous = performance.now();
  everyFrame((now) => {
    const dt = Math.min(LONGEST_STEP, Math.max(0, now - previous) / 1000);
    previous = now;
    if (net.link?.ready) step(now, dt);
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
