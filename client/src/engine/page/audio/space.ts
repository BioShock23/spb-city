import { clamp } from '../../shared/math/scalar.ts';

/** дальше стены почти не слышно, метры */
export const HEARING = 60;
const CLOSE = 15;
const HIGH_UP = 18;

const between = (value: number, from: number, to: number) => {
  const share = clamp((value - from) / (to - from), 0, 1);
  return share * share * (3 - 2 * share);
};

/**
 * На что похоже место по расстояниям до стен вокруг: доли двора, улицы и открытого места, в сумме 1.
 * height: высота слушателя, над крышами стен вокруг уже нет.
 */
/** доли двора, улицы, простора и зала, вместе дают единицу */
export type Space = ReturnType<typeof describeSpace>;

export const describeSpace = (distances: number[], height = 0) => {
  const walls = distances.reduce((sum: number, distance: number) => sum + clamp((HEARING - distance) / (HEARING - CLOSE), 0, 1), 0) / distances.length;
  const enclosed = walls * (1 - between(height, HIGH_UP, HIGH_UP * 2));
  const yard = between(enclosed, 0.66, 0.92);
  const street = between(enclosed, 0.04, 0.3) * (1 - yard);
  return { yard, street, open: 1 - yard - street, hall: 0 };
};

/** чистое поле или небо */
export const OPEN = { yard: 0, street: 0, open: 1, hall: 0 };

/** станция метро */
export const HALL = { yard: 0, street: 0, open: 0, hall: 1 };
