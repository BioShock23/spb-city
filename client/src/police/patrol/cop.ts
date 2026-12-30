import { between, randomSide } from '../../shared/random.ts';
import type { LastSeen } from '../wanted.ts';

/** пеший полицейский */
export interface Cop {
  slot: number;
  number: number;
  health: number;
  x: number;
  y: number;
  height: number;
  yaw: number;
  phase: number;
  pace: number;
  pitch: number;
  /** отдача от 0 до 1 */
  kick: number;
  aiming: boolean;
  /** с какого расстояния предпочитает стрелять */
  prefer: number;
  /** секунд до следующего взгляда */
  watch: number;
  sight: boolean;
  /** сколько секунд не видит игрока */
  lost: number;
  ready: number;
  cooldown: number;
  goal: number[] | null;
  stuck: number;
  down: boolean;
  side: number;
  age: number;
  scan: number;
  /** другой игрок, за которым гонится, null: свой */
  rival: number | null;
}

export const createCop = (slot: number, { x, y, height }: LastSeen, player: { x: number; y: number }): Cop => ({
  slot, number: slot + 1, health: 100, x, y, height, yaw: Math.atan2(player.x - x, player.y - y), phase: Math.random() * 6, pace: 0, pitch: 0, kick: 0, aiming: false,
  prefer: between(8, 17), watch: Math.random() * 0.3, sight: false, lost: Infinity, ready: 0, cooldown: 0, goal: null, stuck: 0, down: false, side: randomSide(), age: 0, scan: 0, rival: null,
});
