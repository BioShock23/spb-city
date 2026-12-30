import { sinHash } from '../water/waves.ts';
import type { Sitter } from './sitters.ts';

interface StairSeat {
  x: number;
  y: number;
  top: number;
  yaw: number;
  /** от 0 до 1: кто и как часто здесь сидит */
  variation: number;
  seatIndex: number;
}

const stairSeats: StairSeat[] = [];

const makeSeatPlacer = (originX: number, originY: number, degrees: number) => {
  const angle = (degrees * Math.PI) / 180;
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  return (u: number, v: number, faceU: number, faceV: number, topZ: number, seatIndex: number) => {
    const random = sinHash(originX + seatIndex * 7.3, seatIndex);
    stairSeats.push({
      x: originX + u * cosine + v * sine,
      y: originY + u * sine - v * cosine,
      top: topZ,
      yaw: Math.atan2(faceU * cosine + faceV * sine, faceU * sine - faceV * cosine) + (random - 0.5) * 0.5,
      variation: random,
      seatIndex,
    });
  };
};

{
  const placeSeat = makeSeatPlacer(-624.3, 494.2, 31);
  let seatIndex = 0;
  for (const side of [1, -1]) {
    for (let i = 0; i < 17; i++) {
      const step = 3 + Math.floor(sinHash(i, side + 5) * 9);
      const offset = (i - 8) * 2.3 + (sinHash(i, side) - 0.5);
      placeSeat(side * (48.1 + (13 - step) * 0.42), offset, side, 0, step * 0.2 + 0.22, seatIndex++);
    }
  }
  const placeSeat2 = makeSeatPlacer(-538.5, -552.3, 36.6);
  for (const side of [1, -1]) {
    for (const slot of [-5, -4.8, -3.7, 3.4, 4, 4.2]) {
      placeSeat2(slot * 9.6, side * 45.98, 0, side, 0.5, seatIndex++);
      placeSeat2(side * 51.98, slot * 7.6, side, 0, 0.5, seatIndex++);
    }
  }
}

const SEAT_DROP = 0.68;

const stairPoses = ['stair', 'stairPh', 'stairTalk', 'stair'];

const makeStairSitter = (x: number, y: number, topZ: number, yaw: number, random: number, phase: number): Sitter => ({
  x,
  y,
  z: topZ - SEAT_DROP,
  yaw,
  heightScale: 0.94,
  speed: 0,
  seed: sinHash(x, y),
  sit: 1,
  showThreshold: phase,
  stair: 1,
  act: {
    clip: stairPoses[Math.floor(random * 37) % 4],
    endsAt: 1000000000,
  },
});

/** сидящие на лестницах и спусках рядом с точкой */
export function stairSittersNear(x: number, y: number, descentLists: ArrayLike<number>[]) {
  const sitters: Sitter[] = [];
  for (const seat of stairSeats) {
    if (Math.abs(seat.x - x) < 130 && Math.abs(seat.y - y) < 130 && seat.variation < 0.8) {
      sitters.push(makeStairSitter(seat.x, seat.y, seat.top, seat.yaw, seat.variation, seat.variation * 1.2));
    }
  }
  for (const descents of descentLists) {
    for (let i = 0; i < descents.length; i += 4) {
      const dirX = descents[i + 2];
      const dirY = descents[i + 3];
      const baseX = descents[i] - dirX * 2.1;
      const baseY = descents[i + 1] - dirY * 2.1;
      const spotRandom = sinHash(Math.round(baseX), Math.round(baseY));
      for (let k = 0; k < 4; k++) {
        const random = sinHash(spotRandom * 91 + k, k + 3);
        if (random > 0.62) {
          continue;
        }
        const side = k & 1 ? 1 : -1;
        const step = 1 + (k >> 1) * 3;
        const across = side * (2.8 + step * 0.42 + 0.2);
        const out = 0.55 + random * 2.6;
        sitters.push(
          makeStairSitter(
            baseX - dirY * across + dirX * out,
            baseY + dirX * across + dirY * out,
            -0.02 - step * 0.19,
            Math.atan2(-dirY * side, dirX * side) + (random - 0.3) * 0.5,
            random,
            random * 1.4,
          ),
        );
      }
    }
  }
  return sitters;
}
