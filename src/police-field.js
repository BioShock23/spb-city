(() => {
  const CELL = 1.5;
  const REACH = 62;
  const SIDE = Math.ceil(REACH / CELL);
  const WIDTH = SIDE * 2 + 1;
  const BUDGET = 1.5;
  const FRESH = 0.7;
  const MOVED = 3;
  const REMEMBER = 40000;
  const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

  window.__createPoliceField = (game) => {
    const known = new Map();
    let ready = null;
    let draft = null;
    let age = Infinity;

    const standable = (x, y, height) => !game.inB(x, y) && !game.inSol(x, y) && game.ground(x, y, height + 1) !== null;

    const open = (column, row, height) => {
      const key = `${column}/${row}/${height > 2 ? 1 : 0}`;
      const before = known.get(key);
      if (before !== undefined) return before;
      if (known.size > REMEMBER) known.clear();
      const answer = standable((column + 0.5) * CELL, (row + 0.5) * CELL, height);
      known.set(key, answer);
      return answer;
    };

    const begin = ({ x, y, height }) => {
      const [column, row] = [Math.floor(x / CELL), Math.floor(y / CELL)];
      const far = new Float32Array(WIDTH * WIDTH).fill(Infinity);
      const middle = SIDE * WIDTH + SIDE;
      far[middle] = 0;
      return { x, y, height, left: column - SIDE, low: row - SIDE, far, queue: [middle], next: 0 };
    };

    const spread = (field) => {
      const { far, queue, left, low, height } = field;
      for (const until = performance.now() + BUDGET; field.next < queue.length;) {
        const cell = queue[field.next++];
        const [column, row] = [cell % WIDTH, Math.floor(cell / WIDTH)];
        const free = STEPS.map(([dx, dy]) => {
          const [c, r] = [column + dx, row + dy];
          return c >= 0 && r >= 0 && c < WIDTH && r < WIDTH && open(left + c, low + r, height);
        });
        STEPS.forEach(([dx, dy], i) => {
          if (!free[i] || (i > 3 && !(free[dx > 0 ? 0 : 1] && free[dy > 0 ? 2 : 3]))) return;
          const target = cell + dx + dy * WIDTH;
          const length = far[cell] + (i > 3 ? 1.414 : 1);
          if (length >= far[target] - 0.01) return;
          if (far[target] === Infinity || length < far[target] - 1) queue.push(target);
          far[target] = length;
        });
        if ((field.next & 31) === 0 && performance.now() > until) return false;
      }
      return true;
    };

    const cellAt = ({ left, low }, x, y) => {
      const [column, row] = [Math.floor(x / CELL) - left, Math.floor(y / CELL) - low];
      return column < 0 || row < 0 || column >= WIDTH || row >= WIDTH ? -1 : row * WIDTH + column;
    };
    const placeOf = ({ left, low }, cell) => [((cell % WIDTH) + left + 0.5) * CELL, (Math.floor(cell / WIDTH) + low + 0.5) * CELL];
    const clear = ([x, y], [tx, ty], height) => {
      const count = Math.ceil(Math.hypot(tx - x, ty - y) / 0.7);
      for (let i = 1; i <= count; i++) if (!standable(x + ((tx - x) * i) / count, y + ((ty - y) * i) / count, height)) return false;
      return true;
    };

    const downhill = (cell) => {
      const [column, row] = [cell % WIDTH, Math.floor(cell / WIDTH)];
      let best = cell;
      for (const [dx, dy] of STEPS) {
        const [c, r] = [column + dx, row + dy];
        if (c < 0 || r < 0 || c >= WIDTH || r >= WIDTH) continue;
        if (ready.far[r * WIDTH + c] < ready.far[best]) best = r * WIDTH + c;
      }
      return best;
    };

    return {
      standable,
      step(goal, dt) {
        age += dt;
        const moved = !ready || Math.hypot(goal.x - ready.x, goal.y - ready.y) > MOVED;
        if (!draft && moved && age > FRESH) draft = begin(goal);
        if (!draft || !spread(draft)) return;
        [ready, draft, age] = [draft, null, 0];
      },
      reset: () => ([ready, draft, age] = [null, null, Infinity]),
      get ready() {
        return Boolean(ready);
      },
      distance(x, y) {
        const cell = ready ? cellAt(ready, x, y) : -1;
        return cell < 0 ? Infinity : ready.far[cell] * CELL;
      },
      toward(x, y) {
        let cell = ready ? cellAt(ready, x, y) : -1;
        if (cell < 0) return null;
        let target = null;
        for (let i = 0; i < 5; i++) {
          const next = downhill(cell);
          if (next === cell) break;
          const place = placeOf(ready, next);
          if (target && !clear([x, y], place, ready.height)) break;
          [target, cell] = [place, next];
        }
        return target;
      },
      sample(near, far) {
        if (!ready) return null;
        for (let i = 0; i < 40; i++) {
          const cell = ready.queue[Math.floor(Math.random() * ready.queue.length)];
          const length = ready.far[cell] * CELL;
          if (length >= near && length <= far) return placeOf(ready, cell);
        }
        return null;
      },
    };
  };
})();
