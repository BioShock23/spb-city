// @ts-nocheck
import { cityEnabled } from '../driving/enabled.ts';
import { roadNet, cityBytes } from '../driving/roads.ts';
import { smoothRoads } from '../driving/road-surface.ts';
import { fixRoadsAndWater } from './road-fixes.ts';
import { addBridgeRoads } from '../landmarks/nevsky-bridge.ts';
import { applyRoadProfiles } from './road-profiles.ts';
import { flagShortWideRoads } from './binary-format.ts';
import { indexArches, mergeCornerArches, splitEdgesBetweenArches } from './arches.ts';
import {
  applyBuildingOverrides,
  fixShopsAndStyles,
  flattenRoofBases,
  paintBuildings,
  restyleAvenueHouses,
} from './decode/building-fixes.ts';
import { readAddresses, readArches, readBuildingNames, readBuildings, readBuildingTiles, readPassages } from './decode/buildings.ts';
import { cutPassagesThroughBuildings } from './decode/cut-passages.ts';
import { readGreensByTile, readPaths, readPointsOfInterest } from './decode/map-layers.ts';
import { openPack } from './decode/packed-streams.ts';
import { readPolylines, readRoads, readStreetNodes, readWaterByTile, readWaterLines } from './decode/roads-and-water.ts';

/** точки и высоты двух дорог, поправленные вручную */
const patchBrokenRoads = (city) => {
  for (const [roadId, patchedCoords] of [
    [997, [-13333, -14216.4, -13334, -14216.6, , , , , , , , , , , , , -13378.5, -14222.4, -13379.5, -14222.6]],
    [1620, []],
  ]) {
    const road = city.roads[roadId];
    patchedCoords.forEach((coord, index: number) => (road.points[index] = coord));
    road.z.fill(5.7);
  }
};

/** разбирает бинарный пакет города в дома, дороги, воду */
export function decodeCity(bytes, isPage: boolean) {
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
