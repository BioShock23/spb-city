const LIMIT = 3;

/** Запас аптечек. */
export const createKits = () => {
  let count = 0;
  return {
    get count() {
      return count;
    },
    get hasRoom() {
      return count < LIMIT;
    },
    add() {
      count = Math.min(LIMIT, count + 1);
    },
    spend() {
      count = Math.max(0, count - 1);
    },
    reset() {
      count = 0;
    },
  };
};
