import { addColumns, addGateWindows, addWindows } from './build-winter-palace-facades/columns-and-windows.ts';
import { layoutFacade } from './build-winter-palace-facades/facade-layout.ts';
import { addGates } from './build-winter-palace-facades/gates.ts';
import { addClockPediment, addParapet, addSmallPediments } from './build-winter-palace-facades/roof-line.ts';
import { addCornices, addWalls } from './build-winter-palace-facades/walls.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { FacadeLayout } from './build-winter-palace-facades/facade-layout.ts';

export { addRoofStatue, addUrn } from './build-winter-palace-facades/roof-figures.ts';

/** не пускает игрока за колонны */
const addColliders = (builder: MeshBuilder, { halfLength, isMainFront, columnOffsets }: FacadeLayout) => {
  if (columnOffsets.length) {
    const addCollider = (fromX: number, toX: number) => {
      const start = builder.w(fromX, 1.5);
      const end = builder.w(toX, 1.5);
      builder.solids.push([start[0], -start[1], end[0], -end[1]]);
    };
    if (isMainFront) {
      addCollider(-halfLength, -12.6);
      addCollider(-7, halfLength);
    } else {
      addCollider(columnOffsets[0] - 0.6, columnOffsets[columnOffsets.length - 1] + 0.6);
    }
  }
};

/** фасады Зимнего: арки, колонны, окна, статуи на крыше */
export function buildWinterPalaceFacades(builder: MeshBuilder, edges: number[][] | null | undefined) {
  if (!edges || !edges.length) {
    return builder;
  }
  const figures = { count: 0 };
  for (let edgeIndex = 0; edgeIndex < edges.length; edgeIndex++) {
    const facade = layoutFacade(edges, edgeIndex);
    if (!facade) {
      continue;
    }
    builder.at(facade.midX, facade.midY, facade.yaw);
    addWalls(builder, facade);
    addGates(builder, facade);
    addCornices(builder, facade);
    addColumns(builder, facade);
    addWindows(builder, facade);
    if (facade.isMainFront) {
      addGateWindows(builder);
    }
    addSmallPediments(builder, facade);
    if (facade.isMainFront) {
      addClockPediment(builder);
    }
    addParapet(builder, facade, figures);
    addColliders(builder, facade);
  }
  return builder;
}
