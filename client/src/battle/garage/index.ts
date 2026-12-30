import { colorOfNumber } from '../../engine/page/player/car-drive/fleet.ts';
import { createBeams, WHITE } from '../../weapon/crates/beams.ts';
import { adviseCar } from './advice.ts';
import { createGarage } from './garage.ts';
import type { ForeignCar } from '../../car/crash.ts';
import type { CarFinder } from '../../car/finder.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { Link } from '../../net/link.ts';
import type { DrawKit } from '../../world/instances.ts';
import type { BattleRound } from '../round.ts';

interface GarageKit {
  net: { link?: Pick<Link, 'ready' | 'board' | 'park'> | null };
  round: BattleRound;
  now: () => number;
  carFinder?: Pick<CarFinder, 'advise'> | null;
}

const BEAMS = 48;

/** Общие машины боя: где стоят, кто за рулём, посадка с разрешения сервера. */
export const startGarage = (game: Game, { net, round, now, carFinder }: GarageKit) => {
  const showBeams = createBeams(BEAMS);
  const garage = createGarage({
    fleet: game.fleet,
    driving: () => game.mode === 'car',
    getOut: () => game.setMode('walk'),
    send: { board: (number) => net.link?.board(number), park: (place) => net.link?.park(place) },
    say: game.say,
    now: () => performance.now(),
  });

  game.fleet.onAsk((number: number) => {
    if (net.link?.ready) return garage.ask(number);
    game.say('Нет связи с сервером');
    return false;
  });

  /** Цвет машины остаётся тем же, кто бы её ни вёл. */
  const paintDriven = () => {
    for (const body of game.still as (typeof game.still[number] & Partial<Pick<ForeignCar, 'remote'>>)[]) {
      const number = body.remote && !body.remote.officer && garage.numberOf(body.remote.target);
      if (number) body.colorSeed = colorOfNumber(number);
    }
  };

  return {
    receive: garage.receive,
    step() {
      garage.step();
      paintDriven();
      carFinder?.advise(adviseCar(round, game.player, now()));
    },
    pause: () => carFinder?.advise({ reach: 0, hurry: false }),
    draw(kit: DrawKit) {
      const seen = game.mode === 'car' ? [] : game.fleet.free;
      showBeams(kit, seen.map(({ x, y, z }) => ({ x, y, height: z, color: WHITE })));
    },
  };
};
