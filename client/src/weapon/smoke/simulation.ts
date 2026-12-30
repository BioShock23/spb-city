interface Drifting {
  at: number[];
  speed: number[];
  age: number;
}

/** клуб дыма */
export interface Puff extends Drifting {
  life: number;
  size: number;
  seed: number;
}

/** звено струйки из ствола; trail: номер струйки, mark: когда родилось */
export interface Wisp extends Drifting {
  strength: number;
  trail: number;
  mark: number;
}

export interface SmokeState {
  heat: number;
  wisps: Wisp[];
  puffs: Puff[];
  time: number;
  wait: number;
  trail: number;
}

export const WISP_LIFE = 2;
const WISP_STEP = 1 / 50;
const COOLING = 0.4;
const COLD = 0.03;
const MAX_PUFFS = 60;

const swirl = ([x, y, z]: number[], time: number) => [
  Math.sin(y * 9 + time * 1.7) + 0.6 * Math.sin(y * 21 - time * 2.3 + z * 5),
  0,
  Math.cos(y * 8 - time * 1.3) + 0.6 * Math.sin(y * 19 + time * 1.9 + x * 5),
];

const drift = (item: Drifting, time: number, dt: number, { drag, rise, sway }: { drag: number; rise: number; sway: number }) => {
  const turn = swirl(item.at, time);
  const keep = Math.exp(-dt * drag);
  item.speed = item.speed.map((value: number, i: number) => value * keep + ((i === 1 ? rise : 0) + turn[i] * sway) * (1 - keep));
  item.at = item.at.map((value: number, i: number) => value + item.speed[i] * dt);
  item.age += dt;
};

const createPuff = (muzzle: number[], forward: number[]): Puff => {
  const push = 0.6 + Math.random() * 2.2;
  return {
    at: muzzle, age: 0, life: 0.45 + Math.random() * 0.5, size: 0.03 + Math.random() * 0.03, seed: Math.random() * 40,
    speed: forward.map((value: number) => value * push + (Math.random() - 0.5) * 0.7),
  };
};

const createWisp = ({ heat, trail, time }: SmokeState, muzzle: number[], forward: number[]): Wisp => ({
  at: muzzle, age: 0, strength: Math.min(1, heat * 1.6), trail, mark: time, speed: forward.map((value: number) => value * 0.25),
});

export const createSmoke = () => {
  const state: SmokeState = { heat: 0, wisps: [], puffs: [], time: 0, wait: 0, trail: 0 };

  const move = (dt: number) => {
    for (const wisp of state.wisps) drift(wisp, state.time, dt, { drag: 3.5, rise: 0.24, sway: 0.05 + wisp.age * 0.05 });
    for (const puff of state.puffs) drift(puff, state.time, dt, { drag: 6, rise: 0.2, sway: 0.08 });
    state.wisps = state.wisps.filter(({ age }) => age < WISP_LIFE);
    state.puffs = state.puffs.filter(({ age, life }) => age < life);
  };

  const emit = (dt: number, muzzle: number[], forward: number[]) => {
    state.wait += dt;
    if (state.wait < WISP_STEP) return;
    state.wait = 0;
    if (state.heat < COLD) state.trail++;
    else state.wisps.push(createWisp(state, muzzle, forward));
  };

  return {
    state,
    shot(muzzle: number[], forward: number[], { heat, puffs }: { heat: number; puffs: number }) {
      state.heat = Math.min(1, state.heat + heat);
      for (let i = 0; i < puffs; i++) state.puffs.push(createPuff(muzzle, forward));
      state.puffs.splice(0, state.puffs.length - MAX_PUFFS);
    },
    step(dt: number, muzzle: number[], forward: number[]) {
      state.time += dt;
      state.heat = Math.max(0, state.heat - dt * COOLING);
      move(dt);
      emit(dt, muzzle, forward);
    },
    cool: () => Object.assign(state, { heat: 0, trail: state.trail + 1 }),
    clear: () => Object.assign(state, { heat: 0, wisps: [], puffs: [], trail: state.trail + 1 }),
  };
};
