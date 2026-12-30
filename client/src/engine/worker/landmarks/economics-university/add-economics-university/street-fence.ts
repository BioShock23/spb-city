import { addIronRailing, bankPlinth } from '../../arches-and-bank.ts';
import { archOutline } from '../../facade-kit/kit.ts';
import { addFlatPolygon, addWallSlab } from '../../../../shared/geometry/relief-primitives.ts';
import { withPlacement } from '../../../../shared/landmarks/statues/kit.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** решётка между гранитными столбами с шарами */
const addFenceSpans = (mesh: MeshBuilder, side: number) => {
  const fenceEnd = side > 0 ? 60.7 : -59.9;
  const spanCount = 15;
  const fenceStart = side * 4.75;
  const spanStep = (fenceEnd - fenceStart) / spanCount;
  for (let i = 0; i < spanCount; i++) {
    const x = fenceStart + i * spanStep;
    const nextX = x + spanStep;
    const left = Math.min(x, nextX) + (i || side < 0 ? 0.3 : 0);
    const right = Math.max(x, nextX) - (i || side > 0 ? 0.3 : 0);
    addIronRailing(mesh, left, right, 0.42, 2.35, 0);
    if (i) {
      mesh
        .box(x, 0, 0, 0.85, 0.5, 0.85, 2, bankPlinth)
        .lathe(
          x,
          0.5,
          0,
          [
            [0.33, 0],
            [0.3, 0.2],
            [0.27, 2.35],
            [0.34, 2.45],
            [0.42, 2.55],
            [0.42, 2.75],
            [0.2, 2.8],
            [0.12, 2.95],
          ],
          2,
          bankPlinth,
          {
            segments: 10,
          },
        )
        .ball(x, 3.72, 0, 0.27, 0.27, 0.27, 2, bankPlinth, 10);
    }
  }
  mesh.box((fenceStart + fenceEnd) / 2, 0, 0, Math.abs(fenceEnd - fenceStart), 0.42, 0.5, 2, bankPlinth);
  for (const share of [0.25, 0.75]) {
    mesh.solid(fenceStart + (fenceEnd - fenceStart) * share, 0, Math.abs(fenceEnd - fenceStart) / 2, 0.5);
  }
};

/** пилон ворот с нишей и колонками и открытая створка */
const addGatePier = (mesh: MeshBuilder, side: number) => {
  const pierX = side * 3.25;
  mesh
    .box(pierX, 0, 0, 3.1, 0.6, 1.7, 2, bankPlinth)
    .box(pierX, 0.6, 0, 2.5, 2.9, 1.1, 2, bankPlinth)
    .box(pierX, 3.5, 0, 3, 0.75, 1.6, 2, bankPlinth)
    .box(pierX, 4.25, 0, 3.6, 0.22, 2.2, 2, bankPlinth)
    .box(pierX, 4.47, 0, 2.8, 0.3, 1.5, 2, bankPlinth)
    .solid(pierX, 0, 3.1, 1.7);
  for (const turn of [0, 180]) {
    withPlacement(mesh, pierX, 0, (turn * Math.PI) / 180, () => {
      addFlatPolygon(mesh, archOutline(0, 1, 1, 2, 0.5, 8), 0.57, [98, 95, 90], 2);
      for (const columnX of [-1.02, 1.02]) {
        mesh.lathe(
          columnX,
          0.6,
          0.58,
          [
            [0.3, 0],
            [0.27, 0.12],
            [0.23, 2.5],
            [0.3, 2.65],
            [0.33, 2.9],
          ],
          2,
          bankPlinth,
          {
            segments: 10,
          },
        );
      }
      for (let i = 0; i < 9; i++) {
        addWallSlab(mesh, -1.44 + i * 0.36, 4.03, 0.18, 0.22, 0.78, 1.02, bankPlinth, 2, 5);
      }
    });
  }
  withPlacement(mesh, side * 1.68, -0.2, side > 0 ? -Math.PI / 2 - 0.25 : Math.PI / 2 + 0.25, () =>
    addIronRailing(mesh, side > 0 ? -1.6 : 0, side > 0 ? 0 : 1.6, 0.1, 2.6, 0, 0.2),
  );
};

/** ограда двора вдоль Садовой с воротами посередине, строится в координатах комплекса */
export const addStreetFence = (mesh: MeshBuilder) => {
  for (const side of [-1, 1]) {
    addFenceSpans(mesh, side);
    addGatePier(mesh, side);
  }
};
