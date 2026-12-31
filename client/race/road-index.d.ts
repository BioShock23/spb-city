export interface RoadIndex {
  bytes:ArrayBuffer;
  segments:number;
  surface(x:number,y:number,height:number):{id:number;clearance:number;dx:number;dy:number}|undefined;
}
interface Road {
  points:ArrayLike<number>; roadClass:number; w:number; z?:ArrayLike<number>|null;
  laneCount?:number;
  rules?:{direction?:number|null;forward?:number|null;lines?:{inset?:number}|null}|null;
}
export function compileRoads(roads:readonly Road[]):ArrayBuffer;
export function openRoads(bytes:ArrayBuffer):RoadIndex;
