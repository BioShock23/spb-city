import { trimWhite } from '../kit.ts';
import { addWallSlab } from '../../../../shared/geometry/relief-primitives.ts';
import { corniceBase, firstFloorTop, plinthColor, roofBase, wallDepth, wallGreen } from './dimensions.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
import type { FacadeLayout } from './facade-layout.ts';

/** зелёные стены с цоколем, в первом этаже с проёмами под арки */
export const addWalls = (builder: MeshBuilder, facade: FacadeLayout) => {
  const { halfLength, wallEnd, isStartConvex, isMainFront, arches } = facade;
  let segmentStart = -halfLength - (isStartConvex ? wallDepth : 0);
  const addWallStrip = (fromX: number, toX: number, bottom: number, stripHeight: number, color: number[], faces?: number) =>
    toX - fromX > 0.02 && addWallSlab(builder, (fromX + toX) / 2, bottom, toX - fromX, stripHeight, 0, wallDepth, color, faces, 1);
  for (const [archX, archWidth] of [...arches, [wallEnd, 0]]) {
    addWallStrip(segmentStart, archX - archWidth / 2, 0, firstFloorTop, wallGreen);
    if (archX - archWidth / 2 - segmentStart > 0.1) {
      addWallSlab(
        builder,
        (segmentStart + archX - archWidth / 2) / 2,
        0,
        archX - archWidth / 2 - segmentStart,
        0.95,
        0,
        wallDepth + 0.14,
        plinthColor,
        2,
        3,
      );
    }
    segmentStart = archX + archWidth / 2;
  }
  for (const [from, to] of isMainFront
    ? [
        [-halfLength - wallDepth, -11.8],
        [-7.8, -2.8],
        [2.8, 7.8],
        [11.8, halfLength + wallDepth],
      ]
    : [[-halfLength - (isStartConvex ? wallDepth : 0), wallEnd]]) {
    addWallStrip(from, to, firstFloorTop, 1.1, wallGreen);
  }
  addWallSlab(
    builder,
    (wallEnd - halfLength - (isStartConvex ? wallDepth : 0)) / 2,
    9.1,
    wallEnd + halfLength + (isStartConvex ? wallDepth : 0),
    roofBase - 10.1,
    0,
    wallDepth,
    wallGreen,
    15,
    1,
  );
};

/** карнизы между этажами и под крышей */
export const addCornices = (builder: MeshBuilder, facade: FacadeLayout) => {
  const { halfLength, wallEnd, isStartConvex, isEndConvex, isMainFront, arches } = facade;
  const addCornice = (y: number, corniceHeight: number, depth: number, color = trimWhite) =>
    addWallSlab(
      builder,
      (wallEnd - halfLength - (isStartConvex ? wallDepth : 0)) / 2,
      y,
      wallEnd + halfLength + (isStartConvex ? wallDepth : 0) + (depth - wallDepth) * 2 * (isStartConvex && isEndConvex ? 1 : 0),
      corniceHeight,
      0,
      depth,
      color,
      15,
      6 | (isStartConvex || isEndConvex ? 1 : 0),
    );
  if (!isMainFront) {
    addCornice(firstFloorTop, 0.45, wallDepth + 0.14);
  } else {
    let cursor = -halfLength - wallDepth;
    for (const [columnX, columnWidth] of [...arches, [halfLength + wallDepth, 0]]) {
      addWallSlab(
        builder,
        (cursor + columnX - columnWidth / 2) / 2,
        firstFloorTop,
        columnX - columnWidth / 2 - cursor,
        0.45,
        0,
        wallDepth + 0.14,
        trimWhite,
      );
      cursor = columnX + columnWidth / 2;
    }
  }
  addCornice(9.1, 0.5, wallDepth + 0.42);
  addCornice(9.6, 0.28, wallDepth + 0.1);
  addCornice(corniceBase, 0.5, wallDepth + 0.16);
  addCornice(21.1, 0.45, wallDepth + 0.5);
  addCornice(21.55, 0.55, wallDepth + 0.8);
};
