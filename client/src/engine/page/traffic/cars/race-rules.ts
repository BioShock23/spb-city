import type { TrafficCar } from './car-record.ts';
import type { Junction } from './junction-approach.ts';
import type { CarPath } from './path-geometry.ts';
import type { GraphArc } from './road-nodes.ts';
import type { Road } from '../../../shared/city/decode/roads-and-water.ts';

// The sign catalogue stores the centreline point and the travel bearing
// measured counterclockwise from east. Only use controls on this approach.
const limits = new WeakMap<CarPath, {priority: string|null; speed:number}>();
function controls(lane: CarPath) {
  let rules = limits.get(lane);
  if (rules) return rules;
  rules = { priority:null, speed:Infinity };
  limits.set(lane,rules);
  const arc = lane.a;
  for (const [,x,y,,angle,type] of arc.r.controls?.signs ?? []) {
    const dx=Math.cos(angle), dy=Math.sin(angle);
    const along=(arc.to.x-x)*dx+(arc.to.y-y)*dy;
    const cross=(arc.to.x-x)*dy-(arc.to.y-y)*dx;
    if (along < -1 || along > arc.len+1 || Math.abs(cross)>5 ||
        (arc.to.x-arc.from.x)*dx+(arc.to.y-arc.from.y)*dy < .7*arc.len) continue;
    if (type.startsWith('speed')) {
      const kmh = Number(type.slice(5));
      if (kmh>0) rules.speed = Math.min(rules.speed, kmh/3.6);
    } else if (along <= 32 && (type==='stop' || type==='yield')) {
      rules.priority = type;
    }
  }
  return rules;
}

export function raceSpeed(lane: CarPath) {
  return controls(lane).speed;
}

export function respectPriority(car: TrafficCar, junction: Junction, lane: CarPath|undefined, time: number) {
  if (!lane || junction.hasTrafficLight) return;
  const control = controls(lane).priority;
  if (!control) return;
  junction.priority -= 6;
  if (control !== 'stop' || junction.distance < -.5) return;
  junction.stop = true;
  if (car.stoppingAt !== lane) {
    car.stoppingAt = lane;
    car.stoppedAt = null;
  }
  if (junction.distance < 2.4 && car.speed < .18) car.stoppedAt ??= time;
  if (car.stoppedAt == null || time-car.stoppedAt < .65) junction.red = 1;
}

// A few boulevards have two separately mapped one-way centre lines whose
// nominal road widths overlap. Keep the inner lane inside its markings but
// leave extra mirror clearance when the opposite carriageway runs alongside.
export function raceOffset(arc: GraphArc, lane: number, offset: number, nearby: () => Road[]) {
  const {r, direction:d, laneCount:n, edge:e} = arc;
  if (!r.isOneWay || n<2 || lane!==n-1 || offset*d<=0 || e.len<16) return offset;
  const room=Math.min(.65, r.w/n*.5-1.18);
  if (room<=0) return offset;
  const dx=arc.to.x-arc.from.x, dy=arc.to.y-arc.from.y;
  const len=Math.hypot(dx,dy);
  if (len<e.len*.9) return offset;
  const x=arc.from.x+dx/2, y=arc.from.y+dy/2;
  for (const other of nearby()) {
    if (other===r || !other.isOneWay || other.z || r.z) continue;
    const points=other.points;
    const dir=other.rules?.allowForward===false ? -1 : 1;
    for (let i=0;i<points.length-2;i+=2) {
      const px=points[i], py=points[i+1], vx=points[i+2]-px, vy=points[i+3]-py;
      const span=Math.hypot(vx,vy);
      if (span<2 || (vx*dx+vy*dy)*dir>-.96*span*len) continue;
      const along=((x-px)*vx+(y-py)*vy)/span;
      if (along<0 || along>span) continue;
      const separation=((x-px)*vy-(y-py)*vx)*dir/span;
      if (separation < -3 && -separation < (other.w+r.w)*.5)
        return offset-d*room;
    }
  }
  return offset;
}
