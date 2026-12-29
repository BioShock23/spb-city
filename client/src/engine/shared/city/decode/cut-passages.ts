// @ts-nocheck
import { buildingPassages, clipPolygonByLine } from '../binary-format.ts';

/** дома с проездом режет на три части, средняя с проездом: возвращает части и их высоты */
const splitBuildingsWithPassages = (buildings) => {
  const sourceIds = [];
  const partRings = [];
  const partSettings = [];
  for (const [buildingId, x, y, normalX, normalY, fromOffset, toOffset, clearance, facadeHeight] of buildingPassages) {
    const tileIndex = buildings.firstInTile.findIndex(
      (start: number, index: number) => start >= 0 && buildingId >= start && buildingId < start + buildings.countInTile[index],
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
      const addPart = (rings, settings?) => {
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
  return { sourceIds, partRings, partSettings };
};

/** дописывает значения в конец колонки */
const appendColumn = (buildings, field: string, extra) => {
  const column = buildings[field];
  const grown = new column.constructor(column.length + extra.length);
  grown.set(column);
  grown.set(extra, column.length);
  buildings[field] = grown;
};

/** копирует свойства исходных домов и ставит частям свои высоты, исходный дом опускает до нуля */
const appendPartProperties = (buildings, sourceIds, partSettings) => {
  const oldCount = buildings.count;
  const newCount = oldCount + sourceIds.length;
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
      buildings,
      field,
      sourceIds.map((sourceId: number) => buildings[field][sourceId]),
    );
  }
  const seeds = (buildings.seed = new Int32Array(newCount));
  sourceIds.forEach((sourceId: number, partIndex: number) => {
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
};

/** дописывает контуры частей */
const appendPartRings = (buildings, partRings) => {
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
  appendColumn(buildings, 'pointX', addedX);
  appendColumn(buildings, 'pointY', addedY);
  appendColumn(buildings, 'ring', addedRingEnds);
  appendColumn(buildings, 'firstRing', addedRingStarts);
};

/** прорезает проезды в домах: новые части встают в конец списка домов */
export const cutPassagesThroughBuildings = (buildings) => {
  const { sourceIds, partRings, partSettings } = splitBuildingsWithPassages(buildings);
  appendPartProperties(buildings, sourceIds, partSettings);
  appendPartRings(buildings, partRings);
  buildings.count += sourceIds.length;
};
