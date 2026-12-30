import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildPersonMesh } from '../../src/engine/page/people/body.ts';
import { pickLegHeights } from '../../src/engine/page/people/body/legs.ts';
import { pickSleeveSections } from '../../src/engine/page/people/body/sleeves.ts';
import type { BodyOptions } from '../../src/engine/page/people/body/outfit.ts';
import type { SkinMeshBuilder } from '../../src/engine/page/people/mesh-builder.ts';
import { bodyMaterial } from '../../src/engine/page/people/mesh-builder.ts';

const countVertices = ({ paint }: SkinMeshBuilder, offset: number) => {
  const counts: Record<number, number> = {};
  for (let i = offset; i < paint.length; i += 4) {
    counts[paint[i]] = (counts[paint[i]] || 0) + 1;
  }
  return counts;
};

const MATERIAL = 1;
const OPTION = 3;

test('BuildPerson_CrowdOptions_MarksEveryThingAndHandPose', () => {
  // Arrange
  const things = ['glasses', 'scarf', 'phones', 'umbrella', 'phone', 'pack', 'bag', 'camera', 'box', 'cart', 'pram', 'dog', 'stick', 'rod'];
  const person = { opts: 1, wear: 'zip', ...Object.fromEntries(things.map((thing) => [thing, 1])) } as BodyOptions;

  // Act
  const byOption = countVertices(buildPersonMesh(person), OPTION);

  // Assert
  assert.deepEqual(byOption, {
    0: 3300,
    1: 126,
    2: 126,
    3: 128,
    4: 118,
    5: 99,
    6: 218,
    7: 92,
    8: 133,
    9: 132,
    10: 200,
    11: 443,
    12: 381,
    16: 38,
    17: 52,
    18: 232,
    19: 232,
    20: 232,
    21: 232,
    22: 232,
    23: 232,
  });
});

test('BuildPerson_SuitWithHat_KeepsVerticesOfEachMaterial', () => {
  // Arrange
  const person = { wear: 'suit', hat: 'cap', shoe: 'shoe', pantsMaterial: bodyMaterial.suit, bag: 3 } as unknown as BodyOptions;

  // Act
  const byMaterial = countVertices(buildPersonMesh(person), MATERIAL);

  // Assert
  assert.deepEqual(byMaterial, { 0: 862, 1: 626, 2: 89, 7: 264, 9: 162, 18: 942, 19: 767 });
});

test('PickSleeveSections_BottomNearSection_AddsNothing', () => {
  // Arrange
  const bottomY = 1.235;

  // Act
  const heights = pickSleeveSections(1.6, bottomY).map(([, y]) => +y.toFixed(9));

  // Assert
  assert.deepEqual(heights, [1.424, 1.429, 1.418, 1.39, 1.352, 1.3, 1.245]);
});

test('PickSleeveSections_BottomBetweenSections_AddsSectionAtBottom', () => {
  // Arrange
  const bottomY = 0.945;

  // Act
  const sections = pickSleeveSections(1.03, bottomY);

  // Assert
  assert.deepEqual(
    sections.map((section) => section.map((x) => +x.toFixed(9))),
    [
      [0.2295, 1.01, 0.0345, 0.0395],
      [0.2305, 0.965, 0.0305, 0.0345],
      [0.23075, 0.945, 0.029, 0.033],
    ],
  );
});

test('PickLegHeights_LowDetail_KeepsTopAndBottom', () => {
  // Arrange
  const topY = 0.955;
  const bottomY = 0.045;

  // Act
  const heights = pickLegHeights(topY, bottomY, true);

  // Assert
  assert.deepEqual(heights, [0.955, 0.66, 0.455, 0.18, 0.045]);
});
