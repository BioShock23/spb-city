// @ts-nocheck
import { clamp } from '../shared/math.ts';
import { closenessOf } from './whizz.ts';

const FADES = 350;
const SILENT = 700;
const SOUND_SPEED = 340;
/** Выстрел с глушителем слышно так, будто стреляли во столько раз дальше. */
const MUFFLED = 5;
const INAUDIBLE = 0.001;

/** Далёкий выстрел ещё слышно, но за полкилометра он затихает. */
export const loudnessAt = (distance) => Math.max(0.08 * clamp((SILENT - distance) / (SILENT - FADES), 0, 1), 1 / (1 + (distance / 14) ** 2));

/** Верхняя частота выстрела в герцах: резкий треск гаснет в воздухе первым, издалека доходит глухой хлопок. */
export const toneAt = (distance) => 20000 / (1 + distance / 12);

export const directionTo = (from, to) => {
  const way = to.map((value, i) => value - from[i]);
  const length = Math.hypot(...way);
  return way.map((value) => value / length);
};

/** Чужой выстрел: след пули, вспышка у ствола и звук с той стороны, откуда стреляли. */
export const createFarShot = ({ game, weapon }) => {
  const flash = (from, dir) => {
    game.particles?.emit(3, ...from, 0, 0, 0, 0.3, 0.13, 0.06, 0, 6, 4, 1.8, 0.9);
    game.particles?.emit(5, ...from, ...dir.map((value) => value * 3), 1.2, 0.03, 0.12, 0, 6, 3.4, 1, 1);
  };

  const sideOf = ({ x, y }) => clamp(Math.sin(Math.atan2(x - game.player.x, y - game.player.y) - game.player.yaw), -0.8, 0.8);

  const whizz = (shooter, from, ends) => {
    const { x, y, eyeHeight } = game.player;
    const closeness = Math.max(...ends.map((to) => closenessOf(from, to, [x, eyeHeight, -y])));
    if (closeness > 0) game.citySound.whizz?.(closeness, sideOf(shooter));
  };

  const bang = (name, shooter, distance, quiet) => {
    const loudness = loudnessAt(quiet ? distance * MUFFLED : distance);
    if (loudness > INAUDIBLE) weapon.sound.play(quiet ? 'quiet' : 'shot', name, loudness, sideOf(shooter), toneAt(distance), distance / SOUND_SPEED);
  };

  return ({ name, shooter, distance, from, ends, quiet = false }) => {
    for (const to of ends) weapon.state.tracers.push({ from, to, age: 0 });
    if (!quiet) flash(from, directionTo(from, ends[0]));
    bang(name, shooter, distance, quiet);
    whizz(shooter, from, ends);
  };
};
