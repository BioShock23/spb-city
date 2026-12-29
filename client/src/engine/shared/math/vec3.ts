/** точки подряд: x, y, x, y */
export type Coords = ArrayLike<number>;


/** точка или направление на плоскости */
export type Vec2 = [number, number];

/** точка или направление в пространстве */
export type Vec3 = [number, number, number];


/** Скалярное произведение. */
export const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Векторное произведение. */
export const cross = (a: number[], b: number[]): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
