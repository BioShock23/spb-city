import { stepScenes } from './police-scenes.ts';
import type { FigureDouble } from './police-scenes.ts';
import { createTown } from './police-town.ts';
import { loadPolice } from './subjects/police.ts';
import { createWorld } from './world.ts';
import type { Cop } from '../../src/police/patrol/cop.ts';
import type { Police } from '../../src/net/fight.ts';
import type { TownDouble, TownOptions } from './police-town.ts';
import type { PoliceLinks } from './subjects/police.ts';
import type { Man } from '../../src/people/targets.ts';

export type { Cop };

type StandOptions = { seed?: number; touch?: boolean; html?: string } & Pick<PoliceLinks, 'createChase' | 'crowded' | 'onShot' | 'rivals'> & TownOptions;

interface PoliceStand {
  town: TownDouble;
  game: TownDouble['game'];
  police: Police;
  document: Document;
  player: TownDouble['game']['player'];
  figure: (cop: Cop) => FigureDouble;
  cops: () => Cop[];
  /** живые */
  alive: () => Cop[];
  distance: (cop: Cop) => number;
  attack: (kind: string, count?: number) => void;
  wantedLevel: (level: number) => void;
  /** each видит время каждого кадра */
  run: (seconds: number, each?: (time: number) => void) => void;
  skip: (ms: number) => void;
  /** сколько секунд ждали */
  runUntil: (ready: () => unknown, limit?: number) => number;
  kill: (cop: Cop) => { buried: boolean };
  standOff: (cop: Cop, distance: number) => void;
}

const FPS = 60;
const STRANGERS = [0, 1, 3, 6, 10, 15];

/** Город, игрок и запущенная полиция. Время идёт только через run. */
export const createPoliceStand = async ({ seed = 1, touch = false, html = '', createChase, crowded, onShot, rivals, ...options }: StandOptions = {}): Promise<PoliceStand> => {
  const { clock, document } = createWorld({ seed, touch, html });
  const town = createTown(options);
  const { game } = town;
  const { start } = await loadPolice();
  const police = start(game, { weapon: town.weapon, health: town.health, clock, createChase, crowded, onShot, rivals });

  const stand: PoliceStand = {
    town, game, police, document,
    player: game.player,
    figure: (cop: Cop) => game.sceneManager.entries[0].stage!.people[cop.slot] as unknown as FigureDouble,
    cops: () => police.cops.filter(Boolean) as unknown as Cop[],
    alive: () => (police.cops as unknown as (Cop | null)[]).filter((cop) => cop && !cop.down) as Cop[],
    distance: (cop: Cop) => Math.hypot(cop.x - game.player.x, cop.y - game.player.y),
    /** Игрок попал по людям: kind = 'person' ранил, 'scared' только напугал. */
    attack(kind: string, count = 1) {
      const men = new Set(Array.from({ length: count }, () => ({}) as Man));
      police.witness(men, kind === 'scared' ? men : new Set());
    },
    wantedLevel: (level: number) => stand.attack('person', STRANGERS[level]),
    run(seconds: number, each: (time: number) => void = () => {}) {
      for (let i = 0; i < Math.round(seconds * FPS); i++) {
        stepScenes(game);
        clock.frame();
        each(i / FPS);
      }
    },
    /** Один долгий кадр. */
    skip: (ms: number) => clock.frame(ms),
    runUntil(ready: () => unknown, limit = 60) {
      for (let i = 0; i < limit * FPS; i++) {
        if (ready()) return i / FPS;
        stand.run(1 / FPS);
      }
      throw new Error('Не дождались нужного состояния');
    },
    kill(cop: Cop) {
      const body = { buried: false };
      town.people.fallen.set(stand.figure(cop), body);
      return body;
    },
    /** Ставит игрока на заданном расстоянии к северу от полицейского, лицом к нему. */
    standOff(cop: Cop, distance: number) {
      Object.assign(game.player, { x: cop.x, y: cop.y + distance, yaw: Math.PI });
    },
  };
  return stand;
};
