import type { Catalog, Goal, Start } from './course.js';
import type { RaceEvent } from '../src/race/messages.ts';
export const CAPACITY:6;
export const radius:30;
export function prepareRaceCore():Promise<void>;
export function installRaceCore(module:WebAssembly.Module):void;
interface Course {start:Start;goal:Goal}
export function drawCourse(catalog:Catalog,previous?:Course,random?:()=>number):Course;
export interface Member {id:number;name?:string;send(message:RaceEvent):void}
export function createRoom(code:string,catalog:Catalog,random?:()=>number,saved?:object): {
  join(member:Member,now:number):void;
  leave(member:Member,now:number):void;
  step(now:number):void;
  tell(now:number):void;
  receive(member:Member,action:object,now:number):void;
};
