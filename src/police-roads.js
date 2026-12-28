(() => {
  const CELL = 24;
  const BIG = 1e9;
  const CAR_HALF = 0.95;
  const PARKED = 2.1;
  const TURN_BACK = 30;

  const nodeKey = (x, y) => Math.round(x * 4) * 200003 + Math.round(y * 4);
  const cellKey = (column, row) => column * 100003 + row;
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

  const createHeap = () => {
    const items = [];
    return {
      get size() {
        return items.length;
      },
      push(cost, node) {
        let at = items.push([cost, node]) - 1;
        while (at && items[(at - 1) >> 1][0] > items[at][0]) {
          const up = (at - 1) >> 1;
          [items[up], items[at]] = [items[at], items[up]];
          at = up;
        }
      },
      pop() {
        const top = items[0];
        const last = items.pop();
        if (!items.length) return top;
        items[0] = last;
        for (let at = 0; ;) {
          let least = at;
          for (const child of [at * 2 + 1, at * 2 + 2]) if (child < items.length && items[child][0] < items[least][0]) least = child;
          if (least === at) return top;
          [items[least], items[at]] = [items[at], items[least]];
          at = least;
        }
      },
    };
  };

  window.__createPoliceRoads = (roads) => {
    const nodes = [];
    const parts = [];
    const byKey = new Map();
    const cells = new Map();

    const nodeAt = (x, y) => {
      const key = nodeKey(x, y);
      if (!byKey.has(key)) byKey.set(key, nodes.push({ x, y, links: [] }) - 1);
      return byKey.get(key);
    };

    const file = (part) => {
      const [low, high] = [[0, 1], [0, 1]].map((ends, axis) => {
        const [from, to] = [part.from[axis], part.to[axis]];
        return ends.map((end) => Math.floor(((end ? Math.max(from, to) : Math.min(from, to)) + (end ? 1 : -1) * part.width * 0.5) / CELL));
      });
      for (let column = low[0]; column <= low[1]; column++) for (let row = high[0]; row <= high[1]; row++) {
        const key = cellKey(column, row);
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(part);
      }
    };

    for (const { p, w, c } of roads) {
      for (let i = 0; i < p.length - 2; i += 2) {
        const [from, to] = [[p[i], p[i + 1]], [p[i + 2], p[i + 3]]];
        const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
        if (length < 0.05) continue;
        const half = Math.max(0.5, w / 2 - CAR_HALF);
        const part = {
          from, to, length, width: w, half, a: nodeAt(...from), b: nodeAt(...to),
          along: [(to[0] - from[0]) / length, (to[1] - from[1]) / length],
          clean: Math.max(0.5, half - (c >= 2 && w >= 7 ? PARKED : 0.3)),
        };
        parts.push(part);
        nodes[part.a].links.push([part.b, length]);
        nodes[part.b].links.push([part.a, length]);
        file(part);
      }
    }

    const project = (part, x, y) => {
      const [dx, dy] = [x - part.from[0], y - part.from[1]];
      const at = clamp(dx * part.along[0] + dy * part.along[1], 0, part.length);
      const place = [part.from[0] + part.along[0] * at, part.from[1] + part.along[1] * at];
      return { part, at, place, away: Math.hypot(x - place[0], y - place[1]) };
    };

    const nearest = (x, y, reach = 1) => {
      const [column, row] = [Math.floor(x / CELL), Math.floor(y / CELL)];
      let best = null;
      for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) for (const part of cells.get(cellKey(column + i, row + j)) ?? []) {
        const found = project(part, x, y);
        found.outside = found.away - part.half;
        if (!best || found.outside < best.outside) best = found;
      }
      return best;
    };

    const outside = (x, y, reach = 0) => nearest(x, y, reach)?.outside ?? BIG;

    const lead = (x, y, limit = 380) => {
      const goal = nearest(x, y, 2);
      if (!goal) return null;
      const far = new Float64Array(nodes.length).fill(BIG);
      const next = new Int32Array(nodes.length).fill(-1);
      const reached = [];
      const heap = createHeap();
      const reach = (node, cost, from) => {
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

    const ahead = ({ far, next, goal }, from, heading) => {
      if (from.part === goal.part) return null;
      const { a, b, length, along } = from.part;
      const forward = heading ? heading[0] * along[0] + heading[1] * along[1] : 0;
      const ways = [
        { node: a, other: b, cost: far[a] + from.at, facing: -forward },
        { node: b, other: a, cost: far[b] + length - from.at, facing: forward },
      ];
      for (const way of ways) if (way.facing < -0.3) way.cost += TURN_BACK;
      const [best, spare] = ways.sort((one, two) => one.cost - two.cost);
      return next[best.node] === best.other && spare.cost < BIG ? spare.node : best.node;
    };

    return {
      parts,
      nodes,
      nearest,
      outside,
      lead,
      distance(route, from) {
        if (from.part === route.goal.part) return Math.abs(from.at - route.goal.at);
        return Math.min(route.far[from.part.a] + from.at, route.far[from.part.b] + from.part.length - from.at);
      },
      path(route, from, heading, length = 90) {
        const points = [{ place: from.place, part: from.part }];
        let node = ahead(route, from, heading);
        let left = length;
        while (node !== null && node >= 0 && left > 0) {
          const { x, y } = nodes[node];
          const last = points.at(-1).place;
          const gap = Math.hypot(x - last[0], y - last[1]);
          if (gap > 0.4) points.push({ place: [x, y], part: from.part });
          left -= gap;
          node = route.next[node];
        }
        if (left > 0) points.push({ place: route.goal.place, part: route.goal.part });
        return points;
      },
      straight([x, y], [tx, ty], margin = 0.3) {
        const count = Math.ceil(Math.hypot(tx - x, ty - y) / 2.5);
        for (let i = 1; i <= count; i++) if (outside(x + ((tx - x) * i) / count, y + ((ty - y) * i) / count) > margin) return false;
        return true;
      },
      sample(route, near, far) {
        for (let i = 0; i < 12; i++) {
          const node = route.reached[Math.floor(Math.random() * route.reached.length)];
          if (node === undefined) return null;
          const links = nodes[node].links;
          const [to] = links[Math.floor(Math.random() * links.length)];
          const share = Math.random();
          const cost = route.far[node] + (route.far[to] - route.far[node]) * share;
          if (cost < near || cost > far) continue;
          const [from, end] = [nodes[node], nodes[to]];
          return [from.x + (end.x - from.x) * share, from.y + (end.y - from.y) * share];
        }
        return null;
      },
    };
  };
})();
