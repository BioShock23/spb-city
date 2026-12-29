import { GILT_COLOR, addFlatPolygon, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import { addCapital } from '../../../shared/landmarks/statues.ts';
import type { Color, MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { Flag } from '../../../shared/math/scalar.ts';

/** окно: r высота арки, uv клетки переплёта по ширине и высоте */
export interface WindowOptions {
  r?: number;
  uv?: number[];
  frameWidth?: number;
  frameColor?: Color;
  depth?: number;
  segments?: number;
  sill?: Flag;
}

export const trimWhite = [216, 213, 202];

export const statuePatina = [158, 156, 142];

const windowDark = [40, 46, 54];

export const archOutline = (x: number, bottom: number, openingWidth: number, openingHeight: number, archRise = 0, segments = 6) => {
  const points = [
    [x - openingWidth / 2, bottom],
    [x + openingWidth / 2, bottom],
  ];
  if (!archRise) {
    return [...points, [x + openingWidth / 2, bottom + openingHeight], [x - openingWidth / 2, bottom + openingHeight]];
  }
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * Math.PI;
    points.push([x + (Math.cos(angle) * openingWidth) / 2, bottom + openingHeight - archRise + Math.sin(angle) * archRise]);
  }
  return points;
};

/** треугольный или лучковый фронтон */
export const addPediment = (builder: MeshBuilder, x: number, y: number, pedimentWidth: number, rise: number, backZ: number, frontZ: number, color: number[], isRounded?: Flag) => {
  if (builder.indices.farIndices && !builder.indices.isMuted && !builder.isOutOfRange && pedimentWidth < 4) {
    builder.mute(() => addPediment(builder, x, y, pedimentWidth, rise, backZ, frontZ, color, isRounded));
    return;
  }
  const outline: number[][] = [];
  if (isRounded) {
    for (let i = 0; i <= 6; i++) {
      const s = 1 - i / 3;
      outline.push([x + (s * pedimentWidth) / 2, y + (1 - s * s) * rise]);
    }
  } else {
    outline.push([x + pedimentWidth / 2, y], [x, y + rise], [x - pedimentWidth / 2, y]);
  }
  addFlatPolygon(builder, outline, frontZ, color);
  for (let i = 0; i < outline.length - 1; i++) {
    const [x0, y0] = outline[i];
    const [x1, y1] = outline[i + 1];
    const normalX = y0 - y1 ? y1 - y0 : 0;
    const normalY = x0 - x1;
    builder.addQuad(
      builder.addVertex(x0, y0, frontZ, normalX, normalY, 0, 15, color, x0, frontZ),
      builder.addVertex(x0, y0, backZ, normalX, normalY, 0, 15, color, x0, backZ),
      builder.addVertex(x1, y1, backZ, normalX, normalY, 0, 15, color, x1, backZ),
      builder.addVertex(x1, y1, frontZ, normalX, normalY, 0, 15, color, x1, frontZ),
    );
  }
  const soffitVertex = (x: number, z: number) => builder.addVertex(x, y, z, 0, -1, 0, 15, color, x, z);
  builder.addQuad(
    soffitVertex(x - pedimentWidth / 2, backZ),
    soffitVertex(x + pedimentWidth / 2, backZ),
    soffitVertex(x + pedimentWidth / 2, frontZ),
    soffitVertex(x - pedimentWidth / 2, frontZ),
  );
};

/** окно с наличником, стеклом и подоконником */
export const addWindow = (builder: MeshBuilder, x: number, bottom: number, windowWidth: number, windowHeight: number, wallZ: number, options: WindowOptions = {}) => {
  const { r: archRise = 0, frameWidth = 0.3, frameColor = trimWhite, depth = 0.14, uv: uvTiles = [2, 4] } = options;
  const segments = options.segments || 4;
  if (archRise) {
    addFlatPolygon(
      builder,
      archOutline(
        x,
        bottom - frameWidth * 0.6,
        windowWidth + frameWidth * 2,
        windowHeight + frameWidth * 1.6,
        archRise ? archRise + frameWidth : 0,
        segments,
      ),
      wallZ + depth,
      frameColor,
    );
  } else {
    addWallSlab(
      builder,
      x,
      bottom - frameWidth * 0.6,
      windowWidth + frameWidth * 2,
      windowHeight + frameWidth * 1.6,
      wallZ,
      wallZ + depth,
      frameColor,
      15,
      1,
    );
  }
  addFlatPolygon(
    builder,
    archOutline(x, bottom, windowWidth, windowHeight, archRise, segments),
    wallZ + depth + 0.03,
    windowDark,
    18,
    uvTiles,
  );
  if (options.sill) {
    addWallSlab(builder, x, bottom - frameWidth - 0.12, windowWidth + frameWidth * 2 + 0.3, 0.24, wallZ, wallZ + depth + 0.22, frameColor);
  }
};

/** колонна с базой и капителью */
export const addColumn = (builder: MeshBuilder, x: number, y: number, z: number, radius: number, columnHeight: number, color = trimWhite, capitalColor = GILT_COLOR, sides = 6) => {
  const latheOptions = {
    segments: sides,
    startAngle: -0.35,
    arc: Math.PI + 0.7,
  };
  addWallSlab(builder, x, y, radius * 2.7, radius * 0.55, z - radius, z + radius * 1.35, color, 15, 3);
  builder.lathe(
    x,
    y + radius * 0.55,
    z,
    [
      [radius * 1.18, 0],
      [radius, radius * 0.35],
      [radius * 0.86, columnHeight - radius * 2.9],
    ],
    15,
    color,
    latheOptions,
  );
  if (capitalColor != color) {
    builder.lathe(
      x,
      y + radius * 0.9,
      z,
      [
        [radius * 1.06, 0],
        [radius * 1.06, radius * 0.42],
      ],
      15,
      capitalColor,
      latheOptions,
    );
  }
  addCapital(
    builder,
    x,
    y + columnHeight - radius * 2.5,
    z,
    radius * 0.88,
    radius * 2.5,
    capitalColor == GILT_COLOR ? 11 : 15,
    capitalColor,
    1,
  );
};

/** балюстрада с балясинами и перилами */
export const addBalustrade = (builder: MeshBuilder, fromX: number, toX: number, y: number, z: number, color = trimWhite, railHeight = 1.1, spacing = 0.55) => {
  const span = toX - fromX;
  const count = Math.max(1, Math.round(span / spacing));
  if (!(span < 0.6)) {
    builder.box((fromX + toX) / 2, y + railHeight - 0.2, z, span, 0.2, 0.42, 15, color);
    addWallSlab(builder, (fromX + toX) / 2, y, span, 0.2, z - 0.2, z + 0.2, color, 15, 2);
    for (let i = 0; i < count; i++) {
      const x = fromX + ((i + 0.5) * span) / count;
      for (const face of [1, -1]) {
        const vertex = (x: number, y: number) => builder.addVertex(x, y, z + face * 0.09, 0, 0, face, 15, color, x, y);
        if (face > 0) {
          builder.addQuad(
            vertex(x - 0.13, y + 0.2),
            vertex(x + 0.13, y + 0.2),
            vertex(x + 0.13, y + railHeight - 0.2),
            vertex(x - 0.13, y + railHeight - 0.2),
          );
        } else {
          builder.addQuad(
            vertex(x + 0.13, y + 0.2),
            vertex(x - 0.13, y + 0.2),
            vertex(x - 0.13, y + railHeight - 0.2),
            vertex(x + 0.13, y + railHeight - 0.2),
          );
        }
      }
    }
  }
};
