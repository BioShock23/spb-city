// @ts-nocheck
export const lerp = (from, to, part) => from + (to - from) * part;

export const approach = (dt, rate) => 1 - Math.exp(-dt * rate);

export const smooth = (part) => part * part * (3 - 2 * part);
