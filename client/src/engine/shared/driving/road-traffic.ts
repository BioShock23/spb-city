import type { Road } from '../city/decode/roads-and-water.ts';
import type { Flag } from '../math/scalar.ts';

/** разделители полос на дороге */
export interface LaneLines {
  /** запреты перестроения по полосам: попутные и встречные */
  f?: number[] | null;
  b?: number[] | null;
  center?: 'approach' | 'double' | 'contraflow' | 'noPassing' | null;
  /** разметки на дороге нет */
  unmarked?: boolean;
  approach?: boolean;
  /** пропуск разметки у узла, метры */
  gaps?: Record<string, number>;
  innerEdge?: boolean;
  partialPair?: boolean;
  /** общий разделитель с соседней дорогой */
  seams?: LaneSeam[];
  inset?: number;
}

export type LaneSeam = [peer: number, from: number, to: number, peerFrom: number, peerTo: number, low: number, high: number, isDouble: boolean];

/** запрет или предписание поворота: с какого направления и на какую дорогу */
export interface TurnRestriction {
  d: number;
  restriction: string;
  to?: number;
}

/** узел дороги, где правила отличаются */
export interface RuleNode {
  x: number;
  y: number;
  id: number;
  oneWay: number;
  noEntry: number;
  setback: number | null;
  restrictions: TurnRestriction[];
}

/** правила движения по дороге из routes.json */
export interface RoadRules {
  id: number;
  /** 1 по порядку точек, -1 против, 0 в обе стороны, null неизвестно */
  direction: number | null;
  forward: number | null;
  backward: number | null;
  turnForward: string | null;
  turnBackward: string | null;
  /** полосы для автобусов, по биту на полосу */
  psvForward: number;
  psvBackward: number;
  lines: LaneLines | null;
  allowForward: boolean;
  allowBackward: boolean;
  nodes: RuleNode[];
}

/** переход: узел, место, высота, направление, ширина, вид, жёлтые ли полосы, уклон */
export type Crossing = [id: number, x: number, y: number, z: number, angle: number, span: number, kind: number, isYellow: number, slope: number];

/** знак: узел, место, высота, направление, вид, свободное место */
export type RoadSign = [id: number, x: number, y: number, z: number, angle: number, key: string, space: number];

/** знаки, переходы и светофоры дороги */
export interface RoadControls {
  crossings?: Crossing[];
  signs?: RoadSign[];
  signals?: [x: number, y: number, direction: number][];
}

/** участок дороги между двумя узлами, страница дополняет его полосами */
export interface RoadEdge {
  r: Road;
  /** номера крайних точек */
  a: number;
  b: number;
  len: number;
  /** направления участка: 1 и -1 */
  arc: Record<number, RoadArc>;
}

/** участок в одном направлении */
export interface RoadArc {
  edge: RoadEdge;
  r: Road;
  direction: number;
  laneCount: number;
  from: Spot;
  to: Spot;
}

interface Spot {
  x: number;
  y: number;
}

/** запись routes.json об одной дороге */
type RouteRecord = [
  index: number,
  id: number,
  direction: number | null,
  forward: number | null,
  backward: number | null,
  turnForward: string | null,
  turnBackward: string | null,
  mask: number,
  points: [x: number, y: number, id: number, oneWay: number, noEntry: number, restrictions: TurnRestriction[] | null, setback: number | null][],
  psvForward: number,
  psvBackward: number,
  lines: LaneLines | null,
];


// This factory runs in both bundles. No network, DOM or player input.
export function roadTraffic() {
  function attach(roads: Road[], bytes: Uint8Array) {
    const {records,plan}: {records: RouteRecord[]; plan: Record<string, RoadControls>} = JSON.parse(new TextDecoder().decode(bytes));
    for (const i in plan) roads[i as unknown as number].controls=plan[i];
    for (const [i, id, direction, forward, backward, turnForward, turnBackward, mask, points, psvForward, psvBackward, lines] of records) {
      const road = roads[i];
      road.rules = {
        id, direction, forward, backward, turnForward, turnBackward, psvForward, psvBackward, lines,
        allowForward: !!(mask & 1), allowBackward: !!(mask & 2),
        nodes: points.map(([x, y, id, oneWay, noEntry, restrictions, setback]) =>
          ({x, y, id, oneWay, noEntry, setback, restrictions: restrictions || []})),
      };
      if (direction !== null) road.isOneWay = direction !== 0;
      if (forward != null) {
        road.laneCount = forward + backward!;
        // Keep the existing kerb line unless the updated lanes would be
        // impossibly narrow. Centreline, heights and bridge indices stay intact.
        road.w = Math.max(road.w, road.laneCount * 2.8);
      }
    }
  }

  function permits(road: Road, d: number) {
    if (!road.rules) return d > 0 || !road.isOneWay;
    return d > 0 ? road.rules.allowForward : road.rules.allowBackward;
  }

  function directions(road: Road, preferred = 1) {
    return [preferred, -preferred].filter((d) => permits(road, d));
  }

  // Lane 0 in the traffic simulator is the rightmost lane. Offsets are
  // measured from the centreline along its left normal, even in reverse.
  function offset(road: Road, d: number, lane: number) {
    const inset=road.rules?.lines?.inset;
    if (inset) return d * ((road.w-inset)*(lane+.5)/road.laneCount-road.w/2);
    return d * road.w * ((lane + .5) / road.laneCount - .5);
  }

  function lane(arc: Pick<RoadArc, 'r' | 'direction' | 'laneCount'>, preferred: number, bus: Flag) {
    const r = arc.r.rules;
    const mask = arc.direction > 0 ? r?.psvForward : r?.psvBackward;
    if (!mask || preferred < 0) return preferred;
    let best = -1;
    for (let i = 0; i < arc.laneCount; i++) {
      if (!!(mask & (1 << i)) !== !!bus) continue;
      if (best < 0 || Math.abs(i-preferred) < Math.abs(best-preferred)) best = i;
    }
    return best < 0 ? preferred : best;
  }

  function at(road: Road, point: Spot, end: boolean) {
    const nodes = road.rules?.nodes;
    if (!nodes?.length) return;
    const endpoint = end ? nodes.at(-1)! : nodes[0];
    if (endpoint.x === point.x && endpoint.y === point.y) return endpoint;
    return nodes.find((n) => n.x === point.x && n.y === point.y);
  }

  function turn(from: RoadArc, to: RoadArc) {
    if (!permits(from.r, from.direction) || !permits(to.r, to.direction)) return false;
    const node = at(from.r, from.to, from.direction > 0);
    const next = at(to.r, from.to, to.direction < 0);
    if (node && next && node.id !== next.id) return false;
    if (next?.noEntry === to.direction) return false;
    if (!node?.restrictions.length) return true;
    let only = false, allowed = false;
    for (const r of node.restrictions) {
      if (r.d !== from.direction || !r.to) continue;
      // no_u_turn can refer to the SAME way on both sides of the
      // intersection. Continuing along it is not doubling back.
      const match = r.to === to.r.rules?.id &&
        (r.to !== from.r.rules!.id || (r.restriction.endsWith('_u_turn') === (from.edge === to.edge)));
      if (r.restriction.startsWith('only_')) {
        only = true;
        if (match) allowed = true;
      } else if (match) return false;
    }
    return !only || allowed;
  }

  // turn:lanes describes markings, not a substitute for a restriction
  // relation. Bias route selection at the indicated end of the way.
  function preference(path: { a: Pick<RoadArc, 'r' | 'direction' | 'to' | 'laneCount'>; laneIndex: number }, angle: number) {
    const {r, direction: d, to, laneCount: n} = path.a;
    const turns = d > 0 ? r.rules?.turnForward : r.rules?.turnBackward;
    if (!turns || path.laneIndex < 0) return 1;
    const end = d > 0 ? r.points.length - 2 : 0;
    if (r.points[end] !== to.x || r.points[end + 1] !== to.y) return 1;
    const lane = turns.split('|')[n - 1 - path.laneIndex];
    if (!lane || lane === 'none' || lane.includes('merge_to')) return 1;
    const movement = Math.abs(angle) < .45 ? 'through' : angle > 0 ? 'left' : 'right';
    return lane.split(';').some((x: string) => x === movement || x.endsWith('_' + movement)) ? 1 : .001;
  }

  return {attach, permits, directions, offset, lane, turn, preference};
}
