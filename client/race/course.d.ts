import type { GridSlot } from '../src/engine/page/race/mode.ts';
import type { RoadIndex } from './road-index.js';
export interface Goal { x:number; y:number; label:string; grid?:GridSlot[] }
export interface Start extends Goal { grid:GridSlot[] }
export interface Catalog { goals:Goal[]; starts:Start[]; roads:RoadIndex }
export function loadCourses(): Catalog & {connected:number};
export {CAPACITY, drawCourse, radius} from './round.js';
