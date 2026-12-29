// @ts-nocheck
import { stepScenes } from './police-scenes.ts';
import { createTown } from './police-town.ts';
import { loadPolice } from './subjects/police.ts';
import { createWorld } from './world.ts';

const FPS = 60;
const STRANGERS = [0, 1, 3, 6, 10, 15];

/** Город, игрок и запущенная полиция. Время идёт только через run. */
export const createPoliceStand = async ({ seed = 1, touch = false, html = '', createChase, crowded, onShot, rivals, ...options } = {}) => {
  const { clock, document } = createWorld({ seed, touch, html });
  const town = createTown(options);
  const { game } = town;
  const { start } = await loadPolice();
  const police = start(game, { weapon: town.weapon, health: town.health, clock, createChase, crowded, onShot, rivals });

  const stand = {
    town, game, police, document,
    player: game.player,
    figure: (cop) => game.sceneManager.entries[0].stage.people[cop.slot],
    cops: () => police.cops.filter(Boolean),
    alive: () => police.cops.filter((cop) => cop && !cop.down),
    distance: (cop) => Math.hypot(cop.x - game.player.x, cop.y - game.player.y),
    /** Игрок попал по людям: kind = 'person' ранил, 'scared' только напугал. */
    attack(kind: string, count = 1) {
      const men = new Set(Array.from({ length: count }, () => ({})));
      police.witness(men, kind === 'scared' ? men : new Set());
    },
    wantedLevel: (level: number) => stand.attack('person', STRANGERS[level]),
    run(seconds: number, each = () => {}) {
      for (let i = 0; i < Math.round(seconds * FPS); i++) {
        stepScenes(game);
        clock.frame();
        each(i / FPS);
      }
    },
    /** Один долгий кадр. */
    skip: (ms) => clock.frame(ms),
    runUntil(ready, limit = 60) {
      for (let i = 0; i < limit * FPS; i++) {
        if (ready()) return i / FPS;
        stand.run(1 / FPS);
      }
      throw new Error('Не дождались нужного состояния');
    },
    kill(cop) {
      const body = { buried: false };
      town.people.fallen.set(stand.figure(cop), body);
      return body;
    },
    /** Ставит игрока на заданном расстоянии к северу от полицейского, лицом к нему. */
    standOff(cop, distance: number) {
      Object.assign(game.player, { x: cop.x, y: cop.y + distance, yaw: Math.PI });
    },
  };
  return stand;
};
