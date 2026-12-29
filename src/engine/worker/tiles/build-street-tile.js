import { vectorLength } from '../../shared/math/vector-length.js';
import { CITY_MIN_X, CITY_MIN_Y, TILE_COLUMNS, TILE_SIZE, hash01, tileIndexAt } from '../../shared/city/grid.js';
import { parkingSide } from '../../shared/traffic/lanes.js';
import { releaseBuffer } from '../../shared/geometry/mesh-unpack.js';
import { MeshBuilder } from '../../shared/geometry/mesh-builder.js';
import { facadeTrimBuilders } from '../../shared/geometry/facade-trim.js';
import { capHeightNearBridge, isOnBridgeApproach, tileTouchesBridgeApproach } from '../landmarks/nevsky-bridge.js';
import { parkingOccupancy } from '../traffic/parking.js';
import { createStreetKit, scatterStreetClutter } from '../props/street-clutter.js';
import { createLooseKit, scatterLooseProps } from '../props/loose-placement.js';
import { buildCurbSnow, placeCafes } from '../props/sidewalk-furniture.js';
import { extendStreetKit } from '../props/sidewalk-furniture/extend-street-kit.js';
import { scatterSidewalkFurniture } from '../props/sidewalk-furniture/scatter-sidewalk-furniture.js';
import { buildSiteFences } from '../places/construction-works.js';
import { createYardKit, furnishYards } from '../places/courtyards.js';
import { getStatuePrototypes, isInSummerGarden, overlapsSummerGarden, placeGardenBenches } from '../landmarks/central-sights.js';
import { listParkingSpots } from './district-helpers.js';
import { isAtNewStationSite } from '../landmarks/city-landmarks.js';
import { placeSquareFlowerbeds } from '../landmarks/outer-landmarks.js';
import { addWindowTrim, noShopfrontZones } from '../props/shop-windows.js';
import { workerCityState } from './worker-city.js';
import { SubTileMeshBuilder, TileMeshBuilder, buildingRings, nearestRoad, roadSegmentsAt } from './tile-geometry.js';
import { collectObstacleCells } from './obstacle-cells.js';
import { clipPaths, clipToPolygons, clipperScale, offsetPaths, toClipperPath, triangulatePolygon } from '../geometry/polygon-clipping.js';
import {
  CORNER_TURRET_MARGIN,
  findTurretCorner,
  isEdgeBlocked,
  makeNeighbourHeightProbe,
  shopfrontKind,
  streetFrontKind,
} from '../geometry/buildings.js';
import { buildingSeed } from '../geometry/buildings/kit.js';
import { facadeKindOf, ringOrientedBox } from '../geometry/buildings/add-building-roof.js';
import { isNearPath, liftLinesOntoBridges, tileBridgeCeiling } from '../geometry/roads.js';
import {
  ENTRANCE_PROBE_OFFSETS,
  ROADSIDE_PROBE_OFFSETS,
  buildingHits,
  findRoadsideGaps,
  hasNestedAreaAcrossTiles,
  isInPond,
  paintGroundMask,
  ringArea,
  tileYardPlots,
} from './ground-mask.js';
import {
  addBox,
  facadeEntranceSpots,
  facadeGrid,
  firstOfGroups,
  hasPortico,
  isBalconyBay,
  isInsideNeighbour,
  isRareFacade,
  isStreetFacade,
  pickBayWindows,
  pickMainFacadeEdge,
  wallColorOf,
} from '../geometry/facades.js';
import { indexSegments, placeStreetLamps } from '../props/street-lamps.js';
import { SKIPPED_BRIDGES, TREE_CLEARINGS, YARD_CLEARINGS } from './exclusions.js';
import { addWindowLights } from '../props/shop-lights.js';
import { buildShopSigns } from '../props/shop-signs.js';

/** уличный слой плитки: дороги, тротуары, машины, реквизит, провода */
export function buildStreetTile(tile) {
  const column = tile % TILE_COLUMNS;
  const row = (tile / TILE_COLUMNS) | 0;
  const originX = CITY_MIN_X + column * TILE_SIZE;
  const originY = CITY_MIN_Y + row * TILE_SIZE;
  const transfers = [];
  const ground = new TileMeshBuilder();
  const decals = new TileMeshBuilder();
  const roads = (workerCityState.roadsByTileWorkerCity.get(tile) || []).filter((road) => road.c < 6);
  const groundMask = paintGroundMask(tile, 1024, true, originX, originY);
  const ponds = workerCityState.workerCity.W.get(tile) || [];
  const pondPaths = ponds.map((pond) => toClipperPath(pond.p, originX, originY));
  const margin = 15 * clipperScale;
  const tileUnits = TILE_SIZE * clipperScale;
  const cutsByWidth = {};
  const tramLines = liftLinesOntoBridges(tile, roads);
  for (const [path, heights] of tramLines) {
    let run = [];
    const flushRun = () => {
      if (run.length > 1) {
        (cutsByWidth[3.7] || (cutsByWidth[3.7] = [])).push(run);
      }
      run = [];
    };
    for (let i = 0; i < path.length / 2; i++) {
      if (!heights || heights[i] < 0.6) {
        run.push({
          X: Math.round((path[i * 2] - originX) * clipperScale),
          Y: Math.round((path[i * 2 + 1] - originY) * clipperScale),
        });
      } else {
        flushRun();
      }
    }
    flushRun();
  }
  for (const road of roads) {
    const pointCount = road.p.length / 2;
    let run = [];
    const flushRun = () => {
      if (run.length > 1) {
        (cutsByWidth[road.w] || (cutsByWidth[road.w] = [])).push(run);
      }
      run = [];
    };
    const heightAt = (i) => (road.z ? road.z[i] : 0);
    let maxHeight = 0;
    for (let i = 0; i < pointCount; i++) {
      maxHeight = Math.max(maxHeight, heightAt(i));
    }
    const deckLimit = road.br ? (road.wat && maxHeight < 4 ? 9 : 0.6) : 1;
    const addPoint = (x, y) =>
      run.push({
        X: Math.round((x - originX) * clipperScale),
        Y: Math.round((y - originY) * clipperScale),
      });
    const addCrossingPoint = (from, to) => {
      const ratio = (deckLimit - heightAt(from)) / (heightAt(to) - heightAt(from));
      addPoint(
        road.p[from * 2] + (road.p[to * 2] - road.p[from * 2]) * ratio,
        road.p[from * 2 + 1] + (road.p[to * 2 + 1] - road.p[from * 2 + 1]) * ratio,
      );
    };
    for (let i = 0; i < pointCount; i++) {
      if (heightAt(i) < deckLimit) {
        if (i && heightAt(i - 1) >= deckLimit && !run.length) {
          addCrossingPoint(i, i - 1);
        }
        addPoint(road.p[i * 2], road.p[i * 2 + 1]);
        if (i < pointCount - 1 && heightAt(i + 1) >= deckLimit) {
          addCrossingPoint(i, i + 1);
        }
      } else {
        flushRun();
      }
    }
    flushRun();
  }
  const roadPolygons = [];
  for (const width in cutsByWidth) {
    roadPolygons.push(...offsetPaths(cutsByWidth[width], width / 2, 1));
  }
  const outerFrame = [
    [
      {
        X: -margin,
        Y: -margin,
      },
      {
        X: tileUnits + margin,
        Y: -margin,
      },
      {
        X: tileUnits + margin,
        Y: tileUnits + margin,
      },
      {
        X: -margin,
        Y: tileUnits + margin,
      },
    ],
  ];
  const roadUnion = roadPolygons.length ? clipPaths(1, roadPolygons, []) : [];
  let blocks = clipPaths(2, outerFrame, roadUnion);
  {
    const rawBlocks = blocks;
    const gaps = findRoadsideGaps(tile);
    blocks = offsetPaths(offsetPaths(blocks, -1.6, 0), 1.6, 0);
    if (gaps.length) {
      const gapPaths = offsetPaths(
        gaps.map((gap) =>
          [0, 2].map((k) => ({
            X: Math.round((gap[k] - originX) * clipperScale),
            Y: Math.round((gap[k + 1] - originY) * clipperScale),
          })),
        ),
        6,
        1,
      );
      blocks = clipPaths(1, blocks, offsetPaths(offsetPaths(clipPaths(0, rawBlocks, gapPaths), -0.5, 0), 0.5, 0));
    }
  }
  const tileSquare = [
    [
      {
        X: 0,
        Y: 0,
      },
      {
        X: tileUnits,
        Y: 0,
      },
      {
        X: tileUnits,
        Y: tileUnits,
      },
      {
        X: 0,
        Y: tileUnits,
      },
    ],
  ];
  blocks = clipPaths(0, blocks, tileSquare);
  for (const island of clipToPolygons(2, blocks, pondPaths)) {
    {
      const outline = island.outer;
      let doubleArea = 0;
      let isOnBorder = 0;
      for (let i = 0; i < outline.length; i++) {
        const a = outline[i];
        const b = outline[(i + 1) % outline.length];
        doubleArea += a.X * b.Y - b.X * a.Y;
        if (a.X <= 2 || a.Y <= 2 || a.X >= tileUnits - 2 || a.Y >= tileUnits - 2) {
          isOnBorder = 1;
        }
      }
      if (!isOnBorder && Math.abs(doubleArea) < 14 * clipperScale * clipperScale) {
        continue;
      }
    }
    triangulatePolygon(ground, island, (x, y) => ground.v(x, 0.15, -y, 1, 0, 1, 0, 128, 128, 128, x, y));
    for (const contour of [island.outer, ...island.holes]) {
      for (let i = 0; i < contour.length; i++) {
        const a = contour[i];
        const b = contour[(i + 1) % contour.length];
        if ((a.X == b.X && (a.X <= 2 || a.X >= tileUnits - 2)) || (a.Y == b.Y && (a.Y <= 2 || a.Y >= tileUnits - 2))) {
          continue;
        }
        const dx = (b.X - a.X) / clipperScale;
        const dy = (b.Y - a.Y) / clipperScale;
        const edgeLength = vectorLength(dx, dy);
        if (edgeLength < 0.02) {
          continue;
        }
        const normal = [dy / edgeLength, 0, dx / edgeLength];
        const curbColor = [158, 146, 140];
        const inward = [normal[0] * 0.3, -normal[2] * 0.3];
        ground.quad(
          ground.v(a.X / clipperScale, 0, -a.Y / clipperScale, 2, ...normal, ...curbColor, 0, 0),
          ground.v(b.X / clipperScale, 0, -b.Y / clipperScale, 2, ...normal, ...curbColor, edgeLength, 0),
          ground.v(b.X / clipperScale, 0.15, -b.Y / clipperScale, 2, ...normal, ...curbColor, edgeLength, 0.15),
          ground.v(a.X / clipperScale, 0.15, -a.Y / clipperScale, 2, ...normal, ...curbColor, 0, 0.15),
        );
        ground.quad(
          ground.v(a.X / clipperScale, 0.16, -a.Y / clipperScale, 2, 0, 1, 0, ...curbColor, 0, 0),
          ground.v(b.X / clipperScale, 0.16, -b.Y / clipperScale, 2, 0, 1, 0, ...curbColor, edgeLength, 0),
          ground.v(b.X / clipperScale - inward[0], 0.16, -(b.Y / clipperScale - inward[1]), 2, 0, 1, 0, ...curbColor, edgeLength, 0.2),
          ground.v(a.X / clipperScale - inward[0], 0.16, -(a.Y / clipperScale - inward[1]), 2, 0, 1, 0, ...curbColor, 0, 0.2),
        );
      }
    }
  }
  for (const polygon of ponds.length
    ? clipToPolygons(2, tileSquare, pondPaths)
    : [
        {
          outer: tileSquare[0],
          holes: [],
        },
      ]) {
    triangulatePolygon(ground, polygon, (x, y) => ground.v(x, 0, -y, 0, 0, 1, 0, 70, 71, 74, x, y));
  }
  const crossingPoints = (workerCityState.pointsByTile.get(tile) || []).filter((node) => node[0] == 3).map((node) => [node[1], node[2]]);
  const centerX = originX + 250;
  const centerY = originY + 250;
  const bridgeCeiling = tileBridgeCeiling(tile);
  const addRoadRibbon = (path, heights, width, material, color, lift, junctionTrim, deckTop) => {
    const pointCount = path.length / 2;
    const isDraped = heights && !(deckTop > 2.7) && bridgeCeiling;
    const offsets = isDraped && width > 4 ? [0.5, 0.25, 0, -0.25, -0.5] : [0.5, -0.5];
    const offsetCount = offsets.length;
    let strip = [];
    let travelled = 0;
    const flushStrip = () => {
      let previousRow;
      if (material == 5 && strip.length > 1) {
        const startDistance = strip[0][3];
        const endDistance = strip[strip.length - 1][3];
        const taper = Math.min(7, (endDistance - startDistance) * 0.45);
        const refined = [];
        strip.forEach((point, i) => {
          if (i) {
            const previous = strip[i - 1];
            for (const cut of [startDistance + taper, endDistance - taper]) {
              if (cut > previous[3] + 0.05 && cut < point[3] - 0.05) {
                const t = (cut - previous[3]) / (point[3] - previous[3]);
                refined.push([
                  previous[0] + (point[0] - previous[0]) * t,
                  previous[1] + (point[1] - previous[1]) * t,
                  previous[2] + (point[2] - previous[2]) * t,
                  cut,
                ]);
              }
            }
          }
          refined.push(point);
        });
        strip = refined.map((point) => [
          point[0],
          point[1],
          point[2],
          point[3],
          Math.max(0, Math.min(255, (255 * Math.min(point[3] - startDistance, endDistance - point[3])) / taper)),
        ]);
      }
      for (let i = 0; i < strip.length; i++) {
        const point = strip[i];
        const previous = strip[Math.max(0, i - 1)];
        const next = strip[Math.min(strip.length - 1, i + 1)];
        const tangentLength = vectorLength(next[0] - previous[0], next[1] - previous[1]) || 1;
        const nx = -(next[1] - previous[1]) / tangentLength;
        const ny = (next[0] - previous[0]) / tangentLength;
        const vertexRow = offsets.map((offset) => {
          const x = point[0] + nx * width * offset;
          const y = point[1] + ny * width * offset;
          return decals.v(
            x - originX,
            (isDraped ? bridgeCeiling(x, y, point[2]) : point[2]) + lift,
            -(y - originY),
            material,
            0,
            1,
            0,
            ...color,
            point[3] % 1400,
            width * offset,
            point[4] ?? 255,
          );
        })[0];
        if (
          previousRow !== undefined &&
          Math.abs((previous[0] + point[0]) / 2 - centerX) <= 250 &&
          Math.abs((previous[1] + point[1]) / 2 - centerY) <= 250 &&
          point[3] % 1400 > previous[3] % 1400
        ) {
          for (let k = 0; k < offsetCount - 1; k++) {
            decals.quad(previousRow + k, previousRow + k + 1, vertexRow + k + 1, vertexRow + k);
          }
        }
        previousRow = vertexRow;
      }
      strip = [];
    };
    for (let i = 0; i < pointCount; i++) {
      const x = path[i * 2];
      const y = path[i * 2 + 1];
      const z = heights ? heights[i] : 0;
      const isAtJunction = junctionTrim && workerCityState.isInTunnel(x, y);
      if (i) {
        const prevX = path[i * 2 - 2];
        const prevY = path[i * 2 - 1];
        const prevZ = heights ? heights[i - 1] : 0;
        const segmentLength = vectorLength(x - prevX, y - prevY);
        const isPrevJunction = junctionTrim && workerCityState.isInTunnel(prevX, prevY);
        let from = isPrevJunction ? Math.min(segmentLength, junctionTrim) : 0;
        const to = isAtJunction ? segmentLength - junctionTrim : segmentLength;
        if (isPrevJunction) {
          strip = [];
        }
        const pointAt = (distance) => [
          prevX + ((x - prevX) * distance) / segmentLength,
          prevY + ((y - prevY) * distance) / segmentLength,
          prevZ + ((z - prevZ) * distance) / segmentLength,
          travelled + distance,
        ];
        const crossings = [];
        if (material == 5) {
          for (const [x2, y2] of crossingPoints) {
            const along = ((x2 - prevX) * (x - prevX) + (y2 - prevY) * (y - prevY)) / (segmentLength || 1);
            if (
              along > -2.4 &&
              along < segmentLength + 2.4 &&
              Math.abs((x2 - prevX) * (y - prevY) - (y2 - prevY) * (x - prevX)) / (segmentLength || 1) < 1.2
            ) {
              crossings.push(along);
            }
          }
        }
        crossings.sort((a, b) => a - b);
        for (const crossing of [...crossings, null]) {
          const end = crossing === null ? to : Math.min(to, crossing - 2.4);
          if (end > from) {
            if (!strip.length) {
              strip.push(pointAt(from));
            }
            const steps = Math.max(1, Math.ceil((end - from) / (isDraped ? 2.2 : 60)));
            for (let k = 1; k <= steps; k++) {
              strip.push(pointAt(from + ((end - from) * k) / steps));
            }
          }
          if (crossing !== null) {
            flushStrip();
            strip = [];
            from = Math.max(from, crossing + 2.4);
          }
        }
        if (isAtJunction) {
          flushStrip();
          strip = [];
        }
        travelled += segmentLength;
      } else if (!isAtJunction) {
        strip.push([x, y, z, 0]);
      }
    }
    flushStrip();
  };
  for (const road of roads) {
    if (road.c > 4 || road.w < 4.5 || SKIPPED_BRIDGES.has(workerCityState.workerCity.nameSkip[road.nm])) {
      continue;
    }
    const laneCount = road.c > 3 || road.w < 6.5 ? 1 : road.L || Math.max(road.ow ? 1 : 2, Math.round(road.w / 3.5));
    let leftShared = 0;
    let rightShared = 0;
    let totalLength = 0;
    for (let i = 0; i < road.p.length - 2; i += 2) {
      const path = road.p;
      const dx = path[i + 2] - path[i];
      const dy = path[i + 3] - path[i + 1];
      const segmentLength = vectorLength(dx, dy);
      if (segmentLength < 6) {
        continue;
      }
      const midX = path[i] + dx / 2;
      const midY = path[i + 1] + dy / 2;
      const sideOffset = road.w / 2 + 0.7;
      const isOnOtherRoad = (x, y) =>
        roads.some((other) => {
          if (other === road || other.c > 4 || other.c < 1) {
            return false;
          }
          const path = other.p;
          for (let i = 0; i < path.length - 2; i += 2) {
            const dx = path[i + 2] - path[i];
            const dy = path[i + 3] - path[i + 1];
            const lengthSq = dx * dx + dy * dy || 1;
            const t = Math.max(0, Math.min(1, ((x - path[i]) * dx + (y - path[i + 1]) * dy) / lengthSq));
            const ex = path[i] + dx * t - x;
            const ey = path[i + 1] + dy * t - y;
            if (ex * ex + ey * ey < (other.w * other.w) / 4) {
              return true;
            }
          }
          return false;
        });
      totalLength += segmentLength;
      if (isOnOtherRoad(midX - (dy / segmentLength) * sideOffset, midY + (dx / segmentLength) * sideOffset)) {
        leftShared += segmentLength;
      }
      if (isOnOtherRoad(midX + (dy / segmentLength) * sideOffset, midY - (dx / segmentLength) * sideOffset)) {
        rightShared += segmentLength;
      }
    }
    addRoadRibbon(
      road.p,
      road.z,
      road.w,
      5,
      [
        laneCount * 10,
        (road.ow ? 128 : 0) + (leftShared > totalLength * 0.5 ? 64 : 0) + (rightShared > totalLength * 0.5 ? 32 : 0),
        Math.min(255, Math.round(road.w * 8)),
      ],
      road.z ? 0.1 : 0.05,
      road.w * 0.5 + 6,
      road.br ? road.hi : 9,
    );
  }
  for (const [path, heights] of tramLines) {
    addRoadRibbon(path, heights, 2.5, 7, [120, 116, 110], 0.05, 0, heights ? Math.max(...heights) : 0);
  }
  for (const footpath of workerCityState.railwaysByTile.get(tile) || []) {
    addRoadRibbon(footpath, null, 3.2, 13, [110, 100, 92], 0.2, 0);
  }
  for (const node of workerCityState.pointsByTile.get(tile) || []) {
    if (node[0] != 3 || node[1] < originX || node[1] >= originX + TILE_SIZE || node[2] < originY || node[2] >= originY + TILE_SIZE) {
      continue;
    }
    let nearest = 3;
    let crossing = null;
    for (const road of roads) {
      if (road.c > 4) {
        continue;
      }
      const path = road.p;
      for (let i = 0; i < path.length - 2; i += 2) {
        const dx = path[i + 2] - path[i];
        const dy = path[i + 3] - path[i + 1];
        const lengthSq = dx * dx + dy * dy || 1;
        let t = ((node[1] - path[i]) * dx + (node[2] - path[i + 1]) * dy) / lengthSq;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const distance = vectorLength(path[i] + dx * t - node[1], path[i + 1] + dy * t - node[2]);
        if (distance < nearest) {
          const segmentLength = Math.sqrt(lengthSq);
          nearest = distance;
          crossing = [
            path[i] + dx * t,
            path[i + 1] + dy * t,
            dx / segmentLength,
            dy / segmentLength,
            road.w / 2 - 0.2,
            road.z ? road.z[i / 2] * (1 - t) + road.z[i / 2 + 1] * t : 0,
            road.br,
          ];
        }
      }
    }
    if (crossing) {
      const [x, y, dirX, dirY, halfWidth, z, isBridge] = crossing;
      const vertexAt = (along, across) =>
        decals.v(
          x + dirX * along - dirY * across - originX,
          z + (z > 0.2 ? 0.15 : isBridge ? 0.1 : 0.05),
          -(y + dirY * along + dirX * across - originY),
          6,
          0,
          1,
          0,
          230,
          230,
          224,
          along,
          across,
        );
      decals.quad(vertexAt(-2, halfWidth), vertexAt(-2, -halfWidth), vertexAt(2, -halfWidth), vertexAt(2, halfWidth));
    }
  }
  for (const passage of workerCityState.passagesByTileWorkerCity.get(tile) || []) {
    const path = passage.p;
    const halfWidth = passage.w / 2;
    const pointCount = path.length / 2;
    let height = passage.w > 3 ? 3.9 : 3;
    if (path[0] < originX || path[0] >= originX + TILE_SIZE || path[1] < originY || path[1] >= originY + TILE_SIZE) {
      continue;
    }
    const buildingIndex = firstOfGroups(passage);
    const vaultColor =
      buildingIndex < 0 ||
      ([4, 5, 7, 9].includes(workerCityState.workerCity.B.st[buildingIndex]) && !workerCityState.workerCity.B.bc[buildingIndex])
        ? [196, 176, 140]
        : wallColorOf(
            buildingIndex,
            workerCityState.workerCity.B.st[buildingIndex] == 10 ? 6 : workerCityState.workerCity.B.st[buildingIndex],
            hash01(buildingIndex, 1),
            workerCityState.workerCity.B.fl[buildingIndex] & 1,
          ).map((channel, channelIndex) => channel * 0.62 + [72, 65, 52][channelIndex]);
    if (buildingIndex >= 0) {
      height = Math.max(
        2.2,
        Math.min(height, (workerCityState.workerCity.B.h[buildingIndex] - workerCityState.workerCity.B.mh[buildingIndex]) / 4 - 0.35),
      );
    }
    const xs = [];
    const ys = [];
    const normalsX = [];
    const normalsY = [];
    const extendedEnds = [];
    for (let i = 0; i < pointCount; i++) {
      const prev = Math.max(0, i - 1);
      const next = Math.min(pointCount - 1, i + 1);
      const directionBetween = (from, to) => {
        const dx = path[to * 2] - path[from * 2];
        const dy = path[to * 2 + 1] - path[from * 2 + 1];
        const spanLength = vectorLength(dx, dy) || 1;
        return [dx / spanLength, dy / spanLength];
      };
      const before = directionBetween(prev, i);
      const after = directionBetween(i, next);
      const sumX = before[0] + after[0];
      const sumY = before[1] + after[1];
      const sumLength = vectorLength(sumX, sumY) || 1;
      const nx = -sumY / sumLength;
      const ny = sumX / sumLength;
      const gate = i == 0 ? passage.g[0] : i == pointCount - 1 && passage.g[1];
      const alignment = gate ? gate[1] * nx + gate[2] * ny : 0;
      const miter = i && i < pointCount - 1 ? Math.min(1.5, 2 / sumLength) : 1;
      if (Math.abs(alignment) > 0.3) {
        xs.push(gate[3] - originX);
        ys.push(gate[4] - originY);
        normalsX.push(gate[1] * Math.sign(alignment));
        normalsY.push(gate[2] * Math.sign(alignment));
      } else {
        let x = path[i * 2];
        let y = path[i * 2 + 1];
        let isExtended = 0;
        if (!gate && (i == 0 || i == pointCount - 1)) {
          const sign = i ? -1 : 1;
          const reach = Math.min(4, vectorLength(path[next * 2] - path[prev * 2], path[next * 2 + 1] - path[prev * 2 + 1]) - 0.6);
          for (let distance = 0; distance < reach; distance += 0.25) {
            const x2 = x + ((sign * sumX) / sumLength) * distance;
            const y2 = y + ((sign * sumY) / sumLength) * distance;
            if ([-halfWidth, 0, halfWidth].every((offset) => buildingHits.in(tile, x2 + nx * offset, y2 + ny * offset))) {
              x = x2 + ((sign * sumX) / sumLength) * 0.35;
              y = y2 + ((sign * sumY) / sumLength) * 0.35;
              isExtended = 1;
              break;
            }
          }
        }
        if (isExtended) {
          extendedEnds.push(i);
        }
        xs.push(x - originX);
        ys.push(y - originY);
        normalsX.push(nx * miter);
        normalsY.push(ny * miter);
      }
    }
    for (let i = 0; i < pointCount - 1; i++) {
      const ax = xs[i];
      const ay = ys[i];
      const bx = xs[i + 1];
      const by = ys[i + 1];
      const segmentLength = vectorLength(bx - ax, by - ay);
      if (segmentLength < 0.3) {
        continue;
      }
      const dirX = (bx - ax) / segmentLength;
      const dirY = (by - ay) / segmentLength;
      const vertexAt = (end, offset, y, normal, texU, texV) =>
        ground.v(
          xs[i + end] + normalsX[i + end] * offset,
          y,
          -(ys[i + end] + normalsY[i + end] * offset),
          14,
          ...normal,
          ...vaultColor,
          texU,
          texV,
        );
      const arcSteps = 6;
      const profile = [[-halfWidth, 0]];
      for (let k = 0; k <= arcSteps; k++) {
        const angle = Math.PI * (1 - k / arcSteps);
        profile.push([Math.cos(angle) * halfWidth, height - halfWidth * 0.55 + Math.sin(angle) * halfWidth * 0.55]);
      }
      profile.push([halfWidth, 0]);
      for (let k = 0; k < profile.length - 1; k++) {
        const [u0, y0] = profile[k];
        const [u1, y1] = profile[k + 1];
        const profileLength = vectorLength(u1 - u0, y1 - y0);
        const outU = (y1 - y0) / profileLength;
        const outY = -(u1 - u0) / profileLength;
        const normal = [-dirY * outU, outY, -dirX * outU];
        const face = [
          vertexAt(0, u0, y0 + 0.1, normal, 0, k),
          vertexAt(1, u0, y0 + 0.1, normal, segmentLength, k),
          vertexAt(1, u1, y1 + 0.1, normal, segmentLength, k + 1),
          vertexAt(0, u1, y1 + 0.1, normal, 0, k + 1),
        ];
        ground.quad(...face);
        ground.quad(face[1], face[0], face[3], face[2]);
      }
      const floorVertex = (end, offset) =>
        ground.v(xs[i + end] + normalsX[i + end] * offset, 0.1, -(ys[i + end] + normalsY[i + end] * offset), 0, 0, 1, 0, 80, 80, 82, 0, 0);
      ground.quad(floorVertex(0, halfWidth), floorVertex(0, -halfWidth), floorVertex(1, -halfWidth), floorVertex(1, halfWidth));
      for (const end of [0, 1]) {
        if (extendedEnds.includes(i + end)) {
          const sign = end ? -1 : 1;
          const frontVertex = (offset, y) =>
            ground.v(
              xs[i + end] + normalsX[i + end] * offset,
              y,
              -(ys[i + end] + normalsY[i + end] * offset),
              14,
              sign * dirX,
              0,
              -sign * dirY,
              ...vaultColor,
              offset,
              y,
            );
          for (let k = 1; k < profile.length - 2; k++) {
            const [u0, y0] = profile[k];
            const [u1, y1] = profile[k + 1];
            const face = [frontVertex(u0, 0.1), frontVertex(u1, 0.1), frontVertex(u1, y1 + 0.1), frontVertex(u0, y0 + 0.1)];
            ground.quad(...face);
            ground.quad(face[1], face[0], face[3], face[2]);
          }
        }
      }
    }
  }
  const solids = new SubTileMeshBuilder();
  const snowMesh = new TileMeshBuilder();
  const propKit = extendStreetKit(solids, addBox, snowMesh, decals, createStreetKit(solids, addBox, snowMesh));
  const looseProps = [];
  Object.assign(propKit, createLooseKit(looseProps, originX, originY), createYardKit(solids, addBox, propKit));
  const entranceZones = [];
  for (const node of workerCityState.workerCity.N) {
    if (
      node[0] == 4 &&
      node[1] > originX - 20 &&
      node[1] < originX + TILE_SIZE + 20 &&
      node[2] > originY - 20 &&
      node[2] < originY + TILE_SIZE + 20
    ) {
      entranceZones.push([node[1], node[2], 9]);
    }
  }
  for (const tileIndex of [tile, tile - 1, tile + 1, tile - TILE_COLUMNS, tile + TILE_COLUMNS]) {
    const first = workerCityState.workerCity.B.t0[tileIndex];
    if (!(first >= 0)) {
      continue;
    }
    let segments = null;
    for (let buildingIndex = first; buildingIndex < first + workerCityState.workerCity.B.tn[tileIndex]; buildingIndex++) {
      const ringStart = workerCityState.workerCity.B.r0[buildingIndex];
      const x = workerCityState.workerCity.B.px[workerCityState.workerCity.B.ring[ringStart]];
      const y = workerCityState.workerCity.B.py[workerCityState.workerCity.B.ring[ringStart]];
      if (!(x < originX - 160 || x > originX + TILE_SIZE + 160 || y < originY - 160 || y > originY + TILE_SIZE + 160)) {
        for (const [x, y, nx, ny] of facadeEntranceSpots(buildingIndex, segments || (segments = roadSegmentsAt(tileIndex)))) {
          if (x > originX - 9 && x < originX + TILE_SIZE + 9 && y > originY - 9 && y < originY + TILE_SIZE + 9) {
            entranceZones.push([x + ny * 2.4, y - nx * 2.4, 4.3]);
          }
        }
      }
    }
  }
  const isAtEntrance = (x, y) =>
    entranceZones.some(
      (zone) => Math.abs(zone[0] - x) < zone[2] && Math.abs(zone[1] - y) < zone[2] && vectorLength(zone[0] - x, zone[1] - y) < zone[2],
    );
  const parks = (workerCityState.workerCity.G.get(tile) || [])
    .filter((green) => green.t == 2 || green.t == 3)
    .map((green) => {
      const points = green.p;
      let minX = 1000000000;
      let minY = 1000000000;
      let maxX = -1000000000;
      let maxY = -1000000000;
      for (let i = 0; i < points.length; i += 2) {
        minX = Math.min(minX, points[i]);
        maxX = Math.max(maxX, points[i]);
        minY = Math.min(minY, points[i + 1]);
        maxY = Math.max(maxY, points[i + 1]);
      }
      return [minX, minY, maxX, maxY, points, green.hole];
    });
  const isInPark = (x, y) => {
    let inside = false;
    for (const [minX, minY, maxX, maxY, points, isHole] of parks) {
      if (x < minX || x > maxX || y < minY || y > maxY || !!isHole !== inside) {
        continue;
      }
      let hit = false;
      for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
        if (
          points[i + 1] > y != points[j + 1] > y &&
          x < ((points[j] - points[i]) * (y - points[i + 1])) / (points[j + 1] - points[i + 1]) + points[i]
        ) {
          hit = !hit;
        }
      }
      if (hit) {
        inside = !isHole;
      }
    }
    return inside;
  };
  const nearCapsules = workerCityState.viewCorridors.filter(
    (capsule) =>
      Math.max(capsule[0], capsule[2]) > originX - 9 &&
      Math.min(capsule[0], capsule[2]) < originX + TILE_SIZE + 9 &&
      Math.max(capsule[1], capsule[3]) > originY - 9 &&
      Math.min(capsule[1], capsule[3]) < originY + TILE_SIZE + 9,
  );
  const nearCircles = workerCityState.extraClearSpots.filter(
    (circle) =>
      circle[0] > originX - 40 && circle[0] < originX + TILE_SIZE + 40 && circle[1] > originY - 40 && circle[1] < originY + TILE_SIZE + 40,
  );
  const isNearLandmark = (x, y) => {
    for (const circle of nearCircles) {
      if (vectorLength(x - circle[0], y - circle[1]) < circle[2] + 1.6) {
        return true;
      }
    }
    for (const [ax, ay, bx, by] of nearCapsules) {
      const dx = ax - bx;
      const dy = ay - by;
      const lengthSq = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((x - bx) * dx + (y - by) * dy) / lengthSq));
      if (vectorLength(bx + dx * t - x, by + dy * t - y) < 4.4 - 1 * t) {
        return true;
      }
    }
    return false;
  };
  const cars = [];
  const stopNodes = (workerCityState.pointsByTile.get(tile) || []).filter((node) => node[0] == 2 || node[0] == 3);
  for (const road of roads) {
    const parkingSides = parkingSide(road);
    if (!parkingSides) {
      continue;
    }
    const path = road.p;
    const density = parkingOccupancy(workerCityState.workerCity, road);
    for (let i = 0; i < path.length - 2; i += 2) {
      const dx = path[i + 2] - path[i];
      const dy = path[i + 3] - path[i + 1];
      const segmentLength = vectorLength(dx, dy);
      if (!(segmentLength < 17)) {
        for (const side of parkingSides == 2 ? [1, -1] : [parkingSides]) {
          for (let along = 8.5; along < segmentLength - 8; along += 5.9) {
            const roll = hash01(road.i * 7 + i, along * 3 + side);
            if (roll > density || hash01(road.i * 5 + side, (along / 34) | 0) > 0.88) {
              continue;
            }
            const x = path[i] + (dx / segmentLength) * along - (dy / segmentLength) * side * (road.w / 2 - 1.05);
            const y = path[i + 1] + (dy / segmentLength) * along + (dx / segmentLength) * side * (road.w / 2 - 1.05);
            if (!(
              stopNodes.some(
                (node) =>
                  Math.abs(node[1] - x) < 17 &&
                  Math.abs(node[2] - y) < 17 &&
                  vectorLength(node[1] - x, node[2] - y) < (node[0] == 2 ? 17 : 7),
              ) ||
              isAtEntrance(x, y) ||
              isInPark(x, y) ||
              isNearLandmark(x, y)
            )) {
              if (
                x >= originX &&
                x < originX + TILE_SIZE &&
                y >= originY &&
                y < originY + TILE_SIZE &&
                ![-2, 0, 2].some((offset) => buildingHits.in(tile, x + (dx / segmentLength) * offset, y + (dy / segmentLength) * offset))
              ) {
                cars.push(
                  x - originX,
                  -(y - originY),
                  Math.PI - Math.atan2(dx * (side < 0 ? 1 : -1), dy * (side < 0 ? 1 : -1)) + (roll / density - 0.5) * 0.03,
                  (roll * 37) % 1,
                );
              }
            }
          }
        }
      }
    }
  }
  {
    const buildings = workerCityState.workerCity.B;
    const segments = roadSegmentsAt(tile);
    const boxes = [];
    const mappedTrees = (workerCityState.pointsByTile.get(tile) || []).filter((node) => node[0] == 0);
    const passagePaths = (workerCityState.passagesByTileWorkerCity.get(tile) || []).map((passage) => passage.p);
    const carGrid = new Map();
    for (const tileIndex of [tile, tile - 1, tile + 1, tile - TILE_COLUMNS, tile + TILE_COLUMNS]) {
      const first = buildings.t0[tileIndex];
      if (!(first === undefined || first < 0)) {
        for (let i = first; i < first + buildings.tn[tileIndex]; i++) {
          if (buildings.mh[i] > 16) {
            continue;
          }
          const rings = buildingRings(i);
          const outline = rings[0];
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
          if (!(maxX < originX - 4 || minX > originX + TILE_SIZE + 4 || maxY < originY - 4 || minY > originY + TILE_SIZE + 4)) {
            boxes.push([minX - 1.1, minY - 1.1, maxX + 1.1, maxY + 1.1, rings, i, tileIndex]);
          }
        }
      }
    }
    const signedDistance = (rings, x, y) => {
      let inside = false;
      let nearest = 1000000000;
      for (const ring of rings) {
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
      }
      return inside ? -1 : nearest;
    };
    const reserveCarSpot = (x, y, dirX, dirY) => {
      if (
        isOnBridgeApproach(x, y, 3) ||
        x < originX ||
        x >= originX + TILE_SIZE ||
        y < originY ||
        y >= originY + TILE_SIZE ||
        isAtEntrance(x, y) ||
        nearestRoad(segments, x, y, 1.3)
      ) {
        return false;
      }
      const key = Math.floor(x / 6) + ',' + Math.floor(y / 6);
      for (let i = -1; i < 2; i++) {
        for (let j = -1; j < 2; j++) {
          for (const other of carGrid.get(Math.floor(x / 6) + i + ',' + (Math.floor(y / 6) + j)) || []) {
            const dx = other[0] - x;
            const dy = other[1] - y;
            const along = Math.abs(dx * dirX + dy * dirY);
            const across = Math.abs(dx * dirY - dy * dirX);
            if ((along < 5.2 && across < 2.3) || vectorLength(dx, dy) < 3.4) {
              return false;
            }
          }
        }
      }
      for (const node of mappedTrees) {
        if (vectorLength(node[1] - x, node[2] - y) < 2.6) {
          return false;
        }
      }
      for (const path of passagePaths) {
        for (let i = 0; i < path.length; i += 2) {
          if (vectorLength(path[i] - x, path[i + 1] - y) < 7) {
            return false;
          }
        }
      }
      for (const circle of TREE_CLEARINGS) {
        if (vectorLength(x - circle[0], y - circle[1]) < circle[2] + 3) {
          return false;
        }
      }
      for (const circle of workerCityState.extraClearSpots) {
        if (vectorLength(x - circle[0], y - circle[1]) < circle[2] + 2.4) {
          return false;
        }
      }
      for (const circle of YARD_CLEARINGS) {
        if (vectorLength(x - circle[0], y - circle[1]) < circle[2]) {
          return false;
        }
      }
      for (const pond of ponds) {
        const points = pond.p;
        let inside = false;
        for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
          if (
            points[i + 1] > y != points[j + 1] > y &&
            x < ((points[j] - points[i]) * (y - points[i + 1])) / (points[j + 1] - points[i + 1]) + points[i]
          ) {
            inside = !inside;
          }
          if (vectorLength(points[i] - x, points[i + 1] - y) < 5) {
            return false;
          }
        }
        if (inside) {
          return false;
        }
      }
      for (const offset of [-1.7, 0, 1.7]) {
        const x2 = x + dirX * offset;
        const y2 = y + dirY * offset;
        for (const box of boxes) {
          if (x2 > box[0] && x2 < box[2] && y2 > box[1] && y2 < box[3] && signedDistance(box[4], x2, y2) < 1.15) {
            return false;
          }
        }
      }
      if (!carGrid.has(key)) {
        carGrid.set(key, []);
      }
      carGrid.get(key).push([x, y]);
      return true;
    };
    const addParkedCar = (x, y, dirX, dirY, roll, isMarkedLot) => {
      if (cars.length < 5200 && (isMarkedLot || !isInPark(x, y)) && !isNearLandmark(x, y) && reserveCarSpot(x, y, dirX, dirY)) {
        cars.push(x - originX, -(y - originY), Math.PI - Math.atan2(dirX, dirY) + (roll - 0.2) * 0.1, 1 + ((roll * 53) % 1));
      }
    };
    let passageCounter = 0;
    {
      const greens = workerCityState.workerCity.G.get(tile) || [];
      for (const pitch of greens) {
        if (pitch.t != 5 || pitch.hole || hasNestedAreaAcrossTiles(tile, pitch)) {
          continue;
        }
        const points = pitch.p;
        const pointCount = points.length / 2;
        if (ringArea(points) < 200) {
          continue;
        }
        let isClipped = false;
        let longest = 0;
        let angle = 0;
        const vertexAt = (x, y) => decals.v(x - originX, 0.172, -(y - originY), 6, 0, 1, 0, 225, 228, 224, 0, 0.5);
        for (let i = 0; i < pointCount; i++) {
          const next = (i + 1) % pointCount;
          const ax = points[i * 2];
          const ay = points[i * 2 + 1];
          const bx = points[next * 2];
          const by = points[next * 2 + 1];
          const edgeLength = vectorLength(bx - ax, by - ay);
          const dirX = (bx - ax) / edgeLength;
          const dirY = (by - ay) / edgeLength;
          if (!(edgeLength < 0.3)) {
            if (
              [
                [ax, bx, originX],
                [ax, bx, originX + TILE_SIZE],
                [ay, by, originY],
                [ay, by, originY + TILE_SIZE],
              ].some((border) => Math.abs(border[0] - border[2]) < 0.6 && Math.abs(border[1] - border[2]) < 0.6)
            ) {
              isClipped = true;
              continue;
            }
            if (edgeLength > longest) {
              longest = edgeLength;
              angle = Math.atan2(dirY, dirX);
            }
            decals.quad(
              vertexAt(ax - dirY * 0.07, ay + dirX * 0.07),
              vertexAt(ax + dirY * 0.07, ay - dirX * 0.07),
              vertexAt(bx + dirY * 0.07, by - dirX * 0.07),
              vertexAt(bx - dirY * 0.07, by + dirX * 0.07),
            );
          }
        }
        if (isClipped || pointCount > 6) {
          continue;
        }
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        let minU = 1000000000;
        let maxU = -1000000000;
        let minV = 1000000000;
        let maxV = -1000000000;
        for (let i = 0; i < pointCount; i++) {
          const u = points[i * 2] * cos + points[i * 2 + 1] * sin;
          const v = points[i * 2 + 1] * cos - points[i * 2] * sin;
          minU = Math.min(minU, u);
          maxU = Math.max(maxU, u);
          minV = Math.min(minV, v);
          maxV = Math.max(maxV, v);
        }
        const fieldLength = maxU - minU;
        const fieldWidth = maxV - minV;
        const middleV = (minV + maxV) / 2;
        if (fieldLength < 36 || fieldLength > 125 || fieldWidth < 17 || ringArea(points) < fieldLength * fieldWidth * 0.85) {
          continue;
        }
        const goalHalfWidth = fieldWidth > 40 ? 3.66 : 2.5;
        const goalHeight = fieldWidth > 40 ? 2.44 : 2;
        if (
          ![minU + 0.6, maxU - 0.6].some((u) =>
            workerCityState.extraClearSpots.some(
              (circle) =>
                vectorLength(u * cos - middleV * sin - circle[0], u * sin + middleV * cos - circle[1]) < circle[2] + goalHalfWidth + 1,
            ),
          )
        ) {
          for (const u of [minU + 0.6, maxU - 0.6]) {
            for (const offset of [-goalHalfWidth, goalHalfWidth]) {
              addBox(
                solids,
                u * cos - (middleV + offset) * sin - originX,
                u * sin + (middleV + offset) * cos - originY,
                0.1,
                angle,
                0.05,
                0.05,
                goalHeight,
                [225, 226, 224],
              );
            }
            addBox(
              solids,
              u * cos - middleV * sin - originX,
              u * sin + middleV * cos - originY,
              0.05 + goalHeight,
              angle,
              0.05,
              goalHalfWidth,
              0.1,
              [225, 226, 224],
            );
          }
        }
      }
    }
    for (const lot of workerCityState.areasByTile.get(tile) || []) {
      if (lot.t) {
        continue;
      }
      const stalls = listParkingSpots(lot);
      const markingY = 0.172;
      const isLargeLot = lot.l * lot.w > 3500;
      const addStallLine = (x, y, dirX, dirY, halfLength) => {
        if (x < originX || x >= originX + TILE_SIZE || y < originY || y >= originY + TILE_SIZE) {
          return;
        }
        const vertexAt = (along, across) =>
          decals.v(
            x + dirX * along - dirY * across - originX,
            markingY,
            -(y + dirY * along + dirX * across - originY),
            6,
            0,
            1,
            0,
            230,
            230,
            224,
            0,
            0.5,
          );
        decals.quad(vertexAt(-halfLength, 0.06), vertexAt(-halfLength, -0.06), vertexAt(halfLength, -0.06), vertexAt(halfLength, 0.06));
      };
      for (const [x, y, dirX, dirY, hasLine] of stalls) {
        const roll = hash01(Math.round(x * 4), Math.round(y * 4));
        if (hasLine) {
          addStallLine(x + dirY * 1.3, y - dirX * 1.3, dirX, dirY, 2.3);
        }
        if (roll < (isLargeLot ? 0.4 : 0.66)) {
          addParkedCar(
            x + dirX * (roll - 0.3) * 0.6,
            y + dirY * (roll - 0.3) * 0.6,
            dirX * ((roll * 97) % 1 < 0.5 ? 1 : -1),
            dirY * ((roll * 97) % 1 < 0.5 ? 1 : -1),
            roll,
            1,
          );
        }
      }
    }
    for (const way of workerCityState.pathsByTile.get(tile) || []) {
      if (way.t != 3 || way.p.length < 4) {
        continue;
      }
      const path = way.p;
      const i = ((hash01(Math.round(path[0]), Math.round(path[1]) + 4) * (path.length / 2 - 1)) | 0) * 2;
      const dx = path[i + 2] - path[i];
      const dy = path[i + 3] - path[i + 1];
      const segmentLength = vectorLength(dx, dy);
      if (!(
        segmentLength < 11 ||
        hash01(Math.round(path[0]) + 3, Math.round(path[1])) > 0.34 ||
        vectorLength(path[0] - 300, path[1] + 500) < 1600
      )) {
        for (const side of [1, -1]) {
          const x = path[i] + dx * 0.5 - (dy / segmentLength) * side * 3.6;
          const y = path[i + 1] + dy * 0.5 + (dx / segmentLength) * side * 3.6;
          if (
            [-2.2, 2.2].every(
              (offset) =>
                !boxes.some(
                  (box) =>
                    x + (dx / segmentLength) * offset > box[0] &&
                    x + (dx / segmentLength) * offset < box[2] &&
                    y + (dy / segmentLength) * offset > box[1] &&
                    y + (dy / segmentLength) * offset < box[3] &&
                    signedDistance(box[4], x + (dx / segmentLength) * offset, y + (dy / segmentLength) * offset) < 1.7,
                ),
            ) &&
            !isInPark(x, y) &&
            reserveCarSpot(x, y, dx / segmentLength, dy / segmentLength)
          ) {
            propKit.bins(x - originX, y - originY, 0.17, Math.atan2(dy * side, dx * side), hash01(Math.round(x), Math.round(y)));
            break;
          }
        }
      }
    }
    for (const way of workerCityState.pathsByTile.get(tile) || []) {
      passageCounter++;
      if (way.t != 3) {
        continue;
      }
      const path = way.p;
      for (let i = 0; i < path.length - 2; i += 2) {
        const dx = path[i + 2] - path[i];
        const dy = path[i + 3] - path[i + 1];
        const segmentLength = vectorLength(dx, dy);
        if (segmentLength < 9) {
          continue;
        }
        const side = hash01(Math.round(path[i]), Math.round(path[i + 1])) < 0.5 ? 1 : -1;
        for (let along = 4; along < segmentLength - 4; along += 5.7) {
          const roll = hash01(Math.round(path[i] * 3) + along, Math.round(path[i + 1] * 3));
          if (!(roll > 0.27)) {
            addParkedCar(
              path[i] + (dx / segmentLength) * along - (dy / segmentLength) * side * 3.2,
              path[i + 1] + (dy / segmentLength) * along + (dx / segmentLength) * side * 3.2,
              (dx / segmentLength) * (roll < 0.135 ? 1 : -1),
              (dy / segmentLength) * (roll < 0.135 ? 1 : -1),
              roll,
            );
          }
        }
      }
    }
    for (const [, , , , rings, buildingIndex, tileIndex] of boxes) {
      const style = buildings.st[buildingIndex];
      if (!(tileIndex != tile || (style > 1 && style != 8) || buildings.fl[buildingIndex] & 1)) {
        for (const ring of rings) {
          for (let i = 0; i < ring.length; i += 2) {
            const next = (i + 2) % ring.length;
            const dx = ring[next] - ring[i];
            const dy = ring[next + 1] - ring[i + 1];
            const edgeLength = vectorLength(dx, dy);
            if (edgeLength < 12 || hash01(buildingSeed(buildingIndex), i + 90) > 0.45) {
              continue;
            }
            const nx = dy / edgeLength;
            const ny = -dx / edgeLength;
            if (!nearestRoad(segments, ring[i] + dx / 2 + nx * 3, ring[i + 1] + dy / 2 + ny * 3, 9)) {
              for (let along = 4.5; along < edgeLength - 4; along += 5.6) {
                const roll = hash01(buildingIndex * 3 + i, (along * 7) | 0);
                if (!(roll > 0.3)) {
                  addParkedCar(
                    ring[i] + (dx / edgeLength) * along + nx * 2.1,
                    ring[i + 1] + (dy / edgeLength) * along + ny * 2.1,
                    (dx / edgeLength) * (roll < 0.15 ? 1 : -1),
                    (dy / edgeLength) * (roll < 0.15 ? 1 : -1),
                    roll,
                  );
                }
              }
            }
          }
        }
      }
    }
  }
  const instances = {
    kb: [],
    kg: [],
    porch: [],
    bal: [],
    sig: [],
    stop: [],
    metro: [],
    stat: [],
    bust: [],
    bench: [],
    xsg: [],
    play: [],
    swing: [],
    mdoor: [],
    mst: [],
  };
  const segments = roadSegmentsAt(tile);
  const buildings = workerCityState.workerCity.B;
  const first = buildings.t0[tile];
  const isInTile = (x, y) => x >= originX && x < originX + TILE_SIZE && y >= originY && y < originY + TILE_SIZE;
  const addInstance = (kind, x, y, height, angle, ...extra) =>
    (height < 0.6 && isOnBridgeApproach(x, y, 0.5)) || instances[kind].push(x - originX, height, -(y - originY), angle, ...extra);
  if (first >= 0) {
    for (let buildingIndex = first; buildingIndex < first + buildings.tn[tile]; buildingIndex++) {
      const style = buildings.st[buildingIndex];
      const height = (buildings.h[buildingIndex] - buildings.mh[buildingIndex]) / 4;
      if (style == 2 || style == 8) {
        for (const entrance of facadeEntranceSpots(buildingIndex, segments)) {
          if (!buildingHits.fe(tile, entrance[0], entrance[1], Math.atan2(entrance[3], entrance[2]), ENTRANCE_PROBE_OFFSETS)) {
            addInstance('porch', entrance[0], entrance[1], 0.15, Math.atan2(entrance[3], entrance[2]), 1, 1, 1, entrance[4]);
          }
        }
        const facadeKind = facadeKindOf(buildingIndex);
        if ((facadeKind == 1 || facadeKind == 2) && buildings.mh[buildingIndex] < 4 && !(buildings.fl[buildingIndex] & 1)) {
          const outline = buildingRings(buildingIndex)[0];
          const pointCount = outline.length;
          const mainEdge = pickMainFacadeEdge(buildingIndex, outline, segments);
          const mainAxis = ringOrientedBox(outline);
          const roll = hash01(buildingSeed(buildingIndex), 1);
          if (roll > 0.1) {
            for (let i = 0; i < pointCount; i += 2) {
              const next = (i + 2) % pointCount;
              const edgeLength = vectorLength(outline[next] - outline[i], outline[next + 1] - outline[i + 1]);
              if (edgeLength < 14) {
                continue;
              }
              const dirX = (outline[next] - outline[i]) / edgeLength;
              const dirY = (outline[next + 1] - outline[i + 1]) / edgeLength;
              if (i != mainEdge && edgeLength < 19 && Math.abs(dirX * mainAxis[0] + dirY * mainAxis[1]) < 0.4) {
                continue;
              }
              const grid = facadeGrid(edgeLength, height, style, roll, facadeKind);
              for (let bay = 1; bay < grid.nb - 1; bay++) {
                if (!isBalconyBay(bay, i == mainEdge, grid.nb)) {
                  continue;
                }
                const x = outline[i] + dirX * (bay + 0.5) * grid.bw;
                const y = outline[i + 1] + dirY * (bay + 0.5) * grid.bw;
                if (
                  !isInsideNeighbour(tile, buildingIndex, x + dirY * 1.5, y - dirX * 1.5, grid.bs + grid.fh, buildings.h[buildingIndex] / 4)
                ) {
                  for (let floor = 1; floor < grid.nf; floor++) {
                    const roll = hash01(buildingIndex * 7 + bay, i * 9 + floor);
                    addInstance(
                      roll < 0.42 ? 'kg' : 'kb',
                      x,
                      y,
                      grid.bs + floor * grid.fh,
                      Math.atan2(dirY, dirX),
                      Math.min(2.9, grid.bw - 0.12),
                      1,
                      1,
                      roll < 0.42 ? roll / 0.42 : (roll - 0.42) / 0.58,
                    );
                  }
                }
              }
            }
          }
        }
        continue;
      }
      if (
        (style != 0 && style != 1) ||
        isRareFacade(style, height, hash01(buildingSeed(buildingIndex), 1)) ||
        buildings.mh[buildingIndex] > 9 ||
        buildings.fl[buildingIndex] & 1 ||
        height < 9 ||
        (buildings.bc[buildingIndex] && style == 0 && hash01(buildingSeed(buildingIndex), 42) < 0.5) ||
        hash01(buildingSeed(buildingIndex), 41) > (style ? 0.75 : 0.62)
      ) {
        continue;
      }
      const outline = buildingRings(buildingIndex)[0];
      const pointCount = outline.length;
      const roll = hash01(buildingSeed(buildingIndex), 1);
      const isWallBlocked = makeNeighbourHeightProbe(buildingIndex);
      const turretEdge = findTurretCorner(buildingIndex, outline, height, segments, isWallBlocked);
      for (let i = 0; i < pointCount; i += 2) {
        const next = (i + 2) % pointCount;
        const ax = outline[i];
        const ay = outline[i + 1];
        const edgeLength = vectorLength(outline[next] - ax, outline[next + 1] - ay);
        if (edgeLength < 6) {
          continue;
        }
        const dirX = (outline[next] - ax) / edgeLength;
        const dirY = (outline[next + 1] - ay) / edgeLength;
        const nx = dirY;
        const ny = -dirX;
        if (!streetFrontKind(outline, i, segments) || isEdgeBlocked(isWallBlocked, outline, i)) {
          continue;
        }
        const grid = facadeGrid(edgeLength, height, style, roll);
        const bayWindows = pickBayWindows(buildingIndex, i, edgeLength, height, style, outline, isWallBlocked);
        const from = turretEdge >= 0 && i == (turretEdge + 2) % pointCount ? CORNER_TURRET_MARGIN + 0.3 : 0.3;
        const to = edgeLength - (i == turretEdge ? CORNER_TURRET_MARGIN + 0.3 : 0.3);
        const patternRoll = hash01(buildingSeed(buildingIndex), 43);
        const columns = [];
        if (bayWindows.length) {
          if (bayWindows.length == 1 && grid.nb > 6) {
            columns.push([1.5, 1], [grid.nb - 1.5, 1]);
          }
        } else if (patternRoll < 0.4) {
          columns.push(grid.nb % 2 ? [grid.nb / 2, 1] : [grid.nb / 2, 2]);
        } else if (patternRoll < 0.75 && grid.nb >= 5) {
          columns.push([1.5, 1], [grid.nb - 1.5, 1]);
        } else if (grid.nb >= 7) {
          columns.push([grid.nb % 2 ? grid.nb / 2 : grid.nb / 2 - 0.5, 1], [1.5, 1], [grid.nb - 1.5, 1]);
        } else {
          columns.push([0.5 + ((hash01(buildingSeed(buildingIndex), 44) * grid.nb) | 0), 1]);
        }
        for (
          let floor = 1;
          floor < grid.nf - (grid.nf > 4 ? 1 : 0) && !(floor > 1 && hash01(buildingSeed(buildingIndex), 45) < 0.4);
          floor++
        ) {
          for (const [column, bays] of columns) {
            const center = column * grid.bw;
            const balconyWidth = bays == 2 ? grid.bw + 1.7 : 1.9;
            if (!(
              (bays == 2 && floor > 1 && !bayWindows.length && hasPortico(buildingIndex, style, edgeLength, grid)) ||
              center - balconyWidth / 2 < from ||
              center + balconyWidth / 2 > to ||
              bayWindows.some(
                (bayWindow) =>
                  center + balconyWidth / 2 > bayWindow[0] - 0.2 && center - balconyWidth / 2 < bayWindow[0] + bayWindow[1] + 0.2,
              ) ||
              [-0.5, 0.5].some((side) =>
                isWallBlocked(ax + dirX * (center + balconyWidth * side) + nx * 0.8, ay + dirY * (center + balconyWidth * side) + ny * 0.8),
              )
            )) {
              addInstance(
                'bal',
                ax + dirX * center,
                ay + dirY * center,
                grid.bs + floor * grid.fh + 0.62,
                Math.atan2(nx, -ny),
                balconyWidth,
                1,
                1,
                roll,
              );
            }
          }
        }
      }
    }
  }
  for (const kind in facadeTrimBuilders) {
    instances[kind] = [];
  }
  if (first >= 0) {
    for (let buildingIndex = first; buildingIndex < first + buildings.tn[tile]; buildingIndex++) {
      const style = buildings.st[buildingIndex];
      const baseY = buildings.mh[buildingIndex] / 4;
      const height = buildings.h[buildingIndex] / 4 - baseY;
      if (
        style > 1 ||
        baseY >= 1 ||
        buildings.fl[buildingIndex] & 1 ||
        buildings.fl[buildingIndex] & 2 ||
        height < 6 ||
        facadeKindOf(buildingIndex)
      ) {
        continue;
      }
      const outline = buildingRings(buildingIndex)[0];
      const pointCount = outline.length;
      const roll = hash01(buildingSeed(buildingIndex), 1);
      if (isRareFacade(style, height, roll)) {
        continue;
      }
      const isWallBlocked = makeNeighbourHeightProbe(buildingIndex);
      const turretEdge = findTurretCorner(buildingIndex, outline, height, segments, isWallBlocked);
      const arches = buildings.arch.get(buildingIndex) || [];
      const wallColor = wallColorOf(buildingIndex, style, roll, 0);
      const outShift = (((buildingIndex & 65535) * 0.618) % 1) * 0.05;
      for (let i = 0; i < pointCount; i += 2) {
        const next = (i + 2) % pointCount;
        const ax = outline[i];
        const ay = outline[i + 1];
        const edgeLength = vectorLength(outline[next] - ax, outline[next + 1] - ay);
        if (edgeLength < 4 || isEdgeBlocked(isWallBlocked, outline, i)) {
          continue;
        }
        const frontKind = shopfrontKind(buildingIndex, style, streetFrontKind(outline, i, segments));
        if (!(frontKind & 4) && style != 1) {
          continue;
        }
        const dirX = (outline[next] - ax) / edgeLength;
        const dirY = (outline[next + 1] - ay) / edgeLength;
        const nx = dirY;
        const ny = -dirX;
        const grid = facadeGrid(edgeLength, height, style, roll);
        const bayWindows =
          frontKind || (style == 1 && isStreetFacade(outline, i, segments))
            ? pickBayWindows(buildingIndex, i, edgeLength, height, style, outline, isWallBlocked)
            : [];
        const angle = Math.atan2(nx, -ny);
        const from = turretEdge >= 0 && i == (turretEdge + 2) % pointCount ? 3.4 : 0;
        const to = edgeLength - (i == turretEdge ? 3.4 : 0);
        const edgeArches = arches.filter((arch) => arch[0] == i / 2);
        addWindowTrim(
          (kind, along, y, scaleX, extra, scaleY = 1, scaleZ = 1) =>
            addInstance(
              kind,
              ax + dirX * along + nx * outShift,
              ay + dirY * along + ny * outShift,
              y,
              angle,
              scaleX,
              scaleY,
              scaleZ,
              extra,
            ),
          {
            L: edgeLength,
            st: style,
            y0: baseY,
            sd: grid.sd,
            g: grid,
            col: wallColor,
            shop: frontKind & 8 && !buildings.ns[buildingIndex],
            ok: (along, isOnWall, halfWidth) =>
              !noShopfrontZones.some((circle) => vectorLength(ax + dirX * along - circle[0], ay + dirY * along - circle[1]) < circle[2]) &&
              (isOnWall
                ? along - halfWidth > from &&
                  along + halfWidth < to &&
                  !bayWindows.some(
                    (bayWindow) => along + halfWidth > bayWindow[0] - 0.3 && along - halfWidth < bayWindow[0] + bayWindow[1] + 0.3,
                  )
                : !edgeArches.some((arch) => Math.abs(arch[1] - along) < halfWidth + 2.4)),
          },
        );
      }
    }
  }
  if (first >= 0 && vectorLength(originX + 250, originY + 250) < 5400) {
    for (let buildingIndex = first; buildingIndex < first + buildings.tn[tile]; buildingIndex++) {
      const height = buildings.h[buildingIndex] / 4;
      if (
        buildings.st[buildingIndex] > 1 ||
        buildings.mh[buildingIndex] > 9 ||
        buildings.fl[buildingIndex] & 1 ||
        height < 6 ||
        height > 30 ||
        hash01(buildingSeed(buildingIndex), 88) > 0.7
      ) {
        continue;
      }
      const outline = buildingRings(buildingIndex)[0];
      const pointCount = outline.length;
      for (let i = 0; i < pointCount; i += 2) {
        const next = (i + 2) % pointCount;
        const edgeLength = vectorLength(outline[next] - outline[i], outline[next + 1] - outline[i + 1]);
        if (edgeLength < 5 || !streetFrontKind(outline, i, segments)) {
          continue;
        }
        const dirX = (outline[next] - outline[i]) / edgeLength;
        const dirY = (outline[next + 1] - outline[i + 1]) / edgeLength;
        const snowVertex = (along, y, texV) =>
          snowMesh.v(
            outline[i] + dirX * along + dirY * 0.46 - originX,
            y,
            -(outline[i + 1] + dirY * along - dirX * 0.46 - originY),
            31,
            dirY,
            0,
            dirX,
            255,
            255,
            255,
            along,
            texV,
          );
        const lowStart = snowVertex(0.4, height - 1.22, 0.95);
        const lowEnd = snowVertex(edgeLength - 0.4, height - 1.22, 0.95);
        const highEnd = snowVertex(edgeLength - 0.4, height - 0.27, 0);
        const highStart = snowVertex(0.4, height - 0.27, 0);
        snowMesh.quad(lowStart, lowEnd, highEnd, highStart);
      }
    }
  }
  const nearestRoad2 = (x, y, maxDistance) => {
    let best = maxDistance;
    let found = null;
    for (const road of roads) {
      if (road.c > 4) {
        continue;
      }
      const path = road.p;
      for (let i = 0; i < path.length - 2; i += 2) {
        const dx = path[i + 2] - path[i];
        const dy = path[i + 3] - path[i + 1];
        const lengthSq = dx * dx + dy * dy || 1;
        let t = ((x - path[i]) * dx + (y - path[i + 1]) * dy) / lengthSq;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const distance = vectorLength(path[i] + dx * t - x, path[i + 1] + dy * t - y);
        if (distance < best) {
          const segmentLength = Math.sqrt(lengthSq);
          best = distance;
          found = {
            x: path[i] + dx * t,
            y: path[i + 1] + dy * t,
            dx: dx / segmentLength,
            dy: dy / segmentLength,
            r: road,
            z: road.z ? road.z[i / 2] * (1 - t) + road.z[i / 2 + 1] * t : 0,
            d: distance,
          };
        }
      }
    }
    return found;
  };
  for (const road of workerCityState.roadsByTileWorkerCity.get(tile) || []) {
    if (road.z) {
      for (let i = 0; i < road.p.length - 2; i += 2) {
        if (Math.max(road.z[i / 2], road.z[i / 2 + 1]) > 0.6) {
          for (let k = instances.porch.length - 8; k >= 0; k -= 8) {
            const x = instances.porch[k] + originX - road.p[i];
            const y = originY - instances.porch[k + 2] - road.p[i + 1];
            const dx = road.p[i + 2] - road.p[i];
            const dy = road.p[i + 3] - road.p[i + 1];
            const t = Math.max(0, Math.min(1, (x * dx + y * dy) / (dx * dx + dy * dy + 0.000001)));
            if (vectorLength(x - dx * t, y - dy * t) < road.w / 2 + 1.2) {
              instances.porch.splice(k, 8);
            }
          }
        }
      }
    }
  }
  const isOnRoad = (x, y) => {
    const near = nearestRoad2(x, y, 30);
    return !!near && near.d < near.r.w / 2 + 0.3;
  };
  for (const node of workerCityState.pointsByTile.get(tile) || []) {
    const [nodeType, x, y] = node;
    if (
      !(
        !nodeType ||
        !isInTile(x, y) ||
        YARD_CLEARINGS.some((circle) => vectorLength(x - circle[0], y - circle[1]) < circle[2]) ||
        (nodeType > 4 && (isInSummerGarden(x, y) || buildingHits.sq(tile, x, y, nodeType == 5 ? 1.6 : 0.6)))
      ) &&
      nodeType != 1
    ) {
      if (nodeType == 3) {
        const near = nearestRoad2(x, y, 6);
        if (
          !near ||
          near.r.w < 6 ||
          (workerCityState.pointsByTile.get(tile) || []).some((other) => other[0] == 1 && vectorLength(other[1] - x, other[2] - y) < 16)
        ) {
          continue;
        }
        const offset = near.r.w / 2 + 0.6;
        for (const side of near.r.ow ? [1] : [1, -1]) {
          if (
            !buildingHits.sq(
              tile,
              near.x + near.dy * offset * side - near.dx * 2.6 * side,
              near.y - near.dx * offset * side - near.dy * 2.6 * side,
              0.3,
            )
          ) {
            addInstance(
              'xsg',
              near.x + near.dy * offset * side - near.dx * 2.6 * side,
              near.y - near.dx * offset * side - near.dy * 2.6 * side,
              near.z + 0.12,
              Math.atan2(-near.dx * side, near.dy * side),
              1,
              1,
              1,
              0,
            );
          }
        }
      } else if (nodeType == 2) {
        const near = nearestRoad2(x, y, 30);
        if (!near) {
          continue;
        }
        let dx = x - near.x;
        let dy = y - near.y;
        let awayLength = vectorLength(dx, dy);
        if (awayLength < 0.5) {
          dx = near.dy;
          dy = -near.dx;
          awayLength = 1;
        }
        dx /= awayLength;
        dy /= awayLength;
        const offset = near.r.w / 2 + 1.9;
        if (!buildingHits.fe(tile, near.x + dx * offset, near.y + dy * offset, Math.atan2(-dx, dy), ROADSIDE_PROBE_OFFSETS)) {
          addInstance('stop', near.x + dx * offset, near.y + dy * offset, 0.15, Math.atan2(-dx, dy), 1, 1, 1, hash01(x, y));
        }
      } else if (nodeType == 4) {
        if (isAtNewStationSite(x, y)) {
          continue;
        }
        const near = nearestRoad2(x, y, 60);
        {
          let wall = null;
          let wallDistance = 1.1;
          for (let i = -1; i < 2; i++) {
            for (let j = -1; j < 2; j++) {
              const tileIndex = tile + j + i * TILE_COLUMNS;
              const first = buildings.t0[tileIndex];
              if (first >= 0) {
                for (let buildingIndex = first; buildingIndex < first + buildings.tn[tileIndex]; buildingIndex++) {
                  if (buildings.mh[buildingIndex] > 9 || buildings.h[buildingIndex] - buildings.mh[buildingIndex] < 12) {
                    continue;
                  }
                  const from = buildings.ring[buildings.r0[buildingIndex]];
                  const end = buildings.ring[buildings.r0[buildingIndex] + 1];
                  if (!(Math.abs(buildings.px[from] - x) > 190 || Math.abs(buildings.py[from] - y) > 190)) {
                    for (let i = from; i < end; i++) {
                      const next = i + 1 < end ? i + 1 : from;
                      const dx = buildings.px[next] - buildings.px[i];
                      const dy = buildings.py[next] - buildings.py[i];
                      const edgeLength = vectorLength(dx, dy);
                      if (edgeLength < 4) {
                        continue;
                      }
                      const along = ((x - buildings.px[i]) * dx + (y - buildings.py[i]) * dy) / edgeLength;
                      if (along < -1 || along > edgeLength + 1) {
                        continue;
                      }
                      const across = Math.abs((x - buildings.px[i]) * dy - (y - buildings.py[i]) * dx) / edgeLength;
                      if (across < wallDistance) {
                        wallDistance = across;
                        const scale = Math.min(1, (edgeLength - 0.2) / 5.5);
                        const clamped = Math.max(2.75 * scale, Math.min(edgeLength - 2.75 * scale, along));
                        wall = [
                          buildings.px[i] + (dx / edgeLength) * clamped,
                          buildings.py[i] + (dy / edgeLength) * clamped,
                          dy / edgeLength,
                          -dx / edgeLength,
                          scale,
                        ];
                      }
                    }
                  }
                }
              }
            }
          }
          if (wall) {
            const [x, y, nx, ny, scale] = wall;
            const doors = instances.mdoor;
            let isFree = !buildingHits.in(tile, x + nx * 1.2, y + ny * 1.2) && !isOnRoad(x + nx * 1.6, y + ny * 1.6);
            for (let i = 0; i < doors.length; i += 8) {
              if (vectorLength(doors[i] + originX - x, originY - doors[i + 2] - y) < 6) {
                isFree = false;
              }
            }
            if (isFree) {
              addInstance('mdoor', x, y, 0.15, Math.atan2(nx, -ny), scale, 1, 1, 0);
              const porches = instances.porch;
              for (let i = porches.length - 8; i >= 0; i -= 8) {
                if (vectorLength(porches[i] + originX - x, originY - porches[i + 2] - y) < 9) {
                  porches.splice(i, 8);
                }
              }
            }
            if (isFree || wall[4] < 1 || doors.length) {
              continue;
            }
          } else if (near && near.d > near.r.w / 2 + 3 && near.d < 40) {
            const push = Math.max(0, near.r.w / 2 + 5.6 - near.d);
            const nx = (x - near.x) / near.d;
            const ny = (y - near.y) / near.d;
            const x2 = x + nx * push;
            const y2 = y + ny * push;
            const side = hash01(Math.round(x), Math.round(y)) < 0.5 ? 1 : -1;
            let isFree = true;
            for (let along = -4.6; along < 5; along += 1.5) {
              for (const out of [-2.2, 0, 2.2]) {
                const x = x2 + near.dx * along + nx * out;
                const y = y2 + near.dy * along + ny * out;
                if (buildingHits.in(tile, x, y) || isOnRoad(x, y) || isNearPath(tile, x, y, 2) || isInPond(tileIndexAt(x, y), x, y)) {
                  isFree = false;
                }
              }
            }
            for (let i = 0; i < instances.mst.length; i += 8) {
              if (vectorLength(instances.mst[i] + originX - x2, originY - instances.mst[i + 2] - y2) < 11) {
                isFree = false;
              }
            }
            if (isFree) {
              addInstance('mst', x2, y2, 0.15, Math.atan2(near.dx * side, -near.dy * side), 1, 1, 1, 0);
              continue;
            }
          }
        }
        let x2 = x;
        let y2 = y;
        if (near) {
          for (let k = 0; k < near.d && buildingHits.sq(tile, x2, y2, 1); k++) {
            x2 += (near.x - x) / near.d;
            y2 += (near.y - y) / near.d;
          }
        }
        if (!buildingHits.sq(tile, x2, y2, 1) && !isOnRoad(x2, y2) && !isNearPath(tile, x2, y2, 1.8)) {
          addInstance('metro', x2, y2, 0.15, near ? Math.atan2(near.x - x, -(near.y - y)) : 0, 1, 1, 1, 0);
        }
      } else if (nodeType >= 5) {
        const near = nearestRoad2(x, y, 70);
        addInstance(
          nodeType == 5 ? 'stat' : 'bust',
          x,
          y,
          0.1,
          near && near.d > 1 ? Math.atan2(near.x - x, -(near.y - y)) : 0,
          1,
          1,
          1,
          hash01(x, y),
        );
      }
    }
  }
  const isOnRoadway = (x, y) => {
    for (const road of roads) {
      if (road.c > 4) {
        continue;
      }
      const path = road.p;
      const reach = road.w / 2 + 0.1;
      for (let i = 0; i < path.length - 2; i += 2) {
        const dx = path[i + 2] - path[i];
        const dy = path[i + 3] - path[i + 1];
        let t = ((x - path[i]) * dx + (y - path[i + 1]) * dy) / (dx * dx + dy * dy || 1);
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        if (vectorLength(path[i] + dx * t - x, path[i + 1] + dy * t - y) < reach) {
          return true;
        }
      }
    }
    return false;
  };
  for (const [x, y, z, dirX, dirY, sideOffset, data] of workerCityState.stairsByTile.get(tile) || []) {
    const x2 = x + dirY * sideOffset;
    const y2 = y - dirX * sideOffset;
    if (
      isInTile(x2, y2) &&
      !YARD_CLEARINGS.some((circle) => vectorLength(x2 - circle[0], y2 - circle[1]) < circle[2]) &&
      !isOnRoadway(x2, y2) &&
      !buildingHits.sq(tile, x2, y2, 0.2)
    ) {
      const near = nearestRoad2(x2, y2, 12);
      addInstance('sig', x2, y2, (near ? near.z : z) + 0.12, Math.atan2(-dirX, dirY), 1, 1, 1, data);
    }
  }
  for (const kind of ['sig', 'xsg']) {
    for (let i = instances[kind].length - 8; i >= 0; i -= 8) {
      if (
        isNearPath(tile, instances[kind][i] + originX, originY - instances[kind][i + 2], 1.75) ||
        (kind == 'xsg' && instances[kind][i + 1] < 1 && isOnRoadway(instances[kind][i] + originX, originY - instances[kind][i + 2]))
      ) {
        instances[kind].splice(i, 8);
      }
    }
  }
  const isOnLawn = (x, y) => {
    const pixel =
      (Math.min(1023, Math.max(0, Math.floor(((TILE_SIZE - (y - originY)) * 1024) / TILE_SIZE))) * 1024 +
        Math.min(1023, Math.max(0, Math.floor(((x - originX) * 1024) / TILE_SIZE)))) *
      4;
    return groundMask[pixel] > 200 && groundMask[pixel + 1] < 60 && groundMask[pixel + 2] < 60;
  };
  if (overlapsSummerGarden(originX, originY, TILE_SIZE)) {
    placeGardenBenches(addInstance, isInTile);
  }
  for (const way of workerCityState.pathsByTile.get(tile) || []) {
    const path = way.p;
    if (isInSummerGarden(path[0], path[1])) {
      continue;
    }
    let nextAt = 9;
    for (let i = 0; i < path.length - 2; i += 2) {
      const dx = path[i + 2] - path[i];
      const dy = path[i + 3] - path[i + 1];
      const segmentLength = vectorLength(dx, dy);
      for (; nextAt < segmentLength; nextAt += 24) {
        const roll = hash01(path[i] * 2 + nextAt, path[i + 1] * 2);
        const side = roll < 0.5 ? 1 : -1;
        if (roll > 0.3 && roll < 0.55) {
          continue;
        }
        const x = path[i] + (dx / segmentLength) * nextAt;
        const y = path[i + 1] + (dy / segmentLength) * nextAt;
        const nx = (-dy / segmentLength) * side;
        const ny = (dx / segmentLength) * side;
        if (
          !YARD_CLEARINGS.some((circle) => vectorLength(x - circle[0], y - circle[1]) < circle[2] && circle[2] > 44) &&
          isInTile(x + nx * 4, y + ny * 4) &&
          isOnLawn(x + nx * 3.6, y + ny * 3.6) &&
          isOnLawn(x - nx * 4.5, y - ny * 4.5) &&
          isInTile(x - nx * 5, y - ny * 5) &&
          !buildingHits.in(tile, x + nx * 2.6, y + ny * 2.6) &&
          ((roll * 97) % 1 < 0.3 || (!nearestRoad(segments, x, y, 7) && !buildingHits.sq(tile, x, y, 9)))
        ) {
          addInstance('bench', x + nx * 2.6, y + ny * 2.6, 0.15, Math.atan2(-nx, ny), 1, 1, 1, roll);
        }
      }
      nextAt -= segmentLength;
    }
  }
  if (first >= 0) {
    for (let buildingIndex = first; buildingIndex < first + buildings.tn[tile]; buildingIndex++) {
      const arches = buildings.arch.get(buildingIndex);
      if (!arches || (buildings.st[buildingIndex] > 1 && buildings.st[buildingIndex] != 6)) {
        continue;
      }
      const outline = buildingRings(buildingIndex)[0];
      const pointCount = outline.length;
      for (const arch of arches) {
        const i = arch[0] * 2;
        const next = (i + 2) % pointCount;
        const edgeLength = vectorLength(outline[next] - outline[i], outline[next + 1] - outline[i + 1]);
        if (
          !(edgeLength > 3) ||
          hash01(Math.round(outline[i] + arch[1]), Math.round(outline[i + 1])) > 0.62 ||
          !streetFrontKind(outline, i, segments)
        ) {
          continue;
        }
        const dirX = (outline[next] - outline[i]) / edgeLength;
        const dirY = (outline[next + 1] - outline[i + 1]) / edgeLength;
        const halfWidth = (arch[2] ? 1.2 : 1.8) - 0.08;
        const ironColor = [26, 30, 30];
        const angle = Math.atan2(dirY, dirX);
        const x = outline[i] + dirX * arch[1];
        const y = outline[i + 1] + dirY * arch[1];
        if (
          (workerCityState.passagesByTileWorkerCity.get(tile) || []).some((passage) => {
            const path = passage.p;
            const pointCount = path.length;
            const isFacingArch = (x2, y2, toX, toY) =>
              vectorLength(x2 - x, y2 - y) < 2.5 &&
              (-(toX - x2) * dirY + (toY - y2) * dirX) / (vectorLength(toX - x2, toY - y2) || 1) > 0.95;
            return (
              isFacingArch(path[0], path[1], path[2], path[3]) ||
              isFacingArch(path[pointCount - 2], path[pointCount - 1], path[pointCount - 4], path[pointCount - 3])
            );
          })
        ) {
          for (const side of [-1, 1]) {
            const x = outline[i] + dirX * (arch[1] + side * halfWidth) - originX;
            const y = outline[i + 1] + dirY * (arch[1] + side * halfWidth) - originY;
            const swing = angle + Math.PI / 2 + side * 0.3;
            const cos = Math.cos(swing);
            const sin = Math.sin(swing);
            const leafWidth = halfWidth - 0.1;
            if (isInTile(x + originX, y + originY)) {
              for (const railY of [0.35, 2.3]) {
                addBox(
                  solids,
                  x + cos * (leafWidth / 2 + 0.5),
                  y + sin * (leafWidth / 2 + 0.5),
                  railY,
                  swing,
                  leafWidth / 2,
                  0.02,
                  0.05,
                  ironColor,
                );
              }
              for (let k = 0; k <= 6; k++) {
                const along = 0.5 + (leafWidth * k) / 6;
                addBox(
                  solids,
                  x + cos * along,
                  y + sin * along,
                  0.2,
                  swing,
                  0.014,
                  0.014,
                  2.2 + 0.3 * Math.sin(((k / 6) * Math.PI) / 2),
                  ironColor,
                );
              }
            }
          }
        }
      }
    }
  }
  buildSiteFences(solids, addBox, {
    ox: originX,
    oy: originY,
    TILE: TILE_SIZE,
    road: (x, y) => nearestRoad(segments, x, y, 0.2),
    busy: (x, y, radius) => buildingHits.sq(tile, x, y, radius),
    find: (x, y) => {
      let found = null;
      let nearest = 12;
      for (let buildingIndex = first; first >= 0 && buildingIndex < first + buildings.tn[tile]; buildingIndex++) {
        if (buildings.mh[buildingIndex] > 9) {
          continue;
        }
        const outline = buildingRings(buildingIndex)[0];
        let centerX = 0;
        let centerY = 0;
        for (let i = 0; i < outline.length; i += 2) {
          centerX += (outline[i] * 2) / outline.length;
          centerY += (outline[i + 1] * 2) / outline.length;
        }
        const distance = vectorLength(centerX - x, centerY - y);
        if (distance < nearest) {
          nearest = distance;
          found = {
            p: outline,
            h: buildings.h[buildingIndex] / 4,
          };
        }
      }
      return found;
    },
  });
  {
    const occupied = [];
    for (const kind of ['sig', 'xsg', 'stop', 'metro', 'stat', 'bust', 'bench', 'mdoor', 'mst']) {
      for (let i = 0; i < (instances[kind] || []).length; i += 8) {
        occupied.push([
          instances[kind][i] + originX,
          originY - instances[kind][i + 2],
          kind == 'stop' || kind == 'mst' ? 4 : kind == 'metro' || kind == 'mdoor' ? 3 : 1.3,
        ]);
      }
    }
    for (const node of workerCityState.pointsByTile.get(tile) || []) {
      if (node[0] == 0) {
        occupied.push([node[1], node[2], 0.8]);
      }
    }
    const lamps = placeStreetLamps(tile);
    for (let i = 0; i < lamps.length; i += 5) {
      occupied.push([lamps[i] + originX, originY - lamps[i + 2], 0.7]);
    }
    const roadGrid = indexSegments(segments);
    const isFreeSpot = (x, y, radius, margin = 0) =>
      !roadGrid(x, y, 0.25 + radius * 0.4) &&
      !isOnBridgeApproach(x, y, radius) &&
      !workerCityState.extraClearSpots.some((circle) => vectorLength(x - circle[0], y - circle[1]) < circle[2] + radius + margin) &&
      !occupied.some((item) => {
        const reach = item[2] + radius;
        const dx = item[0] - x;
        const dy = item[1] - y;
        return dx < reach && dx > -reach && dy < reach && dy > -reach && dx * dx + dy * dy < reach * reach;
      }) &&
      !YARD_CLEARINGS.some((circle) => vectorLength(x - circle[0], y - circle[1]) < circle[2]) &&
      !isNearPath(tile, x, y, 1.9 + radius) &&
      !buildingHits.sq(tile, x, y, radius + 0.25) &&
      !(workerCityState.passagesByTileWorkerCity.get(tile) || []).some(
        (passage) =>
          vectorLength(passage.p[0] - x, passage.p[1] - y) < 5 ||
          vectorLength(passage.p[passage.p.length - 2] - x, passage.p[passage.p.length - 1] - y) < 5,
      );
    const claimSpot = (x, y, radius, margin) => isFreeSpot(x, y, radius, margin) && (occupied.push([x, y, radius]), true);
    {
      const hitsRoad = (x, y) => roadGrid(x, y, 0);
      const crossings = (workerCityState.pointsByTile.get(tile) || []).filter((node) => node[0] == 3 || node[0] == 2);
      const passagePaths = (workerCityState.passagesByTileWorkerCity.get(tile) || []).map((passage) => passage.p);
      placeCafes({
        ox: originX,
        oy: originY,
        TILE: TILE_SIZE,
        hash: hash01,
        free: isFreeSpot,
        K: propKit,
        LS: looseProps,
        L: occupied,
        door: (x, y, radius) => {
          for (const kind of ['porch', 'mdoor']) {
            for (let i = 0, list = instances[kind]; i < list.length; i += 8) {
              if (vectorLength(list[i] + originX - x, originY - list[i + 2] - y) < radius) {
                return true;
              }
            }
          }
          return false;
        },
      });
      scatterStreetClutter({
        RR: roads,
        parkOf: parkingSide,
        hash: hash01,
        ox: originX,
        oy: originY,
        TILE: TILE_SIZE,
        ok: claimSpot,
        K: propKit,
        road: hitsRoad,
      });
      scatterSidewalkFurniture({
        RR: roads,
        hash: hash01,
        ox: originX,
        oy: originY,
        TILE: TILE_SIZE,
        ok: claimSpot,
        K: propKit,
        road: hitsRoad,
        lawn: isOnLawn,
        sq: (road) => /площадь|мост/i.test(workerCityState.workerCity.names[road.nm - 1] || ''),
      });
      placeSquareFlowerbeds(propKit, originX, originY, TILE_SIZE);
      {
        const yardPlots = tileYardPlots(tile, originX, originY).slice();
        const centerDistance = vectorLength(originX + 250, originY + 250);
        if (centerDistance > 1500 && centerDistance < 15000 && !isInSummerGarden(originX + 250, originY + 250)) {
          furnishYards({
            far: centerDistance > 4600,
            L: yardPlots,
            hash: hash01,
            ox: originX,
            oy: originY,
            TILE: TILE_SIZE,
            ok: claimSpot,
            K: propKit,
            road: (x, y, radius) => roadGrid(x, y, radius),
            lawn: isOnLawn,
            ray: (x, y, dirX, dirY, reach) => buildingHits.ray(tile, x, y, dirX, dirY, reach, 2),
            sq: (x, y, radius) =>
              buildingHits.sq(tile, x, y, radius) ||
              cars.some((value, i) => i % 4 == 0 && Math.abs(value + originX - x) < 3 && Math.abs(originY - cars[i + 1] - y) < 3) ||
              (workerCityState.pathsByTile.get(tile) || []).some((way) =>
                way.p.some((coord, coordIndex) => coordIndex % 2 == 0 && vectorLength(coord - x, way.p[coordIndex + 1] - y) < 2.5),
              ),
          });
        }
      }
      buildCurbSnow(snowMesh, {
        RR: roads,
        hash: hash01,
        ox: originX,
        oy: originY,
        TILE: TILE_SIZE,
        road: hitsRoad,
        hit: (x, y) => isNearPath(tile, x, y, 1.6) || buildingHits.in(tile, x, y) || isInPond(tile, x, y),
        cross: (x, y) =>
          crossings.some((node) => vectorLength(node[1] - x, node[2] - y) < (node[0] == 3 ? 12 : 9)) ||
          passagePaths.some(
            (path) => vectorLength(path[0] - x, path[1] - y) < 5 || vectorLength(path[path.length - 2] - x, path[path.length - 1] - y) < 5,
          ),
      });
      looseProps.yard = scatterLooseProps({
        RR: roads,
        hash: hash01,
        ox: originX,
        oy: originY,
        TILE: TILE_SIZE,
        ok: claimSpot,
        LS: looseProps,
        road: hitsRoad,
        X_: instances,
        ray: (x, y, dirX, dirY, reach) => buildingHits.ray(tile, x, y, dirX, dirY, reach, 2),
      });
    }
  }
  const addWire = (ax, ay, az, bx, by, bz) => {
    az = capHeightNearBridge(ax, ay, az);
    bz = capHeightNearBridge(bx, by, bz);
    const wireLength = vectorLength(bx - ax, by - ay, bz - az);
    if (wireLength < 0.3 || !isInTile((ax + bx) / 2, (ay + by) / 2)) {
      return;
    }
    const tangent = [(bx - ax) / wireLength, (bz - az) / wireLength, -(by - ay) / wireLength];
    const wireColor = [26, 27, 30];
    const startLeft = decals.v(ax - originX, az, -(ay - originY), 25, ...tangent, ...wireColor, 0, 1);
    const startRight = decals.v(ax - originX, az, -(ay - originY), 25, ...tangent, ...wireColor, 0, -1);
    const endRight = decals.v(bx - originX, bz, -(by - originY), 25, ...tangent, ...wireColor, 0, -1);
    const endLeft = decals.v(bx - originX, bz, -(by - originY), 25, ...tangent, ...wireColor, 0, 1);
    decals.quad(startLeft, startRight, endRight, endLeft);
  };
  for (const wire of workerCityState.linesByTile.get(tile) || []) {
    addWire(...wire);
  }
  for (const playground of workerCityState.areasByTile.get(tile) || []) {
    if (
      playground.t != 1 ||
      !isInTile(playground.x, playground.y) ||
      [
        [0, 0],
        [3, 0],
        [-3, 0],
        [0, 3],
        [0, -3],
      ].some((offset) => buildingHits.in(tile, playground.x + offset[0], playground.y + offset[1]))
    ) {
      continue;
    }
    const cos = Math.cos(playground.a);
    const sin = Math.sin(playground.a);
    const roll = hash01(Math.round(playground.x), Math.round(playground.y));
    const shift = playground.l > 13 ? playground.l * 0.22 : 0;
    addInstance(
      'play',
      playground.x - cos * shift,
      playground.y - sin * shift,
      0.05,
      playground.a + (roll < 0.5 ? 0 : Math.PI),
      1,
      1,
      1,
      roll,
    );
    if (shift) {
      addInstance('swing', playground.x + cos * shift, playground.y + sin * shift, 0.05, playground.a, 1, 1, 1, roll);
    }
  }
  if (looseProps.yard) {
    looseProps.yard();
  }
  const isOnBlock = (x, y) => {
    if (!isInTile(x, y)) {
      return true;
    }
    const unitX = (x - originX) * clipperScale;
    const unitY = (y - originY) * clipperScale;
    let inside = false;
    for (const ring of blocks) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const a = ring[i];
        const b = ring[j];
        if (a.Y > unitY != b.Y > unitY && unitX < ((b.X - a.X) * (unitY - a.Y)) / (b.Y - a.Y) + a.X) {
          inside = !inside;
        }
      }
    }
    return inside;
  };
  const findWireSupport = (x, y, z, dirX, dirY, minReach, height) => {
    const wallHit = buildingHits.ray(tile, x, y, dirX, dirY, minReach + 9, height + 0.5);
    if (wallHit < minReach + 9) {
      return wallHit;
    }
    if (z < 0.6) {
      for (let reach = minReach; reach < minReach + 6; reach += 0.8) {
        const x2 = x + dirX * reach;
        const y2 = y + dirY * reach;
        if (
          isOnRoadway(x2, y2) ||
          !isOnBlock(x2, y2) ||
          isNearPath(tile, x2, y2, 1.7) ||
          isInPond(tileIndexAt(x2, y2), x2, y2) ||
          buildingHits.in(tile, x2, y2)
        ) {
          continue;
        }
        const poleVertex = (dx, dy, height, nx, ny) =>
          ground.v(x2 + dx - originX, height, -(y2 + dy - originY), 2, nx, 0, -ny, 74, 80, 78, 0, height);
        for (const [ux, uy] of [
          [1, 0],
          [0, 1],
          [-1, 0],
          [0, -1],
        ]) {
          const ax = (ux - uy) * 0.09;
          const ay = (uy + ux) * 0.09;
          const bx = (ux + uy) * 0.09;
          const by = (uy - ux) * 0.09;
          ground.quad(
            poleVertex(bx, by, 0, ux, uy),
            poleVertex(ax, ay, 0, ux, uy),
            poleVertex(ax, ay, height + 0.2, ux, uy),
            poleVertex(bx, by, height + 0.2, ux, uy),
          );
        }
        return reach;
      }
    }
    return 0;
  };
  const endCounts = new Map();
  const endKey = (path, i, group) => Math.round(path[i] * 2) + ',' + Math.round(path[i + 1] * 2) + ',' + group;
  const countEnds = (path, group) => {
    for (const i of [0, path.length - 2]) {
      const key = endKey(path, i, group);
      endCounts.set(key, (endCounts.get(key) || 0) + 1);
    }
  };
  const addContactWires = (path, heights, offsets, wireY, supportReach, supportY, group) => {
    let nextAt = 8;
    for (const [end, inner] of [
      [0, 0],
      [path.length - 2, path.length - 4],
    ]) {
      const x = path[end];
      const y = path[end + 1];
      if (!isInTile(x, y) || endCounts.get(endKey(path, end, group)) > 1) {
        continue;
      }
      const endLength = vectorLength(path[inner + 2] - path[inner], path[inner + 3] - path[inner + 1]) || 1;
      const dirX = (path[inner + 2] - path[inner]) / endLength;
      const dirY = (path[inner + 3] - path[inner + 1]) / endLength;
      const z = heights ? heights[end / 2] : 0;
      for (const side of new Set(offsets.map((offset) => Math.sign(offset) || 1))) {
        let outX;
        let outY;
        let reach = 0;
        for (const swing of [0, 0.6, -0.6, 1.1, -1.1]) {
          const cos = Math.cos(swing);
          const sin = Math.sin(swing);
          outX = -dirY * side * cos + dirX * sin;
          outY = dirX * side * cos + dirY * sin;
          if ((reach = findWireSupport(x, y, z, outX, outY, supportReach, supportY + 0.7))) {
            break;
          }
        }
        if (reach) {
          for (const offset of offsets) {
            if ((Math.sign(offset) || 1) == side) {
              addWire(x - dirY * offset, y + dirX * offset, z + wireY, x + outX * reach, y + outY * reach, z + supportY + 0.7);
            }
          }
        }
      }
    }
    for (let i = 0; i < path.length - 2; i += 2) {
      const x = path[i];
      const y = path[i + 1];
      const segmentLength = vectorLength(path[i + 2] - x, path[i + 3] - y);
      if (segmentLength < 0.2) {
        continue;
      }
      const dirX = (path[i + 2] - x) / segmentLength;
      const dirY = (path[i + 3] - y) / segmentLength;
      const fromZ = heights ? heights[i / 2] : 0;
      const toZ = heights ? heights[i / 2 + 1] : 0;
      const pieces = Math.max(
        1,
        Math.ceil(segmentLength / (fromZ + toZ < 0.6 && tileTouchesBridgeApproach(originX, originY, TILE_SIZE) ? 6 : 40)),
      );
      const miterAt = (i) => {
        if (i < 0 || i + 3 >= path.length) {
          return 0;
        }
        const dx = path[i + 2] - path[i];
        const dy = path[i + 3] - path[i + 1];
        const otherLength = vectorLength(dx, dy) || 1;
        const denominator = 1 + (dirX * dx + dirY * dy) / otherLength;
        return denominator < 0.5 ? 0 : Math.max(-1.5, Math.min(1.5, (dirX * dy - dirY * dx) / otherLength / denominator));
      };
      const startMiter = miterAt(i - 2);
      const endMiter = miterAt(i + 2);
      for (const offset of offsets) {
        for (let k = 0; k < pieces; k++) {
          const from = (segmentLength * k) / pieces + (k ? 0 : offset * -startMiter);
          const to = (segmentLength * (k + 1)) / pieces - (k == pieces - 1 ? offset * endMiter : 0);
          addWire(
            x + dirX * from - dirY * offset,
            y + dirY * from + dirX * offset,
            fromZ + ((toZ - fromZ) * k) / pieces + wireY,
            x + dirX * to - dirY * offset,
            y + dirY * to + dirX * offset,
            fromZ + ((toZ - fromZ) * (k + 1)) / pieces + wireY,
          );
        }
      }
      for (; nextAt < segmentLength; nextAt += 30) {
        const x2 = x + dirX * nextAt;
        const y2 = y + dirY * nextAt;
        const z = fromZ + ((toZ - fromZ) * nextAt) / segmentLength;
        if (
          !isInTile(x2, y2) ||
          (z < 0.6 && isOnBridgeApproach(x2, y2, 1.5)) ||
          workerCityState.extraClearSpots.some((circle) => circle[3] && vectorLength(x2 - circle[0], y2 - circle[1]) < circle[3])
        ) {
          continue;
        }
        const leftReach = findWireSupport(x2, y2, z, -dirY, dirX, supportReach, supportY + 0.7);
        const rightReach = leftReach && findWireSupport(x2, y2, z, dirY, -dirX, supportReach, supportY + 0.7);
        if (rightReach) {
          addWire(x2 - dirY * leftReach, y2 + dirX * leftReach, z + supportY + 0.7, x2, y2, z + supportY);
          addWire(x2, y2, z + supportY, x2 + dirY * rightReach, y2 - dirX * rightReach, z + supportY + 0.7);
        }
      }
      nextAt -= segmentLength;
    }
  };
  for (const [path] of tramLines) {
    countEnds(path, 0);
  }
  for (const [path, heights] of tramLines) {
    addContactWires(path, heights, [0], 5.7, 3, 5.95, 0);
  }
  const trolleyRoads =
    vectorLength(originX + 250, originY + 250) > 6500
      ? []
      : roads.filter(
          (road) =>
            road.c > 0 && road.c < 3 && road.w >= 10 && !road.nw && !SKIPPED_BRIDGES.has(workerCityState.workerCity.nameSkip[road.nm]),
        );
  for (const road of trolleyRoads) {
    countEnds(road.p, road.w + '/' + road.ow);
  }
  for (const road of trolleyRoads) {
    const wireOffset = road.w / 2 - 3.4;
    addContactWires(
      road.p,
      road.z,
      road.ow ? [wireOffset - 0.3, wireOffset + 0.3] : [wireOffset - 0.3, wireOffset + 0.3, -wireOffset - 0.3, -wireOffset + 0.3],
      5.6,
      road.w / 2 + 0.9,
      5.9,
      road.w + '/' + road.ow,
    );
  }
  const looseArray = new Float32Array(looseProps);
  transfers.push(looseArray.buffer);
  const furniture = buildShopSigns(tile, originX, originY, transfers);
  {
    const porches = instances.porch;
    const lights = [...(furniture.lt || [])];
    for (let i = 0; i < porches.length; i += 8) {
      const cos = Math.cos(porches[i + 3]);
      const sin = Math.sin(porches[i + 3]);
      lights.push(porches[i] + originX, originY - porches[i + 2], sin, -cos, 2.45, 0, -1);
    }
    addWindowLights(tile, lights, originX, originY);
    furniture.lt = new Float32Array(lights);
  }
  const instanceArrays = {};
  for (const kind in instances) {
    if (instances[kind].length) {
      instanceArrays[kind] = new Float32Array(instances[kind]);
      transfers.push(instanceArrays[kind].buffer);
    }
  }
  const blurMask = () => {
    const previousLine = new Uint8Array(1024);
    for (let row = 0; row < 1024; row++) {
      let pixel = row * 1024 * 4 + 1;
      let previous = groundMask[pixel];
      let current = previous;
      for (let column = 0; column < 1024; column++, pixel += 4) {
        const next = column < 1023 ? groundMask[pixel + 4] : current;
        groundMask[pixel] = (previous + 2 * current + next + 2) >> 2;
        previous = current;
        current = next;
      }
    }
    for (let i = 0; i < 1024; i++) {
      previousLine[i] = groundMask[i * 4 + 1];
    }
    for (let row = 0; row < 1024; row++) {
      let pixel = row * 1024 * 4 + 1;
      for (let column = 0; column < 1024; column++, pixel += 4) {
        const current = groundMask[pixel];
        const next = row < 1023 ? groundMask[pixel + 1024 * 4] : current;
        groundMask[pixel] = (previousLine[column] + 2 * current + next + 2) >> 2;
        previousLine[column] = current;
      }
    }
  };
  for (let i = cars.length - 4; i >= 0; i -= 4) {
    if (
      [-1.7, 0, 1.7].some((offset) =>
        buildingHits.in(tile, cars[i] + originX + Math.sin(cars[i + 2]) * offset, originY - cars[i + 1] - Math.cos(cars[i + 2]) * offset),
      )
    ) {
      cars.splice(i, 4);
    }
  }
  const carArray = new Float32Array(cars);
  const roadBits = new Uint8Array(131072);
  for (let i = 0; i < 1048576; i++) {
    if (groundMask[i * 4] > 175 && groundMask[i * 4 + 1] < 50 && groundMask[i * 4 + 2] < 50) {
      roadBits[i >> 3] |= 1 << (i & 7);
    }
  }
  blurMask();
  const maskImage = new Uint16Array(1048576);
  {
    const pixels = new Uint32Array(groundMask.buffer);
    for (let i = 0; i < 1048576; i++) {
      const rgba = pixels[i];
      maskImage[i] = ((rgba & 248) << 8) | (((rgba >>> 11) & 31) << 6) | (((rgba >>> 19) & 31) << 1) | 1;
    }
  }
  releaseBuffer(groundMask.buffer);
  transfers.push(maskImage.buffer, carArray.buffer, roadBits.buffer);
  const yardData = [];
  for (const passage of workerCityState.pathsByTile.get(tile) || []) {
    const path = passage.p;
    if (!isInTile(path[0], path[1]) || isInSummerGarden(path[0], path[1])) {
      continue;
    }
    let pathLength = 0;
    for (let i = 2; i < path.length; i += 2) {
      pathLength += vectorLength(path[i] - path[i - 2], path[i + 1] - path[i - 1]);
    }
    if (pathLength > 9) {
      yardData.push(path.length, passage.t == 3 ? 3.6 : 1.7, ...path);
    }
  }
  const solidData = solids.out(transfers);
  return [
    {
      t: tile,
      kind: 1,
      sol: solidData ? collectObstacleCells(solidData, transfers) : null,
      loose: looseArray,
      yd: new Float32Array(yardData),
      seat: new Float32Array(propKit.seats || []),
      vas: new Float32Array(propKit.vas || []),
      ox: originX,
      oy: originY,
      ground: ground.out(transfers),
      prop: solidData,
      snow: snowMesh.out(transfers),
      dec: decals.out(transfers),
      img: maskImage,
      gr: roadBits,
      park: carArray,
      inst: instanceArrays,
      pr: instanceArrays.stat || instanceArrays.bust ? getStatuePrototypes(MeshBuilder) : 0,
      ...furniture,
    },
    transfers,
  ];
}
