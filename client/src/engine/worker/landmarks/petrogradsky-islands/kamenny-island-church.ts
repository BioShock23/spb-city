import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
const churchRed = [176, 84, 66];
const churchWhite = [234, 230, 222];
const spireSilver = [206, 210, 214];

/** стены, крыши и колокольня */
const addBody = (mesh: MeshBuilder) => {
  const churchRoof = [92, 122, 108];
  const addChurchBlock = (x: number, z: number, width: number, depth: number, height: number) =>
    mesh
      .box(x, 0, z, width + 0.3, 1, depth + 0.3, 2, [104, 106, 108])
      .box(x, 1, z, width, height - 1, depth, 22, churchRed)
      .box(x, height, z, width + 0.7, 0.45, depth + 0.7, 15, churchWhite)
      .solid(x, z, width, depth);
  addChurchBlock(2.15, -0.3, 6.7, 18.4, 6);
  addChurchBlock(0.7, -0.7, 15.4, 9.2, 6);
  mesh
    .beam(2.15, 6.45, -0.3, 2.15, 8.6, -0.3, 3.6, 9.4, 0.6, 5, 3, churchRoof)
    .beam(0.7, 6.45, -0.7, 0.7, 8.6, -0.7, 7.9, 4.9, 4, 0.6, 3, churchRoof);
  addChurchBlock(-8.8, -1.5, 3.4, 3.4, 11.6);
  mesh.beam(-8.8, 12, -1.5, -8.8, 18.6, -1.5, 1.75, 1.75, 0.06, 0.06, 17, spireSilver).cross(-8.8, 18.5, -1.5, 0.8);
  for (const side of [1, -1]) {
    mesh
      .box(-8.8, 8, -1.5 + side * 1.72, 1.3, 2.6, 0.08, 18, [40, 40, 44])
      .box(-8.8 + side * 1.72, 8, -1.5, 0.08, 2.6, 1.3, 18, [40, 40, 44]);
  }
};

/** восьмигранный барабан с шатром */
const addSpire = (mesh: MeshBuilder) => {
  mesh
    .lathe(
      2.15,
      8,
      -0.5,
      [
        [2.1, 0],
        [2.1, 3.2],
        [2.5, 3.3],
        [2.5, 3.6],
      ],
      22,
      churchRed,
      {
        segments: 8,
        flat: 1,
      },
    )
    .lathe(
      2.15,
      11.6,
      -0.5,
      [
        [2.5, 0],
        [0.06, 7.4],
      ],
      17,
      spireSilver,
      {
        segments: 8,
        flat: 1,
      },
    )
    .cross(2.15, 18.9, -0.5, 0.9);
  for (let i = 0; i < 8; i++) {
    const angle = ((i + 0.5) * Math.PI) / 4;
    mesh.lathe(
      2.15,
      8.7,
      -0.5,
      [
        [2.02, 0],
        [2.02, 2],
      ],
      18,
      [44, 48, 56],
      {
        segments: 1,
        startAngle: angle - 0.17,
        arc: 0.34,
      },
    );
  }
};

/** стрельчатое окно с белой каймой */
const addLancetWindow = (mesh: MeshBuilder, x: number, z: number, normalX: number, normalZ: number) => {
  for (const [halfWidth, height, offset, material, color] of [
    [0.75, 3.2, 0.06, 15, churchWhite],
    [0.5, 3, 0.1, 18, [44, 48, 56]],
  ] satisfies [halfWidth: number, height: number, offset: number, material: number, color: number[]][]) {
    const windowVertex = (u: number, y: number) =>
      mesh.addVertex(x + normalZ * u + normalX * offset, y, z - normalX * u + normalZ * offset, normalX, 0, normalZ, material, color, u, y);
    const rise = 0.12 * ((material == 18) as unknown as number);
    const bottomLeft = windowVertex(-halfWidth, 1.7 + rise);
    const bottomRight = windowVertex(halfWidth, 1.7 + rise);
    const topRight = windowVertex(halfWidth, 1.7 + height * 0.66);
    const apex = windowVertex(0, 1.7 + height);
    const topLeft = windowVertex(-halfWidth, 1.7 + height * 0.66);
    mesh.indices.push(bottomLeft, bottomRight, topRight, bottomLeft, topRight, apex, bottomLeft, apex, topLeft);
  }
};

/** кирпичная церковь Иоанна Предтечи на Каменном острове */
export const addKamennyIslandChurch = (mesh: MeshBuilder) => {
  mesh.at(-855, 4663, -26.6);
  addBody(mesh);
  addSpire(mesh);
  for (const side of [1, -1]) {
    for (const x of [0.2, 4.1]) {
      addLancetWindow(mesh, x, -0.3 + side * 9.2, 0, side);
    }
    for (const x of [-4.8, -2.7, 7]) {
      addLancetWindow(mesh, x, -0.7 + side * 4.6, 0, side);
    }
    for (const z of [-3.2, -0.7, 1.8]) {
      if (side > 0) {
        addLancetWindow(mesh, 8.4, z, 1, 0);
      }
    }
    for (const x of [-7.2, 6.6]) {
      addLancetWindow(mesh, 2.15 + side * 3.35, x, side, 0);
    }
  }
  addLancetWindow(mesh, -10.5, -1.5, -1, 0);
};
