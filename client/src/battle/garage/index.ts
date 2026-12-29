// @ts-nocheck
import { colorOfNumber } from '../../engine/page/player/car-drive/fleet.ts';
import { createBeams, WHITE } from '../../weapon/crates/beams.ts';
import { adviseCar } from './advice.ts';
import { createGarage } from './garage.ts';

const BEAMS = 48;

/** Общие машины боя: где стоят, кто за рулём, посадка с разрешения сервера. */
export const startGarage = (game, { net, round, now, carFinder }) => {
  const showBeams = createBeams(BEAMS);
  const garage = createGarage({
    fleet: game.fleet,
    driving: () => game.mode === 'car',
    getOut: () => game.setMode('walk'),
    send: { board: (number) => net.link?.board(number), park: (place) => net.link?.park(place) },
    say: game.say,
    now: () => performance.now(),
  });

  game.fleet.onAsk((number) => {
    if (net.link?.ready) return garage.ask(number);
    game.say('Нет связи с сервером');
    return false;
  });

  /** Цвет машины остаётся тем же, кто бы её ни вёл. */
  const paintDriven = () => {
    for (const body of game.still) {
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
    draw(kit) {
      const seen = game.mode === 'car' ? [] : game.fleet.free;
      showBeams(kit, seen.map(({ x, y, z }) => ({ x, y, height: z, color: WHITE })));
    },
  };
};
