export interface LifeState {
  value: number;
  /** секунд с последней раны */
  calm: number;
  /** секунд до конца смерти, 0 у живого */
  dead: number;
  /** секунд защиты после оживления */
  shield: number;
  cause: string;
  out: boolean;
  safe: boolean;
  mortal: boolean;
}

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

export const damage = (speed: number, { safe, deadly }: typeof FALL) => (Math.max(0, speed - safe) / (deadly - safe)) * FULL;

export const describeLife = ({ value, calm, mortal, out }: Pick<LifeState, 'value' | 'calm' | 'mortal' | 'out'>) => {
  const part = value / FULL;
  return { part, low: part <= LOW, visible: mortal ? !out : value < FULL || calm < LINGER };
};

const FRESH = { value: FULL, calm: Infinity, dead: 0, shield: 0, cause: '', out: false, safe: false };

/**
 * Запас здоровья: урон, смерть, оживление с короткой защитой и восстановление после отдыха.
 * mortal: само не растёт, а смерть одна. Через DEATH_TIME после неё dead сменяется на out, и это навсегда.
 * safe: свой урон (падение, авария) пока не действует.
 */
export const createLife = ({ mortal = false } = {}) => {
  const state: LifeState = { ...FRESH, mortal };
  return {
    state,
    hurt(amount: number, cause: string) {
      if (amount <= 0 || state.dead || state.out || state.safe || state.shield > 0) return false;
      Object.assign(state, { value: Math.max(0, state.value - amount), calm: 0, cause });
      if (!state.value) state.dead = DEATH_TIME;
      return true;
    },
    /** Сколько осталось, решил сервер: своя защита уже ни при чём. */
    drop(left: number, cause: string) {
      if (state.dead || state.out) return 0;
      const lost = Math.max(0, state.value - left);
      Object.assign(state, { value: left, calm: 0, shield: 0, cause });
      if (!left) state.dead = DEATH_TIME;
      return lost;
    },
    /** После аптечки. Сколько стало, решил сервер. */
    heal(left: number) {
      if (!state.dead && !state.out) state.value = Math.min(FULL, left);
    },
    reset: () => Object.assign(state, FRESH, { safe: state.safe }),
    /** Возвращает true в тот шаг, когда игрок ожил. */
    step(dt: number) {
      state.calm += dt;
      state.shield = Math.max(0, state.shield - dt);
      if (state.dead) {
        state.dead = Math.max(0, state.dead - dt);
        if (state.dead) return false;
        state.out = mortal;
        if (mortal) return false;
        Object.assign(state, { value: FULL, calm: Infinity, shield: SHIELD });
        return true;
      }
      if (!mortal && state.calm > REST) state.value = Math.min(FULL, state.value + HEALING * dt);
      return false;
    },
  };
};
