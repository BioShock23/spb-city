// @ts-nocheck
export const shipGrey = [176, 179, 172];
export const fittingsDark = [58, 58, 66];
export const portholeColor = [34, 34, 38];

/** половина ширины корпуса на этом расстоянии от середины */
export const halfBeam = (along: number) => 7.4 * (1 - Math.pow(Math.abs(along) / 61.5, along > 0 ? 4.4 : 5));
