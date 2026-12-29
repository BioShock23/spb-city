import { createBlood } from './blood.js';
import { createBodies } from './bodies.js';
import { createDodge } from './dodge.js';
import { breakGroup } from './group.js';
import { createPanic } from './panic.js';
import { createTargets } from './targets.js';

const VOLLEY = 0.05;

export const createPeople = (game, { pools, crowd: drawnCrowd, car, guests = () => [] }) => {
  const [fallen, running, dodging] = [new Map(), new Map(), new Map()];
  const now = () => game.G.uTime.value;
  const crowd = () => drawnCrowd() ?? game.men;
  const shared = { game, now, crowd, fallen, running, dodging, guests };
  const blood = createBlood(game, pools);
  const bodies = createBodies({ ...shared, blood });
  const dodge = createDodge({ ...shared, car });
  const { panic, calm, step: stepPanic } = createPanic(shared);

  const hitBody = (target, dir, force) => {
    bodies.shove(target.body, dir, force);
    if (now() - target.body.since > VOLLEY) blood.splatter(target, dir, 3);
  };

  const knockDown = (target, dir, force) => {
    const { man, kind } = target;
    const state = bodies.lay(target, dir, running.get(man)?.walk ?? man.pk?.wk);
    if (kind === 'crowd') {
      dodge.stop(man);
      calm(man);
      breakGroup(man, crowd());
      man.act = { c: 'fear', e: Infinity };
    }
    bodies.shove(state, dir, force);
    fallen.set(man, state);
    game.SN.ouch(man.c ?? Math.random());
    blood.splatter(target, dir, 16);
    panic([target.x, 0, target.z]);
  };

  return {
    trace: createTargets(game, shared).trace,
    hit(target, dir, force = 2) {
      if (target.kind === 'player') blood.splatter(target, dir, 3);
      else if (target.body) hitBody(target, dir, force);
      else knockDown(target, dir, force);
    },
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
