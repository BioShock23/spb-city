import { addFlatPolygon } from '../geometry/relief-primitives.js';

export const { PI: PI, cos: cos, sin: sin, hypot: hypot, atan2: atan2, round, max: max } = Math;

/** выдавливает контур по глубине между двумя плоскостями */
export const extrudeOutline = (builder, outline, backZ, frontZ, color, material = 15) => {
  addFlatPolygon(builder, outline, frontZ, color, material);
  const backVertices = outline.map(([x, y]) => builder.v(x, y, backZ, 0, 0, -1, material, color, x, y));
  for (let i = 1; i < backVertices.length - 1; i++) {
    builder.I.push(backVertices[0], backVertices[i + 1], backVertices[i]);
  }
  for (let edgeIndex = 0; edgeIndex < outline.length; edgeIndex++) {
    const [startX, startY] = outline[edgeIndex];
    const [endX, endY] = outline[(edgeIndex + 1) % outline.length];
    const edgeLength = hypot(endX - startX, endY - startY) || 1;
    const normalX = (endY - startY) / edgeLength;
    const normalY = (startX - endX) / edgeLength;
    builder.q(
      builder.v(startX, startY, frontZ, normalX, normalY, 0, material, color, startX, frontZ),
      builder.v(startX, startY, backZ, normalX, normalY, 0, material, color, startX, backZ),
      builder.v(endX, endY, backZ, normalX, normalY, 0, material, color, endX, backZ),
      builder.v(endX, endY, frontZ, normalX, normalY, 0, material, color, endX, frontZ),
    );
  }
};
