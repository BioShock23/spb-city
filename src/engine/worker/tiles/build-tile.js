import { vectorLength } from '../../shared/math/vector-length.js';
import { CITY_MIN_X, CITY_MIN_Y, TILE_COLUMNS, TILE_SIZE, hash01 } from '../../shared/city/grid.js';
import { releaseBuffer } from '../../shared/geometry/mesh-unpack.js';
import { pickAt } from '../../shared/people/crowd.js';
import { hasEmbankmentStairs } from '../../shared/city/water-obstacles.js';
import { buildFences } from '../props/fences.js';
import { buildBridgeApproach, isOnBridgeApproach, tileTouchesBridgeApproach } from '../landmarks/nevsky-bridge.js';
import { buildRailwayBridge } from '../places/construction-works.js';
import {
  avoidTreeVariant,
  buildGardenHedges,
  isInSummerGarden,
  isNearHedgeOrFountain,
  overlapsSummerGarden,
} from '../landmarks/central-sights.js';
import { isSleepingDistrict } from './district-helpers.js';
import { plantMoscowSquare } from '../landmarks/outer-landmarks.js';
import { workerCityState } from './worker-city.js';
import { POSITION_SCALE, TileMeshBuilder, buildingRings, nearestRoad, roadSegmentsAt } from './tile-geometry.js';
import { PooledArray } from './grid-index.js';
import { clipToPolygons, clipperScale, toClipperPath, triangulatePolygon } from '../geometry/polygon-clipping.js';
import { roofColors } from '../geometry/wall-colors.js';
import { encodeBuildingStyle } from '../geometry/building-style.js';
import {
  CORNER_TURRET_RADIUS,
  appendRoofCaps,
  cornerTurretCenter,
  findTurretCorner,
  makeNeighbourHeightProbe,
  shopfrontKind,
  splitEdgeByCover,
  streetFrontKind,
} from '../geometry/buildings.js';
import { addBuildingRoof, addDome, facadeKindOf, ringOrientedBox } from '../geometry/buildings/add-building-roof.js';
import { buildingSeed, buildingsState } from '../geometry/buildings/kit.js';
import { addRoad } from '../geometry/roads.js';
import { buildingHits, isInPond, paintGroundMask, stripLiftAt, tileYardPlots } from './ground-mask.js';
import {
  VARIANT_PALETTES,
  addBox,
  addCanopySupports,
  addSoffit,
  balconyColumns,
  describeCanopy,
  facadeGrid,
  hasPortico,
  isInsideNeighbour,
  isStreetFacade,
  outbuildingContext,
  pickBayWindows,
  pickEntranceEdges,
  pickMainFacadeEdge,
  pickOutbuildingVariant,
  pickStyleVariant,
  ringMetrics,
  wallColorOf,
} from '../geometry/facades.js';
import { isNearMoikaRoad, placeStreetLamps } from '../props/street-lamps.js';
import { SKIPPED_BRIDGES, TREE_CLEARINGS } from './exclusions.js';

let triangleSortBuffer = new Uint32Array(65536);

/** сортирует треугольники по размеру для уровней детализации */
const sortTrianglesBySize = (mesh, buildingEnd, totalEnd) => {
  const indices = mesh.I.a;
  const positions = mesh.P;
  const normals = mesh.N;
  const areaUnit = 4 * POSITION_SCALE ** 4;
  if (triangleSortBuffer.length < totalEnd) {
    triangleSortBuffer = new Uint32Array((totalEnd * 1.3) | 0);
  }
  const sizeClass = new Uint8Array(totalEnd / 3);
  for (let i = 0; i < totalEnd; i += 3) {
    const ia = indices[i] * 4;
    const ib = indices[i + 1] * 4;
    const ic = indices[i + 2] * 4;
    const ux = positions[ib] - positions[ia];
    const uy = positions[ib + 1] - positions[ia + 1];
    const uz = positions[ib + 2] - positions[ia + 2];
    const wx = positions[ic] - positions[ia];
    const wy = positions[ic + 1] - positions[ia + 1];
    const wz = positions[ic + 2] - positions[ia + 2];
    const nx = uy * wz - uz * wy;
    const ny = uz * wx - ux * wz;
    const nz = ux * wy - uy * wx;
    const areaSq = (nx * nx + ny * ny + nz * nz) / areaUnit;
    sizeClass[i / 3] =
      areaSq < 2.56
        ? 0
        : areaSq < (i < buildingEnd ? 144 : 64) && Math.abs(normals[ia + 1]) < 45
          ? 1
          : i < buildingEnd && areaSq < 900
            ? 2
            : 3;
  }
  let written = 0;
  const appendClass = (from, to, wanted) => {
    for (let i = from; i < to; i += 3) {
      if (sizeClass[i / 3] == wanted) {
        triangleSortBuffer[written] = indices[i];
        triangleSortBuffer[written + 1] = indices[i + 1];
        triangleSortBuffer[written + 2] = indices[i + 2];
        written += 3;
      }
    }
    return written;
  };
  appendClass(buildingEnd, totalEnd, 0);
  const groundEnd = appendClass(buildingEnd, totalEnd, 1);
  const largeEnd = appendClass(0, buildingEnd, 0);
  const mediumEnd = appendClass(0, buildingEnd, 1);
  const smallEnd = appendClass(0, buildingEnd, 2);
  appendClass(0, buildingEnd, 3);
  appendClass(buildingEnd, totalEnd, 2);
  const coarseEnd = written;
  appendClass(buildingEnd, totalEnd, 3);
  indices.set(triangleSortBuffer.subarray(0, totalEnd));
  return [groundEnd, largeEnd, mediumEnd, smallEnd, coarseEnd];
};

/** строит всю геометрию плитки: дома, воду, дороги, деревья */
export function buildTile(tile) {
  const column = tile % TILE_COLUMNS;
  const row = (tile / TILE_COLUMNS) | 0;
  const originX = CITY_MIN_X + column * TILE_SIZE;
  const originY = CITY_MIN_Y + row * TILE_SIZE;
  const buildings = workerCityState.workerCity.B;
  const transfers = [];
  const wallData = new PooledArray(Float64Array, 32768);
  const mesh = new TileMeshBuilder();
  const roofItems = [];
  const dormerList = [];
  const roadSegments = roadSegmentsAt(tile);
  const context = outbuildingContext(tile);
  mesh.W = wallData;
  buildingsState.roofCapture = workerCityState.workerCity.cap ? [] : null;
  const firstBuilding = buildings.t0[tile];
  let topY = 5;
  if (firstBuilding >= 0) {
    for (let buildingIndex = firstBuilding; buildingIndex < firstBuilding + buildings.tn[tile]; buildingIndex++) {
      if (buildings.h[buildingIndex] <= buildings.mh[buildingIndex]) {
        continue;
      }
      const rings = buildingRings(buildingIndex);
      const style = buildings.st[buildingIndex];
      const baseStyle = style == 10 ? 6 : style;
      const facadeKind = facadeKindOf(buildingIndex);
      const roll = facadeKind == 7 ? encodeBuildingStyle(buildingIndex) : hash01(buildingSeed(buildingIndex), 1);
      const baseY = buildings.mh[buildingIndex] / 4;
      const eaveY = buildings.h[buildingIndex] / 4;
      const isNewBuild = buildings.fl[buildingIndex] & 1;
      const orientedBox = facadeKind && facadeKind < 6 ? ringOrientedBox(rings[0]) : 0;
      topY = Math.max(topY, eaveY + buildings.rh[buildingIndex] / 4);
      let wallStyle = style;
      let color = wallColorOf(buildingIndex, baseStyle, roll, isNewBuild);
      const hasVariants = baseStyle == 4 || baseStyle == 5 || baseStyle == 7 || baseStyle == 9;
      const metrics = hasVariants ? ringMetrics(rings[0]) : 0;
      const canopy = buildings.fl[buildingIndex] & 2 ? describeCanopy(buildingIndex, rings, tile, metrics) : 0;
      let variant = canopy
        ? 6
        : baseStyle == 7 && !isNewBuild
          ? pickOutbuildingVariant(buildingIndex, rings[0], metrics, eaveY - baseY, roadSegments, context, vectorLength(originX, originY))
          : hasVariants && baseStyle != 7
            ? pickStyleVariant(baseStyle, metrics, eaveY - baseY, roll, vectorLength(originX, originY), isNewBuild)
            : 0;
      const wallFrom = canopy ? canopy.y0 : baseY;
      const wallTo = canopy ? canopy.y1 : eaveY;
      const doorEdges =
        variant && !canopy && !(buildings.ns[buildingIndex] && isNewBuild)
          ? pickEntranceEdges(buildingIndex, baseStyle, variant, rings[0], metrics, roadSegments, context)
          : 0;
      if (baseStyle == 7 && variant == 8) {
        variant = 2;
        wallStyle = 5;
      }
      if (baseStyle == 7 && isInSummerGarden(rings[0][0], rings[0][1])) {
        variant = 0;
        wallStyle = 1;
      }
      if (canopy) {
        wallStyle = 7;
      }
      if (hasVariants && !buildings.bc[buildingIndex]) {
        color = canopy
          ? canopy.c
          : pickAt(
              VARIANT_PALETTES[(wallStyle == 5 ? 5 : baseStyle) * 10 + variant] || VARIANT_PALETTES[70],
              hash01(buildingSeed(buildingIndex), 2),
            );
      }
      const isGilded = color[0] > 240 && color[2] < 100;
      const arches = buildings.arch.get(buildingIndex);
      let edgeCounter = 0;
      const hasCoverCheck = (baseStyle == 0 || baseStyle == 1 || baseStyle == 6) && !isNewBuild && !canopy && baseY < 3;
      const neighbourHeight = hasCoverCheck ? makeNeighbourHeightProbe(buildingIndex) : null;
      const shade = ((roll * 255) | 0) / 255;
      const firewallColor =
        buildings.ns[buildingIndex] && buildings.bc[buildingIndex] > workerCityState.workerCity.H.pal.length
          ? color
          : (shade * 7.9) % 1 < 0.45 && baseStyle == 0
            ? [166, 144, 126]
            : color.map((channel, channelIndex) =>
                Math.round(
                  (channel * 0.25 +
                    ([204, 173, 120][channelIndex] * (1 - ((shade * 6.1) % 1)) + [184, 168, 148][channelIndex] * ((shade * 6.1) % 1)) *
                      0.75) *
                    0.86,
                ),
              );
      const roofColor = buildings.rc[buildingIndex]
        ? workerCityState.workerCity.pal[buildings.rc[buildingIndex] - 1]
        : pickAt(roofColors, hash01(buildingSeed(buildingIndex), 7));
      const edgeCover = hasCoverCheck
        ? rings.map((ring) => {
            const ringCover = [];
            for (let i = 0; i < ring.length; i += 2) {
              ringCover.push(splitEdgeByCover(neighbourHeight, ring, i));
            }
            return ringCover;
          })
        : null;
      const coveredEdges = hasCoverCheck
        ? edgeCover.map((ringSpans) =>
            ringSpans.map((spans) => spans.reduce((coveredShare, span) => coveredShare + (span[2] ? span[1] - span[0] : 0), 0) > 0.5),
          )
        : null;
      const turretEdge = hasCoverCheck ? findTurretCorner(buildingIndex, rings[0], eaveY - baseY, roadSegments, neighbourHeight) : -1;
      const mainEdge = baseStyle == 2 || baseStyle == 8 ? pickMainFacadeEdge(buildingIndex, rings[0], roadSegments) : -1;
      rings.forEach((ring, ringIndex) => {
        const pointCount = ring.length;
        for (let edgeStart = 0; edgeStart < pointCount; edgeStart += 2) {
          const next = (edgeStart + 2) % pointCount;
          const afterNext = (edgeStart + 4) % pointCount;
          const prev = (edgeStart - 2 + pointCount) % pointCount;
          const ax = ring[edgeStart];
          const ay = ring[edgeStart + 1];
          const bx = ring[next];
          const by = ring[next + 1];
          const width = vectorLength(bx - ax, by - ay);
          let archCode = 0;
          if (arches) {
            for (const arch of arches) {
              if (arch[0] == edgeCounter) {
                archCode = Math.round(arch[1] * 5) * 2 + arch[2] + 1;
              }
            }
          }
          edgeCounter++;
          if (width < 0.15) {
            continue;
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
              shopfrontKind(buildingIndex, baseStyle, streetFrontKind(ring, edgeStart, roadSegments)) &
              (buildings.ns[buildingIndex] ? 4 : 12);
          }
          if (
            !ringIndex &&
            !isCovered &&
            baseStyle < 2 &&
            buildings.ns[buildingIndex] &&
            buildings.bc[buildingIndex] > workerCityState.workerCity.H.pal.length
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
          if (!ringIndex && edgeStart == turretEdge) {
            archCode += 8192;
          }
          if (!ringIndex && turretEdge >= 0 && edgeStart == (turretEdge + 2) % pointCount) {
            archCode += 4096;
          }
          let leftJoint = 0;
          let rightJoint = 0;
          if (baseStyle < 2 || baseStyle == 6) {
            const jointAngle = (ax, ay, bx, by) => {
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
          if (doorEdges && !ringIndex && doorEdges.has(edgeStart)) {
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
            orientedBox[2] > orientedBox[3] * 1.9 &&
            width > orientedBox[3] * 0.6 &&
            Math.abs((bx - ax) * orientedBox[0] + (by - ay) * orientedBox[1]) < width * 0.4
              ? 1
              : 0;
          const addWall = (fromX, fromY, toX, toY, lowY, highY, wallFlags, kind = facadeKind, part = 2) =>
            wallData.push(
              fromX - originX,
              -(fromY - originY),
              toX - originX,
              -(toY - originY),
              lowY,
              highY,
              0,
              buildingIndex & 65535,
              color[0] & 255,
              color[1] & 255,
              color[2] & 255,
              baseStyle,
              wallFlags,
              (roll * 255) | 0,
              kind,
              part,
            );
          const spans = edgeCover && edgeCover[ringIndex][edgeStart / 2];
          if (spans && spans.length > 1 && !(flags & 4) && !archCode) {
            spans.forEach(([from, to, covered], spanIndex) =>
              addWall(
                ax + (bx - ax) * from,
                ay + (by - ay) * from,
                ax + (bx - ax) * to,
                ay + (by - ay) * to,
                baseY,
                eaveY,
                covered ? flags | 128 : flags & 127,
                spanIndex || covered ? 0 : leftJoint,
                spanIndex < spans.length - 1 || covered ? 0 : rightJoint,
              ),
            );
            continue;
          }
          const isHistoricStyle = wallStyle < 2 || wallStyle == 6 || wallStyle == 10;
          const wallColor =
            baseStyle == 11 &&
            !ringIndex &&
            ((normalY < -0.25 && (ay + by) / 2 < 1230) ||
              (eaveY < 10 && ax < 0 && ay < 1500) ||
              (Math.max(ay, by) < 1120 && (ax > 100 || ax < -140)))
              ? [138, 127, 118]
              : color;
          wallData.push(
            ax - originX,
            -(ay - originY),
            bx - originX,
            -(by - originY),
            wallFrom,
            wallTo,
            archCode,
            buildingIndex & 65535,
            wallColor[0] & 255,
            wallColor[1] & 255,
            wallColor[2] & 255,
            wallStyle,
            flags,
            (roll * 255) | 0,
            isHistoricStyle ? leftJoint : facadeKind || variant,
            isHistoricStyle ? rightJoint : isEndWall,
          );
          if (facadeKind > 2 && !ringIndex && !isEndWall && baseY < 1 && width > 5.4) {
            const grid = facadeGrid(width, eaveY - baseY, baseStyle, roll, facadeKind);
            const dirX = (bx - ax) / width;
            const dirY = (by - ay) / width;
            const depth = facadeKind == 5 ? 1.2 : 1;
            const fromY = grid.bs + grid.fh;
            const toY = grid.bs + grid.nf * grid.fh;
            for (const [firstBay, bayCount] of balconyColumns(facadeKind, isDoorWall, grid, roll, flags)) {
              const start = firstBay * grid.bw + 0.07;
              const span = bayCount * grid.bw - 0.14;
              const pointAt = (along, out) => [ax + dirX * along + normalX * out, ay + dirY * along + normalY * out];
              if (
                (archCode && Math.abs(((archCode - 1) >> 1) / 5 - start - span / 2) < span / 2 + 2) ||
                [
                  [start, depth + 0.4],
                  [start + span / 2, depth + 0.4],
                  [start + span, depth + 0.4],
                ].some(([probeAlong, probeOut]) => isInsideNeighbour(tile, buildingIndex, ...pointAt(probeAlong, probeOut), fromY, toY))
              ) {
                continue;
              }
              const rootLeft = pointAt(start, 0);
              const frontLeft = pointAt(start, depth);
              const frontRight = pointAt(start + span, depth);
              const rootRight = pointAt(start + span, 0);
              addWall(...rootLeft, ...frontLeft, fromY, toY, 1);
              addWall(...frontLeft, ...frontRight, fromY, toY, 3);
              addWall(...frontRight, ...rootRight, fromY, toY, 2);
              const slabVertex = (along, out, y, normalY) => {
                const point = pointAt(along, out);
                return mesh.v(point[0] - originX, y, -(point[1] - originY), 9, 0, normalY, 0, 186, 184, 178);
              };
              mesh.quad(
                slabVertex(start - 0.08, depth + 0.08, toY + 0.05, 1),
                slabVertex(start + span + 0.08, depth + 0.08, toY + 0.05, 1),
                slabVertex(start + span + 0.08, -0.05, toY + 0.05, 1),
                slabVertex(start - 0.08, -0.05, toY + 0.05, 1),
              );
              mesh.quad(
                slabVertex(start, -0.05, fromY, -1),
                slabVertex(start + span, -0.05, fromY, -1),
                slabVertex(start + span, depth, fromY, -1),
                slabVertex(start, depth, fromY, -1),
              );
            }
          }
          if (ringIndex || !(flags & 4) || isNewBuild || facadeKind || canopy) {
            continue;
          }
          const grid = facadeGrid(width, eaveY - baseY, baseStyle, roll);
          const dirX = (bx - ax) / width;
          const dirY = (by - ay) / width;
          const pointAt = (along, out) => [ax + dirX * along + normalX * out, ay + dirY * along + normalY * out];
          const vertexAt = (point, y, normal, color, material = 9) =>
            mesh.v(point[0] - originX, y, -(point[1] - originY), material, ...normal, ...color);
          const isStreet = baseStyle != 1 || isStreetFacade(ring, edgeStart, roadSegments);
          const bayWindows = isStreet
            ? pickBayWindows(buildingIndex, edgeStart, width, eaveY - baseY, baseStyle, ring, neighbourHeight)
            : [];
          const tint = color.map((channel) => channel * 0.55 + 100);
          for (const [start, span, bays] of bayWindows) {
            const fromY = grid.bs + grid.fh;
            const toY = eaveY;
            const chamfer = bays > 1 && hash01(buildingSeed(buildingIndex), 34) < 0.5 ? 0.75 : 0;
            const rootLeft = pointAt(start, 0);
            const frontLeft = pointAt(start + chamfer, 0.95);
            const frontRight = pointAt(start + span - chamfer, 0.95);
            const rootRight = pointAt(start + span, 0);
            const chamferAngle = chamfer ? 28 : 60;
            const stoneColor = [206, 196, 176];
            const capColor = roofColor;
            addWall(...rootLeft, ...frontLeft, fromY, toY, 6, 0, chamferAngle);
            addWall(...frontLeft, ...frontRight, fromY, toY, 7, chamferAngle, chamferAngle);
            addWall(...frontRight, ...rootRight, fromY, toY, 5, chamferAngle, 0);
            const corbelY = fromY - 0.75;
            const corbelLeft = pointAt(start + 0.35, 0.02);
            const corbelRight = pointAt(start + span - 0.35, 0.02);
            const underNormal = [normalX, -0.6, -normalY];
            const leftNormal = [-dirX, -0.5, dirY];
            const rightNormal = [dirX, -0.5, -dirY];
            mesh.quad(
              vertexAt(corbelLeft, corbelY, underNormal, stoneColor),
              vertexAt(corbelRight, corbelY, underNormal, stoneColor),
              vertexAt(frontRight, fromY, underNormal, stoneColor),
              vertexAt(frontLeft, fromY, underNormal, stoneColor),
            );
            mesh.quad(
              vertexAt(rootLeft, fromY, leftNormal, stoneColor),
              vertexAt(corbelLeft, corbelY, leftNormal, stoneColor),
              vertexAt(frontLeft, fromY, leftNormal, stoneColor),
              vertexAt(frontLeft, fromY, leftNormal, stoneColor),
            );
            mesh.quad(
              vertexAt(corbelRight, corbelY, rightNormal, stoneColor),
              vertexAt(rootRight, fromY, rightNormal, stoneColor),
              vertexAt(frontRight, fromY, rightNormal, stoneColor),
              vertexAt(frontRight, fromY, rightNormal, stoneColor),
            );
            const capBackLeft = pointAt(start - 0.3, -1.3);
            const capFrontLeft = pointAt(start + chamfer - 0.3, 0.95 + 0.5);
            const capFrontRight = pointAt(start + span - chamfer + 0.3, 0.95 + 0.5);
            const capBackRight = pointAt(start + span + 0.3, -1.3);
            const capNormal = [normalX * 0.3, 0.9, -normalY * 0.3];
            const capLow = toY + 0.06;
            const capHigh = toY + 0.62;
            mesh.quad(
              vertexAt(capFrontLeft, capLow, capNormal, capColor, 3),
              vertexAt(capFrontRight, capLow, capNormal, capColor, 3),
              vertexAt(capBackRight, capHigh, capNormal, capColor, 3),
              vertexAt(capBackLeft, capHigh, capNormal, capColor, 3),
            );
            for (const [back, front] of [
              [capBackLeft, capFrontLeft],
              [capBackRight, capFrontRight],
            ]) {
              mesh.quad(
                vertexAt(back, toY, leftNormal, stoneColor),
                vertexAt(front, toY, leftNormal, stoneColor),
                vertexAt(front, capLow, leftNormal, stoneColor),
                vertexAt(back, capHigh, leftNormal, stoneColor),
              );
            }
          }
          if (
            !bayWindows.length &&
            !archCode &&
            isStreet &&
            hasPortico(buildingIndex, baseStyle, width, grid) &&
            !neighbourHeight(...pointAt(width / 2, 1.2))
          ) {
            const columnBays = grid.nb % 2 ? 5 : grid.nb > 9 ? 6 : 4;
            const sideBays = (grid.nb - columnBays) / 2;
            const bayWidth = grid.bw;
            const porticoBase = baseY + grid.bs + 2 * grid.fh + 0.06;
            const porticoTop = baseY + grid.bs + (grid.nf - 1) * grid.fh - 0.12;
            const columnRadius = 0.36;
            const stoneColor = [222, 214, 198];
            const porticoStart = Math.max(0, sideBays * bayWidth - 0.7);
            const porticoEnd = Math.min(width, (sideBays + columnBays) * bayWidth + 0.7);
            const addSlab = (start, span, depth, y, height) => {
              const frontStart = pointAt(start, depth);
              const frontEnd = pointAt(start + span, depth);
              const backEnd = pointAt(start + span, 0);
              const backStart = pointAt(start, 0);
              const addFace = (from, to, normal) =>
                mesh.quad(
                  vertexAt(from, y, normal, stoneColor),
                  vertexAt(to, y, normal, stoneColor),
                  vertexAt(to, y + height, normal, stoneColor),
                  vertexAt(from, y + height, normal, stoneColor),
                );
              addFace(frontStart, frontEnd, [normalX, 0, -normalY]);
              addFace(frontEnd, backEnd, [dirX, 0, -dirY]);
              addFace(backStart, frontStart, [-dirX, 0, dirY]);
              const up = [0, 1, 0];
              const down = [0, -1, 0];
              mesh.quad(
                vertexAt(frontStart, y + height, up, stoneColor),
                vertexAt(frontEnd, y + height, up, stoneColor),
                vertexAt(backEnd, y + height, up, stoneColor),
                vertexAt(backStart, y + height, up, stoneColor),
              );
              mesh.quad(
                vertexAt(backStart, y, down, stoneColor),
                vertexAt(backEnd, y, down, stoneColor),
                vertexAt(frontEnd, y, down, stoneColor),
                vertexAt(frontStart, y, down, stoneColor),
              );
            };
            addSlab(porticoStart, porticoEnd - porticoStart, 0.62, porticoBase - 0.24, 0.24);
            addSlab(porticoStart, porticoEnd - porticoStart, 0.5, porticoTop, 0.42);
            addSlab(porticoStart - 0.08, porticoEnd - porticoStart + 0.16, 0.66, porticoTop + 0.42, 0.14);
            for (let column = 0; column <= columnBays; column++) {
              const center = (sideBays + column) * bayWidth;
              addSlab(center - 0.48, 0.96, 0.54, porticoBase, 0.2);
              addSlab(center - 0.46, 0.92, 0.52, porticoTop - 0.16, 0.16);
              const columnVertex = (angle, y, radius) => {
                const sin = Math.sin(angle);
                const cos = Math.cos(angle);
                return vertexAt(
                  pointAt(center + sin * radius, cos * radius + 0.02),
                  y,
                  [dirX * sin + normalX * cos, 0, -(dirY * sin + normalY * cos)],
                  stoneColor,
                );
              };
              for (let k = 0; k < 6; k++) {
                const fromAngle = (k / 6 - 0.5) * Math.PI;
                const toAngle = ((k + 1) / 6 - 0.5) * Math.PI;
                for (const [lowRadius, highRadius, lowY, highY] of [
                  [columnRadius * 1.22, columnRadius * 1.02, porticoBase + 0.2, porticoBase + 0.42],
                  [columnRadius, columnRadius * 0.86, porticoBase + 0.42, porticoTop - 0.5],
                  [columnRadius * 0.88, columnRadius * 1.25, porticoTop - 0.5, porticoTop - 0.16],
                ]) {
                  mesh.quad(
                    columnVertex(fromAngle, lowY, lowRadius),
                    columnVertex(toAngle, lowY, lowRadius),
                    columnVertex(toAngle, highY, highRadius),
                    columnVertex(fromAngle, highY, highRadius),
                  );
                }
              }
            }
          }
          if (
            !bayWindows.length &&
            isShopFront &&
            turretEdge < 0 &&
            baseStyle < 2 &&
            width > 13 &&
            eaveY > 9 &&
            hash01(buildingSeed(buildingIndex), 35) < 0.32
          ) {
            const atticBays = grid.nb % 2 ? 3 : grid.nb > 7 ? 4 : 2;
            const addAtticBlock = (start, span, front, back, y, height, color) => {
              const backStart = pointAt(start, back);
              const backEnd = pointAt(start + span, back);
              const frontEnd = pointAt(start + span, front);
              const frontStart = pointAt(start, front);
              const addFace = (from, to, normal) =>
                mesh.quad(
                  vertexAt(from, y, normal, color),
                  vertexAt(to, y, normal, color),
                  vertexAt(to, y + height, normal, color),
                  vertexAt(from, y + height, normal, color),
                );
              addFace(backStart, backEnd, [normalX, 0, -normalY]);
              addFace(frontEnd, frontStart, [-normalX, 0, normalY]);
              addFace(backEnd, frontEnd, [dirX, 0, -dirY]);
              addFace(frontStart, backStart, [-dirX, 0, dirY]);
              const up = [0, 1, 0];
              mesh.quad(
                vertexAt(backStart, y + height, up, color),
                vertexAt(backEnd, y + height, up, color),
                vertexAt(frontEnd, y + height, up, color),
                vertexAt(frontStart, y + height, up, color),
              );
            };
            const atticWidth = Math.min(atticBays * grid.bw + 0.5, width * 0.6);
            const atticStart = (width - atticWidth) / 2;
            const atticHeight = 0.9 + hash01(buildingSeed(buildingIndex), 36) * 0.6;
            const trimColor = [212, 206, 192];
            addAtticBlock(atticStart, atticWidth, -0.5, 0.12, eaveY - 0.1, atticHeight + 0.1, tint);
            addAtticBlock(atticStart - 0.1, atticWidth + 0.2, -0.58, 0.24, eaveY + atticHeight, 0.14, trimColor);
            if (hash01(buildingSeed(buildingIndex), 37) < 0.5) {
              const crestWidth = atticWidth * 0.42;
              addAtticBlock((width - crestWidth) / 2, crestWidth, -0.45, 0.1, eaveY + atticHeight + 0.14, 0.55, tint);
              addAtticBlock((width - crestWidth) / 2 - 0.08, crestWidth + 0.16, -0.52, 0.2, eaveY + atticHeight + 0.69, 0.1, trimColor);
            } else {
              for (const pedestalAt of [atticStart - 0.05, atticStart + atticWidth - 0.65]) {
                addAtticBlock(pedestalAt, 0.7, -0.5, 0.2, eaveY + atticHeight + 0.14, 0.4, trimColor);
              }
            }
          }
          if (edgeStart == turretEdge) {
            const [turretX, turretY] = cornerTurretCenter(ring, edgeStart);
            const turretFrom = grid.bs + grid.fh;
            const turretTop = eaveY + 3.2;
            const octagon = [];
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
            const scaledOctagon = (scale) =>
              localOctagon.map((coord, coordIndex) =>
                coordIndex & 1 ? centerY + (coord - centerY) * scale : centerX + (coord - centerX) * scale,
              );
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
              const corbelColor = color.map((channel) => channel * 0.5 + 98);
              const shadeColor = color.map((channel) => channel * 0.9);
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
                const ringVertex = (ring, i, y, normal, color) => mesh.v(ring[i], y, -ring[i + 1], 9, ...normal, ...color);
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
          }
        }
      });
      if (canopy) {
        addCanopySupports(mesh, rings, canopy, metrics, originX, originY);
        const canopyPaths = rings.map((ring) => toClipperPath(ring, originX, originY));
        const polygons = clipToPolygons(1, canopyPaths, []);
        addSoffit(mesh, polygons, wallFrom, canopy.k ? [150, 152, 152] : [226, 228, 226]);
        if (buildings.rs[buildingIndex] < 2) {
          for (const polygon of polygons) {
            triangulatePolygon(mesh, polygon, (x, y) => mesh.v(x, wallTo, -y, 9, 0, 1, 0, 150, 154, 156));
          }
          continue;
        }
      }
      if (buildingIndex >= workerCityState.workerCity.H.nb && baseY > 3) {
        addSoffit(
          mesh,
          clipToPolygons(
            1,
            rings.map((ring) => toClipperPath(ring, originX, originY)),
            [],
          ),
          baseY,
          [150, 148, 144],
        );
      }
      let splitRings = rings;
      let coverFlags = null;
      if (hasCoverCheck) {
        coverFlags = [];
        splitRings = rings.map((ring, ringIndex) => {
          const points = [];
          const flags = [];
          edgeCover[ringIndex].forEach((spans, edge) => {
            const i = edge * 2;
            const j = (i + 2) % ring.length;
            for (const [from, , covered] of spans) {
              points.push(ring[i] + (ring[j] - ring[i]) * from, ring[i + 1] + (ring[j + 1] - ring[i + 1]) * from);
              flags.push(covered);
            }
          });
          coverFlags.push(flags);
          return points;
        });
      }
      addBuildingRoof(mesh, rings, buildingIndex, splitRings, wallTo, originX, originY, roofItems, dormerList, coverFlags, firewallColor);
    }
  }
  const wallCount = wallData.length / 16;
  const makeWallArrays = (count) => [
    new Int16Array(count * 4),
    new Uint16Array(count * 4),
    new Uint8Array(count * 4),
    new Uint8Array(count * 4),
  ];
  const walls = makeWallArrays(wallCount);
  const [positions, heights, colors, params] = walls;
  const corniceWalls = [];
  const source = wallData.a;
  for (let i = 0; i < wallCount; i++) {
    const read = i * 16;
    const write = i * 4;
    for (let k = 0; k < 4; k++) {
      positions[write + k] = Math.round(source[read + k] * POSITION_SCALE);
      colors[write + k] = source[read + 8 + k];
      params[write + k] = source[read + 12 + k];
    }
    heights[write] = Math.round(source[read + 4] * POSITION_SCALE);
    heights[write + 1] = Math.round(source[read + 5] * POSITION_SCALE);
    heights[write + 2] = source[read + 6];
    heights[write + 3] = source[read + 7];
    const style = colors[write + 3];
    if (style < 2 || style == 6) {
      corniceWalls.push(i);
    }
  }
  wallData.done();
  const cornices = makeWallArrays(corniceWalls.length);
  corniceWalls.forEach((wallIndex, i) => {
    for (let attribute = 0; attribute < 4; attribute++) {
      for (let k = 0; k < 4; k++) {
        cornices[attribute][i * 4 + k] = walls[attribute][wallIndex * 4 + k];
      }
    }
  });
  for (const array of [...walls, ...cornices]) {
    transfers.push(array.buffer);
  }
  const landMesh = new TileMeshBuilder();
  const groundMesh = new TileMeshBuilder();
  const ponds = workerCityState.workerCity.W.get(tile) || [];
  const pondPaths = ponds.map((pond) => toClipperPath(pond.p, originX, originY));
  const tileSquare = [
    [
      {
        X: 0,
        Y: 0,
      },
      {
        X: TILE_SIZE * clipperScale,
        Y: 0,
      },
      {
        X: TILE_SIZE * clipperScale,
        Y: TILE_SIZE * clipperScale,
      },
      {
        X: 0,
        Y: TILE_SIZE * clipperScale,
      },
    ],
  ];
  for (const polygon of ponds.length
    ? clipToPolygons(2, tileSquare, pondPaths)
    : [
        {
          outer: tileSquare[0],
          holes: [],
        },
      ]) {
    triangulatePolygon(landMesh, polygon, (x, y) => landMesh.v(x, 0, -y, 12, 0, 1, 0, 128, 128, 128, x, y));
  }
  const isOnTileBorder = (x, y) => x - originX < 0.3 || y - originY < 0.3 || originX + TILE_SIZE - x < 0.3 || originY + TILE_SIZE - y < 0.3;
  const findShortGaps = (pond) => {
    const points = pond.p;
    const pointCount = points.length / 2;
    const gapEdges = new Set();
    const isOpenEdge = (i) => {
      const bankKind = pond.e[(i + pointCount) % pointCount];
      return !bankKind || bankKind == 4;
    };
    for (let i = 0; i < pointCount; i++) {
      if (!isOpenEdge(i) && isOpenEdge(i - 1) && !isOnTileBorder(points[i * 2], points[i * 2 + 1])) {
        let j = i;
        let gapLength = 0;
        for (; !isOpenEdge(j) && j < i + pointCount && gapLength < 7; j++) {
          const a = j % pointCount;
          const b = (j + 1) % pointCount;
          gapLength += vectorLength(points[b * 2] - points[a * 2], points[b * 2 + 1] - points[a * 2 + 1]);
        }
        const gapEnd = j % pointCount;
        if (gapLength < 7 && !isOnTileBorder(points[gapEnd * 2], points[gapEnd * 2 + 1])) {
          for (let k = i; k < j; k++) {
            gapEdges.add(k % pointCount);
          }
        }
      }
    }
    return gapEdges;
  };
  const clipBankByBridges = (points, bankKinds, edge, edgeLength) => {
    const pointCount = points.length / 2;
    const next = (edge + 1) % pointCount;
    const ax = points[edge * 2];
    const ay = points[edge * 2 + 1];
    const dirX = (points[next * 2] - ax) / edgeLength;
    const dirY = (points[next * 2 + 1] - ay) / edgeLength;
    const cuts = [];
    for (const road of workerCityState.roadsByTileWorkerCity.get(tile) || []) {
      if (road.c > 4) {
        continue;
      }
      const path = road.p;
      for (let i = 0; i < path.length - 2; i += 2) {
        const dx = path[i + 2] - path[i];
        const dy = path[i + 3] - path[i + 1];
        const segmentLength = vectorLength(dx, dy);
        const cross = dirX * dy - dirY * dx;
        const sine = Math.abs(cross) / (segmentLength + 1e-9);
        if (sine < 0.35) {
          continue;
        }
        const relX = path[i] - ax;
        const relY = path[i + 1] - ay;
        const along = (relX * dy - relY * dx) / cross;
        const t = (relX * dirY - relY * dirX) / cross;
        if (t < 0 || t > 1) {
          continue;
        }
        const halfCut = (road.w / 2 + 0.5) / sine;
        if (along < -halfCut || along > edgeLength + halfCut) {
          continue;
        }
        const deckZ = road.z ? road.z[i / 2] + (road.z[i / 2 + 1] - road.z[i / 2]) * t : 0;
        if (!(deckZ < -1 || deckZ > 1.2)) {
          cuts.push([along - halfCut, along + halfCut]);
        }
      }
    }
    if (!cuts.length) {
      return [[0, edgeLength]];
    }
    cuts.sort((a, b) => a[0] - b[0]);
    const isOpenEdge = (i) => {
      const bankKind = bankKinds[(i + pointCount) % pointCount];
      return !bankKind || bankKind == 4;
    };
    const pieces = [];
    let cursor = 0;
    let wasCut = isOpenEdge(edge - 1);
    for (const [cutFrom, cutTo] of cuts) {
      if (cutFrom > cursor && !(wasCut && cutFrom - cursor < 7) && cutFrom - cursor > 0.6) {
        pieces.push([cursor, cutFrom]);
      }
      if (cutTo > cursor) {
        cursor = cutTo;
        wasCut = true;
      }
    }
    if (edgeLength - cursor > 0.6 && !(isOpenEdge(edge + 1) && edgeLength - cursor < 7)) {
      pieces.push([cursor, edgeLength]);
    }
    return pieces;
  };
  const fenceSegments = [];
  buildFences(groundMesh, originX, originY, TILE_SIZE, fenceSegments);
  const parapetSegments = [];
  const stairSpots = [];
  for (const pond of ponds) {
    const points = pond.p;
    const pointCount = points.length / 2;
    const gapEdges = findShortGaps(pond);
    for (let i = 0; i < pointCount; i++) {
      let bankKind = pond.e[i];
      if (!bankKind) {
        continue;
      }
      if (bankKind == 1 && vectorLength(points[i * 2] + 1403, points[i * 2 + 1] + 1190) < 48) {
        bankKind = 5;
      }
      if (
        bankKind == 1 &&
        points[i * 2 + 1] < 420 &&
        points[i * 2 + 1] > -1500 &&
        points[i * 2] > -700 &&
        points[i * 2] < (points[i * 2 + 1] < 150 ? 1700 : 650)
      ) {
        bankKind = 3;
      }
      const next = (i + 1) % pointCount;
      const afterNext = (i + 2) % pointCount;
      const prev = (i + pointCount - 1) % pointCount;
      if (
        vectorLength(points[afterNext * 2] - points[i * 2], points[afterNext * 2 + 1] - points[i * 2 + 1]) < 0.3 ||
        vectorLength(points[prev * 2] - points[next * 2], points[prev * 2 + 1] - points[next * 2 + 1]) < 0.3
      ) {
        continue;
      }
      const ax = points[i * 2] - originX;
      const ay = points[i * 2 + 1] - originY;
      const bx = points[next * 2] - originX;
      const by = points[next * 2 + 1] - originY;
      const edgeLength = vectorLength(bx - ax, by - ay);
      if (edgeLength < 0.1) {
        continue;
      }
      const nx = -(by - ay) / edgeLength;
      const ny = (bx - ax) / edgeLength;
      const waterNormal = [nx, 0, -ny];
      const graniteColor = [168, 140, 130];
      const bankVertex = (x, y, height, material, normal, color, texU, texV) =>
        groundMesh.v(x, height, -y, material, ...normal, ...color, texU, texV);
      if (bankKind == 1) {
        const slopeNormal = [nx * 0.6, 0.8, -ny * 0.6];
        groundMesh.quad(
          bankVertex(ax, ay, 0.12, 8, slopeNormal, [92, 104, 60], 0, 0),
          bankVertex(bx, by, 0.12, 8, slopeNormal, [92, 104, 60], edgeLength, 0),
          bankVertex(bx + nx * 3.2, by + ny * 3.2, -3, 8, slopeNormal, [92, 90, 66], edgeLength, 3),
          bankVertex(ax + nx * 3.2, ay + ny * 3.2, -3, 8, slopeNormal, [92, 90, 66], 0, 3),
        );
        groundMesh.I.push(...groundMesh.I.end(6).reverse());
        if (pond.e[next] == 1) {
          const third = (next + 1) % pointCount;
          const dx = points[third * 2] - originX - bx;
          const dy = points[third * 2 + 1] - originY - by;
          const nextLength = vectorLength(dx, dy);
          if (nextLength > 0.1) {
            const nextNx = -dy / nextLength;
            const nextNy = dx / nextLength;
            const corner = bankVertex(bx, by, 0.12, 8, slopeNormal, [92, 104, 60], 0, 0);
            groundMesh.quad(
              corner,
              bankVertex(bx + nx * 3.2, by + ny * 3.2, -3, 8, slopeNormal, [92, 90, 66], 0, 3),
              bankVertex(bx + nextNx * 3.2, by + nextNy * 3.2, -3, 8, [nextNx * 0.6, 0.8, -nextNy * 0.6], [92, 90, 66], 3.2, 3),
              corner,
            );
            groundMesh.I.push(...groundMesh.I.end(6).reverse());
          }
        }
        continue;
      }
      const pieces = bankKind == 4 || gapEdges.has(i) ? [] : clipBankByBridges(points, pond.e, i, edgeLength);
      const addBankWall = (from, to, topY) => {
        if (to - from < 0.05) {
          return;
        }
        const start = [ax + ((bx - ax) * from) / edgeLength, ay + ((by - ay) * from) / edgeLength];
        const end = [ax + ((bx - ax) * to) / edgeLength, ay + ((by - ay) * to) / edgeLength];
        groundMesh.quad(
          bankVertex(...end, -4, 2, waterNormal, graniteColor, to, -4),
          bankVertex(...start, -4, 2, waterNormal, graniteColor, from, -4),
          bankVertex(...start, topY, 2, waterNormal, graniteColor, from, topY),
          bankVertex(...end, topY, 2, waterNormal, graniteColor, to, topY),
        );
        groundMesh.I.push(...groundMesh.I.end(6).reverse());
        if (!topY) {
          const asphalt = [70, 71, 74];
          const strip = [
            bankVertex(...start, 0.01, 0, [0, 1, 0], asphalt, from, 0),
            bankVertex(...end, 0.01, 0, [0, 1, 0], asphalt, to, 0),
            bankVertex(end[0] + nx * 1.1, end[1] + ny * 1.1, 0.01, 0, [0, 1, 0], asphalt, to, 1.1),
            bankVertex(start[0] + nx * 1.1, start[1] + ny * 1.1, 0.01, 0, [0, 1, 0], asphalt, from, 1.1),
          ];
          groundMesh.quad(...strip);
        }
      };
      {
        let cursor = 0;
        for (const [from, to] of pieces) {
          addBankWall(cursor, from, 0);
          addBankWall(from, to, 0.2);
          cursor = to;
        }
        addBankWall(cursor, edgeLength, 0);
      }
      if (bankKind == 4 || gapEdges.has(i)) {
        continue;
      }
      const addParapet = (ax, ay, bx, by, span) => {
        const thickness = bankKind == 2 ? 0.42 : 0.5;
        const height = bankKind == 2 ? 1.05 : 0.35;
        parapetSegments.push(ax + originX, ay + originY, bx + originX, by + originY, thickness, bankKind == 3 ? 1.2 : height, nx, ny);
        const extendX = ((bx - ax) / span) * 0.2;
        const extendY = ((by - ay) / span) * 0.2;
        const start = [ax - extendX, ay - extendY];
        const end = [bx + extendX, by + extendY];
        const backNormal = [-nx, 0, ny];
        const up = [0, 1, 0];
        groundMesh.quad(
          bankVertex(...end, 0.1, 2, waterNormal, graniteColor, span, 0.1),
          bankVertex(...start, 0.1, 2, waterNormal, graniteColor, 0, 0.1),
          bankVertex(...start, height, 2, waterNormal, graniteColor, 0, height),
          bankVertex(...end, height, 2, waterNormal, graniteColor, span, height),
        );
        groundMesh.quad(
          bankVertex(start[0] - nx * thickness, start[1] - ny * thickness, 0, 2, backNormal, graniteColor, 0, 0),
          bankVertex(end[0] - nx * thickness, end[1] - ny * thickness, 0, 2, backNormal, graniteColor, span, 0),
          bankVertex(end[0] - nx * thickness, end[1] - ny * thickness, height, 2, backNormal, graniteColor, span, height),
          bankVertex(start[0] - nx * thickness, start[1] - ny * thickness, height, 2, backNormal, graniteColor, 0, height),
        );
        groundMesh.quad(
          bankVertex(...start, height, 2, up, graniteColor, 0, 0),
          bankVertex(start[0] - nx * thickness, start[1] - ny * thickness, height, 2, up, graniteColor, 0, thickness),
          bankVertex(end[0] - nx * thickness, end[1] - ny * thickness, height, 2, up, graniteColor, span, thickness),
          bankVertex(...end, height, 2, up, graniteColor, span, 0),
        );
        if (bankKind == 3) {
          const railColor = [30, 40, 38];
          const halfThickness = thickness / 2;
          const railStyle = isNearMoikaRoad(workerCityState.roadsByTileWorkerCity.get(tile) || [], ax + originX, ay + originY) ? 2 : 4;
          const rail = [
            bankVertex(ax - nx * halfThickness, ay - ny * halfThickness, height, 10, backNormal, railColor, 0, railStyle + 0.1),
            bankVertex(bx - nx * halfThickness, by - ny * halfThickness, height, 10, backNormal, railColor, span, railStyle + 0.1),
            bankVertex(bx - nx * halfThickness, by - ny * halfThickness, height + 0.88, 10, backNormal, railColor, span, railStyle + 1),
            bankVertex(ax - nx * halfThickness, ay - ny * halfThickness, height + 0.88, 10, backNormal, railColor, 0, railStyle + 1),
          ];
          groundMesh.quad(...rail);
          groundMesh.quad(rail[1], rail[0], rail[3], rail[2]);
        }
      };
      if (bankKind == 2 && hasEmbankmentStairs(points, i, workerCityState.roadsByTileWorkerCity.get(tile) || [])) {
        const dirX = (bx - ax) / edgeLength;
        const dirY = (by - ay) / edgeLength;
        const middle = edgeLength / 2;
        const angle = Math.atan2(dirY, dirX);
        const pointAt = (along, out) => [ax + dirX * along + nx * out, ay + dirY * along + ny * out];
        const addStone = (along, out, baseY, halfLength, halfWidth, height, color = graniteColor) => {
          const point = pointAt(along, out);
          if (baseY == -4 && along == middle) {
            stairSpots.push(point[0] + originX, point[1] + originY, nx, ny);
          }
          addBox(groundMesh, point[0], point[1], baseY, angle, halfLength, halfWidth, height, color, 2);
        };
        addParapet(ax, ay, ...pointAt(middle - 2.2, 0), middle - 2.2);
        addParapet(...pointAt(middle + 2.2, 0), bx, by, middle - 2.2);
        addStone(middle, 2.1, -4, 2.6, 2.1, 4.14);
        for (const side of [-1, 1]) {
          for (let step = 0; step < 9; step++) {
            addStone(middle + side * (2.8 + step * 0.42), 1.6, -4, 0.22, 1.6, 4 - 0.02 - step * 0.19);
          }
          addStone(middle + side * 8.6, 2.1, -4, 2.4, 2.1, 2.35);
          addStone(middle + side * 2.6, 3.95, -0.1, 0.28, 0.28, 1.25);
          addStone(middle + side * 2.4, 0.3, 0.1, 0.3, 0.45, 1.25);
        }
        addStone(middle, 4, 0.1, 2.6, 0.2, 0.95);
      } else {
        for (const [from, to] of pieces) {
          addParapet(
            ax + ((bx - ax) * from) / edgeLength,
            ay + ((by - ay) * from) / edgeLength,
            ax + ((bx - ax) * to) / edgeLength,
            ay + ((by - ay) * to) / edgeLength,
            to - from,
          );
        }
      }
    }
  }
  if (overlapsSummerGarden(originX, originY, TILE_SIZE)) {
    buildGardenHedges(groundMesh, addBox, {
      ox: originX,
      oy: originY,
      TILE: TILE_SIZE,
    });
  }
  buildRailwayBridge(groundMesh, addBox, {
    ox: originX,
    oy: originY,
    TILE: TILE_SIZE,
    wet: (x, y) => isInPond(Math.floor((x - CITY_MIN_X) / TILE_SIZE) + Math.floor((y - CITY_MIN_Y) / TILE_SIZE) * TILE_COLUMNS, x, y),
  });
  for (const road of workerCityState.roadsByTileWorkerCity.get(tile) || []) {
    if ((road.br || road.z) && !SKIPPED_BRIDGES.has(workerCityState.workerCity.nameSkip && workerCityState.workerCity.nameSkip[road.nm])) {
      addRoad(groundMesh, road, originX, originY, tile);
    }
  }
  buildBridgeApproach(groundMesh, addBox, originX, originY, TILE_SIZE);
  const groundMask = paintGroundMask(tile, 256, false, originX, originY);
  const trees = [];
  const clearings = TREE_CLEARINGS.filter(
    (circle) =>
      circle[0] > originX - 99 && circle[0] < originX + TILE_SIZE + 99 && circle[1] > originY - 99 && circle[1] < originY + TILE_SIZE + 99,
  );
  const isPlantable = (x, y) => {
    for (let i = 0; i < clearings.length; i++) {
      const circle = clearings[i];
      const dx = x + originX - circle[0];
      const dy = y + originY - circle[1];
      if (dx * dx + dy * dy < circle[2] * circle[2]) {
        return false;
      }
    }
    const pixel =
      (Math.min(255, Math.max(0, Math.floor(((TILE_SIZE - y) * 256) / TILE_SIZE))) * 256 +
        Math.min(255, Math.max(0, Math.floor((x * 256) / TILE_SIZE)))) *
      4;
    return groundMask[pixel] > 200 && groundMask[pixel + 1] < 40 && groundMask[pixel + 2] < 40;
  };
  let mappedTrees = 0;
  for (const node of workerCityState.pointsByTile.get(tile) || []) {
    if (
      node[0] == 0 &&
      !TREE_CLEARINGS.some((circle) => vectorLength(node[1] - circle[0], node[2] - circle[1]) < circle[2]) &&
      node[1] >= originX &&
      node[1] < originX + TILE_SIZE &&
      node[2] >= originY &&
      node[2] < originY + TILE_SIZE &&
      !nearestRoad(roadSegments, node[1], node[2], -0.25) &&
      !buildingHits.in(tile, node[1], node[2])
    ) {
      mappedTrees++;
      const lift = stripLiftAt(node[1], node[2]);
      trees.push(
        node[1] - originX,
        -(node[2] - originY),
        lift ? 3.6 + hash01(node[1] * 8, node[2] * 8) * 1.1 : 7 + hash01(node[1] * 8, node[2] * 8) * 8,
        lift ? lift * hash01(node[1], node[2]) : hash01(node[1], node[2]),
      );
    }
  }
  if (originX < 1010 && originX + TILE_SIZE > 720 && originY < 670 && originY + TILE_SIZE > 350) {
    for (let gy = 350; gy < 670; gy += 15) {
      for (let gx = 720; gx < 1010; gx += 15) {
        const roll = hash01(gx * 3 + 1, gy * 5);
        const centerX = gx + (hash01(gx, gy + 3) - 0.5) * 9;
        const centerY = gy + (hash01(gx + 5, gy) - 0.5) * 9;
        const distance = vectorLength(centerX - 864, centerY - 507);
        if (!(roll > 0.5 || distance < 42 || distance > 165)) {
          for (let k = 0; k < 4 + ((roll * 8) | 0); k++) {
            const angle = k * 2.4 + roll * 9;
            const radius = 0.9 + k * 0.42;
            const x = centerX + Math.cos(angle) * radius * 1.5 - originX;
            const y = centerY + Math.sin(angle) * radius - originY;
            if (
              x > 0 &&
              y > 0 &&
              x < TILE_SIZE &&
              y < TILE_SIZE &&
              isPlantable(x, y) &&
              isPlantable(x + 1.8, y) &&
              isPlantable(x - 1.8, y) &&
              isPlantable(x, y + 1.8) &&
              isPlantable(x, y - 1.8)
            ) {
              let seed = hash01(gx + k * 7, gy + k * 3);
              if ((seed * 97) % 1 <= 0.35) {
                seed = (seed + 0.0042) % 1;
              }
              trees.push(x, -y, 1.9 + hash01(gx + k, gy) * 1.05, seed);
            }
          }
        }
      }
    }
  }
  const greens = workerCityState.workerCity.G.get(tile) || [];
  let greenCount = 0;
  for (const green of greens) {
    greenCount++;
    if (green.hole || (green.t != 2 && green.t != 3)) {
      continue;
    }
    const points = green.p;
    let minX = 1000000000;
    let minY = 1000000000;
    let maxX = -1000000000;
    let maxY = -1000000000;
    let area = 0;
    for (let i = 0; i < points.length; i += 2) {
      const j = (i + 2) % points.length;
      area += points[i] * points[j + 1] - points[j] * points[i + 1];
      minX = Math.min(minX, points[i]);
      maxX = Math.max(maxX, points[i]);
      minY = Math.min(minY, points[i + 1]);
      maxY = Math.max(maxY, points[i + 1]);
    }
    area = Math.abs(area / 2);
    if (green.t == 2 && mappedTrees > 25) {
      continue;
    }
    const spacing = green.t == 3 ? 7.5 : 11;
    const isInGreen = (x, y) => {
      let inside = false;
      for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
        if (
          points[i + 1] > y != points[j + 1] > y &&
          x < ((points[j] - points[i]) * (y - points[i + 1])) / (points[j + 1] - points[i + 1]) + points[i]
        ) {
          inside = !inside;
        }
      }
      return inside;
    };
    for (let gy = Math.floor(minY / spacing) * spacing; gy < maxY; gy += spacing) {
      for (let gx = Math.floor(minX / spacing) * spacing; gx < maxX; gx += spacing) {
        const roll = hash01(gx * 3, gy * 3);
        const shiftRoll = hash01(gx * 5 + 1, gy * 7);
        if (roll < (green.t == 3 ? 0.12 : 0.4)) {
          const clumpRoll = green.t == 3 ? roll / 0.12 : roll / 0.4;
          if (clumpRoll < (green.t == 3 ? 0.7 : 0.16)) {
            for (let k = 0; k < 3; k++) {
              const x = gx + (shiftRoll - 0.5) * spacing * 0.7 + (hash01(gx + k, gy) - 0.5) * 3.4;
              const y = gy + (clumpRoll - 0.5) * spacing * 0.7 + (hash01(gx, gy + k) - 0.5) * 3.4;
              if (
                x > originX &&
                y > originY &&
                x < originX + TILE_SIZE &&
                y < originY + TILE_SIZE &&
                isInGreen(x, y) &&
                isPlantable(x - originX, y - originY) &&
                isPlantable(x - originX + 1.6, y - originY) &&
                isPlantable(x - originX - 1.6, y - originY) &&
                isPlantable(x - originX, y - originY + 1.6) &&
                isPlantable(x - originX, y - originY - 1.6) &&
                !isInSummerGarden(x, y)
              ) {
                trees.push(x - originX, -(y - originY), 1.7 + hash01(gx * 7 + k, gy) * 1.25, hash01(gx + k * 3, gy * 3));
              }
            }
          }
          continue;
        }
        const x = gx + (roll - 0.5) * spacing * 0.9;
        const y = gy + (shiftRoll - 0.5) * spacing * 0.9;
        if (!(
          x < originX ||
          y < originY ||
          x >= originX + TILE_SIZE ||
          y >= originY + TILE_SIZE ||
          !isInGreen(x, y) ||
          !isPlantable(x - originX, y - originY) ||
          (isInSummerGarden(x, y) && (green.t == 2 || isNearHedgeOrFountain(x, y, 2.2)))
        )) {
          trees.push(x - originX, -(y - originY), 8 + shiftRoll * 9, roll);
        }
      }
    }
  }
  {
    const buildings = workerCityState.workerCity.B;
    const first = buildings.t0[tile];
    const signedDepth = (ring, x, y) => {
      let inside = false;
      let nearest = 1000000000;
      for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
        const ax = ring[i];
        const ay = ring[i + 1];
        const ex = ring[j] - ax;
        const ey = ring[j + 1] - ay;
        if (ay > y != ring[j + 1] > y && x < (ex * (y - ay)) / ey + ax) {
          inside = !inside;
        }
        let t = ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey + 0.000001);
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        nearest = Math.min(nearest, vectorLength(ax + ex * t - x, ay + ey * t - y));
      }
      return inside ? nearest : -nearest;
    };
    if (first >= 0) {
      for (let buildingIndex = first; buildingIndex < first + buildings.tn[tile]; buildingIndex++) {
        if (buildings.st[buildingIndex] > 1 || buildings.r0[buildingIndex + 1] - buildings.r0[buildingIndex] < 2) {
          continue;
        }
        const rings = buildingRings(buildingIndex);
        for (let yardIndex = 1; yardIndex < rings.length; yardIndex++) {
          const courtyard = rings[yardIndex];
          let area = 0;
          let minX = 1000000000;
          let minY = 1000000000;
          let maxX = -1000000000;
          let maxY = -1000000000;
          for (let i = 0; i < courtyard.length; i += 2) {
            const j = (i + 2) % courtyard.length;
            area += courtyard[i] * courtyard[j + 1] - courtyard[j] * courtyard[i + 1];
            minX = Math.min(minX, courtyard[i]);
            maxX = Math.max(maxX, courtyard[i]);
            minY = Math.min(minY, courtyard[i + 1]);
            maxY = Math.max(maxY, courtyard[i + 1]);
          }
          area = Math.abs(area / 2);
          if (area < 330 || hash01(buildingSeed(buildingIndex), yardIndex + 60) < 0.3) {
            continue;
          }
          let wanted = Math.min(5, 1 + ((area / 420) | 0));
          for (let attempt = 0; attempt < 14 && wanted; attempt++) {
            const x = minX + (maxX - minX) * hash01(buildingIndex * 7 + attempt, yardIndex + 61);
            const y = minY + (maxY - minY) * hash01(buildingIndex * 5 + attempt, yardIndex + 62);
            if (x < originX || y < originY || x >= originX + TILE_SIZE || y >= originY + TILE_SIZE || signedDepth(courtyard, x, y) < 5.4) {
              continue;
            }
            let isBlocked = false;
            for (let other = first; other < first + buildings.tn[tile] && !isBlocked; other++) {
              if (other != buildingIndex && buildings.mh[other] < 16) {
                const outline = buildingRings(other)[0];
                if (Math.abs(outline[0] - x) < 120 && Math.abs(outline[1] - y) < 120 && signedDepth(outline, x, y) > -3.6) {
                  isBlocked = true;
                }
              }
            }
            for (let i = 0; i < trees.length && !isBlocked; i += 4) {
              if (vectorLength(trees[i] + originX - x, -trees[i + 1] + originY - y) < 5) {
                isBlocked = true;
              }
            }
            if (!isBlocked) {
              trees.push(x - originX, -(y - originY), 8 + hash01(buildingIndex + attempt, 63) * 7, hash01(buildingIndex + attempt, 64));
              wanted--;
            }
          }
        }
      }
    }
  }
  for (const [zoneX, zoneY, angle, halfLength, halfWidth, zoneRoll] of tileYardPlots(tile, originX, originY)) {
    const treeCount = halfLength > 9 ? 3 : halfLength > 6 ? 2 : 1;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    for (let k = 0; k <= treeCount; k++) {
      const roll = hash01(zoneX * 3 + k, zoneY * 7);
      const along = k < treeCount && treeCount > 1 ? (k / (treeCount - 1) - 0.5) * 2 * (halfLength - 2.4) : (roll - 0.5) * halfLength;
      const across = (hash01(zoneX + k, zoneY * 5) - 0.5) * (halfWidth - 1.6);
      const x = zoneX + cos * along - sin * across - originX;
      const y = zoneY + sin * along + cos * across - originY;
      if (x > 1 && y > 1 && x < TILE_SIZE - 1 && y < TILE_SIZE - 1) {
        trees.push(x, -y, k < treeCount ? 6.5 + roll * 6 : 1.7 + roll * 1.2, roll);
      }
    }
  }
  {
    const buildings = workerCityState.workerCity.B;
    const boxes = [];
    const tileColumns = 65;
    let bigCount = 0;
    for (const offset of [0, -1, 1, -tileColumns, tileColumns, -tileColumns - 1, -tileColumns + 1, tileColumns - 1, tileColumns + 1]) {
      const tileIndex = tile + offset;
      const first = buildings.t0[tileIndex];
      if (first >= 0) {
        for (let i = first; i < first + buildings.tn[tileIndex]; i++) {
          if (buildings.mh[i] > 9) {
            continue;
          }
          const outline = buildingRings(i)[0];
          let minX = 1000000000;
          let minY = 1000000000;
          let maxX = -1000000000;
          let maxY = -1000000000;
          for (let i = 0; i < outline.length; i += 2) {
            minX = Math.min(minX, outline[i]);
            maxX = Math.max(maxX, outline[i]);
            minY = Math.min(minY, outline[i + 1]);
            maxY = Math.max(maxY, outline[i + 1]);
          }
          if (maxX < originX - 40 || minX > originX + TILE_SIZE + 40 || maxY < originY - 40 || minY > originY + TILE_SIZE + 40) {
            continue;
          }
          const isBig =
            (buildings.st[i] == 2 || buildings.st[i] == 3 || buildings.st[i] == 8 || buildings.st[i] == 1) &&
            (maxX - minX) * (maxY - minY) > 300;
          if (isBig) {
            bigCount++;
          }
          boxes.push([outline, minX, minY, maxX, maxY, isBig]);
        }
      }
    }
    if (bigCount > 2) {
      const lawns = greens.filter((green) => !green.hole && (green.t == 2 || green.t == 3));
      const isInRing = (ring, x, y) => {
        let inside = false;
        for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
          if (ring[i + 1] > y != ring[j + 1] > y && x < ((ring[j] - ring[i]) * (y - ring[i + 1])) / (ring[j + 1] - ring[i + 1]) + ring[i]) {
            inside = !inside;
          }
        }
        return inside;
      };
      const baseCount = trees.length;
      let added = 0;
      for (let gy = Math.floor(originY / 8) * 8; gy < originY + TILE_SIZE && added < 520; gy += 8) {
        for (let gx = Math.floor(originX / 8) * 8; gx < originX + TILE_SIZE; gx += 8) {
          const roll = hash01(gx * 3 + 7, gy * 3);
          const shiftRoll = hash01(gx * 5 + 1, gy * 7 + 3);
          const density = hash01(Math.floor(gx / 38), Math.floor(gy / 38) + 9);
          if (roll > 0.16 + 0.62 * density) {
            continue;
          }
          const x = gx + (hash01(gx, gy + 5) - 0.5) * 8 * 0.95;
          const y = gy + (shiftRoll - 0.5) * 8 * 0.95;
          if (x < originX || y < originY || x >= originX + TILE_SIZE || y >= originY + TILE_SIZE) {
            continue;
          }
          const localX = x - originX;
          const localY = y - originY;
          if (
            !isPlantable(localX, localY) ||
            !isPlantable(localX + 2.4, localY) ||
            !isPlantable(localX - 2.4, localY) ||
            !isPlantable(localX, localY + 2.4) ||
            !isPlantable(localX, localY - 2.4)
          ) {
            continue;
          }
          let isBlocked = false;
          let isNearBig = false;
          for (const [outline, minX, minY, maxX, maxY, isBig] of boxes) {
            const boxGap = Math.max(minX - x, x - maxX, minY - y, y - maxY);
            if (!(boxGap > 34)) {
              if (isBig) {
                isNearBig = true;
              }
              if (boxGap < 4.5) {
                for (let i = 0, j = outline.length - 2; i < outline.length && !isBlocked; j = i, i += 2) {
                  const ex = outline[j] - outline[i];
                  const ey = outline[j + 1] - outline[i + 1];
                  let t = ((x - outline[i]) * ex + (y - outline[i + 1]) * ey) / (ex * ex + ey * ey + 0.000001);
                  t = t < 0 ? 0 : t > 1 ? 1 : t;
                  if (vectorLength(outline[i] + ex * t - x, outline[i + 1] + ey * t - y) < 4.5) {
                    isBlocked = true;
                  }
                }
              }
              if (!isBlocked && boxGap < 0 && isInRing(outline, x, y)) {
                isBlocked = true;
              }
              if (isBlocked) {
                break;
              }
            }
          }
          if (!(isBlocked || !isNearBig)) {
            for (const lawn of lawns) {
              if (isInRing(lawn.p, x, y)) {
                isBlocked = true;
                break;
              }
            }
            for (let i = 0; i < baseCount && !isBlocked; i += 4) {
              if (vectorLength(trees[i] - localX, -trees[i + 1] - localY) < 4.5) {
                isBlocked = true;
              }
            }
            if (!isBlocked) {
              trees.push(localX, -localY, 7.5 + shiftRoll * 8.5, hash01(gx, gy));
              added++;
            }
          }
        }
      }
    }
    if (isSleepingDistrict(originX + 250, originY + 250)) {
      const valueNoise = (x, y) => {
        const cellX = Math.floor(x);
        const cellY = Math.floor(y);
        const fracX = x - cellX;
        const fracY = y - cellY;
        const smoothX = fracX * fracX * (3 - 2 * fracX);
        const smoothY = fracY * fracY * (3 - 2 * fracY);
        const corner = (du, dv) => hash01(cellX + du + 31, cellY + dv + 57);
        return (
          (corner(0, 0) * (1 - smoothX) + corner(1, 0) * smoothX) * (1 - smoothY) +
          (corner(0, 1) * (1 - smoothX) + corner(1, 1) * smoothX) * smoothY
        );
      };
      const baseCount = trees.length;
      const spacing = 9;
      let added = 0;
      for (let gy = Math.floor(originY / spacing) * spacing; gy < originY + TILE_SIZE && added < 230; gy += spacing) {
        for (let gx = Math.floor(originX / spacing) * spacing; gx < originX + TILE_SIZE; gx += spacing) {
          const roll = hash01(gx * 3 + 17, gy * 3);
          const shiftRoll = hash01(gx * 5 + 11, gy * 7 + 3);
          const density = valueNoise(gx / 75, gy / 75) * 0.65 + valueNoise(gx / 23 + 9, gy / 23) * 0.35;
          if (roll > (density - 0.5) * 2.6) {
            continue;
          }
          const x = gx + (hash01(gx, gy + 15) - 0.5) * spacing;
          const y = gy + (shiftRoll - 0.5) * spacing;
          const localX = x - originX;
          const localY = y - originY;
          if (
            localX < 0 ||
            localY < 0 ||
            localX >= TILE_SIZE ||
            localY >= TILE_SIZE ||
            !isPlantable(localX, localY) ||
            !isPlantable(localX + 4, localY) ||
            !isPlantable(localX - 4, localY) ||
            !isPlantable(localX, localY + 4) ||
            !isPlantable(localX, localY - 4)
          ) {
            continue;
          }
          let isBlocked = false;
          for (const [, minX, minY, maxX, maxY] of boxes) {
            if (Math.max(minX - x, x - maxX, minY - y, y - maxY) < 16) {
              isBlocked = true;
              break;
            }
          }
          for (let i = 0; i < baseCount && !isBlocked; i += 4) {
            if (vectorLength(trees[i] - localX, -trees[i + 1] - localY) < 7) {
              isBlocked = true;
            }
          }
          if (!isBlocked) {
            trees.push(localX, -localY, shiftRoll > 0.72 ? 6 + ((roll * 22) % 7) : 2.4 + shiftRoll * 4, hash01(gx + 5, gy));
            added++;
          }
        }
      }
    }
  }
  if (vectorLength(originX + 250, originY + 250) < 4200) {
    for (let i = 3; i < trees.length; i += 4) {
      trees[i] = avoidTreeVariant(trees[i]);
    }
  }
  {
    const plazas = (workerCityState.areasByTile.get(tile) || []).filter((entry) => entry.mk);
    if (plazas.length) {
      for (let i = trees.length - 4; i >= 0; i -= 4) {
        if (
          plazas.some((plaza) => {
            const dx = trees[i] + originX - plaza.x;
            const dy = originY - trees[i + 1] - plaza.y;
            const cos = Math.cos(plaza.a);
            const sin = Math.sin(plaza.a);
            return Math.abs(dx * cos + dy * sin) < plaza.l / 2 + 0.8 && Math.abs(dy * cos - dx * sin) < plaza.w / 2 + 0.8;
          })
        ) {
          trees.splice(i, 4);
        }
      }
    }
    const addShrub = (x, y) => {
      if (!(x <= originX || y <= originY || x >= originX + TILE_SIZE || y >= originY + TILE_SIZE)) {
        for (const [dx, dy] of [
          [0, 0],
          [1.2, 1.2],
          [-1.2, -1.2],
          [1.2, -1.2],
          [-1.2, 1.2],
        ]) {
          const pixelX = (((x + dx - originX) / TILE_SIZE) * 256) | 0;
          const pixelY = 255 - ((((y + dy - originY) / TILE_SIZE) * 256) | 0);
          if (pixelX < 0 || pixelY < 0 || pixelX > 255 || pixelY > 255 || groundMask[(pixelY * 256 + pixelX) * 4] < 200) {
            return;
          }
        }
        trees.push(
          x - originX,
          -(y - originY),
          1.5 + hash01(Math.round(x * 3), Math.round(y * 3)) * 0.9,
          0.075 + hash01(Math.round(x), Math.round(y)) * 0.05,
        );
      }
    };
    for (const plaza of plazas) {
      if (plaza.t == 1) {
        const cos = Math.cos(plaza.a);
        const sin = Math.sin(plaza.a);
        const side = hash01(Math.round(plaza.x), 7) < 0.5 ? 1 : -1;
        for (let along = -plaza.l / 2; along <= plaza.l / 2; along += 1.7) {
          if (hash01(Math.round(along * 4), Math.round(plaza.y)) > 0.2) {
            addShrub(plaza.x + cos * along - sin * side * (plaza.w / 2 + 2), plaza.y + sin * along + cos * side * (plaza.w / 2 + 2));
          }
        }
      }
    }
    for (const road of workerCityState.pathsByTile.get(tile) || []) {
      if (road.mk) {
        const path = road.p;
        const span = vectorLength(path[6] - path[0], path[7] - path[1]);
        const dirX = (path[6] - path[0]) / span;
        const dirY = (path[7] - path[1]) / span;
        if (span > 22) {
          for (let k = 0; k < 6; k++) {
            const roll = hash01(Math.round(path[0]) + k, Math.round(path[1]));
            const along = span * (0.3 + 0.4 * roll);
            const offset = (k % 2 ? 1 : -1) * (3 + ((roll * 47) % 1) * 3.5);
            addShrub(path[0] + dirX * along - dirY * offset, path[1] + dirY * along + dirX * offset);
          }
        }
      }
    }
  }
  plantMoscowSquare(trees, originX, originY, TILE_SIZE, isPlantable, hash01);
  {
    const circles = workerCityState.extraClearSpots.filter(
      (circle) =>
        circle[0] > originX - circle[2] &&
        circle[1] > originY - circle[2] &&
        circle[0] < originX + TILE_SIZE + circle[2] &&
        circle[1] < originY + TILE_SIZE + circle[2],
    );
    if (circles.length) {
      for (let i = trees.length - 4; i >= 0; i -= 4) {
        if (circles.some((circle) => vectorLength(trees[i] + originX - circle[0], originY - trees[i + 1] - circle[1]) < circle[2])) {
          trees.splice(i, 4);
        }
      }
    }
  }
  if (tileTouchesBridgeApproach(originX, originY, TILE_SIZE)) {
    for (let i = trees.length - 4; i >= 0; i -= 4) {
      if (isOnBridgeApproach(trees[i] + originX, originY - trees[i + 1], 2.5)) {
        trees.splice(i, 4);
      }
    }
  }
  {
    const ponds = workerCityState.workerCity.W.get(tile);
    if (ponds && trees.length) {
      let kept = 0;
      for (let i = 0; i < trees.length; i += 4) {
        const x = trees[i] + originX;
        const y = originY - trees[i + 1];
        let inside = false;
        for (const { p: points } of ponds) {
          for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
            if (
              points[i + 1] > y != points[j + 1] > y &&
              x < ((points[j] - points[i]) * (y - points[i + 1])) / (points[j + 1] - points[i + 1]) + points[i]
            ) {
              inside = !inside;
            }
          }
        }
        if (!inside) {
          for (let k = 0; k < 4; k++) {
            trees[kept + k] = trees[i + k];
          }
          kept += 4;
        }
      }
      trees.length = kept;
    }
  }
  {
    const bridgeSpans = [];
    for (const road of workerCityState.roadsByTileWorkerCity.get(tile) || []) {
      if (road.z && !road.tr) {
        const path = road.p;
        const heights = road.z;
        for (let i = 0; i < heights.length - 1; i++) {
          if (heights[i] > 0.1 || heights[i + 1] > 0.1) {
            bridgeSpans.push([
              path[i * 2] - originX,
              originY - path[i * 2 + 1],
              path[i * 2 + 2] - originX,
              originY - path[i * 2 + 3],
              heights[i],
              heights[i + 1],
              road.w / 2 + 0.8,
            ]);
          }
        }
      }
    }
    if (bridgeSpans.length) {
      for (let i = trees.length - 4; i >= 0; i -= 4) {
        if (
          bridgeSpans.some(([ax, ay, bx, by, fromZ, toZ, reach]) => {
            const dx = bx - ax;
            const dy = by - ay;
            const t = Math.max(0, Math.min(1, ((trees[i] - ax) * dx + (trees[i + 1] - ay) * dy) / (dx * dx + dy * dy || 1)));
            return vectorLength(ax + dx * t - trees[i], ay + dy * t - trees[i + 1]) < reach && fromZ + (toZ - fromZ) * t < trees[i + 2] + 1;
          })
        ) {
          trees.splice(i, 4);
        }
      }
    }
  }
  const treeArray = new Float32Array(trees);
  const maskImage = new Uint16Array(65536);
  for (let i = 0; i < 65536; i++) {
    maskImage[i] = ((groundMask[i * 4] >> 3) << 11) | ((groundMask[i * 4 + 1] >> 3) << 6) | ((groundMask[i * 4 + 2] >> 3) << 1) | 1;
  }
  transfers.push(treeArray.buffer, maskImage.buffer);
  releaseBuffer(groundMask.buffer);
  const roofItemArray = new Float32Array(roofItems);
  transfers.push(roofItemArray.buffer);
  const dormerArray = new Float32Array(dormerList);
  transfers.push(dormerArray.buffer);
  const lamps = placeStreetLamps(tile);
  const lampArray = new Float32Array(lamps);
  const parapetArray = new Float32Array(parapetSegments);
  const stairArray = new Float32Array(stairSpots);
  const fenceArray = new Float32Array(fenceSegments);
  transfers.push(fenceArray.buffer, lampArray.buffer, parapetArray.buffer, stairArray.buffer);
  const buildingEnd = mesh.I.length;
  mesh.join(groundMesh);
  const totalEnd = mesh.I.length;
  const [groundEnd, largeEnd, mediumEnd, smallEnd, coarseEnd] = sortTrianglesBySize(mesh, buildingEnd, totalEnd);
  const land = landMesh.out(transfers);
  if (land) {
    mesh.add(land);
  }
  const roofCaps = buildingsState.roofCapture ? appendRoofCaps(mesh, originX, originY) : null;
  buildingsState.roofCapture = null;
  return [
    {
      t: tile,
      kind: 0,
      ox: originX,
      oy: originY,
      top: topY,
      walls,
      corn: cornices,
      nW: wallCount,
      nr: buildingEnd,
      nl: totalEnd,
      n0: groundEnd,
      ns: largeEnd,
      nt: mediumEnd,
      nw: smallEnd,
      ne: coarseEnd,
      cp: roofCaps,
      roof: mesh.out(transfers),
      land,
      img: maskImage,
      trees: treeArray,
      ch: roofItemArray,
      top_: dormerArray,
      lamps: lampArray,
      par: parapetArray,
      sta: stairArray,
      fen: fenceArray,
    },
    transfers,
  ];
}
