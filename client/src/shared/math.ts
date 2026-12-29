// @ts-nocheck
export const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

export const mix = (from, to, part) => from.map((value, i) => value + (to[i] - value) * part);
