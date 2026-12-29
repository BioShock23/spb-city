export const vectorLength = (x: number, y: number, z?: number) => Math.sqrt(z === undefined ? x * x + y * y : x * x + y * y + z * z);
