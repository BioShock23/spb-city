import { hooks } from '../../../../game.ts';
import { addObstacle, addWall, areWallsFull } from './contacts.ts';
import { createPropFootprints } from './prop-footprint.ts';
import {
  gatherBridgeRailings,
  gatherDescents,
  gatherLampPosts,
  gatherParapets,
  gatherParkedCars,
  gatherProps,
  gatherSolidDots,
  gatherTrees,
} from './street-obstacles.ts';
import type { CarGame, PlayerCar } from '../car-drive.ts';
import type { Contacts } from './contacts.ts';
import type { WallsOffRoads } from './wall-gaps.ts';

export type GatherCollision = (x: number, y: number, ground: number, range: number) => void;

/** собирает в contacts всё, во что может упереться машина рядом с точкой */
export function createCollisionGatherer({ game, car, contacts, getWallsOffRoads }: {
  game: CarGame;
  car: PlayerCar;
  contacts: Contacts;
  getWallsOffRoads: WallsOffRoads;
}): GatherCollision {
  const getPropFootprint = createPropFootprints(game);
  const visitedTiles = [0, 0, 0, 0];
  const addSceneryPost = (x: number, y: number, radius: number) => addObstacle(contacts, x, y, 0, radius, 0, 0);
  const gatherWalls = (tileKey: number, cornerX: number, cornerY: number, x: number, y: number, ground: number, range: number) => {
    for (const wall of getWallsOffRoads(tileKey, cornerX, cornerY)) {
      if (
        wall[4] < ground ||
        wall[5] > ground ||
        (ground > 2.5 && wall[4] === undefined) ||
        (wall[0] < x - range && wall[2] < x - range) ||
        (wall[0] > x + range && wall[2] > x + range) ||
        (wall[1] < y - range && wall[3] < y - range) ||
        (wall[1] > y + range && wall[3] > y + range)
      ) {
        continue;
      }
      if (areWallsFull(contacts)) {
        break;
      }
      addWall(contacts, wall);
    }
  };
  const gatherStreet = (tileKey: number, isWinter: boolean, x: number, y: number, range: number) => {
    const detail = game.detailTiles.get(tileKey);
    const tile = game.tiles.get(tileKey);
    if (detail && detail.solidCells) {
      gatherSolidDots(contacts, detail, isWinter, x, y, range);
    }
    if (detail && detail.inst) {
      gatherProps(contacts, detail, getPropFootprint, x, y, range);
    }
    if (tile && tile.waterStairs) {
      gatherDescents(contacts, tile, x, y, range);
    }
    if (tile && tile.parapets) {
      gatherParapets(contacts, tile, x, y, range);
    }
    if (detail && detail.park) {
      gatherParkedCars(contacts, detail, x, y, range);
    }
    if (tile && tile.lamps) {
      gatherLampPosts(contacts, tile, x, y, range);
    }
    if (tile && tile.trees) {
      gatherTrees(contacts, tile, x, y, range);
    }
  };
  const gatherCars = (x: number, y: number, ground: number, range: number) => {
    for (const vehicle of game.cars) {
      if (Math.abs(vehicle.x - x) < range + 7 && Math.abs(vehicle.y - y) < range + 7 && Math.abs((vehicle.z || 0) + 0.15 - ground) < 2.2) {
        addObstacle(
          contacts,
          vehicle.x,
          vehicle.y,
          vehicle.yaw || 0,
          (vehicle.halfLength || 2.2) - 0.05,
          (vehicle.halfWidth || 0.95) - 0.05,
          2,
          vehicle,
        );
      }
    }
    for (const stillCar of game.still) {
      if (
        stillCar.on !== 0 &&
        (stillCar !== car.parkedCar || hooks.crash.self) &&
        stillCar !== hooks.crash.self &&
        Math.abs(stillCar.x - x) < range + 3 &&
        Math.abs(stillCar.y - y) < range + 3 &&
        Math.abs((stillCar.z || 0) + 0.15 - ground) < 2.2
      ) {
        addObstacle(contacts, stillCar.x, stillCar.y, stillCar.yaw || 0, 2.2, 0.95, 2, stillCar);
      }
    }
  };
  const gatherTrams = (ground: number) => {
    const trams = game.trams();
    if (trams) {
      for (const tram of trams) {
        if (tram.sections && tram.distance < 60 && Math.abs((tram.z || 0) + 0.15 - ground) < 2.5) {
          for (const section of tram.sections) {
            addObstacle(contacts, section[0], section[1], section[2], 7, 1.3, 2);
          }
        }
      }
    }
  };
  return (x: number, y: number, ground: number, range: number) => {
    contacts.wallCount = contacts.obstacleCount = contacts.dotCount = 0;
    const isWinter = game.sharedUniforms.uWinter.value > 0.5;
    const reach = Math.max(range, 40);
    let tileCount = 0;
    for (let signY = -1; signY < 2; signY += 2) {
      for (let signX = -1; signX < 2; signX += 2) {
        const cornerX = x + signX * reach;
        const cornerY = y + signY * reach;
        const tileKey = game.tileOf(cornerX, cornerY);
        let isVisited = false;
        for (let i = 0; i < tileCount; i++) {
          if (visitedTiles[i] === tileKey) {
            isVisited = true;
          }
        }
        if (!isVisited) {
          visitedTiles[tileCount++] = tileKey;
          gatherWalls(tileKey, cornerX, cornerY, x, y, ground, range);
          if (ground < 1) {
            gatherStreet(tileKey, isWinter, x, y, range);
          }
        }
      }
    }
    gatherCars(x, y, ground, range);
    gatherBridgeRailings(contacts, game, x, y, ground, range);
    if (ground < 1) {
      game.gatherSceneryPosts(x, y, range, addSceneryPost);
    }
    gatherTrams(ground);
  };
}
