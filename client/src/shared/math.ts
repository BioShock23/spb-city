// @ts-nocheck
export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export const mix = (from, to: number[], part: number) => from.map((value: number, i: number) => value + (to[i] - value) * part);
