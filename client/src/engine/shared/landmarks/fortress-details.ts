import { addFlatPolygon } from '../geometry/relief-primitives.ts';
import type { Color, MeshBuilder } from '../geometry/mesh-builder.ts';

export const { PI, cos, sin, hypot, atan2, round, max } = Math;

/** выдавливает контур по глубине между двумя плоскостями */
export const extrudeOutline = (builder: MeshBuilder, outline: number[][], backZ: number, frontZ: number, color: Color, material = 15) => {
  addFlatPolygon(builder, outline, frontZ, color, material);
  const backVertices = outline.map(([x, y]) => builder.addVertex(x, y, backZ, 0, 0, -1, material, color, x, y));
  for (let i = 1; i < backVertices.length - 1; i++) {
    builder.indices.push(backVertices[0], backVertices[i + 1], backVertices[i]);
  }
  for (let edgeIndex = 0; edgeIndex < outline.length; edgeIndex++) {
    const [startX, startY] = outline[edgeIndex];
    const [endX, endY] = outline[(edgeIndex + 1) % outline.length];
    const edgeLength = hypot(endX - startX, endY - startY) || 1;
    const normalX = (endY - startY) / edgeLength;
    const normalY = (startX - endX) / edgeLength;
    builder.addQuad(
      builder.addVertex(startX, startY, frontZ, normalX, normalY, 0, material, color, startX, frontZ),
      builder.addVertex(startX, startY, backZ, normalX, normalY, 0, material, color, startX, backZ),
      builder.addVertex(endX, endY, backZ, normalX, normalY, 0, material, color, endX, backZ),
      builder.addVertex(endX, endY, frontZ, normalX, normalY, 0, material, color, endX, frontZ),
    );
  }
};
