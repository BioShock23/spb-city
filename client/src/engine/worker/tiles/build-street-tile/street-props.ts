import { collectOccupiedSpots, createFreeSpotTest } from './street-props/free-spots.ts';
import { furnishTileYards } from './street-props/tile-yards.ts';
import { workerCityState } from '../worker-city.ts';
import { indexSegments } from '../../props/street-lamps.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { isNearPath } from '../../geometry/roads.ts';
import { buildingHits, isInPond } from '../ground-mask.ts';
import { placeCafes, buildCurbSnow } from '../../props/sidewalk-furniture.ts';
import { TILE_SIZE, hash01 } from '../../../shared/city/grid.ts';
import { scatterStreetClutter } from '../../props/street-clutter.ts';
import { parkingSide } from '../../../shared/traffic/lanes.ts';
import { scatterSidewalkFurniture } from '../../props/sidewalk-furniture/scatter-sidewalk-furniture.ts';
import { placeSquareFlowerbeds } from '../../landmarks/outer-landmarks.ts';
import { scatterLooseProps } from '../../props/loose-placement.ts';
import type { StreetTileParts } from '../build-street-tile.ts';

/** кафе, урны, лавки, клумбы, дворовая мелочь и сугробы по свободным местам */
export function placeStreetProps({ instances, originX, originY, tile, segments, propKit, looseProps, roads, isOnLawn, cars, snowMesh }: Pick<StreetTileParts, 'instances' | 'originX' | 'originY' | 'tile' | 'segments' | 'propKit' | 'looseProps' | 'roads' | 'isOnLawn' | 'cars' | 'snowMesh'>) {
  const occupied = collectOccupiedSpots({ instances, originX, originY, tile });
  const roadGrid = indexSegments(segments);
  const isFreeSpot = createFreeSpotTest(roadGrid, occupied, tile);
  const claimSpot = (x: number, y: number, radius: number, margin?: number) => isFreeSpot(x, y, radius, margin) && (occupied.push([x, y, radius]), true);
  const hitsRoad = (x: number, y: number) => roadGrid(x, y, 0);
  const crossings = (workerCityState.pointsByTile.get(tile) || []).filter((node: number[]) => node[0] == 3 || node[0] == 2);
  const passagePaths = (workerCityState.passagesByTileWorkerCity.get(tile) || []).map((passage) => passage.path);
  placeCafes({
    originX,
    originY,
    tileSize: TILE_SIZE,
    hash: hash01,
    free: isFreeSpot,
    propKit,
    looseProps,
    occupiedSpots: occupied,
    door: (x: number, y: number, radius: number) => {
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
    roads,
    parkOf: parkingSide,
    hash: hash01,
    originX,
    originY,
    tileSize: TILE_SIZE,
    ok: claimSpot,
    propKit,
    road: hitsRoad,
  });
  scatterSidewalkFurniture({
    roads,
    hash: hash01,
    originX,
    originY,
    tileSize: TILE_SIZE,
    ok: claimSpot,
    propKit,
    road: hitsRoad,
    lawn: isOnLawn,
    isSquareRoad: (road) => /площадь|мост/i.test(workerCityState.workerCity.names[road.nameIndex - 1] || ''),
  });
  placeSquareFlowerbeds(propKit, originX, originY, TILE_SIZE);
  furnishTileYards({ tile, originX, originY, claimSpot, propKit, roadGrid, isOnLawn, cars });
  buildCurbSnow(snowMesh, {
    roads,
    hash: hash01,
    originX,
    originY,
    tileSize: TILE_SIZE,
    road: hitsRoad,
    hit: (x: number, y: number) => isNearPath(tile, x, y, 1.6) || buildingHits.in(tile, x, y) || isInPond(tile, x, y),
    cross: (x: number, y: number) =>
      crossings.some((node: number[]) => vectorLength(node[1] - x, node[2] - y) < (node[0] == 3 ? 12 : 9)) ||
      passagePaths.some(
        (path) => vectorLength(path[0] - x, path[1] - y) < 5 || vectorLength(path[path.length - 2] - x, path[path.length - 1] - y) < 5,
      ),
  });
  looseProps.yard = scatterLooseProps({
    roads,
    hash: hash01,
    originX,
    originY,
    tileSize: TILE_SIZE,
    ok: claimSpot,
    looseProps,
    road: hitsRoad,
    instances,
    ray: (x: number, y: number, dirX: number, dirY: number, reach: number) => buildingHits.ray(tile, x, y, dirX, dirY, reach, 2),
  });
}
