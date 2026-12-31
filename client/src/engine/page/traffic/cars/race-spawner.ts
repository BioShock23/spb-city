import { raceSpeed } from './race-rules.ts';
import { roadNet } from '../../../shared/driving/roads.ts';
import { lanesPerDirection } from '../lanes.ts';
import { samplePath } from './path-geometry.ts';
import { carSpeedByClass } from './car-record.ts';

import type { TrafficCar } from './car-record.ts';
import type { CarPath } from './path-geometry.ts';
import type { GraphEdge } from './road-nodes.ts';
import type { PlayerCarSpot } from '../cars.ts';
import type { RaceTraffic } from '../../../../race/mode.ts';
import type { Road } from '../../../shared/city/decode/roads-and-water.ts';
import type { SpawnerParts } from './spawner.ts';

type Candidate = {edge: GraphEdge; d:number; ln:number; s:number; gap:number; id:number; score:number};
type Parts = SpawnerParts & {
  isSpotClear: (world: SpawnerParts['world'], spot: number[], isBus:boolean) => boolean;
  safeStartSpeed: (cars:TrafficCar[], car:TrafficCar, lane:CarPath, s:number, road:Road) => number;
};

const { abs, sin, cos, hypot, min, max, floor, imul } = Math;
const radius = 420;
export const fleetLimit = 84;

// Per-lane and per-car streams, independent of the order in which clients
// load tiles, the renderer frame rate and unrelated Math.random calls.
function mix(v:number) {
  v = imul(v ^ (v >>> 16), 0x7feb352d);
  v = imul(v ^ (v >>> 15), 0x846ca68b);
  return (v ^ (v >>> 16)) >>> 0;
}
const fraction = (v:number) => mix(v) / 4294967296;
export function choice(car:TrafficCar, fallback:()=>number) {
  if (car.routeSeed == null) return fallback();
  car.routeSeed = (car.routeSeed + 0x9e3779b9) >>> 0;
  return fraction(car.routeSeed);
}

export const publicLane = (road:Road, dir:number, ln:number) =>
  !(((dir > 0 ? road.rules?.psvForward : road.rules?.psvBackward) ?? 0) & (1 << ln));

// Rush hour is tied to the street, not to the current driver's heading.
// At the grid the launch direction wins. Elsewhere flow towards the finish
// has larger gaps. Cross streets interpolate between the two profiles.
export function spacing(field:RaceTraffic, x:number, y:number, dx:number, dy:number, roadClass:number) {
  const gx = field.goal.x - x, gy = field.goal.y - y;
  const forward = dx * sin(field.yaw) + dy * cos(field.yaw);
  const alignment = hypot(x-field.x, y-field.y) < 280 && abs(forward) > .72
    ? forward : (gx*dx + gy*dy) / max(120, hypot(gx,gy));
  const laneGap = 54 + 26 * max(-1,min(1,alignment*1.6));
  return laneGap * [1.15, 1, 1.08, 1.65][roadClass];
}

export function raceSpawner({traffic, world, graph, laneOf, addCar, isSpotClear, safeStartSpeed}: Parts) {
  const { cars } = world;
  let candidates:Candidate[] = [], cursor = 0, build:Generator<void> | null = null, nextFrame = 0;
  const present = new Set<number>();

  // A group near one junction uses the same sampling centre and axes
  // even when a driver looks behind or a second car approaches head-on.
  const driverSpot = (): PlayerCarSpot => world.playerCar?.() ?? {
    x:world.player.x, y:world.player.y, g:world.player.g, a:world.player.yaw, speed:0,
  };
  function focus() {
    const local = driverSpot();
    if (!world.pilots) return local;
    let x=0, y=0, count=0, a;
    for (const p of world.pilots) {
      if (hypot(local.x-p.x,local.y-p.y)>245) continue;
      a ??= p.a;
      x+=p.x; y+=p.y; count++;
    }
    return count<2 ? local : {x:x/count,y:y/count,a:a!};
  }
  function* collect(field:RaceTraffic, frame:number) {
    const t = frame / 30;
    const cold = t < 2.5;
    const origin = cold ? field : focus();
    const x = origin.x, y = origin.y;
    const yaw = 'a' in origin ? origin.a : origin.yaw;
    const hx = sin(yaw), hy = cos(yaw);
    const picks: Candidate[] = [];
    // Only schedule likely positions here. Lane geometry, connectivity,
    // free space and braking are checked lazily for the chosen candidates.
    for (const road of world.roadsNearPlayer()) {
      yield;
      if (road.roadClass > 3 || road.w < 3 || world.isRoadShut(road)) continue;
      const bounds = road.bounds;
      if (bounds && (x + radius < bounds[0] || x - radius > bounds[2] ||
                     y + radius < bounds[1] || y - radius > bounds[3])) continue;
      const p = road.points;
      for (const edge of graph.roadEdges(road)) {
        const length = edge.len;
        if (length < 20) continue;
        const ax = p[2*edge.a], ay = p[2*edge.a+1], bx = p[2*edge.b], by = p[2*edge.b+1];
        if (abs(ax-x) > length+radius || abs(ay-y) > length+radius) continue;
        const norm = hypot(bx-ax,by-ay);
        if (!norm || norm < length * .6) continue;
        const dx = (bx-ax)/norm, dy = (by-ay)/norm;
        const cross = abs((ax-x)*dy - (ay-y)*dx);
        if (cross > radius + (length-norm)) continue;
        for (const d of roadNet.directions(road)) {
          const n = (d > 0 ? road.rules?.forward : road.rules?.backward) ?? lanesPerDirection(road);
          const gap = spacing(field,(ax+bx)/2,(ay+by)/2,dx*d,dy*d,road.roadClass);
          const speed = carSpeedByClass[road.roadClass] * .83;
          for (let ln=0; ln<n; ln++) {
            if (!publicLane(road,d,ln)) continue;
            const key = mix(field.seed ^ imul(road.index, 73856093) ^ imul(edge.a, 19349663) ^ imul(d*(ln+1), 83492791));
            const offset = fraction(key) + t * speed / gap;
            const lo = max(0, d > 0 ? (x-ax)*dx+(y-ay)*dy-radius : (bx-x)*dx+(by-y)*dy-radius);
            for (let i=Math.floor(lo/gap-offset); i+offset < length/gap+.15; i++) {
              const id = mix(key ^ imul(i, 0x9e3779b1));
              const s = (i+offset+.24*(fraction(id)-.5))*gap;
              if (s < 5 || s > length-5 || present.has(id)) continue;
              const u = d > 0 ? s/length : 1-s/length;
              const rx = ax+(bx-ax)*u-x, ry = ay+(by-ay)*u-y;
              const range = hypot(rx,ry);
              if (range > radius || range < (cold ? 40 : 88)) continue;
              const lateral = abs(rx*hy-ry*hx), ahead = rx*hx+ry*hy;
              if (!cold && !world.pilots && ahead > .35*range && range < 278) continue;
              // Prioritize longitudinal traffic without changing the flow
              // direction or moving already simulated cars to fill a gap.
              const score = range + min(190,lateral)*1.25 + max(0,-ahead)*.8 +
                (road.roadClass === 3 ? 100 : 0) + fraction(id+1)*42;
              picks.push({edge,d,ln,s,gap,id,score});
            }
          }
        }
      }
    }
    picks.sort((a,b) => a.score-b.score || a.id-b.id);
    candidates = picks;
    cursor = 0;
  }

  function canEnter(spot:number[], lane:CarPath, s:number, gap:number) {
    const [x,y,z,dx,dy] = spot;
    const field = traffic.race!;
    const driver = driverSpot();
    const origin = focus();
    if (hypot(x-origin.x,y-origin.y)>radius+8) return false;
    const cold = traffic.time < 2.5;
    if (cold && hypot(x-field.x,y-field.y) < 44) return false;
    for (const p of world.pilots ?? [driver]) {
      const dist = hypot(x-p.x,y-p.y);
      const ahead = (x-p.x)*sin(p.a)+(y-p.y)*cos(p.a);
      if (abs(p.g-z)<3 && dist < (cold ? 30 : ahead>.3*dist ? 270 : max(88, 18+2.25*hypot(p.speed,p.sideSpeed ?? 0)))) return false;
    }
    if (lane.stopLines.some(([stop])=> abs(stop-s)<6)) return false;
    for (const other of cars) {
      const along = (other.x-x)*dx + (other.y-y)*dy;
      if (abs(along) > gap*.7 || abs(other.z-z)>2.4) continue;
      const lateral = abs((other.x-x)*dy - (other.y-y)*dx);
      if (lateral < 2.7 && sin(other.yaw)*dx+cos(other.yaw)*dy > .78) return false;
    }
    return isSpotClear(world,spot,false);
  }

  function spawn({edge,d,ln,s,gap,id}: Candidate) {
    if (present.has(id) || world.isRoadShut(edge.r)) return false;
    const arc = graph.arcOf(edge,d);
    if (!arc.laneCount || graph.isDeadEndArc(arc)) return false;
    const lane = laneOf(arc,ln);
    if (lane.cluster || lane.len < 12) return false;
    const at = s * lane.len/edge.len;
    if (at < 4 || at > lane.len-5 || !canEnter(samplePath(lane,at),lane,at,gap)) return false;
    const car = addCar(lane,at,{ colorSeed:fraction(id+2), spawnId:id, routeSeed:id });
    car.speed = min(raceSpeed(lane),safeStartSpeed(cars,car,lane,at,edge.r));
    cars.push(car);
    present.add(id);
    return true;
  }

  function update() {
    const frame = traffic.frameCount;
    if (!build && frame >= nextFrame) {
      build = collect(traffic.race!,frame);
      nextFrame = frame+24;
    }
    for (let i=0; i<80 && build; i++) if (build.next().done) build = null;
    const cold = frame < 75;
    let queue = 0;
    for (const car of cars) if (car.stoppedTime>4 && !car.isWaitingLight) queue++;
    traffic.wantedCars = queue >= 12 && queue*3 >= cars.length ? cars.length : cold ? 72 : fleetLimit;
    let births = cold ? 6 : 2;
    for (let i=0; i<(cold ? 14 : 6) && births && cars.length < traffic.wantedCars && cursor<candidates.length; i++) {
      if (spawn(candidates[cursor++])) births--;
    }
  }

  function far(car:TrafficCar) {
    if (car.spawnId == null) return false;
    const driver = driverSpot();
    const distant = (p: PlayerCarSpot) => {
      const x=car.x-p.x, y=car.y-p.y, range=hypot(x,y);
      const yaw = p.a;
      const behind = x*sin(yaw)+y*cos(yaw)<-.35*range;
      return range>465 || (behind && range>225) || (range>170 && behind && (car.gone || car.stoppedTime>40));
    };
    if (!world.pilots) return distant(driver);
    let nearby = false;
    for (const p of world.pilots) {
      if (hypot(driver.x-p.x,driver.y-p.y) > 245) continue;
      nearby = true;
      if (!distant(p)) return false;
    }
    return nearby || distant(driver);
  }

  return {update,far,forget:(car:TrafficCar)=>car.spawnId!=null && present.delete(car.spawnId),reset() {
    present.clear(); candidates=[]; cursor=nextFrame=0; build=null;
  }};
}
