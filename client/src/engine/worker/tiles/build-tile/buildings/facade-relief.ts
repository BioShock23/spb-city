import { createFacadeFrame } from './facade-frame.ts';
import { isStreetFacade, pickBayWindows, hasPortico } from '../../../geometry/facades.ts';
import { addBayWindows } from './bay-windows.ts';
import { addPortico } from './portico.ts';
import { addAttic } from './attic.ts';
import { addCornerTurret } from './corner-turret.ts';
import type { BuildingParts } from '../buildings.ts';

/** объёмные части старого фасада: эркеры, портик, аттик, угловая башня, возвращает верхнюю точку плитки */
export function addOldFacadeRelief({ edge, building, mesh, originX, originY, ring, edgeStart, roadSegments, addWall, topY, nextCustom }: Pick<BuildingParts, 'edge' | 'building' | 'mesh' | 'originX' | 'originY' | 'ring' | 'edgeStart' | 'roadSegments' | 'addWall' | 'topY' | 'nextCustom'>) {
  const { baseStyle, buildingIndex, eaveY, baseY, neighbourHeight, turretEdge } = building;
  const { width, archCode } = edge;
  const facade = createFacadeFrame({ edge, building, mesh, originX, originY });
  const { grid, pointAt } = facade;
  const isStreet = baseStyle != 1 || isStreetFacade(ring, edgeStart, roadSegments);
  const bayWindows = isStreet ? pickBayWindows(buildingIndex, edgeStart, width, eaveY - baseY, baseStyle, ring, neighbourHeight!) : [];
  addBayWindows({ facade, edge, building, bayWindows, addWall, mesh });
  if (
    !bayWindows.length &&
    !archCode &&
    isStreet &&
    hasPortico(buildingIndex, baseStyle, width, grid) &&
    !neighbourHeight!(...pointAt(width / 2, 1.2))
  ) {
    addPortico({ facade, edge, building, mesh });
  }
  addAttic({ facade, edge, building, bayWindows, mesh });
  if (edgeStart == turretEdge && !nextCustom) {
    topY = addCornerTurret({ facade, building, ring, edgeStart, addWall, originY, originX, mesh, topY });
  }
  return topY;
}
