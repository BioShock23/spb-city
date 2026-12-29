// @ts-nocheck
export const pickAt = (list, t) => list[Math.floor(t * list.length) % list.length];
