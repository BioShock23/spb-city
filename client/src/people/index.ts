// @ts-nocheck
import { createBlood } from './blood.ts';
import { createBodies } from './bodies.ts';
import { createDodge } from './dodge.ts';
import { breakGroup } from './group.ts';
import { createPanic } from './panic.ts';
import { createTargets } from './targets.ts';

const VOLLEY = 0.05;

export const createPeople = (game, { pools, crowd: drawnCrowd, car, guests = () => [] }) => {
  const [fallen, running, dodging] = [new Map(), new Map(), new Map()];
  const tough = new WeakMap();
  const now = () => game.sharedUniforms.uTime.value;
  const crowd = () => drawnCrowd() ?? game.people;
  const shared = { game, now, crowd, fallen, running, dodging, guests };
  const blood = createBlood(game, pools);
  const bodies = createBodies({ ...shared, blood });
  const dodge = createDodge({ ...shared, car });
  const { panic, calm, step: stepPanic } = createPanic(shared);

  const hitBody = (target, dir: number[], force: number) => {
    bodies.shove(target.body, dir, force);
    if (now() - target.body.since > VOLLEY) blood.splatter(target, dir, 3);
  };

  const knockDown = (target, dir: number[], force: number) => {
    const { man, kind } = target;
    const state = bodies.lay(target, dir, running.get(man)?.walk ?? man.appearance?.walkClip);
    if (kind === 'crowd') {
      dodge.stop(man);
      calm(man);
      breakGroup(man, crowd());
      man.act = { clip: 'fear', endsAt: Infinity };
    }
    bodies.shove(state, dir, force);
    fallen.set(man, state);
    game.citySound.ouch(man.seed ?? Math.random());
    blood.splatter(target, dir, 16);
    panic([target.x, 0, target.z]);
  };

  const targets = createTargets(game, shared);

  return {
    trace: targets.trace,
    hit(target, dir: number[], force = 2) {
      if (target.kind === 'player' || target.grazed) blood.splatter(target, dir, 3);
      else if (target.body) hitBody(target, dir, force);
      else knockDown(target, dir, force);
    },
    /** Роняет человека уличной сцены, в которого попал кто-то другой. */
    fell(man, dir: number[], force = 2) {
      const target = !fallen.has(man) && targets.find(man);
      if (target) knockDown(target, dir, force);
    },
    /** Кто падает не с первой пули: человек и функция, которая принимает урон и отвечает, выжил ли он. */
    tough,
    step() {
      dodge.step();
      bodies.step();
      stepPanic();
    },
    panic,
    fallen,
    dodging,
    pools,
    running,
  };
};
