// @ts-nocheck
/** Случайность через переданный генератор random, чтобы бой можно было повторить. */
export const createChance = (random) => ({
  random,
  between: (low, high) => low + random() * (high - low),
  side: () => (random() < 0.5 ? -1 : 1),
  happens: (share) => random() < share,
  pick: (list) => list[Math.floor(random() * list.length)],
  /** Точка внутри круга, все места равновероятны. */
  inside({ x, y, radius }, share = 1) {
    const [angle, away] = [random() * Math.PI * 2, Math.sqrt(random()) * radius * share];
    return { x: x + Math.sin(angle) * away, y: y + Math.cos(angle) * away };
  },
});
