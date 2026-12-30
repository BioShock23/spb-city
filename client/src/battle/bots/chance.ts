import type { Circle } from '../../net/protocol.ts';

export type Chance = ReturnType<typeof createChance>;

/** Случайность через переданный генератор random, чтобы бой можно было повторить. */
export const createChance = (random: () => number) => ({
  random,
  between: (low: number, high: number) => low + random() * (high - low),
  side: () => (random() < 0.5 ? -1 : 1),
  happens: (share: number) => random() < share,
  pick: <Item>(list: Item[]) => list[Math.floor(random() * list.length)],
  /** Точка внутри круга, все места равновероятны. */
  inside({ x, y, radius }: Circle, share = 1) {
    const [angle, away] = [random() * Math.PI * 2, Math.sqrt(random()) * radius * share];
    return { x: x + Math.sin(angle) * away, y: y + Math.cos(angle) * away };
  },
});
