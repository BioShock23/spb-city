// @ts-nocheck
import { clamp } from '../shared/math.ts';

const FASTEST_SPIN = 5;
/** Какую часть скорости сближения при ударе получает вторая машина. */
const SHARE = 0.65;

const { cos, hypot, sin } = Math;

/** Меняет скорость машины игрока от удара и раскачивает её. */
export const shoveCar = (car, { x, y, spin }) => {
  const [s, c] = [sin(car.a), cos(car.a)];
  const right = x * c - y * s;
  car.speed += x * s + y * c;
  car.sideSpeed += right;
  car.w = clamp(car.w + spin, -FASTEST_SPIN, FASTEST_SPIN);
  car.rollSpeed += clamp(right * 0.09, -0.6, 0.6);
};

/** Скорость сближения, от которой машину толкнуло с такой силой. */
export const strengthOf = ({ x, y }) => hypot(x, y) / SHARE;
