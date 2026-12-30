import { load } from '../load.ts';
import type { Police, PoliceShot } from '../../../src/net/fight.ts';
import type { Rival } from '../../../src/net/peers.ts';
import type { GameDouble } from '../game.ts';
import type { TownDouble } from '../police-town.ts';
import type { WorldClock } from '../world.ts';
import type { createChase } from '../../../src/police/chase/index.ts';

export interface PoliceLinks {
  weapon: TownDouble['weapon'];
  health: TownDouble['health'];
  clock: WorldClock;
  crowded?: () => boolean;
  onShot?: (shot: PoliceShot) => void;
  rivals?: () => Partial<Rival>[];
  /** links: всё, что полиция дала погоне */
  createChase?: (links: Parameters<typeof createChase>[0]) => object;
}

const createQuietChase = () => ({ units: [], active: false, step() {}, hold() {}, dismiss() {}, lights() {} });

/** start(game, { weapon, health, clock, createChase }) запускает полицию и отдаёт её публичный объект: state, cops, witness, drawMap, lights. Без createChase машин нет. */
export const loadPolice = async () => {
  const { startPolice } = await load('src/police/index.ts');
  return {
    start(game: GameDouble, { weapon, health, clock, crowded, onShot, rivals, createChase = createQuietChase }: PoliceLinks): Police {
      clock.frame(200);
      return startPolice(game, { weapon, health, crowded, onShot, rivals, createChase });
    },
  };
};
