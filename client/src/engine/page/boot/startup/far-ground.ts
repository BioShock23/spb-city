import { BufferAttribute, BufferGeometry, DataTexture, LinearFilter, RedFormat, Vector4 } from 'three';
import { CITY_MIN_X, CITY_MIN_Y, TILE_COLUMNS, TILE_ROWS, TILE_SIZE } from '../../../shared/city/grid.ts';
import { getHills, hillAt } from '../../../shared/city/hills.ts';
import { releaseBuffer } from '../../../shared/geometry/mesh-unpack.ts';
import { addMesh } from '../../render/mesh-registry.ts';
import { makeUniform, sharedUniforms } from '../../render/shared-uniforms.ts';
import { streetLightsState } from '../../render/street-lights.ts';
import farCityVertex from '../../shaders/far-city.vert.glsl';
import farGroundFragment from '../../shaders/far-ground.frag.glsl';
import { tileStreamingState } from '../../tiles/tile-streaming.ts';
import { buildSeaMap } from '../../water/waves.ts';

const MASK_WIDTH = TILE_COLUMNS * 20;
const MASK_HEIGHT = TILE_ROWS * 20;

/** карта города, где вода белая: одна точка на 25 метров */
function drawWaterMask() {
  const maskCanvas = new OffscreenCanvas(MASK_WIDTH, MASK_HEIGHT);
  const maskContext = maskCanvas.getContext('2d', {
    willReadFrequently: true,
  })!;
  maskContext.setTransform(0.04, 0, 0, -0.04, -CITY_MIN_X * 0.04, (CITY_MIN_Y + TILE_ROWS * TILE_SIZE) * 0.04);
  maskContext.fillStyle = '#f00';
  for (const waterShape of tileStreamingState.city.waterByTile.values()) {
    maskContext.beginPath();
    for (const waterRing of waterShape) {
      maskContext.moveTo(waterRing.outline[0], waterRing.outline[1]);
      for (let i = 2; i < waterRing.outline.length; i += 2) {
        maskContext.lineTo(waterRing.outline[i], waterRing.outline[i + 1]);
      }
      maskContext.closePath();
    }
    maskContext.fill('evenodd');
  }
  const canvasPixels = maskContext.getImageData(0, 0, MASK_WIDTH, MASK_HEIGHT).data;
  const waterMask = new Uint8Array(MASK_WIDTH * MASK_HEIGHT);
  for (let pixelIndex = 0; pixelIndex < waterMask.length; pixelIndex++) {
    waterMask[pixelIndex] = canvasPixels[pixelIndex * 4];
  }
  releaseBuffer(canvasPixels.buffer);
  return waterMask;
}

/** проверка воды по копии карты с запасом в две точки */
function createWaterMaskTest(waterMask: Uint8Array) {
  const waterMaskCopy = waterMask.slice();
  return (x: number, y: number) => {
    const maskX = ((x - CITY_MIN_X) * 0.04) | 0;
    const maskY = ((CITY_MIN_Y + TILE_ROWS * TILE_SIZE - y) * 0.04) | 0;
    for (const [offsetX, offsetY] of [
      [0, 0],
      [2, 0],
      [-2, 0],
      [0, 2],
      [0, -2],
    ]) {
      const sampleX = maskX + offsetX;
      const sampleY = maskY + offsetY;
      if (
        sampleX >= 0 &&
        sampleY >= 0 &&
        sampleX < MASK_WIDTH &&
        sampleY < MASK_HEIGHT &&
        waterMaskCopy[sampleY * MASK_WIDTH + sampleX] > 127
      ) {
        return true;
      }
    }
    return x < -9000;
  };
}

function createSeaTexture(waterMask: Uint8Array) {
  const seaTexture = new DataTexture(
    buildSeaMap(waterMask, MASK_WIDTH, MASK_HEIGHT, tileStreamingState.city.waterLines),
    MASK_WIDTH / 2,
    MASK_HEIGHT / 2,
  );
  seaTexture.magFilter = seaTexture.minFilter = LinearFilter;
  seaTexture.needsUpdate = true;
  return seaTexture;
}

const HALF_SIZE = 60000;

const flatGround = () => gridGround([-HALF_SIZE, HALF_SIZE], [-HALF_SIZE, HALF_SIZE], () => -0.4);

const DRAPE_STEP = 100;

/** на холмах земля нужна мелкой сеткой, иначе большой треугольник срежет склон */
const drapedGround = () => {
  const lines = (from: number, count: number) => [
    -HALF_SIZE,
    ...Array.from({ length: (count * TILE_SIZE) / DRAPE_STEP + 1 }, (_, i) => from + i * DRAPE_STEP),
    from + HALF_SIZE,
  ];
  return gridGround(lines(CITY_MIN_X, TILE_COLUMNS), lines(CITY_MIN_Y, TILE_ROWS), (x, y) => -2.5 - dropBelow(x, y));
};

/** Насколько низко рядом уходит склон: дальняя земля ложится под самую низкую точку и не протыкает ближнюю. */
const dropBelow = (x: number, y: number) => {
  const here = hillAt(x, y);
  let lowest = here;
  for (let dx = -DRAPE_STEP; dx <= DRAPE_STEP; dx += 25)
    for (let dy = -DRAPE_STEP; dy <= DRAPE_STEP; dy += 25) lowest = Math.min(lowest, hillAt(x + dx, y + dy));
  return here - lowest;
};

const gridGround = (xs: number[], ys: number[], heightAt: (x: number, y: number) => number) => {
  const positions = new Float32Array(xs.length * ys.length * 3);
  const indices: number[] = [];
  ys.forEach((y, row) =>
    xs.forEach((x, column) => {
      const corner = row * xs.length + column;
      positions.set([x, heightAt(x, y), -y], corner * 3);
      if (row && column) {
        const below = corner - xs.length;
        indices.push(below - 1, below, corner, below - 1, corner, corner - 1);
      }
    }),
  );
  return new BufferGeometry().setAttribute('position', new BufferAttribute(positions, 3)).setIndex(indices);
};

/** дальняя земля и вода за пределами построенных плиток */
export function setUpFarGround() {
  const waterMask = drawWaterMask();
  streetLightsState.isWaterOnMask = createWaterMaskTest(waterMask);
  sharedUniforms.uSea.value = createSeaTexture(waterMask);
  const maskTexture = new DataTexture(waterMask, MASK_WIDTH, MASK_HEIGHT, RedFormat);
  maskTexture.unpackAlignment = 1;
  maskTexture.magFilter = maskTexture.minFilter = LinearFilter;
  maskTexture.needsUpdate = true;
  const groundGeometry = getHills() ? drapedGround() : flatGround();
  const groundMesh = addMesh(
    groundGeometry,
    farCityVertex,
    farGroundFragment,
    {
      uMask: makeUniform(maskTexture),
      uMB: makeUniform(new Vector4(CITY_MIN_X, CITY_MIN_Y + TILE_ROWS * TILE_SIZE, TILE_COLUMNS * TILE_SIZE, TILE_ROWS * TILE_SIZE)),
    },
    '',
    {
      noShadow: true,
      refl: false,
    },
  );
  groundMesh.userData.on = true;
}
