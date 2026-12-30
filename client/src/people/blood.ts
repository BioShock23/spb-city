import { FALL_TIME, pointAlong } from './body.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { Pools } from '../world/blood-pools.ts';
import type { Fallen } from './bodies.ts';
import type { Cylinder } from './hits.ts';

export type Blood = ReturnType<typeof createBlood>;

const SPURT_TIME = 1.3;

/** Брызги от попадания, струя из раны и лужа под лежащим. */
export const createBlood = (game: Game, pools: Pick<Pools, 'add'>) => ({
  splatter({ x, z, bottom, height }: Cylinder, dir: number[], count: number) {
    const length = Math.hypot(dir[0], dir[2]) || 1;
    const [alongX, alongZ] = [dir[0] / length, dir[2] / length];
    for (let i = 0; i < count; i++) {
      const far = i < count * 0.75 ? 0.5 + Math.random() ** 1.5 * 3.2 : -0.3 - Math.random() * 1.2;
      const side = (Math.random() - 0.5) * (0.5 + Math.abs(far) * 0.7);
      const size = (0.07 + Math.random() ** 2 * 0.28) * height * 0.6;
      pools.add({ x: x + alongX * far - alongZ * side, y: bottom, z: z + alongZ * far + alongX * side, size, delay: 0.15 + Math.abs(far) * 0.12, grow: 0.12 });
    }
  },
  spurt(state: Fallen, age: number) {
    if (age > SPURT_TIME) return;
    const { bottom, height, amount } = state;
    const [x, z] = pointAlong(state, 0.6 * height * amount);
    const power = 1 - age / SPURT_TIME;
    game.particles?.emit(3, x, bottom + height * 0.7 * (1 - amount) + 0.2, z,
      0, 1 + 2.6 * power * (0.6 + 0.4 * Math.sin(age * 22)), 0, 1.1, 0.03, 0.6, 9.8, 0.28, 0.006, 0.006, 1);
  },
  spread(state: Fallen, age: number) {
    if (state.bled || age <= FALL_TIME) return;
    state.bled = true;
    const [x, z] = pointAlong(state, 0.62 * state.height);
    pools.add({ x, y: state.bottom, z, size: 0.95 + Math.random() * 0.35, delay: 0, grow: 5 });
  },
});
