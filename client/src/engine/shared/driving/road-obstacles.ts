import type { Road } from '../city/decode/roads-and-water.ts';

/** проезжая полоса отрезка дороги: направление, полудлина, полуширина, середина, охват по осям */
interface LaneBox {
  r: Road;
  u: number;
  v: number;
  half: number;
  width: number;
  x: number;
  y: number;
  rx: number;
  ry: number;
}

type LaneTest = (x: number, y: number, angle?: number, along?: number, across?: number) => boolean;

/** растущий список номеров вершин */
interface IndexPool {
  a: Uint16Array | Uint32Array;
  count: number;
}

/** сетка мелочей тайла: подробные предметы лежат отдельным списком */
interface PropMesh {
  vertexCount: number;
  positions: Int16Array;
  indices: IndexPool;
  detailIndices?: IndexPool | null;
}

/** набор уличных предметов: функции по именам, рядом списки сидений и ваз */
interface PropKit {
  seats?: unknown[];
  vases?: unknown[];
}

type PropDrawer = (...args: unknown[]) => void;

export type Rasterize = (mesh: { positions: Int16Array; indices: Uint16Array | Uint32Array }, transfers: ArrayBuffer[]) => Iterable<number>;


// Runs in the tile worker, after roadNet.attach has set the final widths.
// All queries use metres east/north. Only ground-level clutter is eligible.
export function roadObstacles() {
  function corridor(roads: Road[] = []) {
    const strips: LaneBox[] = [];
    for (const r of roads) {
      if (r.roadClass > 5 || r.trackLift || (r.rules?.allowForward === false && r.rules.allowBackward === false)) continue;
      const {points: p, z} = r;
      for (let j = 0; j + 3 < p.length; j += 2) {
        const dx = p[j+2]-p[j], dy = p[j+3]-p[j+1], length = Math.hypot(dx,dy);
        const a = z?.[j/2] ?? 0, b = z?.[j/2+1] ?? 0;
        if (length < .05 || Math.min(a,b) > .6) continue;
        // Clip a rising/falling approach at the worker's ground threshold.
        const lo = a > .6 ? (.6-a)/(b-a) : 0, hi = b > .6 ? (.6-a)/(b-a) : 1;
        const u = dx/length, v = dy/length, half = length*(hi-lo)/2;
        // Leave the kerb and small map rounding errors alone. Even on
        // 2.8 m lanes this covers 95 cm either side of the outer lane axis.
        const width = r.w/2 - .45;
        if (half <= 0 || width <= 0) continue;
        strips.push({r, u, v, half, width, x:p[j]+dx*(lo+hi)/2, y:p[j+1]+dy*(lo+hi)/2,
          rx:Math.abs(u)*half+Math.abs(v)*width, ry:Math.abs(v)*half+Math.abs(u)*width});
      }
    }

    // Separating axes of the two rectangles. A point has zero extents.
    function overlaps(x: number,y: number,angle=0,along=0,across=0) {
      const c = Math.cos(angle), d = Math.sin(angle), reach = along+across;
      for (const s of strips) {
        const dx = x-s.x, dy = y-s.y;
        if (Math.abs(dx)>s.rx+reach || Math.abs(dy)>s.ry+reach) continue;
        const cos = Math.abs(c*s.u+d*s.v), sin = Math.abs(c*s.v-d*s.u);
        const side = dy*s.u-dx*s.v;
        if (Math.abs(side) >= s.width+along*sin+across*cos ||
            Math.abs(dx*s.u+dy*s.v) > s.half+along*cos+across*sin) continue;
        if (reach && (Math.abs(dx*c+dy*d) > along+s.half*cos+s.width*sin ||
                      Math.abs(dy*c-dx*d) > across+s.half*sin+s.width*cos)) continue;
        return true;
      }
      return false;
    }

    // Keep a parallel guard on a physical median (e.g. Ligovsky's tram
    // reservation). Correct only vertices protruding from its near edge.
    // Overlapping or touching carriageways have no such space.
    function median(x: number,y: number,dx: number,dy: number) {
      const length=Math.hypot(dx,dy);
      if (!length) return [x,y];
      for (const s of strips) {
        if (!s.r.isOneWay || !s.r.nameIndex || Math.abs(dx*s.u+dy*s.v)<.95*length) continue;
        const side=(y-s.y)*s.u-(x-s.x)*s.v;
        if (side<s.r.w/4 || side>=s.width || Math.abs((x-s.x)*s.u+(y-s.y)*s.v)>s.half) continue;
        const shift=s.r.w/2-side+.2;
        if (shift>2.2) continue;
        for (const other of strips) {
          if (!other.r.isOneWay || other.r.nameIndex!==s.r.nameIndex || other.u*s.u+other.v*s.v>-.95) continue;
          const a=x-other.x, b=y-other.y;
          if (Math.abs(a*other.u+b*other.v)>other.half+.5) continue;
          const gap=side+b*other.u-a*other.v-(s.r.w+other.r.w)/2;
          if (gap>.5 && gap<18) return [x-shift*s.v,y+shift*s.u];
        }
      }
      return [x,y];
    }
    return {overlaps,median};
  }

  // K8 paths have a style, height and pairs of world coordinates. Split
  // once, before Zs assigns each span to a tile and writes BOTH mesh and fen.
  function fences(paths: number[][], tileAt: (x: number, y: number) => number, tiles: { get(tile: number): Road[] | undefined }) {
    const masks = new Map<number, ReturnType<typeof corridor>>(), clean: number[][] = [];
    function at(x: number,y: number) {
      const tile=tileAt(x,y);
      if (!masks.has(tile)) masks.set(tile,corridor(tiles.get(tile)));
      return masks.get(tile)!;
    }
    for (const original of paths) {
      const [style,height] = original;
      if (style !== 1 || height > 1) {
        clean.push(original);
        continue;
      }
      const path=original.slice(), parts: number[][]=[];
      for (let j=2; j<path.length; j+=2) {
        const x=original[j], y=original[j+1];
        const a=Math.max(2,j-2), b=Math.min(path.length-2,j+2);
        [path[j],path[j+1]]=at(x,y).median(x,y,original[b]-original[a],original[b+1]-original[a+1]);
      }
      let run: number[] | null | undefined, cut=false;
      for (let j=2; j+3<path.length; j+=2) {
        const x=path[j], y=path[j+1], dx=path[j+2]-x, dy=path[j+3]-y;
        const angle=Math.atan2(dy,dx), length=Math.hypot(dx,dy), steps=Math.ceil(length/.5);
        // A span can be nearly 300 m long and cross a tile boundary. Test
        // whole half-metre pieces, retaining original vertices outside cuts.
        for (let k=0; k<steps; k++) {
          const f=(k+.5)/steps, a=x+dx*f, b=y+dy*f;
          if (at(a,b).overlaps(a,b,angle,length/(2*steps))) {
            if (run && k) run.push(x+dx*k/steps,y+dy*k/steps);
            run=null;
            cut=true;
          } else if (!run) {
            run=[style,height,x+dx*k/steps,y+dy*k/steps];
            parts.push(run);
          }
        }
        if (run) run.push(path[j+2],path[j+3]);
      }
      for (const part of parts) {
        // Avoid leaving a lone post at a seam. Uncut short fences stay.
        let length=0;
        for (let j=4; j<part.length; j+=2) length+=Math.hypot(part[j]-part[j-2],part[j+1]-part[j-1]);
        if (!cut || length>=2) clean.push(part);
      }
    }
    return clean;
  }

  // The original placement checks an anchor, but a long row may extend
  // across a junction. Only rasterize candidates whose bounds reach a lane.
  function props(draw: PropKit, mesh: PropMesh, rasterize: Rasterize, overlaps: LaneTest, east: number, north: number) {
    function nearLane(first: number) {
      let left=Infinity, right=-Infinity, top=-Infinity, bottom=Infinity;
      // Is stores centimetres relative to the centre of the 500 m tile.
      for (let j=first*4; j<mesh.vertexCount*4; j+=4) {
        const x=mesh.positions[j], y=-mesh.positions[j+2];
        left=Math.min(left,x);
        right=Math.max(right,x);
        bottom=Math.min(bottom,y);
        top=Math.max(top,y);
      }
      return first<mesh.vertexCount && overlaps(east+250+(left+right)/200,north+250+(top+bottom)/200,
        0,(right-left)/200+.1,(top-bottom)/200+.1);
    }

    function blocks(indices: IndexPool | null | undefined, start: number) {
      if (!indices || indices.count===start) return false;
      // Reuse Yl's collision heights, 20 cm grid, 10 m margins and winter
      // bit. Use a private transfer list, only the final mesh is sent.
      const cells=rasterize({positions:mesh.positions,indices:indices.a.subarray(start,indices.count)},[]);
      for (const cell of cells) {
        const i=cell>>>1;
        if (overlaps(east-10+(i%2600+.5)*.2,north+510-(Math.floor(i/2600)+.5)*.2)) return true;
      }
      return false;
    }

    for (const key of ['bins','chain','bikes','roadworks','kiosk','cafe','wash','rug','tyres','bed','domino','shells','booth']) {
      const emit = (draw as Record<string, PropDrawer>)[key];
      (draw as Record<string, PropDrawer>)[key] = (...args) => {
        const first=mesh.vertexCount, main=mesh.indices.count, fine=mesh.detailIndices?.count ?? 0;
        const seats=draw.seats?.length ?? 0, pots=draw.vases?.length ?? 0;
        emit(...args);
        if (!nearLane(first) || !(blocks(mesh.indices,main) || blocks(mesh.detailIndices,fine))) return;
        // Drop the whole object from both LODs before Is.out and the final Yl.
        mesh.vertexCount=first;
        mesh.indices.count=main;
        if (mesh.detailIndices) mesh.detailIndices.count=fine;
        if (draw.seats) draw.seats.length=seats;
        if (draw.vases) draw.vases.length=pots;
      };
    }
  }

  function compact(list: number[], stride: number, remove: (index: number) => boolean) {
    let dest=0;
    for (let j=0; j<list.length; j+=stride) {
      if (remove(j)) continue;
      for (let k=0; k<stride; k++) list[dest++]=list[j+k];
    }
    list.length=dest;
  }

  function detail(inst: { stop: number[]; bench: number[] }, loose: number[], overlaps: LaneTest, east: number, north: number) {
    // World positions for loose groups. 11 and 12 are suspended cloth,
    // including banners anchored on the road axis, not ground obstacles.
    compact(loose,5,(j: number) => (loose[j]<5 || loose[j]===6 || loose[j]===7 || loose[j]===13) &&
      overlaps(loose[j+1],loose[j+2]));
    // Local +Z points south. Include the pole/bin at the end of the model.
    for (const [list,offset,along,across] of [[inst.stop,.5,2.45,.68],[inst.bench,.43,1.39,.3]] as [number[], number, number, number][]) {
      compact(list,8,(j: number) => {
        const a=list[j+3];
        return list[j+1]<.6 && overlaps(east+list[j]+offset*Math.cos(a),
          north-list[j+2]+offset*Math.sin(a),a,along,across);
      });
    }
  }

  function trees(list: number[], roads: Road[] | undefined, east: number, north: number) {
    const {overlaps} = corridor(roads);
    compact(list,4,(j: number) => overlaps(east+list[j],north-list[j+1]));
  }
  return {corridor, fences, props, detail, trees};
}
