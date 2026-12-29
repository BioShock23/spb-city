import type { Road } from '../city/decode/roads-and-water.ts';
import type { RoadTrack } from './road-render.ts';
import type { RoadRules } from './road-traffic.ts';

/** правила дороги с известным направлением и числом полос */
type LaneRules = RoadRules & { direction: number; forward: number; backward: number };

/** открытый кусок разметки: от, до, вид разрыва перед ним и после: 1 переход, 2 перекрёсток */
export type RoadRun = [from: number, to: number, before: number, after: number | false];

/** разрыв разметки: от, до, вид */
type PaintGap = [from: number, to: number, kind: number];

/** стоит ли в точке перекрёсток */
export type JunctionTest = (x: number, y: number) => unknown;

/** кладёт полосу краски; axis: линия шва, если разделитель общий с соседней дорогой */
export type StripPainter = (quad: number[][], road: Road, kind: string, role: string, axis?: number[][]) => void;

/** шов с соседней дорогой: двойной ли и сдвиг от оси по расстоянию */
interface SharedSeam {
  double: boolean;
  at(along: number): number;
}


// Divider geometry in the worker's (east, north, elevation) frame. Distances
// refer to the entire polyline, so a gap can span several short segments.
export function roadLines() {
  function sections(road: Road, track: RoadTrack, junction: JunctionTest, crossings: number[][]): RoadRun[] {
    const {distances:s, length} = track;
    const {points: p, rules} = road;
    const gaps: PaintGap[] = [];
    for (let i=0; i<s.length; i++) {
      const x=p[2*i], y=p[2*i+1];
      if (!junction(x,y)) continue;
      const node = rules!.nodes.find((n) => n.x === x && n.y === y);
      const radius = Math.max(road.w/2+3, rules!.lines!.gaps?.[node?.id!] || 0);
      gaps.push([s[i]-radius,s[i]+radius,2]);
    }
    for (const [x,y,radius=3] of crossings) {
      for (let i=1; i<s.length; i++) {
        const j=2*i, dx=p[j]-p[j-2], dy=p[j+1]-p[j-1], len=s[i]-s[i-1];
        if (!len) continue;
        const u=(x-p[j-2])*dx/len + (y-p[j-1])*dy/len;
        if (u < -radius || u > len+radius || Math.abs((x-p[j-2])*dy-(y-p[j-1])*dx) > 1.5*len) continue;
        const at=s[i-1]+u;
        gaps.push([at-radius,at+radius,1]);
      }
    }
    gaps.sort((a,b) => a[0]-b[0]);
    // Merge overlapping gaps first. Only a junction (2) can justify
    // separating a turn pocket. A standalone zebra (1) just cuts the line.
    const merged: PaintGap[]=[];
    for (const gap of gaps) {
      const last=merged.at(-1);
      if (!last || gap[0]>last[1]) merged.push(gap);
      else {
        last[1]=Math.max(last[1],gap[1]);
        last[2]=Math.max(last[2],gap[2]);
      }
    }
    let start=0, afterGap=0;
    const runs: RoadRun[]=[];
    for (const [lo,hi,kind] of merged) {
      if (lo>start) runs.push([start,Math.min(length,lo),afterGap,kind]);
      start=Math.max(start,hi);
      afterGap=kind;
    }
    if (start<length) runs.push([start,length,afterGap,false]);
    return runs;
  }

  // At most one estimated separator between a dedicated turning group
  // and a through lane. turn:lanes reads from the driver's left.
  function pocket({turnForward,turnBackward,direction,psvForward,psvBackward,lines}: RoadRules,count: number) {
    const turns=direction!>0 ? turnForward : turnBackward;
    if (!turns) {
      // Keep an existing boundary beside a designated rightmost PSV
      // lane. Neither width nor total bus lane count identifies its side.
      const reserved=direction!>0 ? psvForward : psvBackward;
      return reserved===1 && count>=4 && !lines!.innerEdge && !lines!.partialPair && lines!.inset==null ? 1 : 0;
    }
    const lanes=turns.split('|').map((s: string)=>s.split(';').map((t: string)=>t.trim()));
    if (lanes.length!==count) return 0;
    for (const side of ['left','right']) {
      const left=side==='left', step=left ? 1 : -1;
      let i=left ? 0 : count-1;
      while (lanes[i]?.every((t: string)=>t===side || t==='slight_'+side || t==='sharp_'+side)) i+=step;
      if (!lanes[i]?.includes('through')) continue;
      const j=left ? i : i+1;
      if (j>0 && j<count) return count-j;
    }
    return 0;
  }

  // Offset each endpoint along the shared normal at a bend. Adjacent
  // segments meet exactly. Bound the join at a hairpin.
  function edge(road: Road, track: RoadTrack, i: number, offset: number) {
    const {points: p,z}=road, s=track.distances;
    const dir = (k: number) => {
      const n=s[k+1]-s[k] || 1;
      return [(p[2*k+2]-p[2*k])/n,(p[2*k+3]-p[2*k+1])/n];
    };
    const [a,b]=dir(Math.max(0,i-1)), [c,d]=dir(Math.min(i,s.length-2));
    const scale=offset/Math.max(.7,1+a*c+b*d);
    return [p[2*i]-(b+d)*scale,p[2*i+1]+(a+c)*scale,z?.[i] || 0];
  }

  function draw(road: Road,track: RoadTrack,junction: JunctionTest,crossings: number[][],paint: StripPainter,peerRuns: (peer: number) => RoadRun[]) {
    const {direction,forward,backward,lines}=road.rules as LaneRules;
    if (!lines || lines.unmarked || forward == null) return;
    const runs=sections(road,track,junction,crossings);
    const s=track.distances, pitch=(road.w-(lines.inset || 0))/(forward+backward);
    const center=forward*pitch-road.w/2;
    function stripe(offset: number,lo: number,hi: number,dashed=false,half=dashed ? .075 : .1,role='center',shared?: SharedSeam) {
      if (hi-lo < .05) return;
      for (let i=1; i<s.length && s[i-1]<hi; i++) {
        const a=Math.max(s[i-1],lo), b=Math.min(s[i],hi);
        if (b<=a) continue;
        const offsets=[offset-half,offset+half];
        if (role==='center' && lines!.center==='double') offsets.push(center);
        if (shared?.double) offsets.push(0);
        const sides=offsets.map((off) => {
          // A peer segment may cover only a small fraction of this one.
          // Evaluate the fitted offset at the clipped station, never
          // extrapolate the peer's taper past its endpoints.
          const x=edge(road,track,i-1,shared ? 1 : off), y=edge(road,track,i,shared ? 1 : off);
          return (pos: number) => {
            const t=(pos-s[i-1])/(s[i]-s[i-1]);
            const point=x.map((v,k) => v+(y[k]-v)*t);
            if (shared) {
              const delta=off+shared.at(pos);
              for (let k=0;k<2;k++) {
                const j=2*i+k, axis=road.points[j-2]+(road.points[j]-road.points[j-2])*t;
                point[k]=axis+(point[k]-axis)*delta;
              }
            }
            return point;
          };
        });
        const quad=(u: number,v: number) => paint([sides[0](u),sides[0](v),sides[1](v),sides[1](u)],
          road,dashed ? 'dash' : 'solid',role,sides[2] && [sides[2](u),sides[2](v)]);
        // Use the same dash phase across bends and tile boundaries.
        if (!dashed) {
          // A quad belongs to the tile containing its first vertex. A
          // distant crossing can change a/b on just one side of the seam.
          // Subdivide the original segment first, then intersect each
          // fixed interval with the open run in this tile.
          const base=s[i-1], length=s[i]-base;
          const step=length/Math.ceil(length/(road.isBridge ? 2.2 : 16));
          for (let j=Math.floor((a-base)/step);base+j*step<b;j++) {
            const u=Math.max(a,base+j*step), v=Math.min(b,base+(j+1)*step);
            if (v-u>.001) quad(u,v);
          }
        }
        else for (let k=Math.floor(a/12)*12; k<b; k+=12) {
          // Reject isolated flecks, not a short piece of a full dash
          // continuing on the next segment through a bend.
          if (k+4>a && Math.min(hi,k+4)-Math.max(lo,k)>=.75)
            quad(Math.max(a,k),Math.min(b,k+4));
        }
      }
    }
    const boundary=lines.approach ? pocket(road.rules!,forward+backward) : 0;
    const stops=boundary ? runs.flatMap(([lo,hi,left,right])=>
      direction>0 ? (right===2 ? [hi] : []) : (left===2 ? [lo] : [])) : [];
    // Intersect both polylines' open runs. A side street or zebra mapped
    // only on the opposite way must still interrupt the shared divider.
    for (const [peer,u,v,m,n,l,h,double] of lines.seams || []) {
      const local=(t: number)=>u+(t-m)*(v-u)/(n-m);
      const shared={double,at:(t: number)=>direction*(road.w/2-l-(h-l)*(t-u)/(v-u))};
      for (const [start,end] of peerRuns(peer)) {
        const x=local(start),y=local(end);
        for (const [a,b] of runs) {
          const lo=Math.max(a,u,Math.min(x,y)),hi=Math.min(b,v,Math.max(x,y));
          if (hi-lo<.25) continue;
          if (double) {
            stripe(-.17,lo,hi,false,.08,'sharedDouble',shared);
            stripe(.17,lo,hi,false,.08,'sharedDouble',shared);
          } else stripe(0,lo,hi,false,.1,'sharedSingle',shared);
        }
      }
    }
    for (const [lo,hi,leftGap,rightGap] of runs) {
      // Avoid isolated paint chips between overlapping intersection setbacks.
      // Apply this only to inferred approaches, never explicit change masks.
      if (hi-lo<5 && (lines.approach || lines.center==='approach') && !lines.f && !lines.b) continue;
      if (lines.center === 'double') {
        stripe(center-.17,lo,hi,false,.08);
        stripe(center+.17,lo,hi,false,.08);
      } else if (lines.center === 'noPassing' || lines.center === 'contraflow') stripe(center,lo,hi);
      else if (lines.center === 'approach') {
        const endLeft=leftGap ? Math.min(lo+20,hi) : lo;
        const startRight=rightGap ? Math.max(endLeft,hi-20) : hi;
        stripe(center,lo,endLeft);
        stripe(center,endLeft,startRight,true);
        stripe(center,startRight,hi);
      } else if (forward && backward) stripe(center,lo,hi,true);

      // Move only the shader's ordinary separators into the clipped pass.
      // The centre and explicit change tags already own their boundaries.
      if (road.clipDashes && !lines.approach && !lines.f && !lines.b) {
        for (let k=1;k<forward+backward;k++)
          if (k!==forward) stripe(k*pitch-road.w/2,lo,hi,true,.075,'lane');
      }

      if (lines.innerEdge) stripe(direction*(road.w/2-.2),lo,hi,false,.1,'edge');
      if (lines.approach) {
        // A zebra can interrupt a turn pocket, but never start one.
        const stop=direction>0 ? stops.find((x)=>x>=hi) : stops.findLast((x)=>x<=lo);
        const a=direction<0 && stop!=null ? Math.max(lo,Math.min(stop+25,hi)) : lo;
        const b=direction>0 && stop!=null ? Math.min(hi,Math.max(lo,stop-25)) : hi;
        for (let k=1; k<forward+backward; k++) {
          const offset=direction>0 ? k*pitch-road.w/2 : road.w/2-(backward-k)*pitch;
          if ((direction>0 ? k : backward-k)!==boundary) {
            stripe(offset,lo,hi,true);
            continue;
          }
          stripe(offset,lo,a,false,.1,'approach');
          stripe(offset,a,b,true);
          stripe(offset,b,hi,false,.1,'approach');
        }
      }

      // With an asymmetric ban, put the solid stripe on the restricted side.
      if (!lines.f && !lines.b) continue;
      for (const d of [1,-1]) {
        const flags=d>0 ? lines.f : lines.b;
        const n=d>0 ? forward : backward;
        for (let i=0; i<n-1; i++) {
          const offset=d*((i+1)*pitch-road.w/2), mask=flags?.[i] || 0;
          if (mask===1 || mask===2) {
            const side=d*(mask===1 ? -.17 : .17);
            stripe(offset+side,lo,hi,false,.1,'change');
            stripe(offset-side,lo,hi,true,.075,'change');
          } else stripe(offset,lo,hi,mask===0,mask ? .1 : .075,'change');
        }
      }
    }
  }
  return {draw,sections};
}
