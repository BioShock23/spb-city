/** вершина кольца в двусвязном списке, вторая пара связей идёт по порядку клеток */
interface RingNode {
  pointIndex: number;
  x: number;
  y: number;
  prev: RingNode;
  next: RingNode;
  z: number;
  prevZ: RingNode | null;
  nextZ: RingNode | null;
}


/** сколько рёбер кольца накрывает один блок поиска */
const EDGES_PER_BLOCK = 16;

/** дыры из одной точки: такие точки нельзя выбрасывать при чистке кольца */
const steinerPoints = new Set<RingNode>();

const earcutSplitQueue: RingNode[] = [];

let hasFilteredPoints = false;

let linkedRingCount = 0;

let linkedPointCount = 0;

/** earcut: треугольники по полигону с дырами */
export function triangulate(coords: ArrayLike<number>, holeIndices?: number[], dim = 2) {
  const hasHoles = holeIndices && holeIndices.length;
  const outerLength = hasHoles ? holeIndices[0] * dim : coords.length;
  if (steinerPoints.size) {
    steinerPoints.clear();
  }
  linkedRingCount = linkedPointCount = 0;
  let outerNode = linkRing(coords, 0, outerLength, dim, true);
  const triangles: number[] = [];
  if (!outerNode || outerNode.next === outerNode.prev) {
    return triangles;
  }
  let minX = 0;
  let minY = 0;
  let invSize = 0;
  if (hasHoles) {
    outerNode = eliminateHoles(coords, holeIndices, outerNode, dim);
  }
  if (coords.length > 80 * dim) {
    minX = coords[0];
    minY = coords[1];
    let maxX = minX;
    let maxY = minY;
    for (let i = dim; i < outerLength; i += dim) {
      const x = coords[i];
      const y = coords[i + 1];
      if (x < minX) {
        minX = x;
      }
      if (y < minY) {
        minY = y;
      }
      if (x > maxX) {
        maxX = x;
      }
      if (y > maxY) {
        maxY = y;
      }
    }
    invSize = Math.max(maxX - minX, maxY - minY);
    invSize = invSize !== 0 ? 32767 / invSize : 0;
  }
  for (earcutLinked(outerNode, triangles, minX, minY, invSize); earcutSplitQueue.length;) {
    earcutLinked(earcutSplitQueue.pop()!, triangles, minX, minY, invSize);
  }
  return triangles;
}

function linkRing(coords: ArrayLike<number>, start: number, end: number, dim: number, clockwise: boolean): RingNode | null {
  let last: RingNode | null = null;
  const ringArea = signedArea(coords, start, end, dim);
  linkedRingCount += clockwise ? Math.abs(ringArea) : -Math.abs(ringArea);
  if (clockwise === ringArea > 0) {
    for (let i = start; i < end; i += dim) {
      last = insertNode((i / dim) | 0, coords[i], coords[i + 1], last);
    }
  } else {
    for (let i = end - dim; i >= start; i -= dim) {
      last = insertNode((i / dim) | 0, coords[i], coords[i + 1], last);
    }
  }
  if (last && samePoint(last, last.next)) {
    removeNode(last);
    last = last.next;
  }
  return last;
}

function filterPoints(start: RingNode, end = start): RingNode {
  const isFullPass = end === start;
  let node = start;
  let again: boolean;
  do {
    again = false;
    if (
      node !== node.next &&
      (steinerPoints.size === 0 || !steinerPoints.has(node)) &&
      (samePoint(node, node.next) || cornerArea(node.prev, node, node.next) === 0)
    ) {
      if (isFullPass || node === end) {
        end = node.prev;
      }
      hasFilteredPoints = true;
      removeNode(node);
      node = node.prev;
      again = true;
    } else if (isFullPass || node !== end) {
      node = node.next;
      again = !isFullPass;
    }
  } while (again || node !== end);
  return end;
}

/** отрезает уши, пока кольцо не кончится */
function earcutLinked(ear: RingNode, triangles: number[], minX: number, minY: number, invSize: number) {
  if (invSize) {
    indexByZOrder(ear, minX, minY, invSize);
  }
  let stop = ear;
  let splitTried = false;
  let isConvex = invSize ? isConvexRing(ear) : false;
  let areaSum = 0;
  for (; ear.prev !== ear.next;) {
    const prevNode = ear.prev;
    const nextNode = ear.next;
    const turn = cornerArea(prevNode, ear, nextNode);
    if (turn < 0 && (isConvex || (invSize ? isEarHashed(ear, minX, minY, invSize) : isEar(ear)))) {
      triangles.push(prevNode.pointIndex, ear.pointIndex, nextNode.pointIndex);
      areaSum -= turn;
      removeNode(ear);
      ear = nextNode;
      stop = nextNode;
      continue;
    }
    isConvex = false;
    ear = nextNode;
    if (ear === stop) {
      hasFilteredPoints = false;
      ear = filterPoints(ear);
      if (hasFilteredPoints) {
        stop = ear;
        continue;
      }
      if (!splitTried) {
        ear = cureLocalIntersections(ear, triangles);
        stop = ear;
        splitTried = true;
        continue;
      }
      splitEarcut(ear);
      break;
    }
  }
  linkedPointCount += areaSum;
}

function isConvexRing(start: RingNode) {
  let node = start;
  do {
    if (cornerArea(node.prev, node, node.next) >= 0) {
      return false;
    }
    node = node.next;
  } while (node !== start);
  return true;
}

function isEar(ear: RingNode) {
  const a = ear.prev;
  const b = ear;
  const c = ear.next;
  const ax = a.x;
  const bx = b.x;
  const cx = c.x;
  const ay = a.y;
  const by = b.y;
  const cy = c.y;
  const minX = Math.min(ax, bx, cx);
  const minY = Math.min(ay, by, cy);
  const maxX = Math.max(ax, bx, cx);
  const maxY = Math.max(ay, by, cy);
  let node = c.next;
  for (; node !== a;) {
    if (
      node.x >= minX &&
      node.x <= maxX &&
      node.y >= minY &&
      node.y <= maxY &&
      !(ax === node.x && ay === node.y) &&
      pointInTriangle(ax, ay, bx, by, cx, cy, node.x, node.y) &&
      cornerArea(node.prev, node, node.next) >= 0
    ) {
      return false;
    }
    node = node.next;
  }
  return true;
}

/** проверка уха по соседям в z-порядке */
function isEarHashed(ear: RingNode, minX: number, minY: number, invSize: number) {
  const a = ear.prev;
  const b = ear;
  const c = ear.next;
  const ax = a.x;
  const bx = b.x;
  const cx = c.x;
  const ay = a.y;
  const by = b.y;
  const cy = c.y;
  const boxMinX = Math.min(ax, bx, cx);
  const boxMinY = Math.min(ay, by, cy);
  const boxMaxX = Math.max(ax, bx, cx);
  const boxMaxY = Math.max(ay, by, cy);
  const minZ = zOrder(boxMinX, boxMinY, minX, minY, invSize);
  const maxZ = zOrder(boxMaxX, boxMaxY, minX, minY, invSize);
  let lower = ear.prevZ;
  for (; lower && lower.z >= minZ;) {
    if (
      lower.x >= boxMinX &&
      lower.x <= boxMaxX &&
      lower.y >= boxMinY &&
      lower.y <= boxMaxY &&
      lower !== c &&
      !(ax === lower.x && ay === lower.y) &&
      pointInTriangle(ax, ay, bx, by, cx, cy, lower.x, lower.y) &&
      cornerArea(lower.prev, lower, lower.next) >= 0
    ) {
      return false;
    }
    lower = lower.prevZ;
  }
  let upper = ear.nextZ;
  for (; upper && upper.z <= maxZ;) {
    if (
      upper.x >= boxMinX &&
      upper.x <= boxMaxX &&
      upper.y >= boxMinY &&
      upper.y <= boxMaxY &&
      upper !== c &&
      !(ax === upper.x && ay === upper.y) &&
      pointInTriangle(ax, ay, bx, by, cx, cy, upper.x, upper.y) &&
      cornerArea(upper.prev, upper, upper.next) >= 0
    ) {
      return false;
    }
    upper = upper.nextZ;
  }
  return true;
}

function cureLocalIntersections(start: RingNode, triangles: number[]) {
  let node = start;
  let isCured = false;
  do {
    const a = node.prev;
    const b = node.next.next;
    if (segmentsIntersect(a, node, node.next, b, false) && locallyInside(a, b) && locallyInside(b, a)) {
      triangles.push(a.pointIndex, node.pointIndex, b.pointIndex);
      linkedPointCount += Math.abs(cornerArea(a, node, b));
      removeNode(node);
      removeNode(node.next);
      node = start = b;
      isCured = true;
    }
    node = node.next;
  } while (node !== start);
  return isCured ? filterPoints(node) : node;
}

function splitEarcut(start: RingNode) {
  let a = start;
  do {
    let b = a.next.next;
    for (; b !== a.prev;) {
      if (a.pointIndex !== b.pointIndex && isValidDiagonal(a, b)) {
        let c = splitRing(a, b);
        a = filterPoints(a, a.next);
        c = filterPoints(c, c.next);
        earcutSplitQueue.push(c, a);
        return;
      }
      b = b.next;
    }
    a = a.next;
  } while (a !== start);
}

let areBlocksIndexed = false;

/** присоединяет все дыры к внешнему кольцу */
function eliminateHoles(coords: ArrayLike<number>, holeIndices: number[], outerNode: RingNode, dim: number) {
  const queue: RingNode[] = [];
  for (let i = 0, holeCount = holeIndices.length; i < holeCount; i++) {
    const start = holeIndices[i] * dim;
    const end = i < holeCount - 1 ? holeIndices[i + 1] * dim : coords.length;
    const list = linkRing(coords, start, end, dim, false)!;
    if (list === list.next) {
      steinerPoints.add(list);
    }
    queue.push(leftmostNode(list));
  }
  queue.sort(compareHoles);
  resetBlockIndex(coords.length / dim, holeIndices.length);
  indexRingBlocks(outerNode, outerNode);
  areBlocksIndexed = true;
  for (let i = 0; i < queue.length; i++) {
    outerNode = eliminateHole(queue[i], outerNode);
  }
  areBlocksIndexed = false;
  return filterPoints(outerNode);
}

function compareHoles(a: RingNode, b: RingNode) {
  return a.x - b.x || a.y - b.y || (a.next.y - a.y) / (a.next.x - a.x) - (b.next.y - b.y) / (b.next.x - b.x);
}

function eliminateHole(hole: RingNode, outerNode: RingNode) {
  const bridge: RingNode | null | undefined = findHoleBridge(hole, outerNode);
  if (!bridge) {
    return outerNode;
  }
  const bridgeReverse = splitRing(bridge, hole);
  const bridgeNext = bridgeReverse.next;
  indexRingBlocks(bridge, bridgeNext.next);
  filterPoints(bridgeReverse.prev, bridgeReverse);
  const prevBridge = bridge.prev;
  return cornerArea(prevBridge, bridge, hole) === 0 &&
    (prevBridge.x - bridge.x) * (hole.x - bridge.x) + (prevBridge.y - bridge.y) * (hole.y - bridge.y) < 0
    ? bridge
    : filterPoints(bridge, bridge.next);
}

let blockBoxes = new Float64Array(0);

let ringBlockCount = 0;

const blockStarts: RingNode[] = [];

const blockStops: RingNode[] = [];

function resetBlockIndex(vertexCount: number, holeCount: number) {
  const blockCapacity = Math.ceil((vertexCount + 2 * holeCount) / EDGES_PER_BLOCK) + holeCount + 2;
  if (blockBoxes.length < blockCapacity * 4) {
    blockBoxes = new Float64Array(blockCapacity * 4);
  }
  ringBlockCount = 0;
}

/** разбивает участок кольца на блоки с рамками */
function indexRingBlocks(start: RingNode, stop: RingNode) {
  let node = start;
  do {
    const block = ringBlockCount++;
    blockStarts[block] = node;
    let minX = node.x;
    let minY = node.y;
    let maxX = node.x;
    let maxY = node.y;
    let edgeCount = 0;
    do {
      const nextNode = node.next;
      node.z = block;
      if (nextNode.x < minX) {
        minX = nextNode.x;
      }
      if (nextNode.x > maxX) {
        maxX = nextNode.x;
      }
      if (nextNode.y < minY) {
        minY = nextNode.y;
      }
      if (nextNode.y > maxY) {
        maxY = nextNode.y;
      }
      node = nextNode;
    } while (++edgeCount < EDGES_PER_BLOCK && node !== stop);
    blockStops[block] = node;
    const offset = block * 4;
    blockBoxes[offset] = minX;
    blockBoxes[offset + 1] = minY;
    blockBoxes[offset + 2] = maxX;
    blockBoxes[offset + 3] = maxY;
  } while (node !== stop);
}

function growBlockBox(node: RingNode, other: RingNode) {
  const offset = node.z * 4;
  if (other.x < blockBoxes[offset]) {
    blockBoxes[offset] = other.x;
  }
  if (other.y < blockBoxes[offset + 1]) {
    blockBoxes[offset + 1] = other.y;
  }
  if (other.x > blockBoxes[offset + 2]) {
    blockBoxes[offset + 2] = other.x;
  }
  if (other.y > blockBoxes[offset + 3]) {
    blockBoxes[offset + 3] = other.y;
  }
}

function liveBlockStop(block: number) {
  let node = blockStops[block];
  for (; node.prev.next !== node;) {
    node = node.next;
  }
  blockStops[block] = node;
  return node;
}

function liveBlockStart(block: number) {
  let node = blockStarts[block];
  for (; node.prev.next !== node;) {
    node = node.next;
  }
  blockStarts[block] = node;
  return node;
}

/** ищет вершину внешнего кольца для мостика к дыре */
function findHoleBridge(hole: RingNode, outerNode: RingNode) {
  let node = outerNode;
  const hx = hole.x;
  const hy = hole.y;
  let nearestX = -1 / 0;
  let bridge: RingNode | null | undefined;
  if (samePoint(hole, node)) {
    return node;
  }
  for (let block = 0, offset = 0; block < ringBlockCount; block++, offset += 4) {
    if (hy < blockBoxes[offset + 1] || hy > blockBoxes[offset + 3] || blockBoxes[offset] > hx || blockBoxes[offset + 2] <= nearestX) {
      continue;
    }
    const stop = liveBlockStop(block);
    node = liveBlockStart(block);
    do {
      if (samePoint(hole, node.next)) {
        return node.next;
      }
      if (hy <= node.y && hy >= node.next.y && node.next.y !== node.y) {
        const crossX = node.x + ((hy - node.y) * (node.next.x - node.x)) / (node.next.y - node.y);
        if (crossX <= hx && crossX > nearestX && ((nearestX = crossX), (bridge = node.x < node.next.x ? node : node.next), crossX === hx)) {
          return bridge;
        }
      }
      node = node.next;
    } while (node !== stop);
  }
  if (!bridge) {
    return null;
  }
  const mx = bridge.x;
  const my = bridge.y;
  const minY = Math.min(hy, my);
  const maxY = Math.max(hy, my);
  let bestTan = 1 / 0;
  for (let block = 0, offset = 0; block < ringBlockCount; block++, offset += 4) {
    if (blockBoxes[offset + 2] < mx || blockBoxes[offset] > hx || blockBoxes[offset + 3] < minY || blockBoxes[offset + 1] > maxY) {
      continue;
    }
    const stop = liveBlockStop(block);
    node = liveBlockStart(block);
    do {
      if (
        hx >= node.x &&
        node.x >= mx &&
        hx !== node.x &&
        pointInTriangle(hy < my ? hx : nearestX, hy, mx, my, hy < my ? nearestX : hx, hy, node.x, node.y)
      ) {
        const tan = Math.abs(hy - node.y) / (hx - node.x);
        if (
          (locallyInside(node, hole) || (node.y === hy && node.next.y === hy && node.next.x > hx)) &&
          (tan < bestTan || (tan === bestTan && (node.x > bridge.x || (node.x === bridge.x && sectorContainsSector(bridge, node)))))
        ) {
          bridge = node;
          bestTan = tan;
        }
      }
      node = node.next;
    } while (node !== stop);
  }
  return bridge;
}

function sectorContainsSector(m: RingNode, node: RingNode) {
  return cornerArea(m.prev, m, node.prev) < 0 && cornerArea(node.next, m, m.next) < 0;
}

const zOrderNodes: RingNode[] = [];

let zOrderScratch: RingNode[] = [];

let sortKeysTriangulation = new Uint32Array(0);

let sortKeysScratch = new Uint32Array(0);

const radixCounts = new Uint32Array(256);

function indexByZOrder(start: RingNode, minX: number, minY: number, invSize: number) {
  let node = start;
  let count = 0;
  do {
    node.z = zOrder(node.x, node.y, minX, minY, invSize);
    zOrderNodes[count++] = node;
    node = node.next;
  } while (node !== start);
  sortNodesByZ(count);
  let previous: RingNode | null = null;
  for (let i = 0; i < count; i++) {
    const current = zOrderNodes[i];
    current.prevZ = previous;
    if (previous) {
      previous.nextZ = current;
    }
    previous = current;
  }
  previous!.nextZ = null;
  zOrderNodes.fill(null as unknown as RingNode, 0, count);
  zOrderScratch.fill(null as unknown as RingNode, 0, count);
}

/** сортирует узлы по z вставками или поразрядно */
function sortNodesByZ(count: number) {
  if (count <= 32) {
    for (let i = 1; i < count; i++) {
      const node = zOrderNodes[i];
      const z = node.z;
      let j = i - 1;
      for (; j >= 0 && zOrderNodes[j].z > z;) {
        zOrderNodes[j + 1] = zOrderNodes[j];
        j--;
      }
      zOrderNodes[j + 1] = node;
    }
    return;
  }
  if (sortKeysTriangulation.length < count) {
    sortKeysTriangulation = new Uint32Array(count);
    sortKeysScratch = new Uint32Array(count);
    zOrderScratch = new Array(count);
  }
  for (let i = 0; i < count; i++) {
    sortKeysTriangulation[i] = zOrderNodes[i].z;
  }
  radixPass(count, zOrderNodes, sortKeysTriangulation, zOrderScratch, sortKeysScratch, 0);
  radixPass(count, zOrderScratch, sortKeysScratch, zOrderNodes, sortKeysTriangulation, 8);
  radixPass(count, zOrderNodes, sortKeysTriangulation, zOrderScratch, sortKeysScratch, 16);
  radixPass(count, zOrderScratch, sortKeysScratch, zOrderNodes, sortKeysTriangulation, 24);
}

function radixPass(count: number, sourceNodes: RingNode[], sourceKeys: Uint32Array, targetNodes: RingNode[], targetKeys: Uint32Array, shift: number) {
  radixCounts.fill(0);
  for (let i = 0; i < count; i++) {
    radixCounts[(sourceKeys[i] >>> shift) & 255]++;
  }
  let total = 0;
  for (let i = 0; i < 256; i++) {
    const bucketSize = radixCounts[i];
    radixCounts[i] = total;
    total += bucketSize;
  }
  for (let i = 0; i < count; i++) {
    const key = sourceKeys[i];
    const slot = radixCounts[(key >>> shift) & 255]++;
    targetNodes[slot] = sourceNodes[i];
    targetKeys[slot] = key;
  }
}

function zOrder(x: number, y: number, minX: number, minY: number, invSize: number) {
  x = ((x - minX) * invSize) | 0;
  y = ((y - minY) * invSize) | 0;
  x = (x | (x << 8)) & 16711935;
  x = (x | (x << 4)) & 252645135;
  x = (x | (x << 2)) & 858993459;
  x = (x | (x << 1)) & 1431655765;
  y = (y | (y << 8)) & 16711935;
  y = (y | (y << 4)) & 252645135;
  y = (y | (y << 2)) & 858993459;
  y = (y | (y << 1)) & 1431655765;
  return x | (y << 1);
}

function leftmostNode(start: RingNode) {
  let node = start;
  let leftmost = start;
  do {
    if (node.x < leftmost.x || (node.x === leftmost.x && node.y < leftmost.y)) {
      leftmost = node;
    }
    node = node.next;
  } while (node !== start);
  return leftmost;
}

function pointInTriangle(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, x: number, y: number) {
  return (
    (cx - x) * (ay - y) >= (ax - x) * (cy - y) && (ax - x) * (by - y) >= (bx - x) * (ay - y) && (bx - x) * (cy - y) >= (cx - x) * (by - y)
  );
}

function isValidDiagonal(a: RingNode, b: RingNode) {
  const isZeroLength = samePoint(a, b) && cornerArea(a.prev, a, a.next) > 0 && cornerArea(b.prev, b, b.next) > 0;
  return (
    a.next.pointIndex !== b.pointIndex &&
    (isZeroLength ||
      (locallyInside(a, b) && locallyInside(b, a) && (cornerArea(a.prev, a, b.prev) !== 0 || cornerArea(a, b.prev, b) !== 0))) &&
    !intersectsRing(a, b) &&
    (isZeroLength || isMiddleInside(a, b))
  );
}

function cornerArea(a: RingNode, b: RingNode, c: RingNode) {
  return (b.y - a.y) * (c.x - b.x) - (b.x - a.x) * (c.y - b.y);
}

function samePoint(a: RingNode, b: RingNode) {
  return a.x === b.x && a.y === b.y;
}

function segmentsIntersect(p1: RingNode, q1: RingNode, p2: RingNode, q2: RingNode, includeTouching = true) {
  const d1 = cornerArea(p1, q1, p2);
  const d2 = cornerArea(p1, q1, q2);
  const d3 = cornerArea(p2, q2, p1);
  const d4 = cornerArea(p2, q2, q1);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))
    ? true
    : includeTouching
      ? !!(
          (d1 === 0 && isOnSegment(p1, p2, q1)) ||
          (d2 === 0 && isOnSegment(p1, q2, q1)) ||
          (d3 === 0 && isOnSegment(p2, p1, q2)) ||
          (d4 === 0 && isOnSegment(p2, q1, q2))
        )
      : false;
}

function isOnSegment(a: RingNode, b: RingNode, c: RingNode) {
  return b.x <= Math.max(a.x, c.x) && b.x >= Math.min(a.x, c.x) && b.y <= Math.max(a.y, c.y) && b.y >= Math.min(a.y, c.y);
}

function intersectsRing(a: RingNode, b: RingNode) {
  const minX = Math.min(a.x, b.x);
  const maxX = Math.max(a.x, b.x);
  const minY = Math.min(a.y, b.y);
  const maxY = Math.max(a.y, b.y);
  let node = a;
  do {
    const nextNode = node.next;
    if (
      (node.x > maxX && nextNode.x > maxX) ||
      (node.x < minX && nextNode.x < minX) ||
      (node.y > maxY && nextNode.y > maxY) ||
      (node.y < minY && nextNode.y < minY)
    ) {
      node = nextNode;
      continue;
    }
    if (
      node.pointIndex !== a.pointIndex &&
      nextNode.pointIndex !== a.pointIndex &&
      node.pointIndex !== b.pointIndex &&
      nextNode.pointIndex !== b.pointIndex &&
      segmentsIntersect(node, nextNode, a, b)
    ) {
      return true;
    }
    node = nextNode;
  } while (node !== a);
  return false;
}

function locallyInside(a: RingNode, b: RingNode) {
  return cornerArea(a.prev, a, a.next) < 0
    ? cornerArea(a, b, a.next) >= 0 && cornerArea(a, a.prev, b) >= 0
    : cornerArea(a, b, a.prev) < 0 || cornerArea(a, a.next, b) < 0;
}

function isMiddleInside(a: RingNode, b: RingNode) {
  let node = a;
  let isInside = false;
  const midX = (a.x + b.x) / 2;
  const midY = (a.y + b.y) / 2;
  do {
    const nextNode = node.next;
    if (node.y > midY != nextNode.y > midY && midX < ((nextNode.x - node.x) * (midY - node.y)) / (nextNode.y - node.y) + node.x) {
      isInside = !isInside;
    }
    node = nextNode;
  } while (node !== a);
  return isInside;
}

function splitRing(a: RingNode, b: RingNode) {
  const a2 = createNode(a.pointIndex, a.x, a.y);
  const b2 = createNode(b.pointIndex, b.x, b.y);
  const aNext = a.next;
  const bPrev = b.prev;
  a.next = b;
  b.prev = a;
  a2.next = aNext;
  aNext.prev = a2;
  b2.next = a2;
  a2.prev = b2;
  bPrev.next = b2;
  b2.prev = bPrev;
  return b2;
}

function insertNode(index: number, x: number, y: number, last: RingNode | null): RingNode {
  const node = createNode(index, x, y);
  if (last) {
    node.next = last.next;
    node.prev = last;
    last.next.prev = node;
    last.next = node;
  } else {
    node.prev = node;
    node.next = node;
  }
  return node;
}

function removeNode(node: RingNode) {
  node.next.prev = node.prev;
  node.prev.next = node.next;
  if (node.prevZ) {
    node.prevZ.nextZ = node.nextZ;
  }
  if (node.nextZ) {
    node.nextZ.prevZ = node.prevZ;
  }
  if (areBlocksIndexed) {
    growBlockBox(node.prev, node.next);
  }
}

function createNode(index: number, x: number, y: number): RingNode {
  return {
    pointIndex: index,
    x,
    y,
    prev: null as unknown as RingNode,
    next: null as unknown as RingNode,
    z: 0,
    prevZ: null,
    nextZ: null,
  };
}

function signedArea(coords: ArrayLike<number>, start: number, end: number, dim: number) {
  const originY = coords[start + 1];
  let sum = 0;
  for (let i = start, j = end - dim; i < end; i += dim) {
    sum += (coords[j] - coords[i]) * (coords[i + 1] - originY + (coords[j + 1] - originY));
    j = i;
  }
  return sum;
}
