import { plinthGranite, whiteStone } from '../kit.ts';
import type { MeshBuilder, Color } from '../../../../shared/geometry/mesh-builder.ts';

export const HISTORIC_RADIANS_PER_DEGREE = Math.PI / 180;

export interface HistoricPorticoOptions {
  columnCount: number;
  /** ширина */
  w: number;
  arcadeHeight?: number;
  /** сколько арок под колоннами */
  arc?: number;
  columnHeight: number;
  depth?: number;
  /** радиус колонны */
  r?: number;
  wallColor?: Color;
  columnColor?: Color;
  pedimentHeight?: number;
}

/** портик с колоннами, антаблементом и фронтоном */
export const addPortico = (mesh: MeshBuilder, x: number, y: number, heading: number, options: HistoricPorticoOptions) => {
  const {
    columnCount,
    w: width,
    arcadeHeight = 0,
    columnHeight,
    depth = 3.6,
    r: columnRadius = 0.55,
    wallColor = [232, 206, 130],
    columnColor = whiteStone,
    pedimentHeight = 3.4,
  } = options;
  mesh.at(x, y, heading + 90);
  if (arcadeHeight) {
    const archCount = options.arc || Math.max(3, columnCount >> 1);
    const archWidth = width / archCount;
    for (let i = 0; i < archCount; i++) {
      mesh.arch(
        -width / 2 + archWidth * (i + 0.5),
        0,
        depth / 2,
        archWidth,
        arcadeHeight,
        depth,
        archWidth * 0.56,
        arcadeHeight * 0.8,
        15,
        wallColor,
      );
    }
  } else {
    mesh.box(0, 0, depth / 2, width + 1, 0.5, depth + 1, 2, plinthGranite);
  }
  const baseY = arcadeHeight || 0.5;
  mesh.cols(
    -width / 2 + columnRadius * 1.6,
    depth - columnRadius * 1.5,
    width / 2 - columnRadius * 1.6,
    depth - columnRadius * 1.5,
    columnCount,
    baseY,
    columnRadius,
    columnHeight,
    15,
    columnColor,
  );
  mesh
    .box(0, baseY + columnHeight, depth / 2 - 0.1, width, 1.5, depth + 0.2, 15, columnColor)
    .box(0, baseY + columnHeight + 1.5, depth / 2, width + 0.9, 0.4, depth + 0.9, 15, columnColor);
  if (pedimentHeight) {
    mesh.addPediment(0, baseY + columnHeight + 1.9, depth / 2 - 0.4, width + 0.9, pedimentHeight, depth + 1.6, 15, wallColor);
  }
  if (!arcadeHeight) {
    mesh.solid(0, depth / 2, width, depth);
  }
  return mesh;
};
