// @ts-nocheck
import { lerp } from '../../../shared/math/scalar.ts';
import { cameraBehind, clearShare } from './camera.ts';

const HEAD = 1.5;
const DRAW_BACK = 2.5;

/** камера за спиной: перед стеной сразу подходит ближе, потом плавно отходит обратно */
export function createChase(isSolid) {
  let share = 1;
  return {
    reset: () => (share = 1),
    /** place: { x, y, height }; возвращает точку камеры и её расстояние до головы */
    step(dt: number, place, { yaw, pitch, distance, up }) {
      const head = { ...place, height: place.height + HEAD };
      const wanted = cameraBehind(place, yaw, pitch, distance, up);
      const free = clearShare(head, wanted, isSolid);
      share = free < share ? free : lerp(share, free, 1 - Math.exp(-dt * DRAW_BACK));
      return {
        x: lerp(head.x, wanted.x, share),
        y: lerp(head.y, wanted.y, share),
        height: lerp(head.height, wanted.height, share),
        distance: distance * share,
      };
    },
  };
}
