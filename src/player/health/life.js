const FULL = 100;
const REST = 5;
const HEALING = 22;
const LINGER = 1.2;
const DEATH_TIME = 3;
const SHIELD = 3;
const LOW = 0.35;

export const FALL = { safe: 10.5, deadly: 20 };
export const CRASH = { safe: 9, deadly: 32 };
export const RUN_OVER = { safe: 2, deadly: 16 };

export const damage = (speed, { safe, deadly }) => (Math.max(0, speed - safe) / (deadly - safe)) * FULL;

export const describeLife = ({ value, calm }) => {
  const part = value / FULL;
  return { part, low: part <= LOW, visible: value < FULL || calm < LINGER };
};

/** Запас здоровья: урон, смерть, оживление с короткой защитой и восстановление после отдыха. */
export const createLife = () => {
  const state = { value: FULL, calm: Infinity, dead: 0, shield: 0, cause: '' };
  return {
    state,
    hurt(amount, cause) {
      if (amount <= 0 || state.dead || state.shield > 0) return false;
      Object.assign(state, { value: Math.max(0, state.value - amount), calm: 0, cause });
      if (!state.value) state.dead = DEATH_TIME;
      return true;
    },
    /** Сколько осталось, решил сервер: своя защита уже ни при чём. */
    drop(left, cause) {
      if (state.dead) return 0;
      const lost = Math.max(0, state.value - left);
      Object.assign(state, { value: left, calm: 0, shield: 0, cause });
      if (!left) state.dead = DEATH_TIME;
      return lost;
    },
    /** Возвращает true в тот шаг, когда игрок ожил. */
    step(dt) {
      state.calm += dt;
      state.shield = Math.max(0, state.shield - dt);
      if (state.dead) {
        state.dead = Math.max(0, state.dead - dt);
        if (state.dead) return false;
        Object.assign(state, { value: FULL, calm: Infinity, shield: SHIELD });
        return true;
      }
      if (state.calm > REST) state.value = Math.min(FULL, state.value + HEALING * dt);
      return false;
    },
  };
};
