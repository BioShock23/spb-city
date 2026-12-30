import { collectBuildingBoxes, createCarSpotReserver } from './yards/yard-obstacles.ts';
import { addSportPitches } from './yards/sport-pitches.ts';
import { markParkingLots, parkAlongDriveways, parkAlongWalls } from './yards/yard-parking.ts';
import { placeWasteBins } from './yards/waste-bins.ts';
import { workerCityState } from '../worker-city.ts';
import { roadSegmentsAt } from '../tile-geometry.ts';
import type { StreetTileParts } from '../build-street-tile.ts';

/** рамка дома с запасом, его кольца, номер дома и плитка */
export type BuildingBox = [minX: number, minY: number, maxX: number, maxY: number, rings: number[][], buildingIndex: number, tileIndex: number];

/** ставит машину: точка, направление, случайное число, размечена ли стоянка */
export type AddParkedCar = (x: number, y: number, dirX: number, dirY: number, roll: number, isMarkedLot?: number) => void;

/** части двора вдобавок к частям плитки */
export interface YardParts extends StreetTileParts {
  boxes: BuildingBox[];
  reserveCarSpot: ReturnType<typeof createCarSpotReserver>;
  addParkedCar: AddParkedCar;
}

/** дворы: спортплощадки, парковки, мусорные баки и машины у стен */
export function fillYards({ tile, originX, originY, isAtEntrance, ponds, cars, isInPark, isNearLandmark, decals, solids, propKit }: Pick<StreetTileParts, 'tile' | 'originX' | 'originY' | 'isAtEntrance' | 'ponds' | 'cars' | 'isInPark' | 'isNearLandmark' | 'decals' | 'solids' | 'propKit'>) {
  const buildings = workerCityState.workerCity.buildings;
  const segments = roadSegmentsAt(tile);
  const boxes = collectBuildingBoxes({ tile, buildings, originX, originY });

  const reserveCarSpot = createCarSpotReserver({ tile, originX, originY, isAtEntrance, segments, ponds, boxes });
  const addParkedCar = (x: number, y: number, dirX: number, dirY: number, roll: number, isMarkedLot?: number) => {
    if (cars.length < 5200 && (isMarkedLot || !isInPark(x, y)) && !isNearLandmark(x, y) && reserveCarSpot(x, y, dirX, dirY)) {
      cars.push(x - originX, -(y - originY), Math.PI - Math.atan2(dirX, dirY) + (roll - 0.2) * 0.1, 1 + ((roll * 53) % 1));
    }
  };
  addSportPitches({ tile, decals, originX, originY, solids });
  markParkingLots({ tile, originX, originY, decals, addParkedCar });
  placeWasteBins({ tile, boxes, isInPark, reserveCarSpot, propKit, originX, originY });
  parkAlongDriveways(tile, addParkedCar);
  parkAlongWalls({ boxes, buildings, tile, segments, addParkedCar });
}
