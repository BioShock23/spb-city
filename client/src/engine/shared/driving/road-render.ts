import type { Road } from '../city/decode/roads-and-water.ts';
import type { JunctionTest, roadLines } from './road-lines.ts';
import type { PostSite } from './road-posts.ts';
import type { DrawArrow } from './road-render-signs.ts';
import type { roadStrips } from './road-strips.ts';

/** точка на дороге: место, высота, единичное направление езды, уклон */
export interface TrackPoint {
  x: number;
  y: number;
  h: number;
  dx: number;
  dy: number;
  slope: number;
}

/** дорога, размеченная по длине */
export interface RoadTrack {
  /** расстояние от начала до каждой точки */
  distances: number[];
  length: number;
  sample(along: number, direction: number): TrackPoint | null;
}

/**
 * Кладёт краску на дорогу. kind: вид полосы, у стрелок его нет.
 * У перехода across, yellow и место середины; у полос последним идёт их роль.
 */
export type PaintMark = (
  points: number[][],
  road: Road,
  kind?: string,
  across?: number[],
  yellow?: number,
  anchor?: number[] | string,
) => void;

/** пробует поставить столб, false: место не занято, пробуем дальше */
export type EmitPost = (key: string, x: number, y: number, height: number, yaw: number, phase: number, options: PostSite[]) => unknown;

/** что нужно тайлу, чтобы нарисовать разметку, переходы и знаки */
export interface RoadLayer {
  roads: Road[];
  junction: JunctionTest;
  /** переходы и другие разрывы разметки: место и радиус */
  crossings: number[][];
  /** трамвайные пути: точки и высоты */
  tracks?: TramTrack[];
  blocked(east: number, north: number, height: number): unknown;
  emit: EmitPost;
  /** свободная ширина перехода между бортами */
  curb?(x: number, y: number, height: number, dx: number, dy: number, pad: number, half: number): number[];
  paint: PaintMark;
}

export type TramTrack = [points: ArrayLike<number>, heights?: ArrayLike<number> | null];


// The worker stores horizontal positions as [east, north]. WebGL uses
// [east, elevation, -north]. All directions below refer to the unchanged p.
export function createRoadRenderer(arrow: DrawArrow, lines?: ReturnType<typeof roadLines>, strips?: ReturnType<typeof roadStrips>) {
  const restrictionSigns = new Set([
    'no_left_turn', 'no_right_turn', 'no_u_turn',
    'only_left_turn', 'only_right_turn', 'only_straight_on',
  ]);
  function layout(road: Road) {
    const r = road.rules;
    if (!r) return null;
    const forward = r.forward!, backward = r.backward!;
    const lanes = forward + backward;
    if (!Number.isInteger(forward) || !Number.isInteger(backward) ||
        forward < 0 || backward < 0 || lanes < 1 || lanes > 15 ||
        (road.laneCount && road.laneCount !== lanes) || road.w / lanes < 1.9) return null;
    // The existing decal goes from -w/2 (right) to +w/2 (left).
    // Reserve green bit 4 for variable widths, bits 0..3 for the divider.
    // A one-way road has no divider even when it has an even lane count.
    const divider = backward ? forward : 0;
    return {lanes, width: (road.w-(r.lines?.inset || 0)) / lanes, bits: 16 | divider};
  }

  function path(road: Road): RoadTrack {
    const p = road.points, distances = [0];
    for (let i = 2; i < p.length; i += 2)
      distances.push(distances.at(-1)! + Math.hypot(p[i] - p[i-2], p[i+1] - p[i-1]));
    const length = distances.at(-1)!;
    function sample(s: number, d: number) {
      if (s < 0 || s > length) return null;
      for (let i = 1; i < distances.length; i++) {
        const n = distances[i] - distances[i - 1];
        if (distances[i] < s || !n) continue;
        const t = (s - distances[i-1]) / n, j = 2*i;
        const u = p[j] - p[j-2], v = p[j+1] - p[j-1];
        const h = road.z ? road.z[i-1] : 0;
        const slope = road.z ? (road.z[i] - h) / n : 0;
        return {x:p[j-2] + t*u, y:p[j-1] + t*v, h:h + t*n*slope,
                dx:d*u/n, dy:d*v/n, slope:d*slope};
      }
      return null;
    }
    return {distances, length, sample};
  }

  function signs(road: Road, track: RoadTrack, emit: EmitPost, blocked: RoadLayer['blocked'], junction: JunctionTest) {
    const p = road.points, nodes = road.rules!.nodes || [];
    for (const node of nodes) {
      if (!node.oneWay && !node.noEntry && !node.restrictions?.length) continue;
      let index = -1, nearest = 1.5;
      for (let i = 0; i < p.length; i += 2) {
        const distance = Math.hypot(node.x - p[i], node.y - p[i+1]);
        if (distance < nearest) {
          index = i / 2;
          nearest = distance;
        }
      }
      // Closed ways can visit their first junction again at the far end.
      if (node === nodes.at(-1) && node.x === p.at(-2) && node.y === p.at(-1))
        index = p.length / 2 - 1;
      if (index < 0) continue;
      const start = track.distances[index];
      function place(name: string, d: number, approach: boolean) {
        if (d !== 1 && d !== -1) return;
        const step = approach ? -d : d;
        const options: PostSite[]=[];
        let next = index + step;
        // Move along the sidewalk past the crossing, never beyond another
        // junction. Road signs on an approach face the incoming driver.
        const from=Math.max(3,node.setback || 0);
        for (let inset=from; inset<=Math.min(from+9,21); inset+=1.5) {
          const s = start + step * inset;
          const point = track.sample(s, d);
          if (!point) return;
          while ((s - track.distances[next]) * step >= 0) {
            if (junction(p[2*next], p[2*next+1])) return;
            next += step;
          }
          const {x, y, h, dx, dy} = point, offset = road.w / 2 + .76;
          if (road.controls?.crossings?.some(([,a,b,,,span])=>Math.hypot(x-a,y-b)<span/2+.65)) continue;
          const east = x + dy * offset, north = y - dx * offset;
          if (blocked(east, north, h)) continue;
          if (emit('road_' + name,east,north,h,Math.atan2(-dx,dy),0,options)!==false) return;
        }
      }
      place('noEntry', node.noEntry, false);
      place('oneWay', node.oneWay, false);
      for (const turn of node.restrictions || [])
        if (restrictionSigns.has(turn.restriction)) place(turn.restriction, turn.d, true);
    }
  }

  function markings(road: Road, track: RoadTrack, paint: PaintMark, junction: JunctionTest, crossings: number[][]) {
    const lanes = layout(road);
    if (!lanes) return;
    const r = road.rules!, p = road.points;
    for (const d of [1, -1]) {
      const turns = d === 1 ? r.turnForward : r.turnBackward;
      const reserved = d === 1 ? r.psvForward : r.psvBackward;
      if (!turns && !reserved) continue;
      const count = (d === 1 ? r.forward : r.backward)!;
      const end = d === 1 ? track.length : 0;
      let approach = track.length;
      for (let i = 1; i < track.distances.length - 1; i++) {
        const distance = Math.abs(end - track.distances[i]);
        if (distance < approach && junction(p[2*i], p[2*i+1])) approach = distance;
      }
      function row(tokens: string[], setbacks: number[]) {
        if (count !== tokens.length) return;
        for (const setback of setbacks) {
          if (setback + 3 > approach) continue;
          if (paintRow(tokens, setback)) return;
        }
      }
      function paintRow(tokens: string[], setback: number) {
        const distance = end - d * setback;
        const center = track.sample(distance, d);
        const {x, y, dx, dy} = center!;
        if (crossings.some(([a,b]) => Math.hypot(a-x, b-y) < 5)) return false;
        // Skip a sharp bend instead of projecting the glyph into the curb.
        if ([-2.5, 2.5].some((t) => {
          const q = track.sample(distance + t*d, d);
          return q!.dx*dx + q!.dy*dy < .985;
        })) return false;
        // OSM tokens are ordered left to right as seen by this driver.
        tokens.forEach((lane: string, i: number) => {
          const offset = road.w / 2 - (count - i - .5) * lanes!.width;
          const width = Math.min(1.02, .38 * lanes!.width);
          for (const token of lane.split(';'))
            arrow(token.trim(), (vertices) => paint(vertices.map(([u, v]) => {
              const along = v * 2.1, right = offset + width*u;
              return [x + dx*along + dy*right, y + dy*along - dx*right,
                      center!.h + center!.slope * along];
            }), road));
        });
        return true;
      }
      if (turns && (!r.direction || r.direction === d))
        row(turns.split('|'), [16, 22, 12, 9]);
      if (reserved)
        row(Array.from({length:count}, (_,i) => reserved & (1 << (count-i-1)) ? 'psv' : ''),
          turns ? [34, 42, 28] : [22, 16, 12]);
    }
  }

  function tile({roads, emit, blocked, junction, crossings, paint, tracks=[]}: RoadLayer) {
    const batch=strips?.batch(tracks,paint,roads);
    const divider=batch?.add || ((q: number[][],road: Road,kind: string)=>paint(q,road,kind));
    let byIndex: Map<number, Road> | undefined;
    function peerRuns(i: number) {
      byIndex ??= new Map(roads.map(road=>[road.index,road]));
      const peer=byIndex.get(i);
      const peerLines=peer?.rules?.lines;
      if (!peerLines || (peerLines.inset==null && !peerLines.partialPair) || !layout(peer)) return [];
      return lines!.sections(peer,path(peer),junction,crossings);
    }
    for (const road of roads) {
      const r = road.rules;
      const paintRoad = r && !r.lines?.unmarked && (r.turnForward || r.turnBackward || r.psvForward || r.psvBackward);
      const dividers = lines && r?.lines && !r.lines.unmarked && layout(road);
      if (!r || !(dividers || paintRoad || r.nodes?.some(n=>n.oneWay || n.noEntry || n.restrictions?.length))) continue;
      const track = path(road);
      signs(road, track, emit, blocked, junction);
      if (dividers) lines.draw(road,track,junction,crossings,divider,peerRuns);
      if (paintRoad) markings(road, track, paint, junction, crossings);
    }
    batch?.flush();
  }
  // Lane count occupies the tens digit in the original decal package.
  // 1 replaces the centre only, 2 replaces/suppresses all divider paint.
  function dividerMode(road: Road) {
    if (road.clipDashes) return 2;
    const r = road.rules?.lines;
    if (!r) return 0;
    if (r.unmarked) return 2;
    if (!lines || !layout(road)) return 0;
    return r.f || r.b || r.approach ? 2 : 1;
  }
  return {layout, tile, dividerMode,prepareTracks:strips?.prepareTracks,prepareDeck:strips?.prepareDeck};
}
