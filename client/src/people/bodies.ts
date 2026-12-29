// @ts-nocheck
import { FALL_TIME, fallAmount } from './body.ts';
import { overridePose } from './scene-pose.ts';

const BODY_TIME = 40;
const BODY_TIME_LIMIT = 90;
const BODY_COUNT = 20;
const BODY_FAR = 45;

const facing = ({ kind, man, scene }) => {
  if (kind === 'crowd') return [Math.sin(man.yaw || 0), -Math.cos(man.yaw || 0)];
  const matrix = man.boneMatrices[0].elements;
  const [here, ahead] = [scene.world(man.x, man.z), scene.world(man.x + matrix[8], man.z + matrix[10])];
  return [ahead[0] - here[0], here[1] - ahead[1]];
};

const fallSign = (gait: string, forward: number[], dir: number[]) => {
  if (gait === 'pram') return -1;
  if (gait === 'cart') return 1;
  return forward[0] * dir[0] + forward[1] * dir[2] > 0 ? 1 : -1;
};

const holdStill = (state, age: number) => {
  const { man } = state;
  const part = Math.min(1, age / FALL_TIME);
  man.hopHeight = state.toss * 4 * part * (1 - part);
  if (man.act?.endsAt !== Infinity) man.act = { clip: 'fear', endsAt: Infinity };
  if (age < FALL_TIME) return;
  state.place ??= { x: man.x, y: man.y, yaw: man.yaw };
  Object.assign(man, state.place);
};

const vanish = (state) => {
  const { man, kind } = state;
  if (kind === 'scene') {
    state.buried = true;
    state.apply();
    return;
  }
  man.isHidden = true;
  if (man.r || man.targetX !== undefined) man.leader = { isRemoved: true };
};

/** Упавшие: падают, лежат, сдвигаются от новых попаданий и со временем исчезают. */
export const createBodies = ({ game, now, crowd, fallen, blood }) => {
  const inView = ({ x, z }) => {
    const { x: eyeX, y: eyeY, yaw } = game.player;
    const [dx, dy] = [x - eyeX, -z - eyeY];
    const distance = Math.hypot(dx, dy);
    return distance < BODY_FAR && dx * Math.sin(yaw) + dy * Math.cos(yaw) > distance * 0.4;
  };

  const isGone = ({ kind, man, scene }, present) =>
    kind === 'crowd' ? !present.has(man) : !game.sceneManager.entries.some(({ stage: S }) => S === scene);

  const isExpired = (state, age: number) => state.expired || age > BODY_TIME_LIMIT || (age > BODY_TIME && !inView(state));

  const expireOldest = () => {
    const bodies = [...fallen.values()].filter((state) => !state.buried);
    for (const state of bodies.slice(0, Math.max(0, bodies.length - BODY_COUNT))) state.expired = true;
  };

  const fall = (state, age: number) => {
    const settled = state.amount === 1;
    state.amount = fallAmount(age);
    if (state.kind === 'crowd') {
      holdStill(state, age);
      state.man.fall = state.sign * 90 * state.amount;
    } else if (!settled) state.apply();
  };

  const bleed = (state, age: number) => {
    if (state.man.tripState) return;
    blood.spurt(state, age);
    blood.spread(state, age);
  };

  return {
    lay(target, dir: number[], gait: string) {
      const forward = facing(target);
      const state = { ...target, forward, since: now(), amount: 0, push: [0, 0], toss: 0, sign: fallSign(gait, forward, dir) };
      if (target.kind === 'scene') overridePose(state);
      return state;
    },
    shove(state, dir: number[], force: number) {
      const { man, kind, place } = state;
      state.push = [state.push[0] + dir[0] * force, state.push[1] + dir[2] * force];
      state.toss = Math.min(0.6, state.toss + Math.max(0, force - 2) * 0.1);
      if (kind === 'scene') return;
      if (!place) {
        man.shoveX = state.push[0];
        man.shoveY = -state.push[1];
        return;
      }
      const [x, y] = [place.x + dir[0] * force * 0.02, place.y - dir[2] * force * 0.02];
      if (!game.isInsideBuilding(x, y)) Object.assign(place, { x, y });
    },
    step() {
      const time = now();
      const present = new Set(crowd());
      expireOldest();
      for (const [man, state] of fallen) {
        if (state.buried) continue;
        const age = Math.max(0, time - state.since);
        fall(state, age);
        bleed(state, age);
        const expired = isExpired(state, age);
        if (expired) vanish(state);
        if (isGone(state, present) || (expired && state.kind === 'crowd')) fallen.delete(man);
      }
    },
  };
};
