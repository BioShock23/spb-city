// @ts-nocheck
export const pickAt = (list, t: number) => list[Math.floor(t * list.length) % list.length];
