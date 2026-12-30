const STARS = [1, 3, 6, 10, 15];
const CRIMES: Record<string, number> = { scared: 0.5, person: 1, wounded: 0, police: 2 };

export const HIGHEST = STARS.length;
/** Столько секунд после потери из виду полиция ещё идёт по следу и шлёт подмогу. */
export const TRAIL = 8;

const hidingTime = (level: number) => 12 + level * 4;

/** где игрока видели последний раз */
export interface LastSeen {
  x: number;
  y: number;
  height: number;
}

export interface WantedState {
  points: number;
  /** звёзды, 0: не в розыске */
  level: number;
  /** сколько секунд его не видно */
  unseen: number;
  spot: LastSeen | null;
}

export type Wanted = ReturnType<typeof createWanted>;

export const createWanted = () => {
  const state: WantedState = { points: 0, level: 0, unseen: 0, spot: null };
  const clear = () => Object.assign(state, { points: 0, level: 0, unseen: 0, spot: null });
  return {
    state,
    clear,
    crime(kind: string, spot: LastSeen) {
      state.points = Math.max(state.points + CRIMES[kind], kind === 'police' ? STARS[1] : STARS[0]);
      Object.assign(state, { level: STARS.filter((points) => state.points >= points).length, unseen: 0, spot });
    },
    seen: (spot: LastSeen) => Object.assign(state, { unseen: 0, spot }),
    step(dt: number) {
      if (!state.level) return;
      state.unseen += dt;
      if (state.unseen > hidingTime(state.level)) clear();
    },
  };
};
