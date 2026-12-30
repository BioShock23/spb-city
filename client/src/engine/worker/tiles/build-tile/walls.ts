import { POSITION_SCALE } from '../tile-geometry.ts';
import type { PooledArray } from '../grid-index.ts';

/** стены в типизированные массивы, стены с карнизом ещё и отдельным набором */
export function packWalls(wallData: PooledArray<Float64Array>, transfers: ArrayBuffer[]) {
  const wallCount = wallData.length / 16;
  const makeWallArrays = (count: number) => [
    new Int16Array(count * 4),
    new Uint16Array(count * 4),
    new Uint8Array(count * 4),
    new Uint8Array(count * 4),
  ];
  const walls = makeWallArrays(wallCount);
  const [positions, heights, colors, params] = walls;
  const corniceWalls: number[] = [];
  const source = wallData.a;
  for (let i = 0; i < wallCount; i++) {
    const read = i * 16;
    const write = i * 4;
    for (let k = 0; k < 4; k++) {
      positions[write + k] = Math.round(source[read + k] * POSITION_SCALE);
      colors[write + k] = source[read + 8 + k];
      params[write + k] = source[read + 12 + k];
    }
    heights[write] = Math.round(source[read + 4] * POSITION_SCALE);
    heights[write + 1] = Math.round(source[read + 5] * POSITION_SCALE);
    heights[write + 2] = source[read + 6];
    heights[write + 3] = source[read + 7];
    const style = colors[write + 3];
    if (style < 2 || style == 6) {
      corniceWalls.push(i);
    }
  }
  wallData.done();
  const cornices = makeWallArrays(corniceWalls.length);
  corniceWalls.forEach((wallIndex, i) => {
    for (let attribute = 0; attribute < 4; attribute++) {
      for (let k = 0; k < 4; k++) {
        cornices[attribute][i * 4 + k] = walls[attribute][wallIndex * 4 + k];
      }
    }
  });
  for (const array of [...walls, ...cornices]) {
    transfers.push(array.buffer);
  }
  return { wallCount, walls, cornices };
}
