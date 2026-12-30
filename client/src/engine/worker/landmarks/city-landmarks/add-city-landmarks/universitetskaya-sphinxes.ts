import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
/** сфинксы на Университетской набережной */
export function addUniversitetskayaSphinxes(mesh: MeshBuilder) {
  mesh.at(-1392.6, -227.2, 30.3);
  const sphinxGranite = [158, 116, 102];
  const pedestalGraniteDark = [136, 108, 100];
  for (const side of [1, -1]) {
    const mirrorX = (offset: number) => side * (8 + offset);
    mesh
      .box(mirrorX(2.4), 0, 0, 6.4, 0.5, 3.2, 2, pedestalGraniteDark)
      .box(mirrorX(2.4), 0.5, 0, 5.7, 1.9, 2.5, 2, pedestalGraniteDark)
      .box(mirrorX(2.4), 2.4, 0, 6.1, 0.3, 2.9, 2, pedestalGraniteDark)
      .box(mirrorX(2.5), 2.7, 0, 5.2, 0.35, 1.7, 16, sphinxGranite);
    mesh.sphinx(mirrorX(2.95), 3.02, 0, 1.72, side > 0 ? Math.PI : 0, 16, sphinxGranite);
    mesh.solid(mirrorX(2.4), 0, 6.4, 3.2);
  }
}
