// @ts-nocheck
import { between, randomSide } from '../../shared/random.ts';

export const createCop = (slot: number, { x, y, height }, player) => ({
  slot, number: slot + 1, health: 100, x, y, height, yaw: Math.atan2(player.x - x, player.y - y), phase: Math.random() * 6, pace: 0, pitch: 0, kick: 0, aiming: false,
  prefer: between(8, 17), watch: Math.random() * 0.3, sight: false, lost: Infinity, ready: 0, cooldown: 0, goal: null, stuck: 0, down: false, side: randomSide(), age: 0, scan: 0, rival: null,
});
