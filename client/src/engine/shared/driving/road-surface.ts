import type { City } from '../city/decode.ts';
import type { Road } from '../city/decode/roads-and-water.ts';
import type { VehicleProfile } from './vehicles.ts';

/** узел сети: разброс высот, сколько дорог, проходящая насквозь и первая из сходящихся концами */
interface RoadNode {
  min: number;
  max: number;
  count: number;
  through?: { road: Road; j: number };
  arm?: { road: Road; j: number; x: number; y: number; length: number };
}

/** разведённый Дворцовый мост: концы оси, длина и где начинаются и кончаются крылья */
export interface RaisedBridge {
  startBank: number[];
  endBank: number[];
  bridgeLength: number;
  leafStart: number;
  leafEnd: number;
}

/** дорога с высотами по точкам */
type SlopedRoad = Road & { z: Float32Array };

/** что машина знает о своём месте на дороге */
interface GroundedCar {
  x: number;
  y: number;
  /** курс */
  a: number;
  /** высота земли */
  g: number;
  slopePitch: number;
  slopeRoll: number;
}


// Runs after the game's hand-built bridge profiles, before either bundle
// indexes roads. Keep every XY and point index (routing, kerbs, markings).
export function smoothRoads(roads: Road[]) {
  const profiles = roads.filter((r) => r.z && r.roadClass < 6 && !r.own && !r.in && !r.trackLift) as SlopedRoad[];
  const nodes = new Map<number, RoadNode>(), links: {road: SlopedRoad; distance: number[]}[] = [];
  const key = (p: ArrayLike<number>, j: number) => p[2*j] * 262144 + p[2*j+1];
  for (const {points: p,z} of profiles) {
    for (let j = 0; j < z.length; j++) {
      const k = key(p,j);
      const node = nodes.get(k);
      if (node) {
        node.min = Math.min(node.min, z[j]);
        node.max = Math.max(node.max, z[j]);
        node.count++;
      } else nodes.set(k, {min:z[j], max:z[j], count:1});
    }
  }
  for (const {points: p,z,roadClass: c} of roads) {
    if (z || c > 5) continue;
    for (let j = 0; j < p.length/2; j++) {
      const node = nodes.get(key(p,j));
      if (node && node.max <= .201) {
        node.min = 0;
        node.count++;
      }
    }
  }
  for (const road of profiles) {
    const {points: p,z,isBridge: br} = road;
    const raw = z.slice();
    const last = z.length-1;
    for (let j = 0; j < z.length; j++) {
      const node = nodes.get(key(p,j))!;
      // Weld only within one 20 cm source step. Two roads at the same
      // coordinates may actually be several storeys apart.
      if (node.count < 2 || node.max - node.min > .201) continue;
      z[j] = raw[j] = node.min === 0 ? 0 : (node.min + node.max) / 2;
      if (!br && j>0 && j<last && node.count===2) node.through = {road,j};
      // Match the two end cross-sections at elevated elbows. Each arm
      // points away from the node, so their difference bisects the turn.
      if (!br && !road.bord && z[j] >= .31 && node.count === 2 && (j===0 || j===last)) {
        const k = j ? j-1 : 1;
        const dx = p[2*k]-p[2*j], dy = p[2*k+1]-p[2*j+1], length = Math.hypot(dx,dy);
        if (!length) continue;
        const x = dx/length, y = dy/length, other = node.arm;
        if (!other) node.arm = {road,j,x,y,length};
        else if (road !== other.road && road.w === other.road.w) {
          const u = x-other.x, v = y-other.y, n = Math.hypot(u,v);
          // A rotated corner must not reach past the next cross-section.
          const inset = road.w/2*Math.sqrt(Math.max(0,1-n*n/4));
          if (n < 1.3 || Math.min(length,other.length) <= inset) continue;
          (road.joins ??= {})[j] = j ? [v/n,-u/n] : [-v/n,u/n];
          (other.road.joins ??= {})[other.j] = other.j ? [-v/n,u/n] : [v/n,-u/n];
        }
      }
    }
    // A short junction link can dip below both intersecting pavements
    // (Belgradskaya at Salova). Keep the junctions and real bridge arches.
    if (!br && last > 1 && nodes.get(key(p,0))!.count > 1 && nodes.get(key(p,last))!.count > 1 &&
        Math.min(z[0],z[last]) - Math.min(...z) > .201 && Math.min(...z) > 0) {
      const distance = [0];
      for (let j = 1; j <= last; j++) {
        if (j < last && nodes.get(key(p,j))!.count > 1) break;
        distance.push(distance[j-1] + Math.hypot(p[2*j]-p[2*j-2],p[2*j+1]-p[2*j-1]));
      }
      if (distance[last] > 0 && distance[last] < 20) {
        links.push({road,distance});
        continue;
      }
    }
    for (let j = 1; j < last; j++) {
      if (!raw[j] || nodes.get(key(p,j))!.count > 1) continue;
      const x = p[2*j], y = p[2*j+1];
      const a = Math.hypot(x-p[2*j-2], y-p[2*j-1]);
      const b = Math.hypot(x-p[2*j+2], y-p[2*j+3]);
      if (!a || !b) continue;
      // Dequantise towards the chord at the actual distance along the
      // road. A constant grade is unchanged even on irregular samples.
      const chord = (raw[j-1]*b + raw[j+1]*a) / (a+b);
      const target = raw[j] + .45 * (chord-raw[j]);
      const lo = Math.max(raw[j]-.1, raw[j-1]-.08*a, raw[j+1]-.08*b);
      const hi = Math.min(raw[j]+.1, raw[j-1]+.08*a, raw[j+1]+.08*b);
      // When both grades cannot fit within 8%, minimise the steeper one,
      // still respecting the half-step limit and fixed junction heights.
      z[j] = lo <= hi ? Math.max(lo, Math.min(hi,target))
        : Math.max(raw[j]-.1, Math.min(raw[j]+.1,chord));
    }
  }
  // Follow the through street's grade while the two strips overlap at
  // a fork, then blend back to the link over one carriageway width.
  for (const {road:{points: p,z,w},distance} of links) {
    const last = z.length-1;
    for (let j = 1; j < last; j++) {
      const chord = z[0] + (z[last]-z[0])*distance[j]/distance[last];
      z[j] = chord;
      for (const end of [0,last]) {
        const through = nodes.get(key(p,end))!.through;
        if (!through) continue;
        const {road:r,j:k} = through;
        const dx = p[2*j]-p[2*end], dy = p[2*j+1]-p[2*end+1];
        for (const i of [k-1,k+1]) {
          const u = r.points[2*i]-p[2*end], v = r.points[2*i+1]-p[2*end+1];
          const f = (dx*u+dy*v)/(u*u+v*v);
          if (!(f>0 && f<=1)) continue;
          const lateral = Math.hypot(dx-u*f,dy-v*f);
          // zl extends the pavement 1.7 m past the edge at non-bridge junctions.
          const weight = Math.max(0, Math.min(1, 1-(lateral-r.w/2-1.7)/w));
          z[j] += weight*(z[end]+f*(r.z![i]-z[end])-z[j]);
        }
      }
    }
  }
}

// BF stores ground .15 m above the road datum. Index whole segments with
// their shoulders, including diagonal tile neighbours. Flat streets still
// use the original land/water mask.
export function roadSurface(city: City, edge?: (x: number, y: number, height: number) => number) {
  const cells = new Map<number, (Road | number)[]>();
  const cell = (v: number) => Math.floor(v/32);
  const reach = (road: Road) => road.w/2 + (road.own ? .5 : road.isOverWater ? 2.1 : .9);
  const palace = city.names.indexOf('Дворцовый мост') + 1;
  for (const road of city.roads) {
    const {points: p,isBridge: br,z} = road;
    if (!br && !z) continue;
    const radius = reach(road);
    for (let j = 0; j < p.length-2; j+=2) {
      const x = p[j], y = p[j+1], u = p[j+2], v = p[j+3];
      if (x === u && y === v) continue;
      for (let i = cell(Math.min(x,u)-radius); i <= cell(Math.max(x,u)+radius); i++) {
        for (let k = cell(Math.min(y,v)-radius); k <= cell(Math.max(y,v)+radius); k++) {
          const key = i*8192+k;
          let list = cells.get(key);
          if (!list) cells.set(key, list = []);
          list.push(road,j);
        }
      }
    }
  }
  return function ground(x: number,y: number,level: number,water: (x: number, y: number) => unknown,raised: RaisedBridge | null | undefined) {
    const list = cells.get(cell(x)*8192 + cell(y));
    let best = Infinity, surface: number | null = null, second = Infinity, adjacent: number | null | undefined;
    for (let i = 0; list && i < list.length;) {
      // Pick the nearest projection per polyline first. A wider bridge
      // can overlap several of its own segments in a single wheel query.
      const road = list[i] as Road, {points: p,z} = road;
      const half = road.w/2, radius = reach(road);
      let nearest = radius*radius, height: number | null = null, overrun = 0, end: number | null | undefined;
      do {
        const j = list[i+1] as number;
        i += 2;
        const u = p[j+2]-p[j], v = p[j+3]-p[j+1];
        const a = x-p[j], b = y-p[j+1];
        const length2 = u*u+v*v, along = (a*u+b*v)/length2;
        const t = Math.max(0, Math.min(1, along));
        const dx = a-t*u, dy = b-t*v;
        const d2 = dx*dx+dy*dy;
        if (d2 >= nearest) continue;
        nearest = d2;
        end = j === 0 && along < 0 ? 0 : j+4 === p.length && along > 1 ? j/2+1 : null;
        overrun = end === null ? 0 : Math.abs(along-t) * Math.sqrt(length2);
        height = z ? z[j/2] + t*(z[j/2+1]-z[j/2]) : 0;
      } while (list[i] === road);
      if (height === null || overrun > .25 && height > 0 && !road.joins?.[end!]) continue;
      if (raised && palace && road.nameIndex === palace) {
        const {startBank: A,endBank: B,bridgeLength: L,leafStart: c0,leafEnd: c1} = raised;
        const at = ((x-A[0])*(B[0]-A[0])+(y-A[1])*(B[1]-A[1]))/L;
        if (at > c0 && at < c1) continue;
      }
      if (edge && road.isBridge && road.isOverWater && road.roadClass && !(road.peakHeight! > 2.7))
        height = edge(x,y,height);
      const rise = Math.abs(height+.15-level);
      if (rise > .78) continue;
      // A neighbouring sidewalk or an overlapping ramp must not lift
      // the wheels off the current carriageway. Prefer a continuous level.
      const vertical = .25*rise + 3*Math.max(0,rise-.15);
      const score = vertical + .4*overrun + Math.sqrt(nearest)/half + (road.roadClass === 6 ? 2 : 0);
      if (score < best) {
        second = best;
        adjacent = surface;
        best = score;
        surface = height+.15;
      } else if (score < second) {
        second = score;
        adjacent = height+.15;
      }
    }
    // Cross-fade nearly equal candidates within a single source height
    // step at a junction, never between the decks of an overpass.
    if (second-best < .4) {
      const delta = adjacent!-surface!;
      const blend = Math.min(1, Math.max(0, (.2-Math.abs(delta))/.05));
      return surface! + delta*blend*(.5-(second-best)/.8);
    }
    return surface ?? (water(x,y) ? null : .15);
  };
}

// Fit a plane to the tyre patches in vehicle space. Sampling at the actual
// wheelbase rounds the break in grade at a crest without a speed-dependent
// trailing height error. The same pitch supplies gravity and the renderer.
export function followRoad(car: GroundedCar, profile: VehicleProfile, ground: (x: number, y: number, maxHeight: number) => number | null) {
  const s = Math.sin(car.a), c = Math.cos(car.a);
  const center = ground(car.x,car.y,car.g+.35);
  if (center == null || Math.abs(center-car.g) > .78) return;
  const wheel = ([side,along]: readonly number[]) => {
    const h = ground(car.x+s*along+c*side, car.y+c*along-s*side, center+.35);
    // At diverging ramps a single tyre can project onto the other deck.
    // Reject a sample steeper than the car's maximum supported incline.
    return h != null && Math.abs(h-center) > .15*Math.hypot(side,along) ? center : h;
  };
  const [fr,fl,rr,rl] = profile.wheels.map(wheel);
  if (fr == null || fl == null || rr == null || rl == null) return;
  const front = (fr+fl)/2, rear = (rr+rl)/2;
  const pitch = (front-rear)/profile.wheelbase;
  const bank = ((fr-fl)/profile.frontTrack + (rr-rl)/profile.rearTrack)/2;
  car.g = (center + rear - pitch*profile.rear)/2;
  car.slopePitch = Math.max(-.15, Math.min(.15, Math.atan(pitch)));
  car.slopeRoll = Math.max(-.15, Math.min(.15, Math.atan(bank)));
}
