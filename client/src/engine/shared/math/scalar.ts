/** признак: в игре вперемешку false/true и 0/1 */
export type Flag = boolean | number;


/** Ограничивает число отрезком. */
export const clamp = (x: number, min: number, max: number) => (x < min ? min : x > max ? max : x);

/** Ограничивает число отрезком, по умолчанию от 0 до 1. */
export const clampUnit = (x: number, min = 0, max = 1) => (x < min ? min : x > max ? max : x);

/** Ограничивает число отрезком от 0 до 1. */
export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** Число между from и to: 0 даёт from, 1 даёт to. */
export const lerp = (from: number, to: number, t: number) => from + (to - from) * t;

/** Дробная часть, у отрицательных тоже от 0 до 1. */
export const fract = (x: number) => x - Math.floor(x);

/** Угол в градусах от -180 до 180. */
export const wrapDegrees = (angle: number) => ((((angle + 180) % 360) + 360) % 360) - 180;

/** Угол в радианах от -π до π. */
export const wrapAngle = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

/** Поворот из from в to в градусах по короткой дуге. */
export const lerpDegrees = (from: number, to: number, t: number) => from + (((((to - from) % 360) + 540) % 360) - 180) * t;
