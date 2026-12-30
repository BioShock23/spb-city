import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { shopfrontKind, streetFrontKind } from '../../../geometry/buildings.ts';
import { workerCityState } from '../../worker-city.ts';
import type { BuildingParts } from '../buildings.ts';

export type BuildingEdge = NonNullable<ReturnType<typeof describeEdge>>;

/** ребро дома: нормаль, стыки с соседними стенами и флаги для шейдера */
export function describeEdge({ building, doorwayCode, edgeStart, pointCount, ring, ringIndex, roadSegments, buildings }: Pick<BuildingParts, 'building' | 'doorwayCode' | 'edgeStart' | 'pointCount' | 'ring' | 'ringIndex' | 'roadSegments' | 'buildings'>) {
  const { turretEdge, coveredEdges, baseY, baseStyle, buildingIndex, isNewBuild, style, mainEdge, doorEdges, isGilded, orientedBox } =
    building;
  let archCode = doorwayCode;
  const next = (edgeStart + 2) % pointCount;
  const afterNext = (edgeStart + 4) % pointCount;
  const prev = (edgeStart - 2 + pointCount) % pointCount;
  const ax = ring[edgeStart];
  const ay = ring[edgeStart + 1];
  const bx = ring[next];
  const by = ring[next + 1];
  const width = vectorLength(bx - ax, by - ay);
  if (width < 0.15) {
    return null;
  }
  if (!ringIndex && edgeStart == turretEdge) {
    archCode += 8192;
  }
  if (!ringIndex && turretEdge >= 0 && edgeStart == (turretEdge + 2) % pointCount) {
    archCode += 4096;
  }
  const normalX = (by - ay) / width;
  const normalY = -(bx - ax) / width;
  let flags = 0;
  if ((ring[edgeStart] - ring[prev]) * (by - ay) - (ring[edgeStart + 1] - ring[prev + 1]) * (bx - ax) > 0.02 * width) {
    flags |= 1;
  }
  if ((bx - ax) * (ring[afterNext + 1] - by) - (by - ay) * (ring[afterNext] - bx) > 0.02 * width) {
    flags |= 2;
  }
  const isCovered = coveredEdges && coveredEdges[ringIndex][edgeStart / 2];
  if (
    ringIndex == 0 &&
    baseY < 3 &&
    !isCovered &&
    (baseStyle == 0 || baseStyle == 1 || baseStyle == 6 || baseStyle == 4 || baseStyle == 3)
  ) {
    flags |=
      shopfrontKind(buildingIndex, baseStyle, streetFrontKind(ring, edgeStart, roadSegments)) & (buildings.noShops[buildingIndex] ? 4 : 12);
  }
  if (
    !ringIndex &&
    !isCovered &&
    baseStyle < 2 &&
    buildings.noShops[buildingIndex] &&
    buildings.wallColorIndex[buildingIndex] > workerCityState.workerCity.header.pal.length
  ) {
    flags |= 4;
  }
  const isShopFront = flags & 4;
  if ((baseStyle == 6 || (baseStyle == 1 && !isNewBuild)) && !ringIndex && baseY < 3 && !isCovered) {
    flags = style == 6 ? (flags & -9) | 4 : flags | 4;
  }
  if (isCovered) {
    flags |= 128;
  }
  let leftJoint = 0;
  let rightJoint = 0;
  if (baseStyle < 2 || baseStyle == 6) {
    const jointAngle = (ax: number, ay: number, bx: number, by: number) => {
      const lengthA = vectorLength(ax, ay) || 1;
      const lengthB = vectorLength(bx, by) || 1;
      const cos = (ax * bx + ay * by) / lengthA / lengthB;
      const sin = (ax * by - ay * bx) / lengthA / lengthB;
      return sin > 0.02 ? Math.min(120, (sin / (1.0001 + cos)) * 60) : 0;
    };
    if (!coveredEdges || !coveredEdges[ringIndex][prev / 2]) {
      leftJoint = jointAngle(ax - ring[prev], ay - ring[prev + 1], bx - ax, by - ay);
    }
    if (!coveredEdges || !coveredEdges[ringIndex][next / 2]) {
      rightJoint = jointAngle(bx - ax, by - ay, ring[afterNext] - bx, ring[afterNext + 1] - by);
    }
  }
  if ((baseStyle == 2 || baseStyle == 8) && !ringIndex && edgeStart == mainEdge && baseY < 2.2) {
    flags |= 128;
  }
  if (doorEdges && !ringIndex && (doorEdges as Set<number>).has(edgeStart)) {
    flags |= 128;
  }
  if (ringIndex) {
    flags |= 16;
  }
  if (isNewBuild) {
    flags |= 32;
  }
  if (isGilded) {
    flags |= 64;
  }
  const isDoorWall = (flags & 128) != 0;
  const isEndWall =
    orientedBox &&
    !ringIndex &&
    !isDoorWall &&
    width < 19 &&
    (orientedBox as number[])[2] > (orientedBox as number[])[3] * 1.9 &&
    width > (orientedBox as number[])[3] * 0.6 &&
    Math.abs((bx - ax) * (orientedBox as number[])[0] + (by - ay) * (orientedBox as number[])[1]) < width * 0.4
      ? 1
      : 0;
  return { archCode, ax, ay, bx, by, width, normalX, normalY, flags, isShopFront, leftJoint, rightJoint, isDoorWall, isEndWall };
}
