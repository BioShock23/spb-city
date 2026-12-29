// @ts-nocheck
export const lerp = (from: number, to: number, part: number) => from + (to - from) * part;

export const approach = (dt: number, rate: number) => 1 - Math.exp(-dt * rate);

export const smooth = (part: number) => part * part * (3 - 2 * part);
