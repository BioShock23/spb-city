import type { Vec2 } from '../../src/engine/shared/math/vec3.ts';

export type Tags = Record<string, string>;

export interface OsmNode {
  type: 'node';
  id: number;
  lat: number;
  lon: number;
  tags?: Tags;
}

export interface OsmWay {
  type: 'way';
  id: number;
  nodes: number[];
  tags?: Tags;
}

interface OsmRelation {
  type: 'relation';
  id: number;
  members: { type: string; ref: number; role: string }[];
  tags?: Tags;
}

/** Замкнутый контур с дырами; id нужен, чтобы дом выглядел одинаково при каждой сборке. */
export interface Shape {
  id: number;
  tags: Tags;
  outers: Vec2[][];
  inners: Vec2[][];
}

export interface Line {
  id: number;
  tags: Tags;
  points: Vec2[];
}

export type Map = ReturnType<typeof readOsm>;

const isRing = (nodes: number[]) => nodes.length > 3 && nodes[0] === nodes.at(-1);

/** Сшивает линии отношения в кольца. Незамкнутые, обрезанные краем карты, отбрасывает. */
const joinRings = (lines: number[][]) => {
  const rings: number[][] = [];
  const open = lines.map((line) => [...line]);
  while (open.length) {
    let ring = open.pop()!;
    while (!isRing(ring)) {
      const end = ring.at(-1);
      const next = open.findIndex((line) => line[0] === end || line.at(-1) === end);
      if (next < 0) break;
      const [line] = open.splice(next, 1) as [number[]];
      ring = [...ring, ...(line[0] === end ? line : line.reverse()).slice(1)];
    }
    if (isRing(ring)) rings.push(ring);
  }
  return rings;
};

/** Разбирает ответ Overpass: точки, линии и площади уже в метрах игры. */
export const readOsm = (elements: (OsmNode | OsmWay | OsmRelation)[], project: (lon: number, lat: number) => Vec2) => {
  const places = new globalThis.Map<number, Vec2>();
  const nodes: { id: number; tags: Tags; at: Vec2 }[] = [];
  const ways = new globalThis.Map<number, OsmWay>();
  const relations = new globalThis.Map<number, OsmRelation>();
  for (const element of elements) {
    if (element.type === 'node') {
      const at = project(element.lon, element.lat);
      places.set(element.id, at);
      if (element.tags) nodes.push({ id: element.id, tags: element.tags, at });
    } else if (element.type === 'way') {
      const known = ways.get(element.id);
      if (!known?.tags) ways.set(element.id, element);
    } else relations.set(element.id, element);
  }
  const pointsOf = (ids: number[]) => ids.flatMap((id) => (places.has(id) ? [places.get(id)!] : []));
  const lines: Line[] = [];
  const shapes: Shape[] = [];
  for (const { id, tags, nodes: ids } of ways.values()) {
    if (!tags) continue;
    if (isRing(ids)) shapes.push({ id, tags, outers: [pointsOf(ids).slice(0, -1)], inners: [] });
    lines.push({ id, tags, points: pointsOf(ids) });
  }
  for (const { id, tags = {}, members } of relations.values()) {
    const partsOf = (isInner: boolean) =>
      joinRings(members.flatMap(({ type, ref, role }) => (type === 'way' && (role === 'inner') === isInner && ways.has(ref) ? [ways.get(ref)!.nodes] : []))).map((ring) => pointsOf(ring).slice(0, -1));
    shapes.push({ id, tags, outers: partsOf(false), inners: partsOf(true) });
  }
  return { nodes, lines, shapes };
};
