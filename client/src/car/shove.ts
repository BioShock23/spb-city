import { clamp } from '../shared/math.ts';
import type { CarState } from '../engine/page/player/car-drive/state.ts';

/** на сколько удар меняет скорость и вращение */
export interface Push {
  x: number;
  y: number;
  spin: number;
}

const FASTEST_SPIN = 5;
/** Какую часть скорости сближения при ударе получает вторая машина. */
const SHARE = 0.65;

const { cos, hypot, sin } = Math;

/** Меняет скорость машины игрока от удара и раскачивает её. */
export const shoveCar = (car: Pick<CarState, 'a' | 'speed' | 'sideSpeed' | 'w' | 'rollSpeed'>, { x, y, spin }: Push) => {
  const [s, c] = [sin(car.a), cos(car.a)];
  const right = x * c - y * s;
  car.speed += x * s + y * c;
  car.sideSpeed += right;
  car.w = clamp(car.w + spin, -FASTEST_SPIN, FASTEST_SPIN);
  car.rollSpeed += clamp(right * 0.09, -0.6, 0.6);
};

/** Скорость сближения, от которой машину толкнуло с такой силой. */
export const strengthOf = ({ x, y }: Pick<Push, 'x' | 'y'>) => hypot(x, y) / SHARE;
