// @ts-nocheck
/** Приводит угол в радианах к промежутку от -π до π. */
export const wrapAngle = (value) => Math.atan2(Math.sin(value), Math.cos(value));
