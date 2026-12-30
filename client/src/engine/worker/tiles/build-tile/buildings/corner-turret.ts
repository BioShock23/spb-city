import { cornerTurretCenter, CORNER_TURRET_RADIUS } from '../../../geometry/buildings.ts';
import { pickAt } from '../../../../shared/people/crowd.ts';
import { hash01 } from '../../../../shared/city/grid.ts';
import { buildingSeed } from '../../../geometry/buildings/kit.ts';
import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { addDome } from '../../../geometry/buildings/add-building-roof.ts';
import type { Vec3 } from '../../../../shared/math/vec3.ts';
import type { BuildingParts } from '../buildings.ts';

/** угловая башня с куполом, возвращает новую верхнюю точку плитки */
export function addCornerTurret({ facade, building, ring, edgeStart, addWall, originY, originX, mesh, topY }: Pick<BuildingParts, 'facade' | 'building' | 'ring' | 'edgeStart' | 'addWall' | 'originY' | 'originX' | 'mesh' | 'topY'>) {
  const { eaveY, buildingIndex, color } = building;
  const { grid } = facade;
  const [turretX, turretY] = cornerTurretCenter(ring, edgeStart);
  const turretFrom = grid.firstFloorY + grid.floorHeight;
  const turretTop = eaveY + 3.2;
  const octagon: number[] = [];
  for (let k = 0; k < 8; k++) {
    const angle = (k * Math.PI) / 4 + 0.39;
    octagon.push(turretX + Math.cos(angle) * CORNER_TURRET_RADIUS, turretY + Math.sin(angle) * CORNER_TURRET_RADIUS);
  }
  for (let i = 0; i < 16; i += 2) {
    const j = (i + 2) % 16;
    addWall(octagon[i], octagon[i + 1], octagon[j], octagon[j + 1], turretFrom, turretTop, 7, 25, 25);
  }
  const localOctagon = octagon.map((coord, coordIndex) => coord - (coordIndex & 1 ? originY : originX));
  const centerX = turretX - originX;
  const centerY = turretY - originY;
  const scaledOctagon = (scale: number) =>
    localOctagon.map((coord, coordIndex) => (coordIndex & 1 ? centerY + (coord - centerY) * scale : centerX + (coord - centerX) * scale));
  const domeColor = pickAt(
    [
      [96, 112, 104],
      [104, 106, 110],
      [88, 92, 98],
      [112, 86, 74],
    ],
    hash01(buildingSeed(buildingIndex), 62),
  );
  const domeRoll = hash01(buildingSeed(buildingIndex), 63);
  {
    const corbelColor = color.map((channel: number) => channel * 0.5 + 98);
    const shadeColor = color.map((channel: number) => channel * 0.9);
    const outerRing = scaledOctagon(1.045);
    const innerRing = scaledOctagon(0.97);
    const lowY = turretFrom - 0.2;
    const highY = turretFrom + 0.1;
    for (let i = 0; i < 16; i += 2) {
      const j = (i + 2) % 16;
      const midX = (outerRing[i] + outerRing[j]) / 2 - centerX;
      const midY = (outerRing[i + 1] + outerRing[j + 1]) / 2 - centerY;
      const midDistance = vectorLength(midX, midY);
      const nx = midX / midDistance;
      const nz = -midY / midDistance;
      const ringVertex = (ring: number[], i: number, y: number, normal: number[], color: number[]) => mesh.addVertex(ring[i], y, -ring[i + 1], 9, ...(normal as Vec3), ...(color as Vec3));
      const outNormal = [nx, 0, nz];
      const underNormal = [nx * 0.6, -0.8, nz * 0.6];
      const up = [0, 1, 0];
      const center = [centerX, centerY];
      mesh.quad(
        ringVertex(outerRing, i, lowY, outNormal, corbelColor),
        ringVertex(outerRing, j, lowY, outNormal, corbelColor),
        ringVertex(outerRing, j, highY, outNormal, corbelColor),
        ringVertex(outerRing, i, highY, outNormal, corbelColor),
      );
      mesh.quad(
        ringVertex(outerRing, i, highY, up, corbelColor),
        ringVertex(outerRing, j, highY, up, corbelColor),
        ringVertex(innerRing, j, highY, up, corbelColor),
        ringVertex(innerRing, i, highY, up, corbelColor),
      );
      mesh.quad(
        ringVertex(center, 0, lowY - 1.5, underNormal, shadeColor),
        ringVertex(outerRing, i, lowY, underNormal, shadeColor),
        ringVertex(outerRing, j, lowY, underNormal, shadeColor),
        ringVertex(center, 0, lowY - 1.5, underNormal, shadeColor),
      );
    }
  }
  if (domeRoll < 0.45) {
    addDome(mesh, scaledOctagon(1.12), turretTop, 2, 3.1, domeColor, 3);
    addDome(mesh, scaledOctagon(0.22), turretTop + 3, 4, 3.6, domeColor, 3);
  } else if (domeRoll < 0.75) {
    addDome(mesh, scaledOctagon(1.12), turretTop, 4, 6.5, domeColor, 3);
  } else {
    addDome(mesh, scaledOctagon(0.86), turretTop, 3, 5.6, domeColor, 3);
  }
  topY = Math.max(topY, turretTop + 7);
  return topY;
}
