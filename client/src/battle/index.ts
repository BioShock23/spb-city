import { everyFrame } from '../shared/frame.ts';
import { createGuard } from '../shared/guard.ts';
import { startAir } from './air/index.ts';
import { startBots } from './bots/index.ts';
import { startGarage } from './garage/index.ts';
import { startLoot } from './loot/index.ts';
import { createRound } from './round.ts';
import { startScooters } from './scooters/index.ts';
import { startStory } from './story/index.ts';
import { startZone } from './zone/index.ts';
import type { People } from '../people/index.ts';
import type { Car } from '../car/index.ts';
import type { CarFinder } from '../car/finder.ts';
import type { CityMapKit } from '../engine-hooks.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { Net } from '../net/index.ts';
import type { ServerMessage } from '../net/protocol.ts';
import type { Footwork } from '../player/footwork.ts';
import type { Health } from '../player/health.ts';
import type { Gun } from '../weapon/index.ts';
import type { DrawKit } from '../world/instances.ts';

interface BattleParts {
  net: Net;
  weapon: Gun | null;
  health: Health;
  footwork?: Footwork | null;
  car: Car;
  people: People;
  carFinder: CarFinder | null;
}

/** что части передаёт каждое событие */
interface PartEvents {
  receive: [message: ServerMessage];
  step: [now: number, dt: number];
  /** связь оборвалась */
  pause: [];
  draw: [kit: DrawKit];
  drawMap: [canvas: CanvasRenderingContext2D, scale: number, edge: number];
  drawCityMap: [kit: CityMapKit];
}

type BattlePart = { title: string } & { [Name in keyof PartEvents]?: (...args: unknown[]) => void };

const LONGEST_STEP = 0.1;

/**
 * Батл-рояль: общее состояние боя и части, которые на него смотрят.
 * Части не знают друг о друге, у каждой необязательные receive(message), step(now, dt), pause() при обрыве связи, draw(kit), drawMap(canvas, scale, edge), drawCityMap(kit).
 */
export const startBattle = (game: Game, { net, ...rest }: BattleParts) => {
  const guard = createGuard();
  const round = createRound();
  const kit = { round, net, now: net.clock.now, ...rest };
  const parts = Object.entries({ startAir, startZone, startGarage, startScooters, startLoot, startBots, startStory }).map(([title, start]) => ({ title, ...guard(title, () => start(game, kit)) })) as BattlePart[];
  const each = <Name extends keyof PartEvents>(name: Name) => (...args: PartEvents[Name]) => {
    for (const part of parts) if (part[name]) guard(`${part.title}.${name}`, () => part[name]!(...args));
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
    receive(message: ServerMessage) {
      round.receive(message);
      tell(message);
    },
    draw: each('draw'),
    drawMap: each('drawMap'),
    drawCityMap: each('drawCityMap'),
  };
};
