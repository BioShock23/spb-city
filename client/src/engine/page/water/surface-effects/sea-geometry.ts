// @ts-nocheck
import { BufferAttribute, BufferGeometry } from 'three';

/** кольца воды вокруг игрока, чем дальше, тем крупнее */
export const buildSeaGeometry = (segments: number) => {
  const positions = [0, 0.4, 0];
  const indices = [];
  const radii = [0.5];
  for (; radii[radii.length - 1] < 900;) {
    radii.push(radii[radii.length - 1] + Math.max(0.45, (radii[radii.length - 1] * 6.2832) / segments));
  }
  radii.push(1500, 3000, 7000, 16000, 42000);
  radii.forEach((radius, ringIndex) => {
    const spacing = Math.max(0.45, (radius * 6.2832) / segments);
    for (let i = 0; i < segments; i++) {
      const angle = ((i + (ringIndex & 1) * 0.5) / segments) * 6.2832;
      positions.push(Math.cos(angle) * radius, spacing, Math.sin(angle) * radius);
    }
  });
  for (let i = 0; i < segments; i++) {
    indices.push(0, 1 + ((i + 1) % segments), 1 + i);
  }
  for (let ring = 0; ring < radii.length - 1; ring++) {
    for (let i = 0; i < segments; i++) {
      const a = 1 + ring * segments + i;
      const b = 1 + ring * segments + ((i + 1) % segments);
      const c = a + segments;
      const d = b + segments;
      if (ring & 1) {
        indices.push(a, b, d, a, d, c);
      } else {
        indices.push(a, b, c, b, d, c);
      }
    }
  }
  return new BufferGeometry()
    .setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
    .setIndex(positions.length > 196000 ? new BufferAttribute(new Uint32Array(indices), 1) : indices);
};
