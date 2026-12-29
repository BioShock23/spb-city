// @ts-nocheck
import { clamp } from './math.ts';

const FULL = { reach: 36, aside: 26, dive: 22 };
const STEADY = 46;

/** Как тело лежит в воздухе без купола. reach: тянется вперёд, aside: завалилось вправо, dive: летит головой вниз. */
export const fallShape = ({ vx, vy, yaw, sink }) => {
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  return {
    reach: clamp((vx * sin + vy * cos) / FULL.reach, -1, 1),
    aside: clamp((vx * cos - vy * sin) / FULL.aside, -1, 1),
    dive: clamp((sink - STEADY) / FULL.dive, 0, 1),
  };
};
