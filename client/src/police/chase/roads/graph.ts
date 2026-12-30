import type { Road } from '../../../engine/shared/city/decode/roads-and-water.ts';
import type { Vec2 } from '../../../engine/shared/math/vec3.ts';

const CAR_HALF = 0.95;
const PARKED = 2.1;
const KERB = 0.3;
const SHORTEST = 0.05;

/** прямой участок улицы между узлами a и b */
export interface RoadPart {
  from: Vec2;
  to: Vec2;
  length: number;
  width: number;
  /** сколько метров от оси может проехать машина */
  half: number;
  along: Vec2;
  /** то же, но мимо стоящих у края */
  clean: number;
  a: number;
  b: number;
}

export interface RoadNode {
  x: number;
  y: number;
  /** сосед и длина до него */
  links: Vec2[];
}

/** улица, как её видит погоня */
export type Street = Pick<Road, 'points' | 'w' | 'roadClass'>;

const nodeKey = (x: number, y: number) => Math.round(x * 4) * 200003 + Math.round(y * 4);

const describePart = (from: Vec2, to: Vec2, length: number, { w: width, roadClass: kind }: Street): Omit<RoadPart, 'a' | 'b'> => {
  const half = Math.max(0.5, width / 2 - CAR_HALF);
  return {
    from, to, length, width, half,
    along: [(to[0] - from[0]) / length, (to[1] - from[1]) / length],
    clean: Math.max(0.5, half - (kind >= 2 && width >= 7 ? PARKED : KERB)),
  };
};

/** Граф улиц: прямые участки parts и перекрёстки nodes со связями [сосед, длина]. */
export const buildGraph = (roads: Street[]) => {
  const nodes: RoadNode[] = [];
  const parts: RoadPart[] = [];
  const byKey = new Map<number, number>();

  const nodeAt = (x: number, y: number) => {
    const key = nodeKey(x, y);
    if (!byKey.has(key)) byKey.set(key, nodes.push({ x, y, links: [] }) - 1);
    return byKey.get(key)!;
  };

  for (const road of roads) {
    const { points } = road;
    for (let i = 0; i < points.length - 2; i += 2) {
      const [from, to] = [[points[i], points[i + 1]], [points[i + 2], points[i + 3]]] as [Vec2, Vec2];
      const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
      if (length < SHORTEST) continue;
      const part = { ...describePart(from, to, length, road), a: nodeAt(...from), b: nodeAt(...to) };
      parts.push(part);
      nodes[part.a].links.push([part.b, length]);
      nodes[part.b].links.push([part.a, length]);
    }
  }
  return { nodes, parts };
};
