// @ts-nocheck
import { player } from '../../player/placement.ts';

export const walkersState = {
  crowd: undefined,
};

export const walkers = [];

export const isOutOfView = (x, y, distance) =>
  (x - player.x) * Math.sin(player.yaw) + (y - player.y) * Math.cos(player.yaw) < distance * 0.4;
