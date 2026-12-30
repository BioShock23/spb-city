import { beginFlood, downhill, spreadFlood } from './field/flood.ts';
import { createFooting } from './field/footing.ts';
import { CELL, cellAt, placeOf } from './field/grid.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { Vec2 } from '../engine/shared/math/vec3.ts';
import type { Flood } from './field/flood.ts';
import type { LastSeen } from './wanted.ts';

const FRESH = 0.7;
const MOVED = 3;
const LOOK_AHEAD = 5;
const SAMPLES = 40;

export type Field = ReturnType<typeof createField>;

/** Карта путей к цели: считается по частям, старая служит, пока не готова новая. */
export const createField = (game: Game) => {
  const { standable, isOpen, isClear } = createFooting(game);
  let ready: Flood | null = null;
  let draft: Flood | null = null;
  let age = Infinity;

  const cellUnder = (x: number, y: number) => (ready ? cellAt(ready, x, y) : -1);

  return {
    standable,
    step(goal: LastSeen, dt: number) {
      age += dt;
      const moved = !ready || Math.hypot(goal.x - ready.x, goal.y - ready.y) > MOVED;
      if (!draft && moved && age > FRESH) draft = beginFlood(goal);
      if (!draft || !spreadFlood(draft, isOpen)) return;
      [ready, draft, age] = [draft, null, 0];
    },
    reset: () => ([ready, draft, age] = [null, null, Infinity]),
    get ready() {
      return Boolean(ready);
    },
    distance(x: number, y: number) {
      const cell = cellUnder(x, y);
      return cell < 0 ? Infinity : ready!.far[cell] * CELL;
    },
    toward(x: number, y: number) {
      let cell = cellUnder(x, y);
      if (cell < 0) return null;
      let target: Vec2 | null = null;
      for (let i = 0; i < LOOK_AHEAD; i++) {
        const next = downhill(ready!, cell);
        if (next === cell) break;
        const place = placeOf(ready!, next);
        if (target && !isClear([x, y], place, ready!.height)) break;
        [target, cell] = [place, next];
      }
      return target;
    },
    sample(near: number, far: number) {
      if (!ready) return null;
      for (let i = 0; i < SAMPLES; i++) {
        const cell = ready.queue[Math.floor(Math.random() * ready.queue.length)];
        const length = ready.far[cell] * CELL;
        if (length >= near && length <= far) return placeOf(ready, cell);
      }
      return null;
    },
  };
};
