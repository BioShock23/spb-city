import { DASHBOARD_ATLAS, PI, cos, sin } from '../car-interior.ts';
import { addVertex } from './cockpit-mesh.ts';
import type { CockpitMesh } from './cockpit-mesh.ts';

/** круг с картинкой из атласа приборов */
export function addTexturedDisc(mesh: CockpitMesh, center: number[], radius: number, atlasKey: string, segments = 24) {
  const [atlasX, atlasY, atlasWidth, atlasHeight] = DASHBOARD_ATLAS[atlasKey];
  const centerVertex = addVertex(mesh, center, [0, 0, 1], (atlasX + atlasWidth / 2) / 1024, (atlasY + atlasHeight / 2) / 512);
  let previousVertex;
  for (let s = 0; s <= segments; s++) {
    const angle = (s / segments) * 2 * PI;
    const rimVertex = addVertex(
      mesh,
      [center[0] + cos(angle) * radius, center[1] + sin(angle) * radius, center[2]],
      [0, 0, 1],
      (atlasX + atlasWidth / 2 + cos(angle) * atlasWidth * 0.497) / 1024,
      (atlasY + atlasHeight / 2 - sin(angle) * atlasHeight * 0.497) / 512,
    );
    if (previousVertex !== undefined) {
      mesh.indices.push(centerVertex, previousVertex, rimVertex);
    }
    previousVertex = rimVertex;
  }
}

/** прямоугольник с картинкой из атласа приборов */
export function addDecal(mesh: CockpitMesh, center: number[], halfWidth: number, halfHeight: number, atlasKey: string) {
  const [atlasX, atlasY, atlasWidth, atlasHeight] = DASHBOARD_ATLAS[atlasKey];
  const quad = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([signX, signY]) =>
    addVertex(
      mesh,
      [center[0] + signX * halfWidth, center[1] + signY * halfHeight, center[2]],
      [0, 0, 1],
      (atlasX + (signX * 0.5 + 0.5) * atlasWidth) / 1024,
      (atlasY + (0.5 - signY * 0.5) * atlasHeight) / 512,
    ),
  );
  mesh.indices.push(quad[0], quad[1], quad[2], quad[0], quad[2], quad[3]);
}

/** круглая лампочка */
export function addIndicatorLamp(mesh: CockpitMesh, center: number[], radius: number) {
  const centerVertex = addVertex(mesh, center, [0, 0, 1]);
  let previousVertex;
  for (let s = 0; s <= 12; s++) {
    const angle = (s / 12) * 2 * PI;
    const rimVertex = addVertex(mesh, [center[0] + cos(angle) * radius, center[1] + sin(angle) * radius, center[2]], [0, 0, 1]);
    if (previousVertex !== undefined) {
      mesh.indices.push(centerVertex, previousVertex, rimVertex);
    }
    previousVertex = rimVertex;
  }
}
