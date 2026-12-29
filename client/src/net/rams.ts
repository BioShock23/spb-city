// @ts-nocheck
import { shoveCar, strengthOf } from '../car/shove.ts';

/** Столько миллисекунд один и тот же удар могут заметить обе игры. */
const SAME_BLOW = 300;
const WEAKEST = 0.5;

const add = (one, other) => ({ x: one.x + other.x, y: one.y + other.y, spin: one.spin + other.spin });

/**
 * Удары между машинами, которые ведут разные игры. Каждая игра двигает только свои машины: удар считает сразу
 * и рассказывает о нём хозяину второй машины. Если хозяин заметил этот удар сам, рассказ ему не нужен.
 * numberOf(body): номер своей полицейской машины, 0 для машины игрока, undefined для остальных.
 */
export const createRams = ({ game, crash, health, numberOf, bodyOf, nudge, send, clock = () => performance.now() }) => {
  const noticed = new Map();
  const told = new Map();
  let waiting = new Map();

  const keyOf = (car, { target, officer }) => `${car}:${target}:${officer}`;
  const isFresh = (moments, key: string) => clock() - (moments.get(key) ?? -Infinity) < SAME_BLOW;
  const carOf = (body) => (body ? numberOf(body) : 0);

  const shovePlayer = (push) => {
    if (game.mode !== 'car') return;
    const strength = strengthOf(push);
    shoveCar(game.carState, push);
    crash.crunch(game.carState.x, game.carState.y, strength);
    health.crash(strength);
  };

  return {
    /** Об этом ударе уже рассказала вторая игра, считать его ещё раз не надо. */
    settled: (body, ref) => isFresh(told, keyOf(carOf(body), ref.remote)),
    /** Своя машина (body, null для машины игрока) толкнула чужую. */
    struck(body, ref, push) {
      const car = carOf(body);
      if (car === undefined) return;
      const key = keyOf(car, ref.remote);
      noticed.set(key, clock());
      nudge(ref.remote, push);
      waiting.set(key, { car, ...ref.remote, ...add(push, waiting.get(key) ?? { x: 0, y: 0, spin: 0 }) });
    },
    /** Рассказывает об ударах, накопленных за кадр. */
    step() {
      for (const ram of waiting.values()) if (Math.hypot(ram.x, ram.y) > WEAKEST) send(ram);
      waiting = new Map();
    },
    receive({ by, car, officer, x, y, spin }) {
      const key = keyOf(officer, { target: by, officer: car });
      if (isFresh(noticed, key)) return;
      told.set(key, clock());
      const push = { x, y, spin };
      if (!officer) shovePlayer(push);
      else {
        const body = bodyOf(officer);
        if (body) crash.shove(body, push);
      }
    },
  };
};
