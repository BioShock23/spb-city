import { BufferAttribute, DynamicDrawUsage } from 'three';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { sea } from '../waves.ts';
import type { BufferGeometry } from 'three';
import type { SplashRing, WakeTrail } from './ship-wakes.ts';

/** столько последних точек пути помнит след одного корабля */
export const WAKE_POINTS = 44;

const WAKE_MAX_VERTICES = 14 * WAKE_POINTS * 2 + 192;

const RING_RADIUS = 9;

const uploadRange = (attribute: BufferAttribute, count: number) => {
  attribute.clearUpdateRanges();
  attribute.addUpdateRange(0, count);
  attribute.needsUpdate = true;
};

/** меш следов: полосы за кораблями и круги от всплесков */
export function createWakeMesh(wakeGeometry: BufferGeometry) {
  const wakePositions = new Float32Array(WAKE_MAX_VERTICES * 3);
  const wakeShapeData = new Float32Array(WAKE_MAX_VERTICES * 4);
  const wakeShipData = new Float32Array(WAKE_MAX_VERTICES * 4);
  const wakeIndices = new Uint16Array(14 * (WAKE_POINTS - 1) * 6 + 288);
  for (const [attributeName, array, itemSize] of [
    ['position', wakePositions, 3],
    ['aD', wakeShapeData, 4],
    ['aE', wakeShipData, 4],
  ] as [string, Float32Array, number][]) {
    wakeGeometry.setAttribute(attributeName, new BufferAttribute(array, itemSize).setUsage(DynamicDrawUsage));
  }
  wakeGeometry.setIndex(new BufferAttribute(wakeIndices, 1).setUsage(DynamicDrawUsage));
  let vertexCount = 0;
  let indexCount = 0;
  const pushVertex = (x: number, y: number, side: number, distance: number, spread: number, strength: number, halfWidth: number, shipLength: number, speed: number, age: number) => {
    wakePositions[vertexCount * 3] = x;
    wakePositions[vertexCount * 3 + 1] = y;
    wakeShapeData[vertexCount * 4] = side;
    wakeShapeData[vertexCount * 4 + 1] = distance;
    wakeShapeData[vertexCount * 4 + 2] = spread;
    wakeShapeData[vertexCount * 4 + 3] = strength;
    wakeShipData[vertexCount * 4] = halfWidth;
    wakeShipData[vertexCount * 4 + 1] = shipLength;
    wakeShipData[vertexCount * 4 + 2] = speed;
    wakeShipData[vertexCount * 4 + 3] = age;
    vertexCount++;
  };
  const reset = () => {
    vertexCount = 0;
    indexCount = 0;
  };
  const addTrail = (trail: WakeTrail) => {
    if (trail.speed < 0.35 || trail.pointCount < 3) {
      return;
    }
    let distance = 0;
    let prevX = trail.bowX! + Math.sin(trail.heading!) * 1.2;
    let prevY = trail.by! + Math.cos(trail.heading!) * 1.2;
    let normalX = Math.cos(trail.heading!);
    let normalY = -Math.sin(trail.heading!);
    const firstVertex = vertexCount;
    const strength = Math.min(1.6, 0.35 + trail.speed * 0.16) * (trail.shipLength > 30 ? 1.3 : 1);
    for (let i = -1; i < trail.pointCount; i++) {
      const x = i < 0 ? prevX : trail.pointsX[i];
      const y = i < 0 ? prevY : trail.pointsY[i];
      const dx = prevX - x;
      const dy = prevY - y;
      const segmentLength = vectorLength(dx, dy);
      if (i >= 0 && segmentLength < 0.05) {
        continue;
      }
      distance += segmentLength;
      if (segmentLength > 0.05) {
        normalX = normalX * 0.5 + (dy / segmentLength) * 0.5;
        normalY = normalY * 0.5 - (dx / segmentLength) * 0.5;
        const normalLength = vectorLength(normalX, normalY) || 1;
        normalX /= normalLength;
        normalY /= normalLength;
      }
      const spread = trail.halfWidth + 3 + distance * 0.42;
      const fade = strength * (1 - Math.max(0, i) / (trail.pointCount - 1)) ** 0.6;
      for (const side of [1, -1]) {
        pushVertex(
          x + normalX * spread * side,
          y + normalY * spread * side,
          side,
          distance - 1.2,
          spread,
          fade,
          trail.halfWidth,
          trail.shipLength,
          trail.speed,
          i < 0 ? 0 : Math.max(0, sea.time - trail.pointTimes[i]),
        );
      }
      if (vertexCount - firstVertex > 2) {
        const quadStart = vertexCount - 4;
        wakeIndices[indexCount++] = quadStart;
        wakeIndices[indexCount++] = quadStart + 1;
        wakeIndices[indexCount++] = quadStart + 2;
        wakeIndices[indexCount++] = quadStart + 1;
        wakeIndices[indexCount++] = quadStart + 3;
        wakeIndices[indexCount++] = quadStart + 2;
      }
      prevX = x;
      prevY = y;
    }
  };
  const addSplashRing = ([x, y, startTime, strength]: SplashRing) => {
    const age = sea.time - startTime;
    const firstVertex = vertexCount;
    for (const [cornerX, cornerY] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      pushVertex(x + cornerX * RING_RADIUS, y + cornerY * RING_RADIUS, cornerX, cornerY, RING_RADIUS, strength, -1, 0, 0, age);
    }
    wakeIndices[indexCount++] = firstVertex;
    wakeIndices[indexCount++] = firstVertex + 1;
    wakeIndices[indexCount++] = firstVertex + 2;
    wakeIndices[indexCount++] = firstVertex;
    wakeIndices[indexCount++] = firstVertex + 2;
    wakeIndices[indexCount++] = firstVertex + 3;
  };
  /** передаёт собранное видеокарте; false, если рисовать нечего */
  const upload = () => {
    if (!indexCount) {
      return false;
    }
    wakeGeometry.drawRange.count = indexCount;
    for (const attributeName in wakeGeometry.attributes) {
      uploadRange(wakeGeometry.attributes[attributeName] as BufferAttribute, vertexCount * wakeGeometry.attributes[attributeName].itemSize);
    }
    uploadRange(wakeGeometry.index!, indexCount);
    return true;
  };
  return { reset, addTrail, addSplashRing, upload };
}
