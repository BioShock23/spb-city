import { cityEnabled } from '../driving/enabled.js';
import { roadNet, cityBytes } from '../driving/roads.js';
import { smoothRoads } from '../driving/road-surface.js';
import { fixRoadsAndWater } from './road-fixes.js';
import { addBridgeRoads } from '../landmarks/nevsky-bridge.js';
import { applyRoadProfiles } from './road-profiles.js';
import { flagShortWideRoads } from './binary-format.js';
import { indexArches, mergeCornerArches, splitEdgesBetweenArches } from './arches.js';
import {
  applyBuildingOverrides,
  fixShopsAndStyles,
  flattenRoofBases,
  paintBuildings,
  restyleAvenueHouses,
} from './decode/building-fixes.js';
import { readAddresses, readArches, readBuildingNames, readBuildings, readBuildingTiles, readPassages } from './decode/buildings.js';
import { cutPassagesThroughBuildings } from './decode/cut-passages.js';
import { readGreensByTile, readPaths, readPointsOfInterest } from './decode/map-layers.js';
import { openPack } from './decode/packed-streams.js';
import { readPolylines, readRoads, readStreetNodes, readWaterByTile, readWaterLines } from './decode/roads-and-water.js';

/** точки и высоты двух дорог, поправленные вручную */
const patchBrokenRoads = (city) => {
  for (const [roadId, patchedCoords] of [
    [997, [-13333, -14216.4, -13334, -14216.6, , , , , , , , , , , , , -13378.5, -14222.4, -13379.5, -14222.6]],
    [1620, []],
  ]) {
    const road = city.roads[roadId];
    patchedCoords.forEach((coord, index) => (road.points[index] = coord));
    road.z.fill(5.7);
  }
};

/** разбирает бинарный пакет города в дома, дороги, воду */
export function decodeCity(bytes, isPage) {
  const pack = openPack(bytes);
  const { header, readLines } = pack;
  const city = {
    header,
  };
  const buildings = (city.buildings = readBuildings(pack));
  flattenRoofBases(buildings);
  fixShopsAndStyles(buildings);
  city.palette = header.pal.slice();
  paintBuildings(city);
  applyBuildingOverrides(city);
  readBuildingTiles(pack, buildings);
  readArches(pack, buildings);
  mergeCornerArches(buildings);
  splitEdgesBetweenArches(buildings);
  city.passages = readPassages(pack);
  indexArches(city);
  city.roads = readRoads(pack);
  city.tram = readPolylines(pack, 'g_tr', header.tram, 4);
  city.rail = readPolylines(pack, 'g_rl', header.rail, 4);
  city.waterByTile = readWaterByTile(pack);
  fixRoadsAndWater(city);
  city.waterLines = readWaterLines(pack);
  city.streetNodes = readStreetNodes(pack);
  if (isPage) {
    city.pointsOfInterest = readPointsOfInterest(pack);
    city.greensByTile = readGreensByTile(pack);
    city.paths = readPaths(pack);
  } else {
    readBuildingNames(pack, buildings);
  }
  city.names = readLines('names');
  city.nums = readLines('nums');
  readAddresses(pack, buildings);
  restyleAvenueHouses(city);
  cutPassagesThroughBuildings(buildings);
  patchBrokenRoads(city);
  addBridgeRoads(city);
  applyRoadProfiles(city);
  if (cityEnabled && bytes.length > cityBytes) roadNet.attach(city.roads, bytes.subarray(cityBytes));
  flagShortWideRoads(city.roads);
  if (cityEnabled) smoothRoads(city.roads);
  return city;
}
