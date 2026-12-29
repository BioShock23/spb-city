import { addColumn, addPediment, addWindow, archOutline, trimWhite } from '../kit.ts';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../../../shared/geometry/relief-primitives.ts';
import { corniceBase, firstFloorTop, pedestalHeight, upperColumnBase, wallDepth } from './dimensions.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
import type { FacadeLayout } from './facade-layout.ts';

/** колонны в два яруса */
export const addColumns = (builder: MeshBuilder, { columnOffsets }: FacadeLayout) => {
  const pilasterFront = wallDepth + 0.58;
  for (const x of columnOffsets) {
    addWallSlab(builder, x, 0, 1.14, pedestalHeight, wallDepth, pilasterFront + 0.6, trimWhite, 15, 3);
    addColumn(builder, x, pedestalHeight, pilasterFront, 0.46, firstFloorTop - pedestalHeight);
    addColumn(builder, x, upperColumnBase, pilasterFront, 0.46, corniceBase - upperColumnBase);
    addWallSlab(builder, x, firstFloorTop, 1.2, 1.1, wallDepth, pilasterFront + 0.6, trimWhite);
    addWallSlab(builder, x, 9.1, 1.5, 0.5, wallDepth, pilasterFront + 0.85, trimWhite);
    addWallSlab(builder, x, 9.6, 1.2, 1, wallDepth, pilasterFront + 0.6, trimWhite, 15, 3);
    addWallSlab(builder, x, corniceBase, 1.2, 1.2, wallDepth, pilasterFront + 0.6, trimWhite, 15, 5);
    addWallSlab(builder, x, 21.1, 1.6, 1, wallDepth, pilasterFront + 0.95, trimWhite);
  }
};

/** окна трёх этажей с лепниной */
export const addWindows = (builder: MeshBuilder, { edgeIndex, isMainFront, windowOffsets }: FacadeLayout) => {
  windowOffsets.forEach((windowX: number, i: number) => {
    const wallZ = wallDepth;
    const alternate = (i + (edgeIndex & 1)) % 2;
    if (!isMainFront || Math.abs(windowX) > 14) {
      addWindow(builder, windowX, 2.3, 1.75, 3.9, wallZ, {
        r: 0.6,
        uv: [3, 6],
        sill: 1,
      });
      addMedallion(builder, windowX, 6.75, wallZ + 0.12, 0.62, 0.42);
      addFlatPolygon(builder, archOutline(windowX, 0.12, 1.3, 0.75, 0.6, 4), wallDepth + 0.16, [34, 36, 40]);
    }
    addWindow(builder, windowX, 11, 1.65, 3.7, wallZ, {
      uv: [2, 5],
      sill: 1,
    });
    addWallSlab(builder, windowX, 14.9, 2.7, 0.26, wallZ, wallZ + 0.4, trimWhite);
    addPediment(builder, windowX, 15.16, 2.8, 0.85, wallZ, wallZ + 0.34, trimWhite, !alternate);
    addMedallion(builder, windowX, 15.45, wallZ + 0.34, 0.6, 0.4);
    addWindow(builder, windowX, 16.9, 1.5, 2.1, wallZ, {
      r: 0.3,
      uv: [3, 4],
    });
    addMedallion(builder, windowX, 19.3, wallZ + 0.1, 0.6, 0.36);
    addMedallion(builder, windowX, 16.35, wallZ + 0.06, 0.5, 0.24);
  });
};

/** большие окна над воротами */
export const addGateWindows = (builder: MeshBuilder) => {
  for (const x of [0, 3.9, -3.9, 9.8, -9.8]) {
    addWindow(builder, x, 10.7, x ? 2 : 2.3, 4.6, wallDepth, {
      r: x ? 1 : 1.15,
      uv: [2, 5],
      frameWidth: 0.34,
    });
    addMedallion(builder, x, 15.7, wallDepth + 0.12, 0.8, 0.5);
    addWindow(builder, x, 16.8, x ? 1.9 : 2.2, 2.5, wallDepth, {
      r: 0.5,
      uv: [4, 5],
    });
    addMedallion(builder, x, 19.6, wallDepth + 0.1, 0.8, 0.4);
  }
};
