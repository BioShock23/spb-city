import type { GridSlot } from '../engine/page/race/mode.ts';

export interface Point { x:number; y:number }
export interface Finish extends Point { radius:number }
export interface Pose extends GridSlot { vx:number; vy:number; spin:number }
export interface Pilot {
  id:number; name:string; ready:boolean; racing:boolean; loaded:boolean; done:boolean; model:number;
}
export interface RaceState {
  type:'state'; code:string; round:number; now:number;
  phase:'lobby'|'loading'|'countdown'|'running'|'results';
  players:Pilot[];
  places:{id:number; name:string; place?:number; ms?:number; reason?:'timeout'|'invalid'|'left'}[];
  slot:GridSlot|null; startAt:number|null; deadline:number|null;
  start?:string; goal?:string; origin?:Point; finish?:Finish;
  traffic?:Point & {yaw:number;seed:number};
  recovery?:{seq:number;pose:Pose;resumeAt:number};
}
export interface Frame { type:'frame'; round:number; now:number; cars:(Pose & {id:number})[] }
export type Notice = {type:'notice';text:string};
export type RaceEvent = RaceState | Frame | Notice | {type:'welcome';id:number;now:number} | {type:'pong';sent:number;now:number};
export interface Move extends Pose {
  type:'move'; round:number; mode:'car'; ack?:number; via?:number[][];
}
export type Command = Move | {type:'ready';round:number;value:boolean;model:number} |
  {type:'loaded';round:number;blocked:boolean} | {type:'ping';sent:number} |
  {type:'join';version:1;code:string;name?:string} | {type:'leave'|'poll'};

export interface RaceSocket {
  readyState:number; bufferedAmount:number;
  send(data:string):void; close():void;
  onmessage?(event:{data:string}):void;
  onopen?():void;
  onclose?(event?:{reason?:string}):void;
}
