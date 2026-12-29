import type { Road } from '../city/decode/roads-and-water.ts';
import type { StripPainter } from './road-lines.ts';
import type { PaintMark, TramTrack } from './road-render.ts';
import type { Vec2, Vec3 } from '../math/vec3.ts';

/** отрезок на земле: начало, высота, конец, длина и направление; рядом то, чему он принадлежит */
interface Strip {
  x: number;
  y: number;
  h: number;
  a: number;
  b: number;
  len: number;
  dx: number;
  dy: number;
  dz: number;
  /** полуширина моста со своей разметкой */
  deck?: number;
  road?: Road;
  /** полуширина дороги */
  arm?: number;
  role?: string;
  /** кто проверял отрезок последним */
  seen?: Strip;
}

/** сдвиг края к соседней полосе: направление и величина */
interface EdgeFit {
  nx: number;
  ny: number;
  shift: number;
}

/** полоса краски в очереди: q четыре угла */
interface PaintStrip extends Strip {
  q: number[][];
  road: Road;
  kind: string;
  role: string;
  priority: number;
  double: boolean;
  start?: EdgeFit;
  end?: EdgeFit;
}

/** мост, который строится отдельной моделью: концы оси, полуширина, запас за концами */
export interface BridgeDeck {
  a: number[];
  b: number[];
  half: number;
  runout: number;
}


// Per-tile pass in the same east/north/height frame as the road decals.
// Both roads and tram paths extend 30 m beyond the tile. Short quads and
// stable priorities allow the owner of each piece to be decided *after*
// clipping, even if a different tile owns the competing piece.
export function roadStrips() {
  const decks=new WeakMap<Road, Strip[]>();
  function segment(x: number,y: number,h: number,a: number,b: number,z: number): Strip | null {
    const len=Math.hypot(a-x,b-y);
    if (len<.01) return null;
    return {x,y,h,a,b,len,dx:(a-x)/len,dy:(b-y)/len,dz:(z-h)/len};
  }

  // Interval on the candidate, measured in metres. Intersect the other
  // segment's longitudinal, lateral and height bounds in its local frame.
  function overlap(s: Strip,r: Strip,pad: number,width: number,side=0,height=.8): number[] | undefined {
    const x=s.x-r.x, y=s.y-r.y;
    const along=x*r.dx+y*r.dy, dot=s.dx*r.dx+s.dy*r.dy;
    let lo=0, hi=s.len;
    function bound(v: number,d: number,min: number,max: number) {
      if (Math.abs(d)<1e-8) return v>=min && v<=max;
      const a=(min-v)/d, b=(max-v)/d;
      lo=Math.max(lo,Math.min(a,b));
      hi=Math.min(hi,Math.max(a,b));
      return hi-lo>.001;
    }
    if (bound(along,dot,-pad,r.len+pad) &&
        bound(y*r.dx-x*r.dy,s.dy*r.dx-s.dx*r.dy,side-width,side+width) &&
        bound(s.h-r.h-along*r.dz,s.dz-dot*r.dz,-height,height)) return [lo,hi];
  }

  // A separately modelled deck already carries longitudinal paint in its
  // surface material. Project the same sampled height profile as the model
  // onto its own axis. Include the runout at each end, even where an
  // adjoining way has a different name. A road below must stay visible.
  function prepareDeck({a,b,half,runout}: BridgeDeck,source: Road | undefined) {
    if (!source?.z) return;
    const axis=segment(...(a as Vec2),0,...(b as Vec2),0);
    if (!axis) return;
    const {dx,dy,len}=axis, profile: number[][]=[], masks: Strip[]=[];
    for (let j=0;j<source.z.length;j++) {
      const s=(source.points[2*j]-a[0])*dx+(source.points[2*j+1]-a[1])*dy;
      profile.push([s,source.z[j]]);
    }
    profile.sort((p,q)=>p[0]-q[0]);
    if (!profile.length) return;
    profile.unshift([-runout,profile[0][1]]);
    profile.push([len+runout,profile.at(-1)![1]]);
    const point=([s,h]: number[]): Vec3=>[a[0]+s*dx,a[1]+s*dy,h];
    for (let j=1;j<profile.length;j++) {
      const mask=segment(...point(profile[j-1]),...point(profile[j]));
      if (mask) masks.push({...mask,deck:half});
    }
    decks.set(source,masks);
  }

  // The asphalt shader cannot cut an individual dash at a tram crossing.
  // Flag the whole way once in the worker, so adjoining tiles always use
  // the same renderer. Deck height is resolved later by Zl and clip().
  function prepareTracks(tiles: Map<number, Road[]>,index: Map<number, ArrayLike<number>[]>) {
    for (const [t,paths] of index) {
      const rails: Strip[]=[];
      for (const p of paths) for (let k=2;k<p.length;k+=2) {
        const rail=segment(p[k-2],p[k-1],0,p[k],p[k+1],0);
        if (rail) rails.push(rail);
      }
      for (const road of tiles.get(t)||[]) {
        if (road.clipDashes || road.roadClass>4 || road.w<4.5 || road.rules?.lines?.unmarked) continue;
        if (road.laneCount===1 || (!road.laneCount && (road.roadClass>3 || road.w<6.5))) continue;
        const {points: p,w}=road;
        for (let j=2;j<p.length;j+=2) {
          const s=segment(p[j-2],p[j-1],0,p[j],p[j+1],0);
          if (!s || !rails.some(r=>overlap(s,r,w/2,w/2+2))) continue;
          road.clipDashes=true;
          if (road.rules) road.rules.lines ??= {};
          break;
        }
      }
    }
  }

  function batch(tracks: TramTrack[],paint: PaintMark,roads: Road[]=[]) {
    const grid=new Map<number, Strip[]>(), queue: PaintStrip[]=[];
    function visit(s: Pick<Strip, 'x' | 'y' | 'a' | 'b'>,pad: number,fn: (key: number) => void) {
      const maxX=Math.floor((Math.max(s.x,s.a)+pad)/32);
      const maxY=Math.floor((Math.max(s.y,s.b)+pad)/32);
      for (let x=Math.floor((Math.min(s.x,s.a)-pad)/32); x<=maxX; x++)
        for (let y=Math.floor((Math.min(s.y,s.b)-pad)/32); y<=maxY; y++)
          fn(x*65536+y);
    }
    function insert(s: Strip,pad=0) {
      visit(s,pad,key=>{
        let cell=grid.get(key);
        if (!cell) grid.set(key,cell=[]);
        cell.push(s);
      });
    }
    for (const [p,z] of tracks) for (let i=2; i<p.length; i+=2) {
      const rail=segment(p[i-2],p[i-1],z?.[i/2-1]||0,p[i],p[i+1],z?.[i/2]||0);
      if (rail) insert(rail);
    }
    // At skewed junctions a circular setback about the OSM node can
    // leave paint across the adjoining approach. Use the actual swept
    // width of its segments as well. Exclude driveways and parallel arms.
    for (const road of roads) {
      for (const mask of decks.get(road)||[]) insert({...mask},mask.deck);
      if (road.roadClass==null || road.roadClass>4 || road.w<4) continue;
      const {points: p,z,w}=road;
      for (let i=2;i<p.length;i+=2) {
        const arm=segment(p[i-2],p[i-1],z?.[i/2-1]||0,p[i],p[i+1],z?.[i/2]||0);
        if (arm) insert(Object.assign(arm,{road,arm:w/2}),w/2);
      }
    }
    // Narrow median slivers disappear when wc() merges the ground
    // polygons. Two independent inner edges would then enclose a
    // spurious thin lane on unbroken asphalt. Fit each endpoint against
    // the opposite *road*, never against tile-local fragments of paint.
    // Retain distinct edges on bridges, by trams and at wider islands.
    function fitEdge(a: number[],b: number[],road: Road): EdgeFit {
      const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;
      const direction=road.rules!.direction!;
      const width=Math.hypot(b[0]-a[0],b[1]-a[1]);
      if (!width) return {nx:0,ny:0,shift:0};
      const nx=(b[0]-a[0])*direction/width,ny=(b[1]-a[1])*direction/width;
      let peer: Road | undefined,spacing=Infinity,skip=false;
      visit({x,y,a:x,b:y},9,key=>{
        for (const r of grid.get(key)||[]) {
          if (r.road===road || r.deck) continue;
          const dx=x-r.x,dy=y-r.y,s=dx*r.dx+dy*r.dy;
          if (s<-.1 || s>r.len+.1) continue;
          const lateral=dy*r.dx-dx*r.dy;
          if (!r.road) {
            if (Math.abs(lateral)<9) skip=true;
            continue;
          }
          const other=r.road;
          if (!r.arm || other.nameIndex!==road.nameIndex || other.z || other.isBridge ||
              !other.rules?.lines?.innerEdge) continue;
          const sign=other.rules.direction!;
          if ((ny*r.dx-nx*r.dy)*sign>-.996) continue;
          const gap=lateral*sign-r.arm+.2;
          if (gap<.28 || gap>2.85) continue;
          if (peer && peer!==other) skip=true;
          peer=other;
          spacing=Math.min(spacing,gap);
        }
      });
      // Both edges are already 20 cm inside their ways. Even at the
      // outer limit the gap in pavement is only 2.45 m, below the 3.2 m
      // ground opening. Taper along the road in flush(), not across it:
      // a long constant-width pair should never be half merged.
      const shift=skip || !peer ? 0 : Math.max(0,(spacing-.36)/2);
      return {nx,ny,shift};
    }

    const edges: PaintStrip[]=[];
    function add(q: number[][],road: Road,kind: string,role: string,axis?: number[][]) {
      const [a,b,c,d]=q;
      const s=(axis ? segment(...(axis[0] as Vec3),...(axis[1] as Vec3)) :
        segment((a[0]+d[0])/2,(a[1]+d[1])/2,a[2],(b[0]+c[0])/2,(b[1]+c[1])/2,b[2])) as PaintStrip | null;
      if (!s) return;
      if (role==='edge' && road.nameIndex && !road.z && !road.isBridge) {
        const prev=edges.at(-1);
        const joined=prev?.road===road && Math.hypot(s.x-prev.a,s.y-prev.b)<.001;
        s.start=joined ? prev.end : fitEdge(a,d,road);
        s.end=fitEdge(b,c,road);
        s.end.shift=Math.min(s.end.shift,s.start!.shift+.065*s.len);
        edges.push(s);
      }
      const center=road.rules!.lines!.center;
      const priority=kind==='dash' ? 0 : role==='change' ? 6 : center==='noPassing' ? 5 :
        axis ? 4 : role==='edge' ? 3 : role==='center' || role==='sharedSingle' ? 2 : 1;
      queue.push(Object.assign(s,{q,road,kind,role,priority,double:!!axis}));
    }

    // At a shallow fork the normal intersection setback can end well
    // before the two carriageways separate. Do not put an estimated
    // divider through a lane of the other arm. Keep a through road's
    // centre at parallel joins and preserve explicit lane restrictions.
    function armCut(s: PaintStrip,r: Strip,dot: number) {
      if (dot<.82) return overlap(s,r,.15,r.arm!+.18,0,.35);
      if (s.role==='change' || ['contraflow','noPassing'].includes(s.road.rules!.lines!.center!)) return;
      if (dot<.99) return overlap(s,r,.15,r.arm!+(s.double ? .22 : .08),0,.35);
      if (s.double || s.role==='sharedSingle') return;
      const rule=r.road!.rules, count=rule?.forward!+rule?.backward!;
      if (!count || (r.road!.laneCount && r.road!.laneCount!==count)) return;
      const pitch=(2*r.arm!-(rule!.lines?.inset||0))/count;
      if (pitch<2.35) return;
      // Outside the junction keep a margin at the pavement edge. An
      // opposite kerb, or a divider between lanes, is not a lane centre.
      const sign=rule!.direction===-1 ? -1 : 1;
      for (let k=0;k<count;k++) {
        const side=sign*((k+.5)*pitch-r.arm!);
        const cut=overlap(s,r,.1,.98,side,.35);
        if (cut) return cut;
      }
    }

    function clip(s: PaintStrip) {
      const cuts: number[][]=[],left: number[][]=[],right: number[][]=[];
      visit(s,4,key=>{
        const cell=grid.get(key);
        if (!cell) return;
        for (const r of cell) {
          if (r.seen===s || r.road===s.road) continue;
          r.seen=s;
          const dot=s.dx*r.dx+s.dy*r.dy;
          let cut;
          if (r.deck) {
            const margin=s.double ? .3 : .15;
            cut=overlap(s,r,margin,r.deck+margin);
          } else if (r.arm) {
            cut=armCut(s,r,Math.abs(dot));
          } else if (!r.road) {
            // The city mesh reserves 3.7 m per track, with rails at ±.76.
            // Include paint width, bend joins and the 5 cm vertex grid.
            cut=overlap(s,r,.3,s.double ? 2.3 : 2.07);
            // Keep the narrow median between two parallel tracks clear
            // even where neither track's own paving reaches the middle.
            if (Math.abs(dot)>.96 && s.role!=='change') {
              const band=overlap(s,r,0,1.6,1.6*Math.sign(dot));
              const other=overlap(s,r,0,1.6,-1.6*Math.sign(dot));
              if (band) left.push(band);
              if (other) right.push(other);
            }
          } else if (Math.abs(dot)>.96) {
            // Distinct carriageway edges may form a deliberate pair.
            // In the driver's frame, preserve an opposing edge >.28 m
            // to the left. The other side of the interval stays at 1.2 m
            // to catch collapsed or crossed edges.
            if (s.role==='edge' && r.role==='edge' &&
                dot*s.road.rules!.direction!*r.road.rules!.direction!<0) {
              const sign=s.road.rules!.direction!*Math.sign(dot);
              cut=overlap(s,r,0,.74,.46*sign);
            } else cut=overlap(s,r,0,1.2);
          }
          if (cut) cuts.push(cut);
        }
      });
      for (const [a,b] of left) for (const [c,d] of right) {
        const lo=Math.max(a,c), hi=Math.min(b,d);
        if (hi>lo) cuts.push([lo,hi]);
      }

      const {q,road,kind}=s;
      if (!cuts.length) {
        paint(q,road,kind,undefined,undefined,s.role);
        insert(s);
        return;
      }
      function emit(lo: number,hi: number) {
        if (hi-lo<(s.role==='change' ? .08 : kind==='dash' ? .75 : .4)) return;
        const at=(a: number,b: number,u: number)=>q[a].map((v: number,i: number)=>v+(q[b][i]-v)*u/s.len);
        const part=[at(0,1,lo),at(0,1,hi),at(3,2,hi),at(3,2,lo)];
        paint(part,road,kind,undefined,undefined,s.role);
        insert({...s,...(segment(s.x+lo*s.dx,s.y+lo*s.dy,s.h+lo*s.dz,
          s.x+hi*s.dx,s.y+hi*s.dy,s.h+hi*s.dz) as Strip)});
      }
      let start=0;
      for (const [lo,hi] of cuts.sort((a,b)=>a[0]-b[0])) {
        if (lo>start) emit(start,lo);
        start=Math.max(start,hi);
      }
      emit(start,s.len);
    }
    function flush() {
      // Limit the taper in both directions. Share the endpoint at a
      // bend even if an adjacent intersection clips one quad very short.
      for (let i=edges.length-1;i>=0;i--) {
        const s=edges[i],{start,end,q}=s as Required<PaintStrip>;
        start.shift=Math.min(start.shift,end.shift+.065*s.len);
        if (!start.shift && !end.shift) continue;
        function move(p: number[],{nx,ny,shift}: EdgeFit) {p[0]+=nx*shift; p[1]+=ny*shift;}
        move(q[0],start);move(q[3],start);
        move(q[1],end);move(q[2],end);
        Object.assign(s,segment(s.x+start.nx*start.shift,s.y+start.ny*start.shift,s.h,
          s.a+end.nx*end.shift,s.b+end.ny*end.shift,s.h+s.dz*s.len));
      }
      queue.sort((a,b)=>b.priority-a.priority || a.road.index-b.road.index);
      for (const s of queue) clip(s);
    }
    return {add,flush};
  }
  return {batch,prepareTracks,prepareDeck};
}
