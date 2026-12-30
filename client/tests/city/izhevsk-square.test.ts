import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

globalThis.__SPB_PLACE__ = 'izhevsk';
const { decodeCity } = await import('../../src/engine/shared/city/decode.ts');
const { hillAt, levelFor, readHills } = await import('../../src/engine/shared/city/hills.ts');
const { GOVERNMENT, KIOSKS, PALACE, THEATRE, squareLevels, squarePavedAreas, squareTrees } = await import('../../src/engine/shared/city/izhevsk-square.ts');
const { buildIzhevskLandmarks } = await import('../../src/engine/worker/landmarks/izhevsk.ts');

const read = (name: string) => readFileSync(new URL(`../../data/${name}`, import.meta.url));
const izhevsk = new Uint8Array(Buffer.concat([read('izhevsk.bin'), read('izhevsk-hills.bin')]));

const isInside = (outline: ArrayLike<number>, x: number, y: number) => {
  let inside = false;
  for (let i = 0, j = outline.length - 2; i < outline.length; j = i, i += 2) {
    const [ax, ay, bx, by] = [outline[i]!, outline[i + 1]!, outline[j]!, outline[j + 1]!];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
};
const footprints = squarePavedAreas.filter(({ maskColor }) => maskColor === 'rgb(0,0,0)').map(({ outline }) => outline);

test('BuildIzhevskLandmarks_EverySite_StandsOnItsOwnHillLevel', () => {
  // Arrange
  readHills(izhevsk);

  // Act
  const { positions, normals } = buildIzhevskLandmarks(squareLevels()).packGeometry();

  // Assert
  const vertices = Array.from({ length: positions.length / 4 }, (_, i) => ({ x: positions[i * 4]!, y: -positions[i * 4 + 2]!, level: normals[i * 4 + 3]! & 255 }));
  for (const { x, y, reach } of [...[GOVERNMENT, THEATRE, PALACE].map((site) => ({ ...site, reach: 1.6 })), ...KIOSKS.map((kiosk) => ({ ...kiosk, reach: Math.hypot(kiosk.width, kiosk.depth) / 2 + 0.1 }))]) {
    const near = vertices.filter((vertex) => Math.hypot(vertex.x - x, vertex.y - y) < reach && vertex.level);
    assert.deepEqual([...new Set(near.map(({ level }) => level))], [levelFor(hillAt(x, y)) & 255], `${x}, ${y}`);
  }
});

test('IzhevskMap_UnderLandmarks_HasNoOrdinaryHouses', () => {
  // Arrange
  const { buildings } = decodeCity(izhevsk, true);

  // Act
  const inside = Array.from(buildings.pointX).flatMap((x, i) => (footprints.some((outline) => isInside(outline, x, buildings.pointY[i]!)) ? [[x, buildings.pointY[i]]] : []));

  // Assert
  assert.deepEqual([footprints.length, inside], [3, []]);
});

test('SquareTrees_AroundLandmarks_GrowOutsideBuildingsAndKiosks', () => {
  // Arrange
  const isBlocked = (x: number, y: number) =>
    footprints.some((outline) => isInside(outline, x, y)) || KIOSKS.some((kiosk) => Math.hypot(kiosk.x - x, kiosk.y - y) < kiosk.width / 2 + 0.5);

  // Act
  const blocked = squareTrees.filter(([x, y]) => isBlocked(x, y));

  // Assert
  assert.deepEqual(blocked, []);
});

test('BuildIzhevskLandmarks_Buildings_StopThePlayer', () => {
  // Arrange
  // Act
  const { solids } = buildIzhevskLandmarks([]);

  // Assert
  for (const { x, y } of [GOVERNMENT, THEATRE, PALACE, ...KIOSKS])
    assert.ok(solids.some(([wallX, wallY]) => Math.hypot(wallX! - x, wallY! - y) < 45), `${x}, ${y}`);
});
