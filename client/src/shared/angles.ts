// @ts-nocheck
/** Приводит угол в радианах к промежутку от -π до π. */
export const wrapAngle = (value: number) => Math.atan2(Math.sin(value), Math.cos(value));
