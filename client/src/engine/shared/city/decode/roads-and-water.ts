// @ts-nocheck
import { isClearedSpot, removedWaterRings } from '../binary-format.ts';

/** дороги с шириной, полосами и высотами мостов */
export const readRoads = ({ header, openStream }) => {
  const roadStream = openStream('g_rd');
  const roadPointStream = openStream('g_rp');
  const roadHeightStream = openStream('g_rz');
  const roads = [];
  let curX = 0;
  let curY = 0;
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
    roads.push({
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
  return roads;
};

/** ломаные трамвайных и железных путей */
export const readPolylines = ({ openStream }, key: string, count: number, scale: number) => {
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

/** вода по плиткам: многоугольники с видом берега у каждого ребра */
export const readWaterByTile = ({ header, openStream }) => {
  const waterStream = openStream('g_wt');
  const waterPointStream = openStream('g_wp');
  const waterByTile = new Map();
  let curX = 0;
  let curY = 0;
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
    waterByTile.set(tileId, polygons);
  }
  return waterByTile;
};

/** оси рек и каналов с названиями */
export const readWaterLines = ({ header, openStream }) => {
  const waterLineStream = openStream('g_wl');
  const waterLines = [];
  let curX = 0;
  let curY = 0;
  for (let i = 0; i < header.wl; i++) {
    const nameId = waterLineStream.readUnsigned();
    const size = waterLineStream.readUnsigned();
    const points = [];
    for (let k = 0; k < size; k++) {
      curX += waterLineStream.readSigned();
      curY += waterLineStream.readSigned();
      points.push(curX * 4, curY * 4);
    }
    waterLines.push({
      nameIndex: nameId,
      points,
    });
  }
  return waterLines;
};

/** точки на улицах: вид, место и число при точке */
export const readStreetNodes = ({ header, openStream }) => {
  const nodeStream = openStream('g_nd');
  const streetNodes = [];
  let curX = 0;
  let curY = 0;
  for (let i = 0; i < header.nd; i++) {
    const packed = nodeStream.readUnsigned();
    curX += nodeStream.readSigned();
    curY += nodeStream.readSigned();
    if (!((packed & 7) > 4 && isClearedSpot(curX / 2, curY / 2))) {
      streetNodes.push([packed & 7, curX / 2, curY / 2, packed >> 3]);
    }
  }
  return streetNodes;
};
