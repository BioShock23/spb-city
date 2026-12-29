import { clamp, mix } from '../shared/math.js';
import { approach } from '../shared/smoothing.js';
import { nearestTile } from './bench/layout.js';
import { createBenchScreen } from './bench/screen.js';
import { lensFor, pointOn } from './projection.js';

/** Оружие боком перед глазами: ствол влево, магазин ближе к правой руке. */
const LOOK = { at: [0.06, 0, -0.63], turn: [0.05, 1.2, 0.04] };
const HOLD = 260;
const GONE = 0.002;

/**
 * Осмотр оружия: игрок держит клавишу, оружие поворачивается боком, вокруг крестовина с модулями.
 * Мышь водит курсор, нажатие ставит модуль. Короткое нажатие клавиши оставляет крестовину открытой.
 * onFit(name, slot, option) ставит модуль и отвечает, поставлен ли он.
 */
export const createBench = ({ modules, meshes, onFit }) => {
  const screen = createBenchScreen(meshes);
  let [name, pointer, share, pressedAt] = [null, [0, 0], 0, 0];

  const near = () => nearestTile(screen.tiles, pointer);

  const close = () => {
    if (!name) return;
    name = null;
    screen.close();
  };

  const open = (weapon) => {
    [name, pointer] = [weapon, [0, 0]];
    screen.open(weapon, modules.rack(weapon));
  };

  addEventListener('pointermove', ({ movementX, movementY }) => {
    if (!name) return;
    const [across, up] = [innerWidth / 2, innerHeight / 2];
    pointer = [clamp(pointer[0] + movementX, -across, across), clamp(pointer[1] + movementY, -up, up)];
  });

  /** Точка оружия на экране, от его середины. */
  const seen = (held, point) => {
    const lens = lensFor({ width: innerWidth, height: innerHeight });
    const [x, y, z] = pointOn(held, point);
    return [((x * lens[0]) / -z) * (innerWidth / 2), ((-y * lens[1]) / -z) * (innerHeight / 2)];
  };

  return {
    get open() {
      return Boolean(name);
    },
    close,
    press(weapon, now) {
      pressedAt = now;
      if (name) close();
      else if (modules.has(weapon)) open(weapon);
    },
    /** Клавишу держали: отпустили и осмотр закончен. */
    lift: (now) => now - pressedAt > HOLD && close(),
    /** Ставит модуль под курсором. */
    choose() {
      const tile = near();
      if (tile) onFit(name, tile.slot, tile.option);
    },
    step(dt) {
      share += (Number(Boolean(name)) - share) * approach(dt, name ? 13 : 16);
      if (!name && share < GONE) share = 0;
    },
    /** Место оружия: carried, пока его не осматривают. */
    place: (carried) => (share ? { at: mix(carried.at, LOOK.at, share), turn: mix(carried.turn, LOOK.turn, share) } : carried),
    /** Куда сдвинута левая рука: на рукояти или на модуле, который меняет. */
    hand({ grip, hand }) {
      const { swap } = modules;
      if (!name || !swap) return hand;
      const { at, from } = modules.rack(name)[swap.slot];
      return at.map((value, i) => value + from[i] * swap.away * 0.8 - grip[i]);
    },
    show(held) {
      if (!name) return;
      const points = Object.fromEntries(Object.entries(modules.rack(name)).map(([slot, { at }]) => [slot, seen(held, at)]));
      screen.show({ pointer, near: near(), fitted: modules.fitted(name), points });
    },
  };
};
