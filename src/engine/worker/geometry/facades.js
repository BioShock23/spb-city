import { vectorLength } from '../../shared/math/vector-length.js';
import { hash01 } from '../../shared/city/grid.js';
import { pickAt } from '../../shared/people/crowd.js';
import { workerCityState } from '../tiles/worker-city.js';
import { buildingRings, nearestRoad, roadSegmentsAt } from '../tiles/tile-geometry.js';
import { triangulatePolygon } from './polygon-clipping.js';
import {
  accentColorsByStyle,
  brickWallColors,
  lightWallColors,
  mixedWallColors,
  mutedWallColors,
  wallColorsByStyle,
  warmWallColors,
} from './wall-colors.js';
import { pickBuildingStyle } from './building-style.js';
import { buildingSeed } from './buildings/kit.js';
import { districtRandom, facadeKindOf } from './buildings/add-building-roof.js';
import { streetFrontKind } from './buildings.js';

/** из двух длинных стен берёт самую открытую */
export const pickMainFacadeEdge = (buildingIndex, ring, roadSegments) => {
  const pointCount = ring.length;
  const edges = [];
  for (let i = 0; i < pointCount; i += 2) {
    const j = (i + 2) % pointCount;
    edges.push([vectorLength(ring[j] - ring[i], ring[j + 1] - ring[i + 1]), i]);
  }
  edges.sort((first, second) => second[0] - first[0]);
  let bestEdge = -1;
  let bestClearance = -1;
  for (const [edgeLength, edgeStart] of edges.slice(0, 2)) {
    if (edgeLength < edges[0][0] * 0.75 || edgeLength < 9) {
      continue;
    }
    const edgeEnd = (edgeStart + 2) % pointCount;
    const road = nearestRoad(
      roadSegments,
      (ring[edgeStart] + ring[edgeEnd]) / 2 + ((ring[edgeEnd + 1] - ring[edgeStart + 1]) / edgeLength) * 2,
      (ring[edgeStart + 1] + ring[edgeEnd + 1]) / 2 - ((ring[edgeEnd] - ring[edgeStart]) / edgeLength) * 2,
      40,
    );
    const clearance = road ? road[0] : 40;
    if (clearance > bestClearance) {
      bestClearance = clearance;
      bestEdge = edgeStart;
    }
  }
  return bestEdge;
};

/** этажи и секции стены по её размерам и стилю */
export const facadeGrid = (width, height, style, roll, facadeKind = 0) => {
  if (facadeKind) {
    const base = facadeKind == 7 ? 0.3 : facadeKind > 2 && facadeKind < 6 ? 0.7 : 0.9;
    const crown = facadeKind > 2 && facadeKind < 6 ? 1.5 : 0.7;
    const floors = Math.max(
      1,
      Math.floor((height - crown - base) / (facadeKind == 7 || facadeKind == 2 || facadeKind == 6 ? 3 : facadeKind == 1 ? 2.8 : 2.7) + 0.5),
    );
    const bays = Math.max(1, Math.floor(width / (facadeKind == 7 ? 3.3 : facadeKind == 4 || facadeKind == 5 ? 3.2 : 3) + 0.35));
    return {
      nf: floors,
      fh: (height - crown - base) / floors,
      bs: base,
      nb: bays,
      bw: width / bays,
      sd: ((roll * 255) | 0) / 255,
    };
  }
  const seed = ((roll * 255) | 0) / 255;
  const isHistoric = style == 0 || style == 1 || style == 6;
  const floorStep = style == 0 ? 3.7 : style == 1 ? 3.5 : style == 2 ? 2.8 : style == 8 ? 3 : 4.6;
  let baseHeight = isHistoric ? 1 : 0.7;
  let crownHeight = style == 2 || style == 8 ? 0.9 : 0.6;
  if (height < 4) {
    baseHeight = 0.2;
    crownHeight = 0.1;
  }
  const floors = Math.max(1, Math.floor((height - baseHeight - crownHeight) / floorStep + 0.5));
  const floorHeight = (height - baseHeight - crownHeight) / floors;
  const bayStep = style == 0 ? 2.35 + seed * 0.75 : style == 1 ? 3.3 : style == 2 ? 3.2 : style == 8 ? 3 : 4;
  const bays = Math.max(1, Math.floor(width / bayStep + 0.35));
  return {
    nf: floors,
    fh: floorHeight,
    bs: crownHeight,
    nb: bays,
    bw: width / bays,
    sd: seed,
  };
};

/** входы вдоль главной стены через каждые шесть секций */
export const facadeEntranceSpots = (buildingIndex, roadSegments) => {
  const buildings = workerCityState.workerCity.B;
  const style = buildings.st[buildingIndex];
  const height = (buildings.h[buildingIndex] - buildings.mh[buildingIndex]) / 4;
  const spots = [];
  if ((style != 2 && style != 8) || buildings.mh[buildingIndex] >= 9 || height < (style == 2 ? 8 : 4)) {
    return spots;
  }
  const ring = buildingRings(buildingIndex)[0];
  const edgeStart = pickMainFacadeEdge(buildingIndex, ring, roadSegments);
  if (edgeStart < 0) {
    return spots;
  }
  const edgeEnd = (edgeStart + 2) % ring.length;
  const edgeLength = vectorLength(ring[edgeEnd] - ring[edgeStart], ring[edgeEnd + 1] - ring[edgeStart + 1]);
  const dirX = (ring[edgeEnd] - ring[edgeStart]) / edgeLength;
  const dirY = (ring[edgeEnd + 1] - ring[edgeStart + 1]) / edgeLength;
  const grid = facadeGrid(edgeLength, height, style, hash01(buildingSeed(buildingIndex), 1), facadeKindOf(buildingIndex));
  for (let bay = 2; grid.nb - bay > 1; bay += 6) {
    const along = (bay + 0.5) * grid.bw;
    spots.push([ring[edgeStart] + dirX * along, ring[edgeStart + 1] + dirY * along, dirX, dirY, hash01(buildingSeed(buildingIndex), bay)]);
  }
  return spots;
};

export const isBalconyBay = (bay, isMainFacade, bayCount) => {
  const phase = bay % 6;
  return isMainFacade ? phase == 0 || phase == 4 : phase == 1 || phase == 4;
};

/** столбцы выступов фасада как начало и ширина */
export const balconyColumns = (facadeKind, isMainFacade, grid, roll, openEnds) => {
  const columns = [];
  const bays = grid.nb;
  const addColumn = (firstBay, span) => {
    if (!(
      firstBay < 0 ||
      firstBay + span > bays ||
      (!(openEnds & 1) && firstBay * grid.bw < 1.4) ||
      (!(openEnds & 2) && (bays - firstBay - span) * grid.bw < 1.4)
    )) {
      if (isMainFacade) {
        for (let i = firstBay; i < firstBay + span; i++) {
          if (i % 6 == 2 && bays - i > 1) {
            return;
          }
        }
      }
      columns.push([firstBay, span]);
    }
  };
  if (facadeKind == 3) {
    if (!isMainFacade) {
      for (let i = 1; i < bays; i += 3) {
        addColumn(i, 1);
      }
    }
  } else if (bays < 4 && facadeKind < 6) {
    addColumn(bays >> 1, 1);
  } else if (facadeKind == 4) {
    for (let i = isMainFacade ? 0 : 1; i < bays; i++) {
      const phase = i % 6;
      if (isMainFacade ? phase == 0 || phase == 4 : phase == 1 || phase == 4) {
        addColumn(i, 1);
      }
    }
  } else if (facadeKind == 5) {
    for (let i = isMainFacade ? 4 : 1; i < bays; i += isMainFacade || roll > 0.5 ? 6 : 3) {
      addColumn(i, 2);
    }
  } else if (facadeKind == 6) {
    if (bays < 4) {
      addColumn(bays > 2 ? 1 : 0, 1);
    } else if (bays < 8) {
      addColumn(0, 1);
      addColumn(bays - 1, 1);
      if (roll > 0.6 && bays > 5) {
        addColumn(bays >> 1, 1);
      }
    } else {
      for (let i = 0; i < bays; i += 4) {
        addColumn(i, roll > 0.5 ? 1 : 2);
      }
    }
  } else if (facadeKind == 7) {
    const pattern = (roll * 5) | 0;
    const variant = (roll * 25) % 5;
    if (pattern == 1 || pattern == 3 || (pattern == 2 && variant < 3)) {
      return columns;
    }
    if (bays < 4) {
      addColumn(bays >> 1, 1);
    } else {
      for (let i = 1; i < bays; i += variant < 2 ? 4 : 5) {
        addColumn(i, variant & 1 ? 2 : 1);
      }
    }
  }
  return columns;
};

const isPointInBuilding = (buildingIndex, x, y) => {
  const buildings = workerCityState.workerCity.B;
  const px = buildings.px;
  const py = buildings.py;
  let inside = false;
  for (let ringIndex = buildings.r0[buildingIndex], ringEnd = buildings.r0[buildingIndex + 1]; ringIndex < ringEnd; ringIndex++) {
    const start = buildings.ring[ringIndex];
    const end = buildings.ring[ringIndex + 1];
    for (let i = start, j = end - 1; i < end; j = i, i++) {
      const yi = py[i];
      const yj = py[j];
      if (yi > y != yj > y && x < ((px[j] - px[i]) * (y - yi)) / (yj - yi) + px[i]) {
        inside = !inside;
      }
    }
  }
  return inside;
};

export const isInsideNeighbour = (tile, selfIndex, x, y, height, maxBase) => {
  const buildings = workerCityState.workerCity.B;
  const first = buildings.t0[tile];
  for (let i = first; i < first + buildings.tn[tile]; i++) {
    if (i == selfIndex || buildings.mh[i] / 4 > maxBase || buildings.h[i] / 4 < height + 0.5) {
      continue;
    }
    const point = buildings.ring[buildings.r0[i]];
    if (!(Math.abs(buildings.px[point] - x) > 260 || Math.abs(buildings.py[point] - y) > 260) && isPointInBuilding(i, x, y)) {
      return true;
    }
  }
  return false;
};

export const isPointInRings = (rings, x, y) => {
  let inside = false;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
      if (ring[i + 1] > y != ring[j + 1] > y && x < ((ring[j] - ring[i]) * (y - ring[i + 1])) / (ring[j + 1] - ring[i + 1]) + ring[i]) {
        inside = !inside;
      }
    }
  }
  return inside;
};

/** площадь, ось, центр и полуразмеры контура */
export const ringMetrics = (ring) => {
  let doubleArea = 0;
  let perimeter = 0;
  let longest = 0;
  let axisAngle = 0;
  for (let i = 0; i < ring.length; i += 2) {
    const j = (i + 2) % ring.length;
    const dx = ring[j] - ring[i];
    const dy = ring[j + 1] - ring[i + 1];
    const edgeLength = vectorLength(dx, dy);
    doubleArea += ring[i] * ring[j + 1] - ring[j] * ring[i + 1];
    perimeter += edgeLength;
    if (edgeLength > longest) {
      longest = edgeLength;
      axisAngle = Math.atan2(dy, dx);
    }
  }
  const cos = Math.cos(axisAngle);
  const sin = Math.sin(axisAngle);
  let minU = 1000000000;
  let maxU = -1000000000;
  let minV = 1000000000;
  let maxV = -1000000000;
  for (let i = 0; i < ring.length; i += 2) {
    const u = ring[i] * cos + ring[i + 1] * sin;
    const v = ring[i + 1] * cos - ring[i] * sin;
    minU = Math.min(minU, u);
    maxU = Math.max(maxU, u);
    minV = Math.min(minV, v);
    maxV = Math.max(maxV, v);
  }
  const midU = (minU + maxU) / 2;
  const midV = (minV + maxV) / 2;
  return {
    A: Math.abs(doubleArea) / 2,
    w: Math.abs(doubleArea) / perimeter,
    a: axisAngle,
    c: cos,
    s: sin,
    x: midU * cos - midV * sin,
    y: midU * sin + midV * cos,
    hl: (maxU - minU) / 2,
    hw: (maxV - minV) / 2,
  };
};

export const pickStyleVariant = (style, metrics, height, roll, centerDistance, isLowOnly) =>
  style == 4
    ? !isLowOnly && ((metrics.A > 1800 && height < 17 && metrics.w > 9) || (metrics.A > 7000 && height < 25))
      ? 1
      : height >= 12 || isLowOnly
        ? 2
        : 3
    : style == 5
      ? roll < (centerDistance > 7000 ? 0.25 : centerDistance > 3500 ? 0.5 : 0.8)
        ? 1
        : metrics.A > 1500 && roll < 0.8
          ? 2
          : 3
      : style == 9
        ? 1 + ((roll * 2.99) | 0)
        : 0;

export const VARIANT_PALETTES = {
  41: [
    [214, 216, 216],
    [198, 200, 202],
    [226, 220, 208],
    [150, 156, 162],
    [128, 134, 142],
    [206, 192, 170],
  ],
  42: [
    [112, 118, 124],
    [150, 160, 168],
    [206, 208, 206],
    [186, 172, 154],
    [104, 106, 108],
    [216, 208, 196],
  ],
  43: [
    [222, 216, 204],
    [206, 208, 206],
    [196, 162, 126],
    [168, 172, 176],
    [214, 196, 160],
  ],
  51: brickWallColors,
  52: [
    [206, 210, 212],
    [188, 198, 206],
    [222, 222, 216],
    [164, 182, 198],
    [204, 194, 174],
  ],
  53: lightWallColors,
  71: [
    [150, 140, 128],
    [130, 120, 112],
    [160, 150, 130],
    [120, 128, 130],
    [146, 120, 108],
  ],
  72: [
    [206, 198, 180],
    [190, 186, 176],
    [170, 112, 90],
  ],
  70: [
    [150, 140, 128],
    [130, 120, 112],
    [160, 150, 130],
    [120, 128, 130],
  ],
  73: [
    [200, 202, 200],
    [112, 122, 132],
    [140, 90, 80],
    [104, 122, 108],
  ],
  75: [[214, 220, 220]],
  91: [
    [176, 150, 104],
    [126, 142, 124],
    [120, 136, 148],
    [140, 98, 66],
    [196, 176, 120],
    [92, 70, 54],
  ],
  92: [
    [220, 208, 184],
    [206, 182, 140],
    [226, 222, 212],
    [196, 190, 178],
  ],
  93: [
    [156, 112, 94],
    [178, 136, 108],
    [206, 186, 150],
  ],
};

/** повёрнутый параллелепипед без дна */
export const addBox = (mesh, centerX, centerY, baseY, angle, halfLength, halfWidth, height, color, material = 9) => {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const corners = [
    [-halfLength, -halfWidth],
    [halfLength, -halfWidth],
    [halfLength, halfWidth],
    [-halfLength, halfWidth],
  ].map(([along, across]) => [centerX + along * cos - across * sin, centerY + along * sin + across * cos]);
  for (let i = 0; i < 4; i++) {
    const start = corners[i];
    const end = corners[(i + 1) % 4];
    const sideLength = vectorLength(end[0] - start[0], end[1] - start[1]);
    const normal = [(end[1] - start[1]) / sideLength, 0, (end[0] - start[0]) / sideLength];
    mesh.quad(
      mesh.v(start[0], baseY, -start[1], material, ...normal, ...color),
      mesh.v(end[0], baseY, -end[1], material, ...normal, ...color),
      mesh.v(end[0], baseY + height, -end[1], material, ...normal, ...color),
      mesh.v(start[0], baseY + height, -start[1], material, ...normal, ...color),
    );
  }
  mesh.quad(...corners.map((corner) => mesh.v(corner[0], baseY + height, -corner[1], material, 0, 1, 0, ...color)));
};

export const addSoffit = (mesh, polygons, y, color) => {
  for (const polygon of polygons) {
    const firstIndex = mesh.I.length;
    triangulatePolygon(mesh, polygon, (x, py) => mesh.v(x, y, -py, 9, 0, -1, 0, ...color));
    for (let i = firstIndex; i < mesh.I.length; i += 3) {
      const swapped = mesh.I.a[i + 1];
      mesh.I.a[i + 1] = mesh.I.a[i + 2];
      mesh.I.a[i + 2] = swapped;
    }
  }
};

/** вид навеса: заправка, у путей или обычный */
export function describeCanopy(buildingIndex, rings, tile, metrics) {
  const buildings = workerCityState.workerCity.B;
  const trackSegments = [];
  for (const line of workerCityState.railwaysByTile.get(tile) || []) {
    for (let i = 0; i < line.length - 2; i += 2) {
      trackSegments.push(line[i], line[i + 1], line[i + 2], line[i + 3], 1.1, 0);
    }
  }
  const baseY = buildings.mh[buildingIndex] / 4;
  const outline = rings[0];
  const isLow = baseY < 3.6;
  let trackDistance = 99;
  for (let i = 0; i < outline.length; i += 2) {
    const j = (i + 2) % outline.length;
    for (const t of [0, 0.33, 0.67]) {
      const near = nearestRoad(
        trackSegments,
        outline[i] + (outline[j] - outline[i]) * t,
        outline[i + 1] + (outline[j + 1] - outline[i + 1]) * t,
        9,
      );
      if (near) {
        trackDistance = Math.min(trackDistance, near[0]);
      }
    }
  }
  const curbSegments = [];
  for (const line of workerCityState.pathsByTile.get(tile) || []) {
    if (line.t > 1) {
      for (let i = 0; i < line.p.length - 2; i += 2) {
        curbSegments.push(line.p[i], line.p[i + 1], line.p[i + 2], line.p[i + 3], line.t == 3 ? 2 : 1.5, 3);
      }
    }
  }
  const obstacles = curbSegments.concat(roadSegmentsAt(tile));
  const hasFuelBrand = (workerCityState.lampsByTile.get(tile) || []).some(
    (poi) =>
      vectorLength(poi[0] - metrics.x, poi[1] - metrics.y) < 45 &&
      /лукойл|газпром|роснефть|neste|shell|татнефть|птк|азс|teboil|линос|circle/i.test(poi[2]),
  );
  const isFuelStation =
    isLow &&
    trackDistance > 9 &&
    ((hasFuelBrand && metrics.A > 90 && metrics.A < 900) ||
      (metrics.A > 150 &&
        metrics.A < 620 &&
        metrics.w > 5.4 &&
        metrics.hl < metrics.hw * 3.4 &&
        !!nearestRoad(obstacles, metrics.x, metrics.y, metrics.hw + 3)));
  const roll = hash01(buildingSeed(buildingIndex), 1);
  const kind = isFuelStation ? 0 : trackDistance <= 9 && metrics.A > 90 ? 1 : 2;
  const taggedColor = buildings.bc[buildingIndex] && workerCityState.workerCity.pal[buildings.bc[buildingIndex] - 1];
  return kind == 0
    ? {
        k: kind,
        y0: 4.7,
        y1: 5.6,
        c:
          taggedColor ||
          pickAt(
            [
              [236, 238, 238],
              [186, 60, 50],
              [52, 96, 144],
              [226, 186, 70],
              [52, 120, 90],
            ],
            roll,
          ),
        st: 7,
        pw: 0.2,
        ps: 7.5,
        in: Math.max(1.6, Math.min(3.2, metrics.w * 0.36)),
        sg: obstacles.concat(trackSegments),
      }
    : kind == 1
      ? {
          k: kind,
          y0: isLow ? 3.9 : baseY,
          y1: isLow ? 4.2 : buildings.h[buildingIndex] / 4,
          c: taggedColor || [120, 130, 138],
          pw: 0.13,
          ps: 9,
          in: Math.max(0.5, metrics.w * 0.5),
          sg: obstacles.concat(trackSegments),
        }
      : {
          k: kind,
          y0: isLow ? (metrics.A < 45 ? 2.5 : 2.95) : baseY,
          y1: isLow ? (metrics.A < 45 ? 2.66 : 3.15) : buildings.h[buildingIndex] / 4,
          c:
            taggedColor ||
            pickAt(
              [
                [108, 114, 118],
                [86, 96, 104],
                [150, 152, 150],
                [104, 84, 68],
              ],
              roll,
            ),
          pw: metrics.A < 45 ? 0.05 : 0.1,
          ps: metrics.A < 45 ? 4 : 8,
          in: 0.3,
          sg: obstacles.concat(trackSegments),
        };
}

/** стойки навеса и колонки заправки */
export function addCanopySupports(mesh, rings, canopy, metrics, originX, originY) {
  const outline = rings[0];
  const pointCount = outline.length;
  const posts = [];
  let doubleArea = 0;
  for (let i = 0; i < pointCount; i += 2) {
    const j = (i + 2) % pointCount;
    doubleArea += outline[i] * outline[j + 1] - outline[j] * outline[i + 1];
  }
  const orientation = doubleArea > 0 ? 1 : -1;
  for (const clearance of [0.35, -9]) {
    for (let i = 0; i < pointCount; i += 2) {
      const j = (i + 2) % pointCount;
      const edgeLength = vectorLength(outline[j] - outline[i], outline[j + 1] - outline[i + 1]);
      if (edgeLength < Math.max(1.2, canopy.in * 1.6)) {
        continue;
      }
      const dirX = (outline[j] - outline[i]) / edgeLength;
      const dirY = (outline[j + 1] - outline[i + 1]) / edgeLength;
      const inset = Math.min(canopy.in, edgeLength * 0.45);
      const steps = Math.max(1, Math.round((edgeLength - 2 * inset) / canopy.ps));
      for (let k = 0; k <= steps && posts.length < 70; k++) {
        const along = inset + ((edgeLength - 2 * inset) * k) / steps;
        const x = outline[i] + dirX * along - dirY * orientation * canopy.in;
        const y = outline[i + 1] + dirY * along + dirX * orientation * canopy.in;
        if (!(
          !isPointInRings(rings, x, y) ||
          posts.some((post) => vectorLength(post[0] - x, post[1] - y) < (canopy.k ? Math.min(3, canopy.ps * 0.5) : 5.4)) ||
          (clearance > 0 && nearestRoad(canopy.sg, x, y, clearance))
        )) {
          posts.push([x, y]);
        }
      }
    }
    if (posts.length > 1) {
      break;
    }
  }
  const halfWidth = canopy.pw;
  const color = canopy.k ? [128, 132, 136] : [214, 216, 216];
  for (const [x, y] of posts) {
    addBox(mesh, x - originX, y - originY, 0, metrics.a, halfWidth, halfWidth, canopy.y0 + 0.03, color);
    if (canopy.k == 0 && !nearestRoad(canopy.sg, x, y, 0.9)) {
      addBox(mesh, x - originX, y - originY, 0, metrics.a, 2.1, 0.55, 0.2, [170, 168, 160]);
      for (const side of [-1, 1]) {
        addBox(
          mesh,
          x - originX + metrics.c * side * 1.25,
          y - originY + metrics.s * side * 1.25,
          0.2,
          metrics.a,
          0.36,
          0.24,
          1.5,
          [204, 206, 206],
        );
      }
    }
  }
}

/** отрезки дорог и соседние дома плитки для построек */
export const outbuildingContext = (tile) => {
  const buildings = workerCityState.workerCity.B;
  const first = buildings.t0[tile];
  const segments = roadSegmentsAt(tile);
  const boxes = [];
  for (const line of workerCityState.pathsByTile.get(tile) || []) {
    if (line.t > 1) {
      for (let i = 0; i < line.p.length - 2; i += 2) {
        segments.push(line.p[i], line.p[i + 1], line.p[i + 2], line.p[i + 3], 1.6, 3);
      }
    }
  }
  if (first >= 0) {
    for (let i = first; i < first + buildings.tn[tile]; i++) {
      if (buildings.mh[i] > 8) {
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
      boxes.push([minX, minY, maxX, maxY, outline, i]);
    }
  }
  return {
    D: segments,
    hit: (x, y, selfIndex) =>
      boxes.some((box) => box[5] != selfIndex && x > box[0] && x < box[2] && y > box[1] && y < box[3] && isPointInRings([box[4]], x, y)),
    mate: (metrics, selfIndex) =>
      boxes.some(
        (box) =>
          box[5] != selfIndex &&
          workerCityState.workerCity.B.st[box[5]] == 7 &&
          Math.abs((box[0] + box[2]) / 2 - metrics.x) < metrics.hl + 7 &&
          Math.abs((box[1] + box[3]) / 2 - metrics.y) < metrics.hl + 7,
      ),
  };
};

export const pickOutbuildingVariant = (buildingIndex, outline, metrics, height, roadSegments, context, centerDistance) => {
  const roll = hash01(buildingSeed(buildingIndex), 1);
  if (height > 6 && metrics.A > 120) {
    return 8;
  }
  if (height > 6 || height < 2.2 || metrics.A < 7) {
    return 0;
  }
  if (metrics.A > 4500 && metrics.w > 14 && centerDistance > 9000) {
    return 5;
  }
  if (metrics.A > 70 && metrics.w < 8.5) {
    return 1;
  }
  const road = nearestRoad(roadSegments, metrics.x, metrics.y, 18);
  return metrics.A < 30 && road && road[1] < 4 && roll < 0.6
    ? 3
    : context.mate(metrics, buildingIndex)
      ? 1
      : metrics.A < 90 && roll < 0.5
        ? 2
        : 1;
};

/** выбирает стены, где будут двери или ворота */
export function pickEntranceEdges(buildingIndex, style, variant, ring, metrics, roadSegments, context) {
  const doorEdges = new Set();
  const pointCount = ring.length;
  const edges = [];
  for (let i = 0; i < pointCount; i += 2) {
    const j = (i + 2) % pointCount;
    const dx = ring[j] - ring[i];
    const dy = ring[j + 1] - ring[i + 1];
    const edgeLength = vectorLength(dx, dy);
    if (edgeLength < 2.2) {
      continue;
    }
    const nx = dy / edgeLength;
    const ny = -dx / edgeLength;
    const midX = (ring[i] + ring[j]) / 2;
    const midY = (ring[i + 1] + ring[j + 1]) / 2;
    const clearanceAt = (offset, segments) => {
      const near = nearestRoad(segments, midX + nx * offset, midY + ny * offset, 40);
      return near ? Math.max(0, near[0]) : 40;
    };
    edges.push({
      i,
      L: edgeLength,
      nx,
      ny,
      mx: midX,
      my: midY,
      d: clearanceAt,
    });
  }
  if (!edges.length) {
    return doorEdges;
  }
  const longest = Math.max(...edges.map((edge) => edge.L));
  if (style == 7 && variant == 1 && metrics.A > 70) {
    const farSide = metrics.w * 1.05 + 2;
    for (const edge of edges) {
      if (!(
        edge.L < 5.5 ||
        (edge.L < longest * 0.3 && metrics.hl > metrics.hw * 1.8) ||
        context.hit(edge.mx + edge.nx * 2.2, edge.my + edge.ny * 2.2, buildingIndex) ||
        (metrics.w < 4.6 && edge.d(2, context.D) > edge.d(-farSide, context.D) + 1)
      )) {
        doorEdges.add(edge.i);
      }
    }
    return doorEdges;
  }
  let bestScore = 1000000000;
  let bestEdge = -1;
  for (const edge of edges) {
    let score;
    if (style == 7 && variant < 3) {
      if (edge.L > 9) {
        continue;
      }
      score =
        edge.d(2.5, context.D) +
        (context.hit(edge.mx + edge.nx * 2, edge.my + edge.ny * 2, buildingIndex) ? 1000 : 0) +
        (edge.L > longest * 0.85 && metrics.hl > metrics.hw * 1.25 ? 4 : 0);
    } else {
      score =
        edge.d(2, roadSegments) * 0.6 -
        edge.L * (style == 4 || style == 5 ? 1 : 2) +
        (context.hit(edge.mx + edge.nx * 3, edge.my + edge.ny * 3, buildingIndex) ? 60 : 0);
    }
    if (score < bestScore) {
      bestScore = score;
      bestEdge = edge.i;
    }
  }
  if (bestEdge >= 0) {
    doorEdges.add(bestEdge);
  }
  return doorEdges;
}

export const isRareFacade = (style, height, roll) => style == 0 && height > 12 && ((((roll * 255) | 0) / 255) * 61.7) % 1 < 0.016;

/** где на стене разместить эркеры */
export const pickBayWindows = (buildingIndex, edgeStart, width, height, style, ring, isCovered) => {
  if (
    style > 1 ||
    workerCityState.workerCity.B.bc[buildingIndex] ||
    width < 13 ||
    height < 14 ||
    height > 28 ||
    isRareFacade(style, height, hash01(buildingSeed(buildingIndex), 1)) ||
    hash01(buildingSeed(buildingIndex), 31) > (style ? 0.22 : 0.3)
  ) {
    return [];
  }
  const { nb: bays, bw: bayWidth } = facadeGrid(width, height, style, hash01(buildingSeed(buildingIndex), 1));
  const span = bays % 2 ? 1 : 2;
  const sideBay = Math.max(1, (bays * 0.2) | 0);
  const arches = (workerCityState.workerCity.B.arch.get(buildingIndex) || []).filter((arch) => arch[0] == edgeStart / 2);
  const j = (edgeStart + 2) % ring.length;
  const dirX = (ring[j] - ring[edgeStart]) / width;
  const dirY = (ring[j + 1] - ring[edgeStart + 1]) / width;
  const toBayWindows = (bayList) =>
    bayList
      .map((bay) => [bay * bayWidth, span * bayWidth, span])
      .filter(
        ([start, spanWidth]) =>
          !arches.some((arch) => arch[1] + 2.2 > start && arch[1] - 2.2 < start + spanWidth) &&
          ![-0.3, spanWidth / 2, spanWidth + 0.3].some((along) =>
            isCovered(ring[edgeStart] + dirX * (start + along) + dirY * 1.1, ring[edgeStart + 1] + dirY * (start + along) - dirX * 1.1),
          ),
      );
  const centered = [(bays - span) / 2];
  const paired = [sideBay, bays - sideBay - span];
  const isLong = width > 26 && bays > 8;
  return isLong && hash01(buildingSeed(buildingIndex), 33) < 0.6
    ? toBayWindows(paired)
    : ((found) => (found.length || !isLong ? found : toBayWindows(paired)))(toBayWindows(centered));
};

/** выходит ли стена на улицу или открытое место */
export const isStreetFacade = (ring, edgeStart, roadSegments) => {
  if (streetFrontKind(ring, edgeStart, roadSegments)) {
    return true;
  }
  const j = (edgeStart + 2) % ring.length;
  const midX = (ring[edgeStart] + ring[j]) / 2;
  const midY = (ring[edgeStart + 1] + ring[j + 1]) / 2;
  const edgeLength = vectorLength(ring[j] - ring[edgeStart], ring[j + 1] - ring[edgeStart + 1]) || 1;
  const normalX = (ring[j + 1] - ring[edgeStart + 1]) / edgeLength;
  const normalY = -(ring[j] - ring[edgeStart]) / edgeLength;
  const nearRoad = nearestRoad(roadSegments, midX + normalX * 2, midY + normalY * 2, 48);
  const fartherRoad = nearestRoad(roadSegments, midX + normalX * 8, midY + normalY * 8, 48);
  return !!nearRoad && !!fartherRoad && fartherRoad[0] < nearRoad[0] - 3;
};

export const hasPortico = (buildingIndex, style, width, grid) =>
  style == 1 && width > 19 && grid.nf > 4 && grid.nb > 5 && hash01(buildingSeed(buildingIndex), 51) < 0.6;

export const firstOfGroups = (entry) => (entry.g[0] || entry.g[1] || [-1])[0];

/** цвет стен дома по стилю, серии и кварталу */
export const wallColorOf = (buildingIndex, style, roll, isNewBuild) => {
  const buildings = workerCityState.workerCity.B;
  const facadeKind = facadeKindOf(buildingIndex);
  let color = buildings.bc[buildingIndex]
    ? workerCityState.workerCity.pal[buildings.bc[buildingIndex] - 1]
    : style == 0
      ? pickAt(warmWallColors, roll)
      : style == 1
        ? pickAt(mutedWallColors, roll)
        : style == 6
          ? isNewBuild
            ? [224, 216, 196]
            : pickAt(warmWallColors, roll)
          : style == 2
            ? pickAt(lightWallColors, roll)
            : style == 3
              ? pickAt(mixedWallColors, roll)
              : style == 8
                ? pickAt(brickWallColors, roll)
                : style == 5
                  ? pickAt([...brickWallColors, ...lightWallColors], roll)
                  : style == 7
                    ? pickAt(
                        [
                          [150, 140, 128],
                          [130, 120, 112],
                          [160, 150, 130],
                          [120, 128, 130],
                          [170, 120, 96],
                        ],
                        roll,
                      )
                    : style == 9
                      ? pickAt(
                          [
                            [200, 180, 140],
                            [160, 110, 80],
                            [210, 200, 184],
                            [140, 150, 130],
                            [184, 150, 110],
                          ],
                          roll,
                        )
                      : [150, 160, 168];
  if (facadeKind && !buildings.bc[buildingIndex]) {
    const districtRoll = districtRandom(buildingIndex, 2);
    const series = facadeKind == 7 && pickBuildingStyle(buildingIndex);
    color = series
      ? pickAt(
          accentColorsByStyle[series],
          hash01(
            Math.floor(buildings.px[buildings.ring[buildings.r0[buildingIndex]]] / 150) + series * 9,
            Math.floor(buildings.py[buildings.ring[buildings.r0[buildingIndex]]] / 150),
          ),
        )
      : pickAt(wallColorsByStyle[facadeKind], isNewBuild || roll < 0.55 ? districtRoll : (roll * 7) % 1);
    if (!isNewBuild) {
      const shade = (facadeKind == 7 ? 0.92 : 0.87) + 0.1 * hash01(buildingSeed(buildingIndex), 8);
      color = color.map((channel) => Math.min(250, channel * shade));
    }
  }
  return color;
};
