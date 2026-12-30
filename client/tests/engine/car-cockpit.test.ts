import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildCarCockpitGeometry } from '../../src/engine/page/player/car-cockpit.ts';
import type { ThreeLibrary } from '../../src/engine/page/player/car-cockpit/cockpit-mesh.ts';
import { makeTransform } from '../../src/engine/page/player/car-cockpit/vectors.ts';

class BufferAttribute {
  declare array: ArrayLike<number>;
  declare itemSize: number;

  constructor(array: ArrayLike<number>, itemSize: number) {
    Object.assign(this, { array, itemSize });
  }
}

class BufferGeometry {
  attributes: Record<string, BufferAttribute> = {};
  declare index: ArrayLike<number>;

  setAttribute(name: string, attribute: BufferAttribute) {
    this.attributes[name] = attribute;
  }
  setIndex(index: ArrayLike<number>) {
    this.index = index;
  }
}

const THREE = { BufferAttribute, BufferGeometry } as unknown as ThreeLibrary;

test('BuildCockpit_AllSteps_KeepsTrianglesOfEachMovingPart', () => {
  // Arrange
  const steps = buildCarCockpitGeometry(THREE);
  const trianglesByPart: Record<number, number> = {};

  // Act
  let pauses = 0;
  let step = steps.next();
  while (!step.done) {
    pauses++;
    step = steps.next();
  }
  const { index, attributes } = step.value as unknown as BufferGeometry;
  for (let i = 0; i < index.length; i += 3) {
    const partId = attributes.aT.array[index[i] * 3];
    trianglesByPart[partId] = (trianglesByPart[partId] || 0) + 1;
  }

  // Assert
  assert.equal(pauses, 9);
  assert.deepEqual(trianglesByPart, { 0: 16156, 1: 1700, 2: 92, 3: 92, 4: 164, 5: 152, 6: 152, 7: 66 });
});

test('Transform_DirectionAndPoint_ShiftsOnlyPoint', () => {
  // Arrange
  const quarterTurnRight = makeTransform([1, 2, 3], 0, Math.PI / 2);

  // Act
  const point = quarterTurnRight([0, 0, 1]);
  const direction = quarterTurnRight([0, 0, 1], 1);

  // Assert
  assert.deepEqual(
    point.map((x) => +x.toFixed(9)),
    [2, 2, 3],
  );
  assert.deepEqual(
    direction.map((x) => +x.toFixed(9)),
    [1, 0, 0],
  );
});
