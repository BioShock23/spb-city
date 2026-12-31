import { createBlood } from './blood.ts';
import { createBodies } from './bodies.ts';
import { createDodge } from './dodge.ts';
import { breakGroup } from './group.ts';
import { createPanic } from './panic.ts';
import { createTargets } from './targets.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { Walker } from '../engine/page/people/walkers/kit.ts';
import type { Pools } from '../world/blood-pools.ts';
import type { Fallen } from './bodies.ts';
import type { DangerousCar, Dodge } from './dodge.ts';
import type { Fright } from './panic.ts';
import type { CrowdTarget, GuestTarget, Man, SceneTarget, Target } from './targets.ts';

export type People = ReturnType<typeof createPeople>;

interface PeopleOptions {
  pools: Pools;
  /** все, кого движок рисует в этом кадре, пусто до первого кадра */
  crowd: () => Walker[] | undefined;
  car: () => DangerousCar | null | undefined;
  guests?: () => GuestTarget[];
}

/** что знают все части толпы */
export interface PeopleParts {
  game: Game;
  now: () => number;
  crowd: () => Walker[];
  fallen: Map<Man, Fallen>;
  running: Map<Walker, Fright>;
  dodging: Map<Walker, Dodge>;
  guests: () => GuestTarget[];
}

type Struck = CrowdTarget | SceneTarget;

const VOLLEY = 0.05;

export const createPeople = (game: Game, { pools, crowd: drawnCrowd, car, guests = () => [] }: PeopleOptions) => {
  const [fallen, running, dodging] = [new Map<Man, Fallen>(), new Map<Walker, Fright>(), new Map<Walker, Dodge>()];
  const tough = new WeakMap<Man, (damage: number) => boolean>();
  const now = () => game.sharedUniforms.uTime.value;
  const crowd = () => drawnCrowd() ?? game.people;
  const shared: PeopleParts = { game, now, crowd, fallen, running, dodging, guests };
  const blood = createBlood(game, pools);
  const bodies = createBodies({ ...shared, blood });
  const dodge = createDodge({ ...shared, car });
  const { panic, calm, step: stepPanic } = createPanic(shared);

  const hitBody = (target: Struck & { body: Fallen }, dir: number[], force: number) => {
    bodies.shove(target.body, dir, force);
    if (now() - target.body.since > VOLLEY) blood.splatter(target, dir, 3);
  };

  const knockDown = (target: CrowdTarget | SceneTarget, dir: number[], force: number) => {
    const { man, kind } = target;
    const state = bodies.lay(target, dir, running.get(man as Walker)?.walk ?? (man as Walker).appearance?.walkClip);
    if (kind === 'crowd') {
      dodge.stop(man);
      calm(man);
      breakGroup(man, crowd());
      man.act = { clip: 'fear', endsAt: Infinity };
    }
    bodies.shove(state, dir, force);
    fallen.set(man, state);
    game.citySound.ouch((man as Walker).seed ?? Math.random());
    blood.splatter(target, dir, 16);
    panic([target.x, 0, target.z]);
  };

  const targets = createTargets(game, shared);

  return {
    trace: targets.trace,
    nearby: targets.nearby,
    hit(target: Target, dir: number[], force = 2) {
      if (target.kind === 'player' || target.grazed) blood.splatter(target, dir, 3);
      else if (target.body) hitBody(target as Struck & { body: Fallen }, dir, force);
      else knockDown(target, dir, force);
    },
    /** Роняет человека уличной сцены, в которого попал кто-то другой. */
    fell(man: Man, dir: number[], force = 2) {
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
