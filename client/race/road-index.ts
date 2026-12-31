// The same compact index is used in practice, the local host and the Site.
// A 128 m cell lists offsets into the road segments touching it, including
// their full width. Coordinates are in the same frame as the driving model.
export interface RoadHit { id: number; clearance: number; dx: number; dy: number }
export interface RoadIndex {
  bytes: ArrayBuffer;
  segments: number;
  surface(x: number, y: number, height: number): RoadHit | undefined;
}
interface IndexedRoad {
  points: ArrayLike<number>; roadClass: number; w: number; z?: ArrayLike<number> | null;
  laneCount?: number;
  rules?: { direction?: number | null; forward?: number | null; lines?: { inset?: number } | null } | null;
}

const side = 320;
const cell = (x: number) => Math.floor(x/128) + side/2;
const header = 2;
const stride = 5; // 32-bit words

export function compileRoads(roads: readonly IndexedRoad[]): ArrayBuffer {
  const tiles: (number[] | undefined)[] = Array(side*side);
  const rows: number[] = [];
  let links = 0;
  for (const [id, road] of roads.entries()) {
    if (road.roadClass > 4 && !(road.rules?.forward != null && (road.laneCount ?? 0) > 1)) continue;
    const {points:p, z, rules} = road;
    // Paired carriageways can each include part of the central reservation.
    const inset = rules?.lines?.inset || 0;
    const radius = (road.w-inset)/2;
    const shift = (rules?.direction || 0)*inset/2;
    for (let i=0; i+3<p.length; i+=2) {
      const dx = p[i+2]-p[i], dy = p[i+3]-p[i+1];
      const length = Math.hypot(dx,dy);
      if (length < .1) continue;
      const x = p[i]+shift*dy/length, y = p[i+1]-shift*dx/length;
      const lo = cell(Math.min(x,x+dx)-radius-.1), hi = cell(Math.max(x,x+dx)+radius+.1);
      const bottom = cell(Math.min(y,y+dy)-radius-.1), top = cell(Math.max(y,y+dy)+radius+.1);
      const a = z?.[i/2] || 0, b = z?.[i/2+1] || 0;
      if (lo<0 || bottom<0 || hi>=side || top>=side || id>=65536 || Math.max(Math.abs(dx),Math.abs(dy))>3276 ||
          !(radius>0 && radius<327) || Math.max(Math.abs(a),Math.abs(b))>327) throw Error('Road index range: '+id);
      for (let j=bottom;j<=top;j++) for (let k=lo;k<=hi;k++) {
        (tiles[j*side+k] ??= []).push(rows.length);
        links++;
      }
      rows.push(Math.round(100*x),Math.round(100*y),
        (Math.round(10*dx)&65535) | Math.round(10*dy)<<16,
        (Math.round(100*a)&65535) | Math.round(100*b)<<16,
        Math.round(200*radius) | id<<16);
    }
  }
  const start = header+tiles.length+1;
  const data = new Uint32Array(start+links+rows.length);
  data[0] = 0x524f4144;
  data[1] = start+links;
  let ptr=start;
  for (let i=0;i<tiles.length;i++) {
    data[i+header] = ptr;
    for (const row of tiles[i] ?? []) data[ptr++] = data[1]+row;
  }
  data[header+tiles.length] = ptr;
  data.set(rows,ptr);
  return data.buffer;
}

export function openRoads(bytes: ArrayBuffer): RoadIndex {
  const data = new Uint32Array(bytes);
  if (data[0] !== 0x524f4144 || data[1] >= data.length || (data.length-data[1])%stride) throw Error('Invalid road data');
  function surface(x: number, y: number, height: number) {
    const col = cell(x), row = cell(y);
    if (col<0 || row<0 || col>=side || row>=side) return;
    const i = header+col+row*side;
    let score = -Infinity, hit: RoadHit | undefined;
    for (let j=data[i];j<data[i+1];j++) {
      const n = data[j];
      const ax=x-(data[n]|0)/100, ay=y-(data[n+1]|0)/100;
      const dx=(data[n+2]<<16>>16)/10, dy=(data[n+2]>>16)/10;
      const t = Math.max(0, Math.min(1,(ax*dx+ay*dy)/(dx*dx+dy*dy)));
      const r=(data[n+4]&65535)/200;
      const d2=(ax-t*dx)**2+(ay-t*dy)**2;
      if (d2>r*r) continue;
      const z=((1-t)*(data[n+3]<<16>>16)+t*(data[n+3]>>16))/100+.15;
      const rise=Math.abs(z-height);
      if (rise>1.3) continue;
      const clearance=r-Math.sqrt(d2);
      if (clearance - 3*rise <= score) continue;
      score=clearance - 3*rise;
      hit={id:data[n+4]>>>16, clearance, dx, dy};
    }
    return hit;
  }
  return {bytes, surface, segments:(data.length-data[1])/stride};
}
