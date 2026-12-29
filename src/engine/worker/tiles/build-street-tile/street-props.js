import { collectOccupiedSpots, createFreeSpotTest } from './street-props/free-spots.js';
import { furnishTileYards } from './street-props/tile-yards.js';
import { workerCityState } from '../worker-city.js';
import { indexSegments } from '../../props/street-lamps.js';
import { vectorLength } from '../../../shared/math/vector-length.js';
import { isNearPath } from '../../geometry/roads.js';
import { buildingHits, isInPond } from '../ground-mask.js';
import { placeCafes, buildCurbSnow } from '../../props/sidewalk-furniture.js';
import { TILE_SIZE, hash01 } from '../../../shared/city/grid.js';
import { scatterStreetClutter } from '../../props/street-clutter.js';
import { parkingSide } from '../../../shared/traffic/lanes.js';
import { scatterSidewalkFurniture } from '../../props/sidewalk-furniture/scatter-sidewalk-furniture.js';
import { placeSquareFlowerbeds } from '../../landmarks/outer-landmarks.js';
import { scatterLooseProps } from '../../props/loose-placement.js';

/** кафе, урны, лавки, клумбы, дворовая мелочь и сугробы по свободным местам */
export function placeStreetProps({ instances, originX, originY, tile, segments, propKit, looseProps, roads, isOnLawn, cars, snowMesh }) {
  const occupied = collectOccupiedSpots({ instances, originX, originY, tile });
  const roadGrid = indexSegments(segments);
  const isFreeSpot = createFreeSpotTest(roadGrid, occupied, tile);
  const claimSpot = (x, y, radius, margin) => isFreeSpot(x, y, radius, margin) && (occupied.push([x, y, radius]), true);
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
  furnishTileYards({ tile, originX, originY, claimSpot, propKit, roadGrid, isOnLawn, cars });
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
