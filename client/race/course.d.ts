import type { GridSlot } from '../src/race/mode.ts';

export interface Goal { x:number; y:number; label:string; grid?:GridSlot[] }
export function loadCourses(): {
  goals: Goal[];
  starts: Goal[];
  connected: number;
  roads: { bytes: ArrayBuffer };
};
