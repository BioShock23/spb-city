import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
export const ornamentWhite = [232, 226, 210];

/** арочная мозаичная икона в раме */
export const addMosaicIcon = (builder: MeshBuilder, x: number, y: number, iconWidth: number, iconHeight: number, z: number, color = [60, 96, 170], frameColor = ornamentWhite) => {
  const outline = [
    [-1, 0],
    [1, 0],
  ];
  for (let i = 0; i <= 8; i++) {
    const angle = (i / 8) * Math.PI;
    outline.push([Math.cos(angle), 1.55 + 0.45 * Math.sin(angle)]);
  }
  const vertices = outline.map(([px, py]) =>
    builder.addVertex(x + (px * iconWidth) / 2, y + (py * iconHeight) / 2, z, 0, 0, 1, 38, color, px, py),
  );
  for (let i = 1; i < vertices.length - 1; i++) {
    builder.indices.push(vertices[0], vertices[i], vertices[i + 1]);
  }
  if (frameColor) {
    for (let i = 1; i < outline.length; i++) {
      const from = outline[i];
      const to = outline[(i + 1) % outline.length];
      builder.bar(
        x + (from[0] * iconWidth) / 2,
        y + (from[1] * iconHeight) / 2,
        z,
        x + (to[0] * iconWidth) / 2,
        y + (to[1] * iconHeight) / 2,
        z,
        iconWidth * 0.055,
        15,
        frameColor,
      );
    }
  }
};

export const gildedColor = [255, 190, 70];

export const shopGlass = [44, 50, 58];
