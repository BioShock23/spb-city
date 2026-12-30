import { createHeap } from './heap.ts';
import type { Vec2 } from '../../../engine/shared/math/vec3.ts';
import type { RoadNode, RoadPart } from './graph.ts';
import type { RoadSpot } from './nearby.ts';

const TURN_BACK = 30;
const TRIES = 12;

export const UNREACHABLE = 1e9;

export type Route = ReturnType<typeof leadTo>;

export interface PathPoint {
  place: Vec2;
  part: RoadPart;
}

/** Пути от всех перекрёстков к цели: far хранит длину пути, next следующий перекрёсток, -1 у концов участка с целью. */
export const leadTo = (nodes: RoadNode[], goal: RoadSpot, limit: number) => {
  const far = new Float64Array(nodes.length).fill(UNREACHABLE);
  const next = new Int32Array(nodes.length).fill(-1);
  const reached: number[] = [];
  const heap = createHeap();
  const reach = (node: number, cost: number, from: number) => {
    if (cost >= far[node]) return;
    [far[node], next[node]] = [cost, from];
    heap.push(cost, node);
  };
  reach(goal.part.a, goal.at, -1);
  reach(goal.part.b, goal.part.length - goal.at, -1);
  while (heap.size) {
    const [cost, node] = heap.pop();
    if (cost > far[node] || cost > limit) continue;
    reached.push(node);
    for (const [to, length] of nodes[node].links) reach(to, cost + length, node);
  }
  return { goal, far, next, reached };
};

export const distanceLeft = ({ goal, far }: Route, { part, at }: RoadSpot) => {
  if (part === goal.part) return Math.abs(at - goal.at);
  return Math.min(far[part.a] + at, far[part.b] + part.length - at);
};

const firstNode = ({ far, next, goal }: Route, { part, at }: RoadSpot, heading: number[] | null | undefined) => {
  if (part === goal.part) return null;
  const { a, b, length, along } = part;
  const forward = heading ? heading[0] * along[0] + heading[1] * along[1] : 0;
  const ways = [
    { node: a, other: b, cost: far[a] + at, facing: -forward },
    { node: b, other: a, cost: far[b] + length - at, facing: forward },
  ];
  for (const way of ways) if (way.facing < -0.3) way.cost += TURN_BACK;
  const [best, spare] = ways.sort((one, two) => one.cost - two.cost);
  return next[best.node] === best.other && spare.cost < UNREACHABLE ? spare.node : best.node;
};

/** Точки пути к цели, пока не наберётся length метров. */
export const pathAlong = (nodes: RoadNode[], route: Route, from: RoadSpot, heading: number[] | null | undefined, length: number) => {
  const points: PathPoint[] = [{ place: from.place, part: from.part }];
  let node = firstNode(route, from, heading);
  let left = length;
  while (node !== null && node >= 0 && left > 0) {
    const { x, y } = nodes[node];
    const last = points.at(-1)!.place;
    const gap = Math.hypot(x - last[0], y - last[1]);
    if (gap > 0.4) points.push({ place: [x, y], part: from.part });
    left -= gap;
    node = route.next[node];
  }
  if (left > 0) points.push({ place: route.goal.place, part: route.goal.part });
  return points;
};

/** Случайное место на улице, от которого до цели ехать от near до far метров. */
export const samplePlace = (nodes: RoadNode[], { far: costs, reached }: Route, near: number, far: number): Vec2 | null => {
  for (let i = 0; i < TRIES; i++) {
    const node = reached[Math.floor(Math.random() * reached.length)];
    if (node === undefined) return null;
    const { links } = nodes[node];
    const [to] = links[Math.floor(Math.random() * links.length)];
    const share = Math.random();
    const cost = costs[node] + (costs[to] - costs[node]) * share;
    if (cost < near || cost > far) continue;
    const [start, end] = [nodes[node], nodes[to]];
    return [start.x + (end.x - start.x) * share, start.y + (end.y - start.y) * share];
  }
  return null;
};
