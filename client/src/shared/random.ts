// @ts-nocheck
export const between = (low, high) => low + Math.random() * (high - low);

export const randomSide = () => (Math.random() < 0.5 ? -1 : 1);

/** Случайное отклонение от -amount до amount. */
export const spread = (amount) => (Math.random() - 0.5) * 2 * amount;
