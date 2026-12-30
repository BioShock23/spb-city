import { addFlatPolygon } from '../../../../shared/geometry/relief-primitives.ts';
import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { addMosaicIcon, ornamentWhite } from '../kit.ts';
import type { MeshBuilder, Color } from '../../../../shared/geometry/mesh-builder.ts';
import type { Flag } from '../../../../shared/math/scalar.ts';

export const redBrick = [142, 96, 82];
export const domeGold = [255, 190, 70];
export const mosaicBlue = [64, 128, 172];
export const roofTeal = [86, 142, 112];
export const windowNavy = [40, 44, 52];
export const octagonOptions = {
  segments: 8,
  flat: 1,
  startAngle: Math.PI / 8,
};

/** ставит сетку в точку собора с поворотом вокруг неё */
export const placeAt = (builder: MeshBuilder, dx: number, dz: number, turn = 0) => {
  builder.at(728.2, 112, -11.8);
  const origin = builder.w(dx, dz);
  builder.at(origin[0], -origin[1], -11.8 + turn);
};

/** цветной изразец */
export const addEnamelTile = (builder: MeshBuilder, x: number, y: number, tileWidth: number, tileHeight: number, z: number, color: number[], seed: number) =>
  addFlatPolygon(
    builder,
    [
      [x - tileWidth / 2, y],
      [x + tileWidth / 2, y],
      [x + tileWidth / 2, y + tileHeight],
      [x - tileWidth / 2, y + tileHeight],
    ],
    z,
    color,
    41,
    [1, 1],
    15 + (seed % 6) * 30,
  );

/** контур кокошника: полукруг с острой макушкой */
export const kokoshnikOutline = (x: number, y: number, archWidth: number, archHeight: number, segments = 12) => {
  const points = [];
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * Math.PI;
    const cosA = Math.cos(angle);
    points.push([
      x + (cosA * archWidth) / 2,
      y + archHeight * (0.8 * Math.sin(angle) + 0.2 * Math.max(0, 1 - Math.abs(cosA) * 2.4) ** 1.6),
    ]);
  }
  return points;
};

export interface KokoshnikOptions {
  rim?: Color;
  fillColor?: Color;
  /** null: без внутреннего поля */
  innerColor?: Color | null;
  segments?: number;
  /** цвет торца */
  roof?: Color;
  hasMosaic?: Flag;
  iconScale?: number;
  iconColor?: Color;
}

/** кокошник с каймой, заполнением и торцом */
export const addKokoshnik = (builder: MeshBuilder, x: number, y: number, archWidth: number, archHeight: number, z: number, depth = 0.3, options: KokoshnikOptions = {}) => {
  const {
    rim: rimColor = ornamentWhite,
    fillColor = mosaicBlue,
    innerColor = [214, 176, 92],
    segments = 12,
    roof: sideColor = roofTeal,
  } = options;
  const outline = kokoshnikOutline(x, y, archWidth, archHeight, segments);
  addFlatPolygon(builder, outline, z + depth, rimColor);
  const material = options.hasMosaic && archWidth > 2.4 ? 36 : 15;
  addFlatPolygon(
    builder,
    kokoshnikOutline(x, y + 0.02, archWidth * 0.8, archHeight * 0.78, segments),
    z + depth + 0.05,
    fillColor,
    material,
  );
  if (options.iconScale) {
    addMosaicIcon(builder, x, y + 0.05, archHeight * 0.36 * options.iconScale, archHeight * 0.72, z + depth + 0.1, options.iconColor);
  } else if (innerColor) {
    addFlatPolygon(
      builder,
      kokoshnikOutline(x, y + 0.03, archWidth * 0.5, archHeight * 0.48, segments),
      z + depth + 0.1,
      innerColor,
      material,
    );
  }
  for (let i = 0; i < outline.length - 1; i++) {
    const [x0, y0] = outline[i];
    const [x1, y1] = outline[i + 1];
    const edgeLength = vectorLength(x1 - x0, y1 - y0) || 1;
    const normalX = (y1 - y0) / edgeLength;
    const normalY = -(x1 - x0) / edgeLength;
    const vertex = (px: number, py: number, pz: number) => builder.addVertex(px, py, pz, normalX, normalY, 0, 15, sideColor, px, pz);
    builder.addQuad(vertex(x0, y0, z + depth), vertex(x0, y0, z - 0.1), vertex(x1, y1, z - 0.1), vertex(x1, y1, z + depth));
  }
};

/** кольцо кокошников вокруг барабана или башни */
export const addKokoshnikRing = (builder: MeshBuilder, x: number, z: number, backZ: number, y: number, archWidth: number, archHeight: number, count: number, options: KokoshnikOptions, phase = 0) => {
  for (let i = 0; i < count; i++) {
    placeAt(builder, x, z, ((i + phase) * 360) / count);
    addKokoshnik(builder, 0, y, archWidth, archHeight, backZ, 0.25, {
      hasMosaic: 1,
      segments: 8,
      ...options,
    });
  }
  placeAt(builder, 0, 0);
};
