export function countPointsNear(points: ArrayLike<number>, offsetX: number, offsetY: number) {
  let count = 0;
  for (let i = 0; i < points.length; i += 2) {
    const dx = points[i] + offsetX;
    const dy = offsetY - points[i + 1];
    if (dx * dx + dy * dy < 2500) {
      count++;
    }
  }
  return count;
}

export function distanceToPolyline(path: ArrayLike<number>, px: number, py: number, maxDistance: number) {
  let bestSq = maxDistance * maxDistance;
  for (let i = 0; i < path.length - 2; i += 2) {
    const startX = path[i];
    const startY = path[i + 1];
    const dx = path[i + 2] - startX;
    const dy = path[i + 3] - startY;
    const t = Math.max(0, Math.min(1, ((px - startX) * dx + (py - startY) * dy) / (dx * dx + dy * dy + 0.000001)));
    const offX = startX + dx * t - px;
    const offY = startY + dy * t - py;
    const distSq = offX * offX + offY * offY;
    if (distSq < bestSq) {
      bestSq = distSq;
    }
  }
  return Math.sqrt(bestSq);
}

export function unpackTrees(packed: Float32Array) {
  const count = packed.length >> 2;
  const positions = new Float32Array(count * 2);
  const heights = new Float32Array(count);
  const sizes = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 2] = packed[i * 4];
    positions[i * 2 + 1] = packed[i * 4 + 1];
    heights[i] = packed[i * 4 + 2];
    sizes[i] = packed[i * 4 + 3];
  }
  return {
    trees: positions,
    treeHeights: heights,
    treeSizes: sizes,
  };
}
