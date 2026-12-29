// @ts-nocheck
import { buildGraph } from './roads/graph.ts';
import { createNearest } from './roads/nearby.ts';
import { distanceLeft, leadTo, pathAlong, samplePlace, UNREACHABLE } from './roads/route.ts';

const STRIDE = 2.5;

/** Улицы, по которым ездит полиция: где дорога, как доехать и далеко ли. */
export const createRoads = (list) => {
  const { nodes, parts } = buildGraph(list);
  const nearest = createNearest(parts);
  const outside = (x, y, reach = 0) => nearest(x, y, reach)?.outside ?? UNREACHABLE;

  return {
    parts,
    nodes,
    nearest,
    outside,
    lead(x, y, limit = 380) {
      const goal = nearest(x, y, 2);
      return goal && leadTo(nodes, goal, limit);
    },
    distance: distanceLeft,
    path: (route, from, heading, length = 90) => pathAlong(nodes, route, from, heading, length),
    straight([x, y], [tx, ty], margin = 0.3) {
      const count = Math.ceil(Math.hypot(tx - x, ty - y) / STRIDE);
      for (let i = 1; i <= count; i++) if (outside(x + ((tx - x) * i) / count, y + ((ty - y) * i) / count) > margin) return false;
      return true;
    },
    sample: (route, near, far) => samplePlace(nodes, route, near, far),
  };
};
