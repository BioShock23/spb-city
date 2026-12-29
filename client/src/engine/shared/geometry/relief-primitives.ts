import type { Color, MeshBuilder } from './mesh-builder.ts';
import type { Vec2 } from '../math/vec3.ts';

export const GILT_COLOR = [202, 146, 46];

/** брусок на стене с выбором видимых граней */
export const addWallSlab = (builder: MeshBuilder, x: number, y: number, width: number, height: number, back: number, front: number, color: Color, material = 15, faces = 7) => {
  if (builder.indices.farIndices && !builder.indices.isMuted && !builder.isOutOfRange) {
    if (Math.max(width, height) < 1.2 || (Math.min(width, height) < 0.35 && Math.max(width, height) < 5)) {
      builder.mute(() => addWallSlab(builder, x, y, width, height, back, front, color, material, faces));
      return;
    }
    if (faces && front - back < 0.35) {
      addWallSlab(builder, x, y, width, height, back, front, color, material, 0);
      builder.mute(() => addWallSlab(builder, x, y, width, height, back, front, color, material, faces | 8));
      return;
    }
  }
  const left = x - width / 2;
  const right = x + width / 2;
  const topY = y + height;
  const vertex = (x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number) => builder.addVertex(x, y, z, nx, ny, nz, material, color, u, v);
  if (!(faces & 8)) {
    builder.addQuad(
      vertex(left, y, front, 0, 0, 1, left, y),
      vertex(right, y, front, 0, 0, 1, right, y),
      vertex(right, topY, front, 0, 0, 1, right, topY),
      vertex(left, topY, front, 0, 0, 1, left, topY),
    );
  }
  if (faces & 1) {
    builder.addQuad(
      vertex(right, y, front, 1, 0, 0, front, y),
      vertex(right, y, back, 1, 0, 0, back, y),
      vertex(right, topY, back, 1, 0, 0, back, topY),
      vertex(right, topY, front, 1, 0, 0, front, topY),
    );
    builder.addQuad(
      vertex(left, y, back, -1, 0, 0, back, y),
      vertex(left, y, front, -1, 0, 0, front, y),
      vertex(left, topY, front, -1, 0, 0, front, topY),
      vertex(left, topY, back, -1, 0, 0, back, topY),
    );
  }
  if (faces & 2) {
    builder.addQuad(
      vertex(left, topY, front, 0, 1, 0, left, front),
      vertex(right, topY, front, 0, 1, 0, right, front),
      vertex(right, topY, back, 0, 1, 0, right, back),
      vertex(left, topY, back, 0, 1, 0, left, back),
    );
  }
  if (faces & 4) {
    builder.addQuad(
      vertex(left, y, back, 0, -1, 0, left, back),
      vertex(right, y, back, 0, -1, 0, right, back),
      vertex(right, y, front, 0, -1, 0, right, front),
      vertex(left, y, front, 0, -1, 0, left, front),
    );
  }
};

/** плоский выпуклый многоугольник, лицом вперёд */
export const addFlatPolygon = (builder: MeshBuilder, outline: number[][], z: number, color: Color, material = 15, uvSize?: number[], alpha?: number) => {
  let minX = 1000000000;
  let minY = 1000000000;
  let maxX = -1000000000;
  let maxY = -1000000000;
  for (const [px, py] of outline) {
    minX = Math.min(minX, px);
    maxX = Math.max(maxX, px);
    minY = Math.min(minY, py);
    maxY = Math.max(maxY, py);
  }
  const vertices = outline.map(([px, py]) =>
    builder.addVertex(
      px,
      py,
      z,
      0,
      0,
      1,
      material,
      color,
      uvSize ? ((px - minX) / (maxX - minX)) * uvSize[0] - 0.5 : px,
      uvSize ? ((py - minY) / (maxY - minY)) * uvSize[1] - 0.5 : py,
      alpha,
    ),
  );
  const addFan = () => {
    for (let i = 1; i < vertices.length - 1; i++) {
      builder.indices.push(vertices[0], vertices[i], vertices[i + 1]);
    }
  };
  if (Math.max(maxX - minX, maxY - minY) < 1 || (Math.min(maxX - minX, maxY - minY) < 0.3 && Math.max(maxX - minX, maxY - minY) < 5)) {
    builder.mute(addFan);
  } else {
    addFan();
  }
};

const GILT_EMBLEM_OUTLINE = [
  [1.12, -0.25],
  [0.62, 0.2],
  [0.42, 0.95],
  [0, 0.72],
  [-0.42, 0.95],
  [-0.62, 0.2],
  [-1.12, -0.25],
  [-0.5, -0.62],
  [0, -0.95],
  [0.5, -0.62],
];

/** выпуклый овальный медальон или золотая эмблема */
export const addMedallion = (builder: MeshBuilder, x: number, y: number, z: number, radiusX: number, radiusY: number, color = GILT_COLOR, bulge = 0.1, segments = 10) => {
  if (builder.indices.farIndices && !builder.indices.isMuted && !builder.isOutOfRange && radiusX < 0.9) {
    builder.mute(() => addMedallion(builder, x, y, z, radiusX, radiusY, color, bulge, segments));
    return;
  }
  const center = builder.addVertex(x, y, z + bulge, 0, 0, 1, 15, color, 0, 0);
  let previous: number | null = null;
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * 6.2832;
    const [dirX, dirY] = color == GILT_COLOR ? GILT_EMBLEM_OUTLINE[i % 10] : [Math.cos(angle), Math.sin(angle)];
    const vertex = builder.addVertex(x + dirX * radiusX, y + dirY * radiusY, z, dirX * 0.7, dirY * 0.7, 0.8, 15, color, 0, 0);
    if (previous !== null) {
      builder.indices.push(center, previous, vertex);
    }
    previous = vertex;
  }
};

export const DEG_PAGE_AND_WORKER = Math.PI / 180;

const DEG = Math.PI / 180;
