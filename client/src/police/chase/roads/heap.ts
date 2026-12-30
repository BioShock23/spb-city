/** Двоичная куча: pop отдаёт самую дешёвую пару [цена, узел]. */
export const createHeap = () => {
  const items: [cost: number, node: number][] = [];
  const swap = (one: number, two: number) => ([items[one], items[two]] = [items[two], items[one]]);

  const sinkFirst = () => {
    for (let at = 0; ;) {
      let least = at;
      for (const child of [at * 2 + 1, at * 2 + 2]) if (child < items.length && items[child][0] < items[least][0]) least = child;
      if (least === at) return;
      swap(least, at);
      at = least;
    }
  };

  return {
    get size() {
      return items.length;
    },
    push(cost: number, node: number) {
      let at = items.push([cost, node]) - 1;
      while (at && items[(at - 1) >> 1][0] > items[at][0]) {
        const up = (at - 1) >> 1;
        swap(up, at);
        at = up;
      }
    },
    pop() {
      const top = items[0];
      const last = items.pop()!;
      if (!items.length) return top;
      items[0] = last;
      sinkFirst();
      return top;
    },
  };
};
