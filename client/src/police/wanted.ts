// @ts-nocheck
const STARS = [1, 3, 6, 10, 15];
const CRIMES = { scared: 0.5, person: 1, wounded: 0, police: 2 };

export const HIGHEST = STARS.length;
/** Столько секунд после потери из виду полиция ещё идёт по следу и шлёт подмогу. */
export const TRAIL = 8;

const hidingTime = (level: number) => 12 + level * 4;

export const createWanted = () => {
  const state = { points: 0, level: 0, unseen: 0, spot: null };
  const clear = () => Object.assign(state, { points: 0, level: 0, unseen: 0, spot: null });
  return {
    state,
    clear,
    crime(kind: string, spot) {
      state.points = Math.max(state.points + CRIMES[kind], kind === 'police' ? STARS[1] : STARS[0]);
      Object.assign(state, { level: STARS.filter((points) => state.points >= points).length, unseen: 0, spot });
    },
    seen: (spot) => Object.assign(state, { unseen: 0, spot }),
    step(dt: number) {
      if (!state.level) return;
      state.unseen += dt;
      if (state.unseen > hidingTime(state.level)) clear();
    },
  };
};
