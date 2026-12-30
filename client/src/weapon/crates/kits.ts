const LIMIT = 3;

export type Kits = ReturnType<typeof createKits>;

/** Запас аптечек. */
export const createKits = () => {
  let count = 0;
  let offered = false;
  return {
    /** Пора лечиться: рядом с запасом стоит подсказка. */
    get offered() {
      return offered;
    },
    offer: (on: boolean) => (offered = on),
    get count() {
      return count;
    },
    /** Сколько ещё влезет. */
    get room() {
      return LIMIT - count;
    },
    add() {
      count = Math.min(LIMIT, count + 1);
    },
    spend() {
      count = Math.max(0, count - 1);
    },
    reset() {
      count = 0;
      offered = false;
    },
  };
};
