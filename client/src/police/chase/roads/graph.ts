// @ts-nocheck
const CAR_HALF = 0.95;
const PARKED = 2.1;
const KERB = 0.3;
const SHORTEST = 0.05;

const nodeKey = (x: number, y: number) => Math.round(x * 4) * 200003 + Math.round(y * 4);

const describePart = (from, to, length: number, { w: width, roadClass: kind }) => {
  const half = Math.max(0.5, width / 2 - CAR_HALF);
  return {
    from, to, length, width, half,
    along: [(to[0] - from[0]) / length, (to[1] - from[1]) / length],
    clean: Math.max(0.5, half - (kind >= 2 && width >= 7 ? PARKED : KERB)),
  };
};

/** Граф улиц: прямые участки parts и перекрёстки nodes со связями [сосед, длина]. */
export const buildGraph = (roads) => {
  const nodes = [];
  const parts = [];
  const byKey = new Map();

  const nodeAt = (x: number, y) => {
    const key = nodeKey(x, y);
    if (!byKey.has(key)) byKey.set(key, nodes.push({ x, y, links: [] }) - 1);
    return byKey.get(key);
  };

  for (const road of roads) {
    const { points } = road;
    for (let i = 0; i < points.length - 2; i += 2) {
      const [from, to] = [[points[i], points[i + 1]], [points[i + 2], points[i + 3]]];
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
