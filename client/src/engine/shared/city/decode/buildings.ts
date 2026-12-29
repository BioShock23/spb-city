import { TILE_COLUMNS, TILE_ROWS, hash01 } from '../grid.ts';
import type { CityPack } from './packed-streams.ts';

/** арка в доме: номер ребра, место на нём, вид */
export type Arch = [edge: number, offset: number, kind: number];

/** дома по колонкам: номер дома служит индексом */
export interface Buildings {
  count: number;
  heightQuarters: Uint16Array;
  baseHeightQuarters: Uint16Array;
  /** вид застройки: 0 старые дома, 1 сталинские, 2 хрущёвки и дальше по WALL_STYLES */
  style: Uint8Array;
  wallColorIndex: Uint16Array;
  roofColorIndex: Uint16Array;
  roofShape: Uint8Array;
  roofHeightQuarters: Uint16Array;
  flags: Uint8Array;
  pointX: Float32Array;
  pointY: Float32Array;
  /** первый контур дома, дальше идут дворы */
  firstRing: Uint32Array;
  /** первая точка контура */
  ring: Uint32Array;
  firstInTile: Int32Array;
  countInTile: Uint32Array;
  arch: Map<number, Arch[]>;
  noShops: Uint8Array;
  street: Uint16Array;
  houseNumberIndex: Int32Array;
  seed: Int32Array;
  /** название дома, читает только страница */
  name?: Map<number, number>;
  /** вид фасада, считается при первом обращении */
  facadeKind?: Uint8Array;
  /** соседи по стенам, считаются при первом обращении */
  kid?: Map<number, number[]>;
}

/** проезд во двор */
export interface Passage {
  w: number;
  path: number[];
  /** арки на обоих концах */
  g?: (ArchSpot | undefined)[];
}

/** арка на карте: дом, направление стены, место */
export type ArchSpot = [building: number, ux: number, uy: number, x: number, y: number];

/** контуры домов: первая точка от предыдущего дома, остальные от соседней точки */
const readOutlines = ({ openStream }: CityPack, buildings: Buildings) => {
  const buildingCount = buildings.count;
  const originStream = openStream('b_xy0');
  const ringSizeStream = openStream('b_n');
  const deltaStream = openStream('b_d');
  const pointCount = originStream.valueCount / 2 + deltaStream.valueCount / 2;
  buildings.pointX = new Float32Array(pointCount);
  buildings.pointY = new Float32Array(pointCount);
  buildings.firstRing = new Uint32Array(buildingCount + 1);
  const ringEnds: number[] = [];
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
  buildings.firstRing[buildingCount] = ringEnds.length;
  ringEnds.push(pointCursor);
  buildings.ring = Uint32Array.from(ringEnds);
};

/** разные высоты у старых домов, которым в данных досталась одна и та же */
const varyOldHouseHeights = (buildings: Buildings) => {
  const buildingCount = buildings.count;
  for (let building = 0; building < buildingCount; building++) {
    if (
      !buildings.style[building] &&
      !(buildings.flags[building] & 1) &&
      [52, 59, 67, 75, 83, 91, 98, 114].includes(buildings.heightQuarters[building])
    ) {
      buildings.heightQuarters[building] += (hash01(building, 9) * 6) | 0;
    }
  }
};

/** дома: свойства по колонкам и контуры */
export const readBuildings = (pack: CityPack) => {
  const { header, readColumn } = pack;
  const buildings = {
    count: header.nb,
    heightQuarters: readColumn('b_h', Uint16Array),
    baseHeightQuarters: readColumn('b_mh', Uint16Array),
    style: readColumn('b_st', Uint8Array),
    wallColorIndex: readColumn('b_bc', Uint16Array),
    roofColorIndex: readColumn('b_rc', Uint16Array),
    roofShape: readColumn('b_rs', Uint8Array),
    roofHeightQuarters: readColumn('b_rh', Uint16Array),
    flags: readColumn('b_fl', Uint8Array),
  } as Buildings;
  readOutlines(pack, buildings);
  varyOldHouseHeights(buildings);
  return buildings;
};

/** какие дома стоят в какой плитке */
export const readBuildingTiles = ({ openStream }: CityPack, buildings: Buildings) => {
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
};

/** арки в домах: ребро, место на нём и вид */
export const readArches = ({ header, openStream }: CityPack, buildings: Buildings) => {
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
};

/** проезды во дворы */
export const readPassages = ({ header, openStream }: CityPack) => {
  const passageStream = openStream('b_pas');
  const passages: Passage[] = [];
  for (let i = 0, x = 0, y = 0; i < header.npas; i++) {
    const isNarrow = passageStream.readUnsigned();
    const size = passageStream.readUnsigned();
    const points: number[] = [];
    for (let k = 0; k < size; k++) {
      x += passageStream.readSigned();
      y += passageStream.readSigned();
      points.push(x / 5, y / 5);
    }
    passages.push({
      w: isNarrow ? 2.4 : 3.6,
      path: points,
    });
  }
  return passages;
};

/** названия домов, нужны только воркеру */
export const readBuildingNames = ({ header, openStream }: CityPack, buildings: Buildings) => {
  const buildingNameStream = openStream('b_bname');
  buildings.name = new Map();
  for (let i = 0, buildingId = 0; i < header.nbn; i++) {
    buildingId += buildingNameStream.readUnsigned();
    buildings.name.set(buildingId, buildingNameStream.readUnsigned());
  }
};

/** улица и номер каждого дома */
export const readAddresses = ({ openStream }: CityPack, buildings: Buildings) => {
  const buildingCount = buildings.count;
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
};
