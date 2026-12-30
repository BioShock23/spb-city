import { buildShopSigns } from '../../props/shop-signs.ts';
import { addWindowLights } from '../../props/shop-lights.ts';
import { releaseBuffer } from '../../../shared/geometry/mesh-unpack.ts';
import { workerCityState } from '../worker-city.ts';
import { isInSummerGarden } from '../../landmarks/central-sights.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import type { PlaceTest, StreetInstances, StreetTileParts } from '../build-street-tile.ts';

/** вывески и источники света: к лампам вывесок добавлены фонари над крыльцами */
export function buildSignsWithLights({ tile, originX, originY, transfers, instances }: Pick<StreetTileParts, 'tile' | 'originX' | 'originY' | 'transfers' | 'instances'>) {
  const furniture = buildShopSigns(tile, originX, originY, transfers);
  const porches = instances.porch;
  const lights = [...(furniture.facadeLights || [])];
  for (let i = 0; i < porches.length; i += 8) {
    const cos = Math.cos(porches[i + 3]);
    const sin = Math.sin(porches[i + 3]);
    lights.push(porches[i] + originX, originY - porches[i + 2], sin, -cos, 2.45, 0, -1);
  }
  addWindowLights(tile, lights, originX, originY);
  furniture.facadeLights = new Float32Array(lights);
  return furniture;
}

/** списки экземпляров в типизированные массивы, пустые пропускает */
export function packInstances(instances: StreetInstances, transfers: ArrayBuffer[]) {
  const instanceArrays: Record<string, Float32Array<ArrayBuffer>> = {};
  for (const kind in instances) {
    if (instances[kind].length) {
      instanceArrays[kind] = new Float32Array(instances[kind]);
      transfers.push(instanceArrays[kind].buffer);
    }
  }
  return instanceArrays;
}

/** карта земли: биты газонов и размытая картинка 1024 на 1024 в шестнадцати битах */
export function packGroundMask(groundMask: Uint8ClampedArray<ArrayBuffer>) {
  const grassBits = new Uint8Array(131072);
  for (let i = 0; i < 1048576; i++) {
    if (groundMask[i * 4] > 175 && groundMask[i * 4 + 1] < 50 && groundMask[i * 4 + 2] < 50) {
      grassBits[i >> 3] |= 1 << (i & 7);
    }
  }
  blurMask(groundMask);
  const maskImage = new Uint16Array(1048576);
  const pixels = new Uint32Array(groundMask.buffer);
  for (let i = 0; i < 1048576; i++) {
    const rgba = pixels[i];
    maskImage[i] = ((rgba & 248) << 8) | (((rgba >>> 11) & 31) << 6) | (((rgba >>> 19) & 31) << 1) | 1;
  }
  releaseBuffer(groundMask.buffer);
  return { grassBits, maskImage };
}

/** дорожки плитки длиннее девяти метров: число координат, ширина, координаты */
export function collectYardPaths(tile: number, isInTile: PlaceTest) {
  const yardData: number[] = [];
  for (const passage of workerCityState.pathsByTile.get(tile) || []) {
    const path = passage.path;
    if (!isInTile(path[0], path[1]) || isInSummerGarden(path[0], path[1])) {
      continue;
    }
    let pathLength = 0;
    for (let i = 2; i < path.length; i += 2) {
      pathLength += vectorLength(path[i] - path[i - 2], path[i + 1] - path[i - 1]);
    }
    if (pathLength > 9) {
      yardData.push(path.length, passage.kind == 3 ? 3.6 : 1.7, ...(path as Float32Array));
    }
  }
  return yardData;
}

/** размывает зелёный канал карты земли по соседям: сначала строки, затем столбцы */
const blurMask = (groundMask: Uint8ClampedArray<ArrayBuffer>) => {
  const previousLine = new Uint8Array(1024);
  for (let row = 0; row < 1024; row++) {
    let pixel = row * 1024 * 4 + 1;
    let previous = groundMask[pixel];
    let current = previous;
    for (let column = 0; column < 1024; column++, pixel += 4) {
      const next = column < 1023 ? groundMask[pixel + 4] : current;
      groundMask[pixel] = (previous + 2 * current + next + 2) >> 2;
      previous = current;
      current = next;
    }
  }
  for (let i = 0; i < 1024; i++) {
    previousLine[i] = groundMask[i * 4 + 1];
  }
  for (let row = 0; row < 1024; row++) {
    let pixel = row * 1024 * 4 + 1;
    for (let column = 0; column < 1024; column++, pixel += 4) {
      const current = groundMask[pixel];
      const next = row < 1023 ? groundMask[pixel + 1024 * 4] : current;
      groundMask[pixel] = (previousLine[column] + 2 * current + next + 2) >> 2;
      previousLine[column] = current;
    }
  }
};
