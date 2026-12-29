// @ts-nocheck
// This factory runs in both bundles. No network, DOM or player input.
export function roadTraffic() {
  function attach(roads, bytes) {
    const {records,plan} = JSON.parse(new TextDecoder().decode(bytes));
    for (const i in plan) roads[i].controls=plan[i];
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
        road.laneCount = forward + backward;
        // Keep the existing kerb line unless the updated lanes would be
        // impossibly narrow. Centreline, heights and bridge indices stay intact.
        road.w = Math.max(road.w, road.laneCount * 2.8);
      }
    }
  }

  function permits(road, d: number) {
    if (!road.rules) return d > 0 || !road.isOneWay;
    return d > 0 ? road.rules.allowForward : road.rules.allowBackward;
  }

  function directions(road, preferred = 1) {
    return [preferred, -preferred].filter((d) => permits(road, d));
  }

  // Lane 0 in the traffic simulator is the rightmost lane. Offsets are
  // measured from the centreline along its left normal, even in reverse.
  function offset(road, d: number, lane: number) {
    const inset=road.rules?.lines?.inset;
    if (inset) return d * ((road.w-inset)*(lane+.5)/road.laneCount-road.w/2);
    return d * road.w * ((lane + .5) / road.laneCount - .5);
  }

  function lane(arc, preferred: number, bus) {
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

  function at(road, point, end: boolean) {
    const nodes = road.rules?.nodes;
    if (!nodes?.length) return;
    const endpoint = end ? nodes.at(-1) : nodes[0];
    if (endpoint.x === point.x && endpoint.y === point.y) return endpoint;
    return nodes.find((n) => n.x === point.x && n.y === point.y);
  }

  function turn(from, to) {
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
        (r.to !== from.r.rules.id || (r.restriction.endsWith('_u_turn') === (from.edge === to.edge)));
      if (r.restriction.startsWith('only_')) {
        only = true;
        if (match) allowed = true;
      } else if (match) return false;
    }
    return !only || allowed;
  }

  // turn:lanes describes markings, not a substitute for a restriction
  // relation. Bias route selection at the indicated end of the way.
  function preference(path, angle: number) {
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
