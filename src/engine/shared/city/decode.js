import { cityEnabled } from '../driving/enabled.js';
import { roadNet, cityBytes } from '../driving/roads.js';
import { smoothRoads } from '../driving/road-surface.js';
import { fixRoadsAndWater } from './road-fixes.js';
import { addBridgeRoads } from '../landmarks/nevsky-bridge.js';
import { applyRoadProfiles } from './road-profiles.js';
import { TILE_COLUMNS, TILE_ROWS, hash01 } from './grid.js';
import {
  buildingOverrides,
  buildingPassages,
  clipPolygonByLine,
  flagShortWideRoads,
  isClearedSpot,
  makeAreaPolygonClass,
  paintedBuildings,
  removedWaterRings,
  roofBaseBuildings,
} from './binary-format.js';
import { indexArches, mergeCornerArches, splitEdgesBetweenArches } from './arches.js';

/** режет дом на три части, средняя с проездом */
function cutPassagesThroughBuildings(buildings) {
  const sourceIds = [];
  const partRings = [];
  const partSettings = [];
  for (const [buildingId, x, y, normalX, normalY, fromOffset, toOffset, clearance, facadeHeight] of buildingPassages) {
    const tileIndex = buildings.firstInTile.findIndex(
      (start, index) => start >= 0 && buildingId >= start && buildingId < start + buildings.countInTile[index],
    );
    const tileStart = buildings.firstInTile[tileIndex];
    const tileCount = buildings.countInTile[tileIndex];
    const newTileStart = buildings.count + sourceIds.length;
    for (let building = tileStart; building < tileStart + tileCount; building++) {
      const rings = [];
      for (let ringIndex = buildings.firstRing[building]; ringIndex < buildings.firstRing[building + 1]; ringIndex++) {
        const ring = [];
        for (let i = buildings.ring[ringIndex]; i < buildings.ring[ringIndex + 1]; i++) {
          ring.push(buildings.pointX[i], buildings.pointY[i]);
        }
        rings.push(ring);
      }
      const addPart = (rings, settings) => {
        sourceIds.push(building);
        partRings.push(rings);
        partSettings.push(settings);
      };
      if (building != buildingId) {
        addPart(rings);
      } else {
        const height = facadeHeight && facadeHeight * 4;
        addPart([clipPolygonByLine(rings[0], x, y, normalX, normalY, fromOffset, -1)], [0, height, 1]);
        addPart(
          [clipPolygonByLine(clipPolygonByLine(rings[0], x, y, normalX, normalY, fromOffset, 1), x, y, normalX, normalY, toOffset, -1)],
          [clearance * 4, height, 1],
        );
        addPart([clipPolygonByLine(rings[0], x, y, normalX, normalY, toOffset, 1)], [0, height]);
      }
    }
    buildings.firstInTile[tileIndex] = newTileStart;
    buildings.countInTile[tileIndex] = tileCount + 2;
  }
  const oldCount = buildings.count;
  const newCount = oldCount + sourceIds.length;
  const appendColumn = (field, extra) => {
    const column = buildings[field];
    const grown = new column.constructor(column.length + extra.length);
    grown.set(column);
    grown.set(extra, column.length);
    buildings[field] = grown;
  };
  for (const field of [
    'heightQuarters',
    'baseHeightQuarters',
    'style',
    'wallColorIndex',
    'roofColorIndex',
    'roofShape',
    'roofHeightQuarters',
    'flags',
    'noShops',
    'street',
    'houseNumberIndex',
  ]) {
    appendColumn(
      field,
      sourceIds.map((sourceId) => buildings[field][sourceId]),
    );
  }
  const seeds = (buildings.seed = new Int32Array(newCount));
  sourceIds.forEach((sourceId, partIndex) => {
    const settings = partSettings[partIndex];
    if (settings) {
      buildings.baseHeightQuarters[oldCount + partIndex] = settings[0];
      if (settings[1]) {
        buildings.heightQuarters[oldCount + partIndex] = settings[1];
      }
      if (settings[2]) {
        buildings.houseNumberIndex[oldCount + partIndex] = -1;
      }
      buildings.roofShape[oldCount + partIndex] = buildings.roofHeightQuarters[oldCount + partIndex] = 0;
      const firstPoint = buildings.ring[buildings.firstRing[sourceId]];
      seeds[oldCount + partIndex] =
        (Math.imul(Math.round(buildings.pointX[firstPoint] * 4), 73856093) ^
          Math.imul(Math.round(buildings.pointY[firstPoint] * 4), 19349663)) |
        1;
    }
    for (const sparseMap of [buildings.arch, buildings.name]) {
      if (sparseMap && sparseMap.has(sourceId)) {
        sparseMap.set(oldCount + partIndex, sparseMap.get(sourceId));
      }
    }
    buildings.houseNumberIndex[sourceId] = -1;
    buildings.heightQuarters[sourceId] = buildings.baseHeightQuarters[sourceId] = 0;
  });
  let pointTotal = buildings.pointX.length;
  const addedRingStarts = [];
  const addedRingEnds = [];
  const addedX = [];
  const addedY = [];
  for (const rings of partRings) {
    for (const ring of rings) {
      for (let i = 0; i < ring.length; i += 2) {
        addedX.push(ring[i]);
        addedY.push(ring[i + 1]);
      }
      pointTotal += ring.length / 2;
      addedRingEnds.push(pointTotal);
    }
    addedRingStarts.push(buildings.ring.length + addedRingEnds.length - 1);
  }
  appendColumn('pointX', addedX);
  appendColumn('pointY', addedY);
  appendColumn('ring', addedRingEnds);
  appendColumn('firstRing', addedRingStarts);
  buildings.count = newCount;
}

const roofBaseMask = new Uint8Array(4096);

for (const spot of roofBaseBuildings) {
  roofBaseMask[Math.floor(spot[1] - 0.3) & 4095] = roofBaseMask[Math.floor(spot[1] + 0.3) & 4095] = 1;
}

/** разбирает бинарный пакет города в дома, дороги, воду */
export function decodeCity(bytes, isPage) {
  const view = new DataView(bytes.buffer);
  const headerLength = view.getUint32(0, true);
  const header = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + headerLength)));
  const bodyStart = 4 + headerLength;
  const openStream = (key) => {
    const [offset, byteLength, count] = header.s[key];
    let cursor = bodyStart + offset;
    const reader = {
      valueCount: count,
      readUnsigned() {
        let byte = bytes[cursor++];
        if (byte < 128) {
          return byte;
        }
        let result = byte & 127;
        byte = bytes[cursor++];
        result |= (byte & 127) << 7;
        if (byte < 128 || ((byte = bytes[cursor++]), (result |= (byte & 127) << 14), byte < 128)) {
          return result;
        }
        let scale = 2097152;
        do {
          byte = bytes[cursor++];
          result += (byte & 127) * scale;
          scale *= 128;
        } while (byte > 127);
        return result;
      },
      readSigned() {
        const encoded = reader.readUnsigned();
        return encoded & 1 ? -(encoded + 1) / 2 : encoded / 2;
      },
    };
    return reader;
  };
  const readColumn = (key, ArrayType) => {
    const stream = openStream(key);
    const column = new ArrayType(stream.valueCount);
    for (let i = 0; i < stream.valueCount; i++) {
      column[i] = stream.readUnsigned();
    }
    return column;
  };
  const readLines = (key) => {
    const [offset, byteLength] = header.s[key];
    return new TextDecoder().decode(bytes.subarray(bodyStart + offset, bodyStart + offset + byteLength)).split(`
`);
  };
  const city = {
    header,
  };
  const buildingCount = header.nb;
  const originStream = openStream('b_xy0');
  const ringSizeStream = openStream('b_n');
  const deltaStream = openStream('b_d');
  const buildings = (city.buildings = {
    count: buildingCount,
    heightQuarters: readColumn('b_h', Uint16Array),
    baseHeightQuarters: readColumn('b_mh', Uint16Array),
    style: readColumn('b_st', Uint8Array),
    wallColorIndex: readColumn('b_bc', Uint16Array),
    roofColorIndex: readColumn('b_rc', Uint16Array),
    roofShape: readColumn('b_rs', Uint8Array),
    roofHeightQuarters: readColumn('b_rh', Uint16Array),
    flags: readColumn('b_fl', Uint8Array),
  });
  const pointCount = originStream.valueCount / 2 + deltaStream.valueCount / 2;
  buildings.pointX = new Float32Array(pointCount);
  buildings.pointY = new Float32Array(pointCount);
  buildings.firstRing = new Uint32Array(buildingCount + 1);
  const ringEnds = [];
  let pointCursor = 0;
  let curX = 0;
  let curY = 0;
  for (let building = 0; building < buildingCount; building++) {
    buildings.firstRing[building] = ringEnds.length;
    curX += originStream.readSigned();
    curY += originStream.readSigned();
    const holeCount = ringSizeStream.readUnsigned();
    for (let ringIndex = 0; ringIndex <= holeCount; ringIndex++) {
      let remaining = ringSizeStream.readUnsigned();
      let x = curX;
      let y = curY;
      ringEnds.push(pointCursor);
      if (ringIndex == 0) {
        buildings.pointX[pointCursor] = curX / 5;
        buildings.pointY[pointCursor++] = curY / 5;
        remaining--;
      }
      for (; remaining--;) {
        x += deltaStream.readSigned();
        y += deltaStream.readSigned();
        buildings.pointX[pointCursor] = x / 5;
        buildings.pointY[pointCursor++] = y / 5;
      }
    }
  }
  for (let building = 0; building < buildingCount; building++) {
    if (
      !buildings.style[building] &&
      !(buildings.flags[building] & 1) &&
      [52, 59, 67, 75, 83, 91, 98, 114].includes(buildings.heightQuarters[building])
    ) {
      buildings.heightQuarters[building] += (hash01(building, 9) * 6) | 0;
    }
  }
  buildings.firstRing[buildingCount] = ringEnds.length;
  ringEnds.push(pointCursor);
  buildings.ring = Uint32Array.from(ringEnds);
  for (let building = 0; building < buildingCount; building++) {
    const firstPoint = ringEnds[buildings.firstRing[building]];
    const x = buildings.pointX[firstPoint];
    const y = buildings.pointY[firstPoint];
    if (
      roofBaseMask[Math.floor(y) & 4095] &&
      roofBaseBuildings.some(
        (spot) =>
          Math.abs(spot[0] - x) < 0.3 && Math.abs(spot[1] - y) < 0.3 && (spot[2] && (buildings.baseHeightQuarters[building] = spot[2]), 1),
      )
    ) {
      buildings.heightQuarters[building] = buildings.baseHeightQuarters[building];
    }
  }
  buildings.noShops = new Uint8Array(buildingCount);
  const forBuildingAt = (x, y, apply) => {
    for (let building = 0; building < buildingCount; building++) {
      const firstPoint = ringEnds[buildings.firstRing[building]];
      if (Math.abs(buildings.pointX[firstPoint] - x) < 0.3 && Math.abs(buildings.pointY[firstPoint] - y) < 0.3) {
        apply(building);
      }
    }
  };
  for (const [x, y] of [...paintedBuildings[0].slice(1), [1860.6, 1045.2], [-226.4, 1591.4]]) {
    forBuildingAt(x, y, (building) => (buildings.noShops[building] = 1));
  }
  for (const [x, y, style] of [
    [1860.6, 1045.2, 4],
    [3874.8, -1601.2, 4],
    [302, 1390.6, 11],
    [332.6, 1300.4, 11],
    [315.2, 1385.2, 11],
    [322.4, 1467.4, 11],
    [-132.8, 1513.8, 11],
    [-71.8, 1559.4, 11],
    [-2666.6, 4558.8, 6],
  ]) {
    forBuildingAt(x, y, (building) => (buildings.style[building] = style));
  }
  city.palette = header.pal.slice();
  for (const [color, ...spots] of paintedBuildings) {
    city.palette.push(color);
    for (const [x, y] of spots) {
      for (let building = 0; building < buildingCount; building++) {
        const firstPoint = ringEnds[buildings.firstRing[building]];
        if (Math.abs(buildings.pointX[firstPoint] - x) < 0.3 && Math.abs(buildings.pointY[firstPoint] - y) < 0.3) {
          buildings.wallColorIndex[building] = city.palette.length;
        }
      }
    }
  }
  {
    const overrides = new Map();
    const xMask = new Uint8Array(4096);
    const spotKey = (x, y) => Math.round(x * 5) * 65536 + Math.round(y * 5);
    for (const override of buildingOverrides) {
      overrides.set(spotKey(override[0], override[1]), override);
      xMask[Math.round(override[0] * 5) & 4095] = 1;
    }
    for (let building = 0; building < buildingCount; building++) {
      const firstPoint = ringEnds[buildings.firstRing[building]];
      const x = buildings.pointX[firstPoint];
      if (!xMask[Math.round(x * 5) & 4095]) {
        continue;
      }
      const override = overrides.get(spotKey(x, buildings.pointY[firstPoint]));
      if (!override) {
        continue;
      }
      const [, , wallColor, heightFix, style, roofColor, isFlatRoof, hasNoRoofDetails] = override;
      const paletteIndex = (color) => {
        const found = city.palette.findIndex((entry) => entry[0] == color[0] && entry[1] == color[1] && entry[2] == color[2]);
        return found < 0 ? city.palette.push(color) : found + 1;
      };
      if (wallColor) {
        buildings.wallColorIndex[building] = paletteIndex(wallColor);
      }
      if (roofColor) {
        buildings.roofColorIndex[building] = paletteIndex(roofColor);
      }
      if (heightFix) {
        buildings.heightQuarters[building] = heightFix < 0 ? buildings.baseHeightQuarters[building] : heightFix * 4;
      }
      if (style >= 0) {
        buildings.style[building] = style;
      }
      if (style == 6) {
        buildings.noShops[building] = 1;
      }
      if (hasNoRoofDetails) {
        buildings.flags[building] |= buildings.noShops[building] = 1;
      }
      if (isFlatRoof) {
        buildings.roofShape[building] = buildings.roofHeightQuarters[building] = 0;
      }
    }
  }
  const tileStream = openStream('b_tile');
  buildings.firstInTile = new Int32Array(TILE_COLUMNS * TILE_ROWS).fill(-1);
  buildings.countInTile = new Uint32Array(TILE_COLUMNS * TILE_ROWS);
  for (let i = 0, tileId = 0, tileStart = 0; i < tileStream.valueCount; i += 2) {
    tileId += tileStream.readUnsigned();
    const tileCount = tileStream.readUnsigned();
    buildings.firstInTile[tileId] = tileStart;
    buildings.countInTile[tileId] = tileCount;
    tileStart += tileCount;
  }
  const archStream = openStream('b_arch');
  buildings.arch = new Map();
  for (let i = 0, buildingId = 0; i < header.narch; i++) {
    buildingId += archStream.readUnsigned();
    const edgeIndex = archStream.readUnsigned();
    const offset = archStream.readUnsigned();
    const archKind = archStream.readUnsigned();
    let arches = buildings.arch.get(buildingId);
    if (!arches) {
      buildings.arch.set(buildingId, (arches = []));
    }
    arches.push([edgeIndex, offset / 5, archKind]);
  }
  mergeCornerArches(buildings);
  splitEdgesBetweenArches(buildings);
  const passageStream = openStream('b_pas');
  city.passages = [];
  for (let i = 0, x = 0, y = 0; i < header.npas; i++) {
    const isNarrow = passageStream.readUnsigned();
    const size = passageStream.readUnsigned();
    const points = [];
    for (let k = 0; k < size; k++) {
      x += passageStream.readSigned();
      y += passageStream.readSigned();
      points.push(x / 5, y / 5);
    }
    city.passages.push({
      w: isNarrow ? 2.4 : 3.6,
      path: points,
    });
  }
  indexArches(city);
  const roadStream = openStream('g_rd');
  const roadPointStream = openStream('g_rp');
  const roadHeightStream = openStream('g_rz');
  city.roads = [];
  curX = curY = 0;
  for (let roadId = 0; roadId < header.roads; roadId++) {
    const flags = roadStream.readUnsigned();
    const width = roadStream.readUnsigned() / 2;
    const lanes = roadStream.readUnsigned();
    const nameId = roadStream.readUnsigned();
    const size = roadStream.readUnsigned();
    const hasHeights = roadStream.readUnsigned();
    const points = new Float32Array(size * 2);
    const heights = hasHeights ? new Float32Array(size) : null;
    for (let k = 0; k < size; k++) {
      curX += roadPointStream.readSigned();
      curY += roadPointStream.readSigned();
      points[k * 2] = curX / 4;
      points[k * 2 + 1] = curY / 4;
      if (hasHeights) {
        heights[k] = roadHeightStream.readUnsigned() / 5;
      }
    }
    city.roads.push({
      roadClass: flags & 7,
      isBridge: !!(flags & 8) || roadId == 16669 || roadId == 16677,
      isOneWay: !!(flags & 16),
      isOverWater: !!(flags & 32),
      w: width,
      laneCount: lanes,
      nameIndex: nameId,
      points,
      z: heights,
      index: roadId,
      edges: undefined,
      sidewalkOffsets: undefined,
    });
  }
  const readPolylines = (key, count, scale) => {
    const stream = openStream(key);
    const lines = [];
    let x = 0;
    let y = 0;
    for (let i = 0; i < count; i++) {
      const size = stream.readUnsigned();
      const points = new Float32Array(size * 2);
      for (let k = 0; k < size; k++) {
        x += stream.readSigned();
        y += stream.readSigned();
        points[k * 2] = x / scale;
        points[k * 2 + 1] = y / scale;
      }
      lines.push(points);
    }
    return lines;
  };
  city.tram = readPolylines('g_tr', header.tram, 4);
  city.rail = readPolylines('g_rl', header.rail, 4);
  const waterStream = openStream('g_wt');
  const waterPointStream = openStream('g_wp');
  city.waterByTile = new Map();
  curX = curY = 0;
  for (let i = 0, tileId = 0; i < header.wt; i++) {
    tileId += waterStream.readUnsigned();
    let ringCount = waterStream.readUnsigned();
    const polygons = [];
    for (; ringCount--;) {
      const packed = waterStream.readUnsigned();
      const size = packed >> 1;
      const points = new Float32Array(size * 2);
      const edges = new Uint8Array(size);
      for (let k = 0; k < size; k++) {
        curX += waterPointStream.readSigned();
        curY += waterPointStream.readSigned();
        points[k * 2] = curX / 4;
        points[k * 2 + 1] = curY / 4;
        edges[k] = waterStream.readUnsigned();
      }
      if (!removedWaterRings.has(points[0] + ',' + points[1])) {
        polygons.push({
          hole: packed & 1,
          outline: points,
          bankKinds: edges,
        });
      }
    }
    city.waterByTile.set(tileId, polygons);
  }
  fixRoadsAndWater(city);
  const waterLineStream = openStream('g_wl');
  city.waterLines = [];
  curX = curY = 0;
  for (let i = 0; i < header.wl; i++) {
    const nameId = waterLineStream.readUnsigned();
    const size = waterLineStream.readUnsigned();
    const points = [];
    for (let k = 0; k < size; k++) {
      curX += waterLineStream.readSigned();
      curY += waterLineStream.readSigned();
      points.push(curX * 4, curY * 4);
    }
    city.waterLines.push({
      nameIndex: nameId,
      points,
    });
  }
  const nodeStream = openStream('g_nd');
  city.streetNodes = [];
  curX = curY = 0;
  for (let i = 0; i < header.nd; i++) {
    const packed = nodeStream.readUnsigned();
    curX += nodeStream.readSigned();
    curY += nodeStream.readSigned();
    if (!((packed & 7) > 4 && isClearedSpot(curX / 2, curY / 2))) {
      city.streetNodes.push([packed & 7, curX / 2, curY / 2, packed >> 3]);
    }
  }
  if (isPage) {
    const poiStream = openStream('poi');
    const poiNames = readLines('pnames');
    city.pointsOfInterest = [];
    for (let i = 0, x = 0, y = 0; i < header.npoi; i++) {
      const nameId = poiStream.readUnsigned();
      x += poiStream.readSigned();
      y += poiStream.readSigned();
      city.pointsOfInterest.push([x, y, poiNames[nameId]]);
    }
    const areaStream = openStream('g_gt');
    const areaPointStream = openStream('g_gp');
    const areaPoints = new Float32Array(areaPointStream.valueCount);
    const AreaPolygon = makeAreaPolygonClass(areaPoints);
    city.greensByTile = new Map();
    curX = curY = 0;
    let cursor = 0;
    for (let i = 0, tileId = 0; i < header.gt; i++) {
      tileId += areaStream.readUnsigned();
      let ringCount = areaStream.readUnsigned();
      const polygons = [];
      for (; ringCount--;) {
        const packed = areaStream.readUnsigned();
        const size = packed >> 4;
        const from = cursor;
        for (let k = 0; k < size; k++) {
          curX += areaPointStream.readSigned();
          curY += areaPointStream.readSigned();
          areaPoints[cursor++] = curX / 2;
          areaPoints[cursor++] = curY / 2;
        }
        polygons.push(new AreaPolygon(packed & 7, packed & 8, from, cursor));
      }
      city.greensByTile.set(tileId, polygons);
    }
    const pathStream = openStream('g_pt');
    const pathPointStream = openStream('g_pp');
    const pathPoints = new Float32Array(pathPointStream.valueCount);
    const pathTypes = new Uint8Array(header.paths);
    const pathStarts = new Uint32Array(header.paths + 1);
    city.paths = {
      count: header.paths,
      types: pathTypes,
      a: pathStarts,
      coordinates: pathPoints,
    };
    curX = curY = cursor = 0;
    for (let i = 0; i < header.paths; i++) {
      const packed = pathStream.readUnsigned();
      const size = packed >> 2;
      const from = cursor;
      for (let k = 0; k < size; k++) {
        curX += pathPointStream.readSigned();
        curY += pathPointStream.readSigned();
        pathPoints[cursor++] = curX / 2;
        pathPoints[cursor++] = curY / 2;
      }
      pathTypes[i] = packed & 3;
      pathStarts[i] = from;
      pathStarts[i + 1] = cursor;
    }
  } else {
    const buildingNameStream = openStream('b_bname');
    buildings.name = new Map();
    for (let i = 0, buildingId = 0; i < header.nbn; i++) {
      buildingId += buildingNameStream.readUnsigned();
      buildings.name.set(buildingId, buildingNameStream.readUnsigned());
    }
  }
  city.names = readLines('names');
  city.nums = readLines('nums');
  const streetStream = openStream('b_street');
  buildings.street = new Uint16Array(buildingCount);
  buildings.houseNumberIndex = new Int32Array(buildingCount).fill(-1);
  for (let building = 0, streetId = 0, addressIndex = 0; building < buildingCount; building++) {
    streetId += streetStream.readSigned();
    buildings.street[building] = streetId;
    if (streetId) {
      buildings.houseNumberIndex[building] = addressIndex++;
    }
  }
  for (const [streetName, minX, minY, maxX, maxY, minHeight] of [
    ['Московский проспект', 30, -10100, 420, -3400, 14],
    ['проспект Стачек', -3450, -8200, -2900, -6900, 14],
    ['Ивановская улица', 6500, -7520, 7300, -7000, 14],
    ['Среднеохтинский проспект', 5350, 500, 5600, 2300, 14],
  ]) {
    const streetId = city.names.indexOf(streetName) + 1;
    for (let building = 0; building < buildingCount; building++) {
      if (
        streetId &&
        buildings.street[building] == streetId &&
        buildings.style[building] == 2 &&
        buildings.heightQuarters[building] >= minHeight * 4 &&
        buildings.heightQuarters[building] < 120
      ) {
        const firstPoint = buildings.ring[buildings.firstRing[building]];
        const x = buildings.pointX[firstPoint];
        const y = buildings.pointY[firstPoint];
        if (x > minX && x < maxX && y > minY && y < maxY) {
          buildings.style[building] = 1;
        }
      }
    }
  }
  cutPassagesThroughBuildings(buildings);
  for (const [roadId, patchedCoords] of [
    [997, [-13333, -14216.4, -13334, -14216.6, , , , , , , , , , , , , -13378.5, -14222.4, -13379.5, -14222.6]],
    [1620, []],
  ]) {
    const road = city.roads[roadId];
    patchedCoords.forEach((coord, index) => (road.points[index] = coord));
    road.z.fill(5.7);
  }
  addBridgeRoads(city);
  applyRoadProfiles(city);
  if (cityEnabled && bytes.length > cityBytes) roadNet.attach(city.roads, bytes.subarray(cityBytes));
  flagShortWideRoads(city.roads);
  if (cityEnabled) smoothRoads(city.roads);
  return city;
}
