import type * as THREE from 'three';
import type { InstancedBufferGeometry } from 'three';

type InstancingClasses = Pick<typeof THREE, 'InstancedInterleavedBuffer' | 'InterleavedBufferAttribute' | 'DynamicDrawUsage'>;

export function carLightsGeometry(three: InstancingClasses & Pick<typeof THREE, 'InstancedBufferGeometry' | 'BufferAttribute'>) {
  const geometry = new three.InstancedBufferGeometry();
  const positions: number[] = [];
  const indices: number[] = [];
  for (let quad = 0; quad < 18; quad++) {
    positions.push(-1, -1, quad, 1, -1, quad, 1, 1, quad, -1, 1, quad);
    const base = quad * 4;
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  geometry.setAttribute('position', new three.BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(indices);
  attachCarInstanceBuffer(three, geometry, new Float32Array(260 * 12));
  return geometry;
}

export const attachCarInstanceBuffer = (three: InstancingClasses, geometry: InstancedBufferGeometry, buffer: Float32Array) => {
  const interleaved = new three.InstancedInterleavedBuffer(buffer, 12).setUsage(three.DynamicDrawUsage);
  ['iA', 'iB', 'iC'].forEach((attributeName, slot) =>
    geometry.setAttribute(attributeName, new three.InterleavedBufferAttribute(interleaved, 4, slot * 4)),
  );
};
