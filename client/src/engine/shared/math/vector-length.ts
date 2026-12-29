// @ts-nocheck
export const vectorLength = (x, y, z?) => Math.sqrt(z === undefined ? x * x + y * y : x * x + y * y + z * z);
