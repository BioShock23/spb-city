import { clamp } from '../shared/math.ts';
import { closenessOf } from './whizz.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { Vec3 } from '../engine/shared/math/vec3.ts';
import type { Gun } from './index.ts';

interface Shooter {
  x: number;
  y: number;
}

/** чужой выстрел: откуда, куда прилетели пули и сколько метров до стрелка */
export interface FarShot {
  name: string;
  shooter: Shooter;
  distance: number;
  from: number[];
  ends: number[][];
  quiet?: boolean;
}

const FADES = 350;
const SILENT = 700;
const SOUND_SPEED = 340;
/** Выстрел с глушителем слышно так, будто стреляли во столько раз дальше. */
const MUFFLED = 5;
const INAUDIBLE = 0.001;

/** Далёкий выстрел ещё слышно, но за полкилометра он затихает. */
export const loudnessAt = (distance: number) => Math.max(0.08 * clamp((SILENT - distance) / (SILENT - FADES), 0, 1), 1 / (1 + (distance / 14) ** 2));

/** Верхняя частота выстрела в герцах: резкий треск гаснет в воздухе первым, издалека доходит глухой хлопок. */
export const toneAt = (distance: number) => 20000 / (1 + distance / 12);

export const directionTo = (from: number[], to: number[]) => {
  const way = to.map((value: number, i: number) => value - from[i]);
  const length = Math.hypot(...way);
  return way.map((value: number) => value / length);
};

/** Чужой выстрел: след пули, вспышка у ствола и звук с той стороны, откуда стреляли. */
export const createFarShot = ({ game, weapon }: { game: Game; weapon: Pick<Gun, 'state' | 'sound'> }) => {
  const flash = (from: number[], dir: number[]) => {
    game.particles?.emit(3, ...(from as Vec3), 0, 0, 0, 0.3, 0.13, 0.06, 0, 6, 4, 1.8, 0.9);
    game.particles?.emit(5, ...(from as Vec3), ...(dir.map((value: number) => value * 3) as Vec3), 1.2, 0.03, 0.12, 0, 6, 3.4, 1, 1);
  };

  const sideOf = ({ x, y }: Shooter) => clamp(Math.sin(Math.atan2(x - game.player.x, y - game.player.y) - game.player.yaw), -0.8, 0.8);

  const whizz = (shooter: Shooter, from: number[], ends: number[][]) => {
    const { x, y, eyeHeight } = game.player;
    const closeness = Math.max(...ends.map((to: number[]) => closenessOf(from, to, [x, eyeHeight, -y])));
    if (closeness > 0) game.citySound.whizz?.(closeness, sideOf(shooter));
  };

  const bang = (name: string, shooter: Shooter, distance: number, quiet: boolean) => {
    const loudness = loudnessAt(quiet ? distance * MUFFLED : distance);
    if (loudness > INAUDIBLE) weapon.sound.play(quiet ? 'quiet' : 'shot', name, loudness, sideOf(shooter), toneAt(distance), distance / SOUND_SPEED);
  };

  return ({ name, shooter, distance, from, ends, quiet = false }: FarShot) => {
    for (const to of ends) weapon.state.tracers.push({ from, to, age: 0 });
    if (!quiet) flash(from, directionTo(from, ends[0]));
    bang(name, shooter, distance, quiet);
    whizz(shooter, from, ends);
  };
};
