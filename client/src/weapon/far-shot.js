import { clamp } from '../shared/math.js';

const FADES = 350;
const SILENT = 700;
const SOUND_SPEED = 340;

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

  const bang = (name, shooter, distance) => {
    const { x, y, yaw } = game.player;
    const side = clamp(Math.sin(Math.atan2(shooter.x - x, shooter.y - y) - yaw), -0.8, 0.8);
    weapon.sound.play('shot', name, loudnessAt(distance), side, toneAt(distance), distance / SOUND_SPEED);
  };

  return ({ name, shooter, distance, from, ends }) => {
    for (const to of ends) weapon.state.tracers.push({ from, to, age: 0 });
    flash(from, directionTo(from, ends[0]));
    bang(name, shooter, distance);
  };
};
