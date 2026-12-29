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
    const tileIndex = buildings.t0.findIndex(
      (start, index) => start >= 0 && buildingId >= start && buildingId < start + buildings.tn[index],
    );
    const tileStart = buildings.t0[tileIndex];
    const tileCount = buildings.tn[tileIndex];
    const newTileStart = buildings.n + sourceIds.length;
    for (let building = tileStart; building < tileStart + tileCount; building++) {
      const rings = [];
      for (let ringIndex = buildings.r0[building]; ringIndex < buildings.r0[building + 1]; ringIndex++) {
        const ring = [];
        for (let i = buildings.ring[ringIndex]; i < buildings.ring[ringIndex + 1]; i++) {
          ring.push(buildings.px[i], buildings.py[i]);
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
    buildings.t0[tileIndex] = newTileStart;
    buildings.tn[tileIndex] = tileCount + 2;
  }
  const oldCount = buildings.n;
  const newCount = oldCount + sourceIds.length;
  const appendColumn = (field, extra) => {
    const column = buildings[field];
    const grown = new column.constructor(column.length + extra.length);
    grown.set(column);
    grown.set(extra, column.length);
    buildings[field] = grown;
  };
  for (const field of ['h', 'mh', 'st', 'bc', 'rc', 'rs', 'rh', 'fl', 'ns', 'street', 'num']) {
    appendColumn(
      field,
      sourceIds.map((sourceId) => buildings[field][sourceId]),
    );
  }
  const seeds = (buildings.sd = new Int32Array(newCount));
  sourceIds.forEach((sourceId, partIndex) => {
    const settings = partSettings[partIndex];
    if (settings) {
      buildings.mh[oldCount + partIndex] = settings[0];
      if (settings[1]) {
        buildings.h[oldCount + partIndex] = settings[1];
      }
      if (settings[2]) {
        buildings.num[oldCount + partIndex] = -1;
      }
      buildings.rs[oldCount + partIndex] = buildings.rh[oldCount + partIndex] = 0;
      const firstPoint = buildings.ring[buildings.r0[sourceId]];
      seeds[oldCount + partIndex] =
        (Math.imul(Math.round(buildings.px[firstPoint] * 4), 73856093) ^ Math.imul(Math.round(buildings.py[firstPoint] * 4), 19349663)) | 1;
    }
    for (const sparseMap of [buildings.arch, buildings.name]) {
      if (sparseMap && sparseMap.has(sourceId)) {
        sparseMap.set(oldCount + partIndex, sparseMap.get(sourceId));
      }
    }
    buildings.num[sourceId] = -1;
    buildings.h[sourceId] = buildings.mh[sourceId] = 0;
  });
  let pointTotal = buildings.px.length;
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
  appendColumn('px', addedX);
  appendColumn('py', addedY);
  appendColumn('ring', addedRingEnds);
  appendColumn('r0', addedRingStarts);
  buildings.n = newCount;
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
      n: count,
      u() {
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
      i() {
        const encoded = reader.u();
        return encoded & 1 ? -(encoded + 1) / 2 : encoded / 2;
      },
    };
    return reader;
  };
  const readColumn = (key, ArrayType) => {
    const stream = openStream(key);
    const column = new ArrayType(stream.n);
    for (let i = 0; i < stream.n; i++) {
      column[i] = stream.u();
    }
    return column;
  };
  const readLines = (key) => {
    const [offset, byteLength] = header.s[key];
    return new TextDecoder().decode(bytes.subarray(bodyStart + offset, bodyStart + offset + byteLength)).split(`
`);
  };
  const city = {
    H: header,
  };
  const buildingCount = header.nb;
  const originStream = openStream('b_xy0');
  const ringSizeStream = openStream('b_n');
  const deltaStream = openStream('b_d');
  const buildings = (city.B = {
    n: buildingCount,
    h: readColumn('b_h', Uint16Array),
    mh: readColumn('b_mh', Uint16Array),
    st: readColumn('b_st', Uint8Array),
    bc: readColumn('b_bc', Uint16Array),
    rc: readColumn('b_rc', Uint16Array),
    rs: readColumn('b_rs', Uint8Array),
    rh: readColumn('b_rh', Uint16Array),
    fl: readColumn('b_fl', Uint8Array),
  });
  const pointCount = originStream.n / 2 + deltaStream.n / 2;
  buildings.px = new Float32Array(pointCount);
  buildings.py = new Float32Array(pointCount);
  buildings.r0 = new Uint32Array(buildingCount + 1);
  const ringEnds = [];
  let pointCursor = 0;
  let curX = 0;
  let curY = 0;
  for (let building = 0; building < buildingCount; building++) {
    buildings.r0[building] = ringEnds.length;
    curX += originStream.i();
    curY += originStream.i();
    const holeCount = ringSizeStream.u();
    for (let ringIndex = 0; ringIndex <= holeCount; ringIndex++) {
      let remaining = ringSizeStream.u();
      let x = curX;
      let y = curY;
      ringEnds.push(pointCursor);
      if (ringIndex == 0) {
        buildings.px[pointCursor] = curX / 5;
        buildings.py[pointCursor++] = curY / 5;
        remaining--;
      }
      for (; remaining--;) {
        x += deltaStream.i();
        y += deltaStream.i();
        buildings.px[pointCursor] = x / 5;
        buildings.py[pointCursor++] = y / 5;
      }
    }
  }
  for (let building = 0; building < buildingCount; building++) {
    if (!buildings.st[building] && !(buildings.fl[building] & 1) && [52, 59, 67, 75, 83, 91, 98, 114].includes(buildings.h[building])) {
      buildings.h[building] += (hash01(building, 9) * 6) | 0;
    }
  }
  buildings.r0[buildingCount] = ringEnds.length;
  ringEnds.push(pointCursor);
  buildings.ring = Uint32Array.from(ringEnds);
  for (let building = 0; building < buildingCount; building++) {
    const firstPoint = ringEnds[buildings.r0[building]];
    const x = buildings.px[firstPoint];
    const y = buildings.py[firstPoint];
    if (
      roofBaseMask[Math.floor(y) & 4095] &&
      roofBaseBuildings.some(
        (spot) => Math.abs(spot[0] - x) < 0.3 && Math.abs(spot[1] - y) < 0.3 && (spot[2] && (buildings.mh[building] = spot[2]), 1),
      )
    ) {
      buildings.h[building] = buildings.mh[building];
    }
  }
  buildings.ns = new Uint8Array(buildingCount);
  const forBuildingAt = (x, y, apply) => {
    for (let building = 0; building < buildingCount; building++) {
      const firstPoint = ringEnds[buildings.r0[building]];
      if (Math.abs(buildings.px[firstPoint] - x) < 0.3 && Math.abs(buildings.py[firstPoint] - y) < 0.3) {
        apply(building);
      }
    }
  };
  for (const [x, y] of [...paintedBuildings[0].slice(1), [1860.6, 1045.2], [-226.4, 1591.4]]) {
    forBuildingAt(x, y, (building) => (buildings.ns[building] = 1));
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
    forBuildingAt(x, y, (building) => (buildings.st[building] = style));
  }
  city.pal = header.pal.slice();
  for (const [color, ...spots] of paintedBuildings) {
    city.pal.push(color);
    for (const [x, y] of spots) {
      for (let building = 0; building < buildingCount; building++) {
        const firstPoint = ringEnds[buildings.r0[building]];
        if (Math.abs(buildings.px[firstPoint] - x) < 0.3 && Math.abs(buildings.py[firstPoint] - y) < 0.3) {
          buildings.bc[building] = city.pal.length;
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
      const firstPoint = ringEnds[buildings.r0[building]];
      const x = buildings.px[firstPoint];
      if (!xMask[Math.round(x * 5) & 4095]) {
        continue;
      }
      const override = overrides.get(spotKey(x, buildings.py[firstPoint]));
      if (!override) {
        continue;
      }
      const [, , wallColor, heightFix, style, roofColor, isFlatRoof, hasNoRoofDetails] = override;
      const paletteIndex = (color) => {
        const found = city.pal.findIndex((entry) => entry[0] == color[0] && entry[1] == color[1] && entry[2] == color[2]);
        return found < 0 ? city.pal.push(color) : found + 1;
      };
      if (wallColor) {
        buildings.bc[building] = paletteIndex(wallColor);
      }
      if (roofColor) {
        buildings.rc[building] = paletteIndex(roofColor);
      }
      if (heightFix) {
        buildings.h[building] = heightFix < 0 ? buildings.mh[building] : heightFix * 4;
      }
      if (style >= 0) {
        buildings.st[building] = style;
      }
      if (style == 6) {
        buildings.ns[building] = 1;
      }
      if (hasNoRoofDetails) {
        buildings.fl[building] |= buildings.ns[building] = 1;
      }
      if (isFlatRoof) {
        buildings.rs[building] = buildings.rh[building] = 0;
      }
    }
  }
  const tileStream = openStream('b_tile');
  buildings.t0 = new Int32Array(TILE_COLUMNS * TILE_ROWS).fill(-1);
  buildings.tn = new Uint32Array(TILE_COLUMNS * TILE_ROWS);
  for (let i = 0, tileId = 0, tileStart = 0; i < tileStream.n; i += 2) {
    tileId += tileStream.u();
    const tileCount = tileStream.u();
    buildings.t0[tileId] = tileStart;
    buildings.tn[tileId] = tileCount;
    tileStart += tileCount;
  }
  const archStream = openStream('b_arch');
  buildings.arch = new Map();
  for (let i = 0, buildingId = 0; i < header.narch; i++) {
    buildingId += archStream.u();
    const edgeIndex = archStream.u();
    const offset = archStream.u();
    const archKind = archStream.u();
    let arches = buildings.arch.get(buildingId);
    if (!arches) {
      buildings.arch.set(buildingId, (arches = []));
    }
    arches.push([edgeIndex, offset / 5, archKind]);
  }
  mergeCornerArches(buildings);
  splitEdgesBetweenArches(buildings);
  const passageStream = openStream('b_pas');
  city.pas = [];
  for (let i = 0, x = 0, y = 0; i < header.npas; i++) {
    const isNarrow = passageStream.u();
    const size = passageStream.u();
    const points = [];
    for (let k = 0; k < size; k++) {
      x += passageStream.i();
      y += passageStream.i();
      points.push(x / 5, y / 5);
    }
    city.pas.push({
      w: isNarrow ? 2.4 : 3.6,
      p: points,
    });
  }
  indexArches(city);
  const roadStream = openStream('g_rd');
  const roadPointStream = openStream('g_rp');
  const roadHeightStream = openStream('g_rz');
  city.R = [];
  curX = curY = 0;
  for (let roadId = 0; roadId < header.roads; roadId++) {
    const flags = roadStream.u();
    const width = roadStream.u() / 2;
    const lanes = roadStream.u();
    const nameId = roadStream.u();
    const size = roadStream.u();
    const hasHeights = roadStream.u();
    const points = new Float32Array(size * 2);
    const heights = hasHeights ? new Float32Array(size) : null;
    for (let k = 0; k < size; k++) {
      curX += roadPointStream.i();
      curY += roadPointStream.i();
      points[k * 2] = curX / 4;
      points[k * 2 + 1] = curY / 4;
      if (hasHeights) {
        heights[k] = roadHeightStream.u() / 5;
      }
    }
    city.R.push({
      c: flags & 7,
      br: !!(flags & 8) || roadId == 16669 || roadId == 16677,
      ow: !!(flags & 16),
      wat: !!(flags & 32),
      w: width,
      L: lanes,
      nm: nameId,
      p: points,
      z: heights,
      i: roadId,
      ed: undefined,
      rm: undefined,
    });
  }
  const readPolylines = (key, count, scale) => {
    const stream = openStream(key);
    const lines = [];
    let x = 0;
    let y = 0;
    for (let i = 0; i < count; i++) {
      const size = stream.u();
      const points = new Float32Array(size * 2);
      for (let k = 0; k < size; k++) {
        x += stream.i();
        y += stream.i();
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
  city.W = new Map();
  curX = curY = 0;
  for (let i = 0, tileId = 0; i < header.wt; i++) {
    tileId += waterStream.u();
    let ringCount = waterStream.u();
    const polygons = [];
    for (; ringCount--;) {
      const packed = waterStream.u();
      const size = packed >> 1;
      const points = new Float32Array(size * 2);
      const edges = new Uint8Array(size);
      for (let k = 0; k < size; k++) {
        curX += waterPointStream.i();
        curY += waterPointStream.i();
        points[k * 2] = curX / 4;
        points[k * 2 + 1] = curY / 4;
        edges[k] = waterStream.u();
      }
      if (!removedWaterRings.has(points[0] + ',' + points[1])) {
        polygons.push({
          hole: packed & 1,
          p: points,
          e: edges,
        });
      }
    }
    city.W.set(tileId, polygons);
  }
  fixRoadsAndWater(city);
  const waterLineStream = openStream('g_wl');
  city.WL = [];
  curX = curY = 0;
  for (let i = 0; i < header.wl; i++) {
    const nameId = waterLineStream.u();
    const size = waterLineStream.u();
    const points = [];
    for (let k = 0; k < size; k++) {
      curX += waterLineStream.i();
      curY += waterLineStream.i();
      points.push(curX * 4, curY * 4);
    }
    city.WL.push({
      nm: nameId,
      p: points,
    });
  }
  const nodeStream = openStream('g_nd');
  city.N = [];
  curX = curY = 0;
  for (let i = 0; i < header.nd; i++) {
    const packed = nodeStream.u();
    curX += nodeStream.i();
    curY += nodeStream.i();
    if (!((packed & 7) > 4 && isClearedSpot(curX / 2, curY / 2))) {
      city.N.push([packed & 7, curX / 2, curY / 2, packed >> 3]);
    }
  }
  if (isPage) {
    const poiStream = openStream('poi');
    const poiNames = readLines('pnames');
    city.S = [];
    for (let i = 0, x = 0, y = 0; i < header.npoi; i++) {
      const nameId = poiStream.u();
      x += poiStream.i();
      y += poiStream.i();
      city.S.push([x, y, poiNames[nameId]]);
    }
    const areaStream = openStream('g_gt');
    const areaPointStream = openStream('g_gp');
    const areaPoints = new Float32Array(areaPointStream.n);
    const AreaPolygon = makeAreaPolygonClass(areaPoints);
    city.G = new Map();
    curX = curY = 0;
    let cursor = 0;
    for (let i = 0, tileId = 0; i < header.gt; i++) {
      tileId += areaStream.u();
      let ringCount = areaStream.u();
      const polygons = [];
      for (; ringCount--;) {
        const packed = areaStream.u();
        const size = packed >> 4;
        const from = cursor;
        for (let k = 0; k < size; k++) {
          curX += areaPointStream.i();
          curY += areaPointStream.i();
          areaPoints[cursor++] = curX / 2;
          areaPoints[cursor++] = curY / 2;
        }
        polygons.push(new AreaPolygon(packed & 7, packed & 8, from, cursor));
      }
      city.G.set(tileId, polygons);
    }
    const pathStream = openStream('g_pt');
    const pathPointStream = openStream('g_pp');
    const pathPoints = new Float32Array(pathPointStream.n);
    const pathTypes = new Uint8Array(header.paths);
    const pathStarts = new Uint32Array(header.paths + 1);
    city.P = {
      n: header.paths,
      t: pathTypes,
      a: pathStarts,
      f: pathPoints,
    };
    curX = curY = cursor = 0;
    for (let i = 0; i < header.paths; i++) {
      const packed = pathStream.u();
      const size = packed >> 2;
      const from = cursor;
      for (let k = 0; k < size; k++) {
        curX += pathPointStream.i();
        curY += pathPointStream.i();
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
      buildingId += buildingNameStream.u();
      buildings.name.set(buildingId, buildingNameStream.u());
    }
  }
  city.names = readLines('names');
  city.nums = readLines('nums');
  const streetStream = openStream('b_street');
  buildings.street = new Uint16Array(buildingCount);
  buildings.num = new Int32Array(buildingCount).fill(-1);
  for (let building = 0, streetId = 0, addressIndex = 0; building < buildingCount; building++) {
    streetId += streetStream.i();
    buildings.street[building] = streetId;
    if (streetId) {
      buildings.num[building] = addressIndex++;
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
        buildings.st[building] == 2 &&
        buildings.h[building] >= minHeight * 4 &&
        buildings.h[building] < 120
      ) {
        const firstPoint = buildings.ring[buildings.r0[building]];
        const x = buildings.px[firstPoint];
        const y = buildings.py[firstPoint];
        if (x > minX && x < maxX && y > minY && y < maxY) {
          buildings.st[building] = 1;
        }
      }
    }
  }
  cutPassagesThroughBuildings(buildings);
  for (const [roadId, patchedCoords] of [
    [997, [-13333, -14216.4, -13334, -14216.6, , , , , , , , , , , , , -13378.5, -14222.4, -13379.5, -14222.6]],
    [1620, []],
  ]) {
    const road = city.R[roadId];
    patchedCoords.forEach((coord, index) => (road.p[index] = coord));
    road.z.fill(5.7);
  }
  addBridgeRoads(city);
  applyRoadProfiles(city);
  if (cityEnabled && bytes.length > cityBytes) roadNet.attach(city.R, bytes.subarray(cityBytes));
  flagShortWideRoads(city.R);
  if (cityEnabled) smoothRoads(city.R);
  return city;
}
