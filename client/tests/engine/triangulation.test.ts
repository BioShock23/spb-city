import assert from 'node:assert/strict';
import { test } from 'node:test';

import { triangulate } from '../../src/engine/worker/geometry/triangulation.ts';

const square = [0, 0, 10, 0, 10, 10, 0, 10];

const areaOf = (coords: number[], triangles: number[]) => {
  let area = 0;
  for (let i = 0; i < triangles.length; i += 3) {
    const [ax, ay, bx, by, cx, cy] = [0, 1, 2].flatMap((k) => [coords[triangles[i + k] * 2], coords[triangles[i + k] * 2 + 1]]);
    area += Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2;
  }
  return area;
};

test('Triangulate_HoleOfOnePoint_KeepsPointInMesh', () => {
  // Arrange
  const coords = [...square, 4, 5];

  // Act
  const triangles = triangulate(coords, [4]);

  // Assert
  assert.ok(triangles.includes(4));
  assert.equal(areaOf(coords, triangles), 100);
});

test('Triangulate_AfterHoleOfOnePoint_StartsClean', () => {
  // Arrange
  const withHole = [...square, 2, 2, 2, 4, 4, 4, 4, 2];
  const expected = triangulate(withHole, [4]);
  triangulate([...square, 4, 5], [4]);

  // Act
  const triangles = triangulate(withHole, [4]);

  // Assert
  assert.deepEqual(triangles, expected);
  assert.equal(areaOf(withHole, triangles), 96);
});
