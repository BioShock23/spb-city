// @ts-nocheck
/** Сбой одного действия не мешает остальным. В консоль каждое жалуется один раз. */
export const createGuard = (complain = console.error) => {
  const known = new Set();
  return (title, act) => {
    try {
      return act();
    } catch (error) {
      if (!known.has(title)) complain(title, error);
      known.add(title);
      return undefined;
    }
  };
};
