import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import type { PerspectiveCamera } from 'three';
import type { PostUniforms } from '../../src/engine/page/render/post-pipeline/uniforms.ts';
import { createNearbyLamps } from '../../src/engine/page/render/post-pipeline/nearby-lamps.ts';

const lampAt = (y: number) => [0, y, 5, 0, 0];
const camera = { matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 5, 0, 1] } } as unknown as PerspectiveCamera;

interface LampSlot {
  values?: number[];
  set: (...values: number[]) => void;
}

let uniforms: { uLn_: { value: number }; uLm: { value: LampSlot[] } };
let lamps: ReturnType<typeof createNearbyLamps>;

beforeEach(() => {
  const createSlot = (): LampSlot => ({
    set(...values: number[]) {
      this.values = values;
    },
  });
  uniforms = { uLn_: { value: 0 }, uLm: { value: Array.from({ length: 32 }, createSlot) } };
  lamps = createNearbyLamps(uniforms as unknown as PostUniforms);
});

test('SelectNearLamps_WhenMoreThanSlots_FadesOutFarthest', () => {
  // Arrange
  const row = Array.from({ length: 40 }, (_, index) => lampAt(10 + index * 3));
  lamps.setLamps(row.flat(), row.length);

  // Act
  lamps.selectNearLamps(camera);

  // Assert
  assert.equal(uniforms.uLn_.value, 32);
  assert.deepEqual(uniforms.uLm.value[0].values, [0, 5, -10, 0.7142857142857143]);
  assert.deepEqual(uniforms.uLm.value[25].values, [0, 5, -85, 0.5825242718446603]);
  assert.deepEqual(uniforms.uLm.value[31].values, [0, 5, -103, 0]);
});

test('SelectNearLamps_WhenBehindOrFartherThan150Metres_SkipsLamp', () => {
  // Arrange
  lamps.setLamps([lampAt(-20), lampAt(160), lampAt(70)].flat(), 3);

  // Act
  lamps.selectNearLamps(camera);

  // Assert
  assert.equal(uniforms.uLn_.value, 1);
  assert.deepEqual(uniforms.uLm.value[0].values, [0, 5, -70, 1]);
});
