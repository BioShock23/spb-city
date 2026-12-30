export type Healing = ReturnType<typeof createHealing>;


const DURATION = 3;

/** Лечение аптечкой: идёт три секунды, выстрел или able false обрывают его. */
export const createHealing = () => {
  let spent: number | null = null;
  let shotsBefore = 0;
  return {
    get active() {
      return spent !== null;
    },
    /** Доля от 0 до 1. */
    get progress() {
      return (spent ?? 0) / DURATION;
    },
    get left() {
      return DURATION - (spent ?? 0);
    },
    start(shots: number) {
      [spent, shotsBefore] = [0, shots];
    },
    stop() {
      spent = null;
    },
    /** Возвращает true в тот шаг, когда аптечка подействовала. */
    step(dt: number, { able, shots }: { able: boolean; shots: number }) {
      if (spent === null) return false;
      if (!able || shots !== shotsBefore) {
        spent = null;
        return false;
      }
      spent += dt;
      if (spent < DURATION) return false;
      spent = null;
      return true;
    },
  };
};
