import { makeAreaPolygonClass } from '../binary-format.ts';
import type { CityPack } from './packed-streams.ts';

/** место с названием: x, y, название */
export type PointOfInterest = [x: number, y: number, name: string];

/** зелень или площадь */
export interface GreenPolygon {
  kind: number;
  hole: number;
  /** участок общего массива точек */
  a: number;
  b: number;
  readonly outline: Float32Array;
}

export type CityPaths = ReturnType<typeof readPaths>;

/** заведения и места с названиями */
export const readPointsOfInterest = ({ header, openStream, readLines }: CityPack) => {
  const poiStream = openStream('poi');
  const poiNames = readLines('pnames');
  const pointsOfInterest: PointOfInterest[] = [];
  for (let i = 0, x = 0, y = 0; i < header.npoi; i++) {
    const nameId = poiStream.readUnsigned();
    x += poiStream.readSigned();
    y += poiStream.readSigned();
    pointsOfInterest.push([x, y, poiNames[nameId]]);
  }
  return pointsOfInterest;
};

/** зелень и площади по плиткам */
export const readGreensByTile = ({ header, openStream }: CityPack) => {
  const areaStream = openStream('g_gt');
  const areaPointStream = openStream('g_gp');
  const areaPoints = new Float32Array(areaPointStream.valueCount);
  const AreaPolygon = makeAreaPolygonClass(areaPoints);
  const greensByTile = new Map<number, GreenPolygon[]>();
  let curX = 0;
  let curY = 0;
  let cursor = 0;
  for (let i = 0, tileId = 0; i < header.gt; i++) {
    tileId += areaStream.readUnsigned();
    let ringCount = areaStream.readUnsigned();
    const polygons: GreenPolygon[] = [];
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
    greensByTile.set(tileId, polygons);
  }
  return greensByTile;
};

/** пешеходные дорожки одним массивом точек */
export const readPaths = ({ header, openStream }: CityPack) => {
  const pathStream = openStream('g_pt');
  const pathPointStream = openStream('g_pp');
  const pathPoints = new Float32Array(pathPointStream.valueCount);
  const pathTypes = new Uint8Array(header.paths);
  const pathStarts = new Uint32Array(header.paths + 1);
  let curX = 0;
  let curY = 0;
  let cursor = 0;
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
  return {
    count: header.paths,
    types: pathTypes,
    a: pathStarts,
    coordinates: pathPoints,
  };
};
