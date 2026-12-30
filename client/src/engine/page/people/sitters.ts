import { TILE_SIZE, hash01, tileIndexAt } from '../../shared/city/grid.ts';
import { stairSittersNear } from './stair-sitters.ts';
import { buildIceFisherGear, iceFishersNear } from './ice-fishers.ts';
import { currentSky } from '../weather/day-state.ts';
import { sharedUniforms } from '../render/shared-uniforms.ts';
import { detailTiles, tiles } from '../tiles/tile-streaming.ts';
import { visibilityStateVisibility } from '../tiles/visibility.ts';
import { player } from '../player/placement.ts';
import { createPropInstances, propGeometriesState } from '../props/prop-geometries.ts';
import { isInsideBuilding, isInsideLandmark } from '../player/collision.ts';
import { isWaterAt, roadDeckHeightAt } from '../city/ground-height.ts';
import { NORMAL_WATER_LEVEL, floodState } from '../water/flood.ts';
import { movementState } from '../player/movement.ts';
import { hudState } from '../ui/hud.ts';
import type { CrowdPerson } from './walkers/kit.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { EngineMesh } from '../render/draw-batching.ts';
import type { DetailTile } from '../tiles/tile-assembly/kit.ts';

/** сидящий, рыбак на льду или ребёнок на площадке */
export interface Sitter extends CrowdPerson {
  /** показывать, когда доля людей на улице выше: от 0 до 1 */
  showThreshold: number;
  cafe?: Flag;
  stair?: Flag;
  /** стул, который можно опрокинуть: плитка и номер в ней */
  looseTile?: DetailTile;
  looseIndex?: number;
  /** ребёнок бегает вокруг этой точки */
  centerX?: number;
  centerY?: number;
  childIndex?: number;
  targetY?: number;
}

/** сидящие плитки и предметы, по которым их расставили */
export interface TileSitters {
  isWinter: boolean;
  instances: unknown;
  seats: unknown;
  looseProps: unknown;
  sitters: Sitter[];
  obstacles: number[];
}

/** люди на скамейках, площадках и в кафе одной плитки */
function collectSitters(tile: DetailTile, isWinter: boolean, sitters: Sitter[], obstacles: number[]) {
  const [originX, originY] = tile.origin;
  const benches = (tile.inst && tile.inst.bench) || [];
  const playgrounds = (tile.inst && tile.inst.play) || [];
  for (let i = 0; i < benches.length; i += 8) {
    const x = originX + benches[i];
    const y = originY - benches[i + 2];
    const benchAngle = benches[i + 3];
    const roll = hash01(Math.round(x * 3), Math.round(y * 3));
    if (roll > 0.36) {
      continue;
    }
    const personCount = roll < 0.13 ? 2 : 1;
    for (let person = 0; person < personCount; person++) {
      const sideOffset = personCount > 1 ? (person ? 0.46 : -0.4) : ((roll * 77) % 1) * 0.8 - 0.4;
      const lookSeed = hash01(Math.round(x * 5) + person, Math.round(y * 5) + 9);
      sitters.push({
        x: x + Math.cos(benchAngle) * sideOffset + Math.sin(benchAngle) * 0.02,
        y: y + Math.sin(benchAngle) * sideOffset - Math.cos(benchAngle) * 0.02,
        z: 0,
        yaw: Math.PI - benchAngle + (personCount > 1 ? (person ? -0.3 : 0.3) : 0),
        heightScale: 0.94,
        speed: 0,
        seed: lookSeed,
        sit: 1,
        two: personCount > 1,
        showThreshold: roll / 0.36,
      });
    }
  }
  for (let i = 0; i < playgrounds.length; i += 8) {
    const x = originX + playgrounds[i];
    const y = originY - playgrounds[i + 2];
    const roll = hash01(Math.round(x), Math.round(y));
    if (!(roll > 0.88)) {
      for (let child = 0; child < 2 + (((roll * 9) % 1 > 0.5) as unknown as number); child++) {
        sitters.push({
          centerX: x,
          centerY: y,
          x,
          y,
          z: 0,
          heightScale: 0.6 + 0.09 * child,
          speed: 1.7,
          seed: (roll * 13 + child * 0.31) % 1,
          childIndex: child,
          showThreshold: 0.4 + roll * 0.5,
          day: 1,
        } as Sitter);
      }
    }
  }
  for (let i = 0, seats = (!isWinter && tile.seat) || []; i < seats.length; i += 4) {
    const x = originX + seats[i];
    const y = originY + seats[i + 1];
    const roll = hash01(Math.round(x * 5), Math.round(y * 5));
    obstacles.push(x, y, 0.5);
    if (!(roll > 0.62)) {
      sitters.push({
        x,
        y,
        z: seats[i + 2] - 0.14,
        yaw: seats[i + 3],
        heightScale: 0.94,
        speed: 0,
        seed: hash01(Math.round(x * 9), Math.round(y * 7)),
        sit: 1,
        showThreshold: 0.2 + roll,
        cafe: 1,
        act: {
          clip: ['sitTalk', 'sitPh', 'sit', 'sitTalk'][((roll * 29) % 4) | 0],
          endsAt: 1000000000,
        },
      });
    }
  }
  for (let i = 0, looseFurniture = (tile.loose || []) as ArrayLike<number>; i < looseFurniture.length; i += 5) {
    const furnitureKind = looseFurniture[i];
    const x = looseFurniture[i + 1];
    const y = looseFurniture[i + 2];
    const roll = looseFurniture[i + 4];
    if ((furnitureKind < 5 || furnitureKind == 6) && !(isWinter && (furnitureKind == 1 || furnitureKind == 3 || furnitureKind == 4))) {
      obstacles.push(x, y, [0.45, 0.4, 0.3, 0.5, 1.15, 0, 0.5][furnitureKind]);
    }
    if (!(furnitureKind != 3 || roll > 0.45)) {
      sitters.push({
        x,
        y,
        z: -0.14,
        yaw: looseFurniture[i + 3],
        heightScale: 0.94,
        speed: 0,
        seed: hash01(Math.round(x * 9), Math.round(y * 7)),
        sit: 1,
        showThreshold: 0.2 + roll,
        cafe: 1,
        looseTile: tile,
        looseIndex: i / 5,
        act: {
          clip: ['sitTalk', 'sitPh', 'sit', 'sitTalk'][((roll * 29) % 4) | 0],
          endsAt: 1000000000,
        },
      });
    }
  }
}

let stairSittersX = 1000000000;

let stairSittersY = 0;

let stairSittersVersion: number;

let stairSitters: Sitter[] = [];

let iceFishers: Sitter[] = [];

let iceFisherGear: EngineMesh | null = null;

let sittersVersion = -1;

let areSittersForWinter: boolean;

let allSitters: Sitter[] = [];

export let shownSitters: Sitter[] = [];

let sittersPickedAt = 0;

export let sitterObstacles: number[] = [];

let sittersCollectedAt = 0;

/** собирает и выбирает видимых сидящих, рыбаков и детей */
export function updateSitters() {
  const isWinter = currentSky.win > 0.4;
  if (
    (sittersVersion !== visibilityStateVisibility.sceneVersion || areSittersForWinter !== isWinter) &&
    !(Math.abs(performance.now() - sittersCollectedAt) < 500)
  ) {
    sittersCollectedAt = performance.now();
    sittersVersion = visibilityStateVisibility.sceneVersion;
    areSittersForWinter = isWinter;
    obstacleCellsVersion = -2;
    allSitters = [];
    sitterObstacles = [];
    for (const tile of detailTiles.values()) {
      let tileSitters = tile.sittersCache;
      if (
        !tileSitters ||
        tileSitters.isWinter !== isWinter ||
        tileSitters.instances !== tile.inst ||
        tileSitters.seats !== tile.seat ||
        tileSitters.looseProps !== tile.loose
      ) {
        tileSitters = tile.sittersCache = {
          isWinter,
          instances: tile.inst,
          seats: tile.seat,
          looseProps: tile.loose,
          sitters: [],
          obstacles: [],
        };
        collectSitters(tile, isWinter, tileSitters.sitters, tileSitters.obstacles);
      }
      for (const sitter of tileSitters.sitters) {
        allSitters.push(sitter);
      }
      for (const obstacleNumber of tileSitters.obstacles) {
        sitterObstacles.push(obstacleNumber);
      }
    }
    sittersPickedAt = 0;
  }
  const seconds = sharedUniforms.uTime.value;
  if (!(Math.abs(seconds - sittersPickedAt) < 0.6)) {
    sittersPickedAt = seconds;
    const weatherShare = currentSky.win > 0.4 || currentSky.wet > 0.25 ? 0.15 : 1;
    const nightShare = currentSky.night > 0.5 ? 0.3 : 1;
    if (
      Math.abs(player.x - stairSittersX) + Math.abs(player.y - stairSittersY) > 25 ||
      stairSittersVersion !== sittersVersion + (weatherShare < 1 && currentSky.win > 0.4 ? 0.5 : 0)
    ) {
      stairSittersX = player.x;
      stairSittersY = player.y;
      stairSittersVersion = sittersVersion + (currentSky.win > 0.4 ? 0.5 : 0);
      const stairLists = [];
      for (let rowOffset = -1; rowOffset < 2; rowOffset++) {
        for (let columnOffset = -1; columnOffset < 2; columnOffset++) {
          const tile = tiles.get(tileIndexAt(player.x + columnOffset * TILE_SIZE, player.y + rowOffset * TILE_SIZE));
          if (tile && tile.waterStairs) {
            stairLists.push(tile.waterStairs);
          }
        }
      }
      stairSitters = stairSittersNear(player.x, player.y, stairLists);
      iceFishers =
        currentSky.win > 0.4
          ? iceFishersNear(player.x, player.y, NORMAL_WATER_LEVEL, {
              water: isWaterAt,
              deck: roadDeckHeightAt as (x: number, y: number) => number,
              busy: (x: number, y: number, radius: number) => hudState.placeScenes && hudState.placeScenes.busy(x, y, radius),
            })
          : [];
    }
    shownSitters = allSitters
      .concat(floodState.waterLevel > -0.2 || weatherShare < 1 ? [] : stairSitters, floodState.waterLevel > -0.2 ? [] : iceFishers)
      .filter(
        (sitter) =>
          sitter.showThreshold < (sitter.ice ? 1 : weatherShare) * nightShare &&
          !(sitter.looseTile && movementState.looseProps!.home && !movementState.looseProps!.home(sitter.looseTile, sitter.looseIndex!)) &&
          !(sitter.cafe && weatherShare < 1) &&
          (sitter.x - player.x) ** 2 + (sitter.y - player.y) ** 2 < (sitter.ice ? 30000 : 12000),
      )
      .sort(
        (sitterA, sitterB) =>
          (sitterA.x - player.x) ** 2 + (sitterA.y - player.y) ** 2 - (sitterB.x - player.x) ** 2 - (sitterB.y - player.y) ** 2,
      )
      .slice(0, 24);
  }
  {
    let gearCount = 0;
    if (iceFishers.length && !iceFisherGear) {
      iceFisherGear = createPropInstances(buildIceFisherGear, 24);
    }
    if (iceFisherGear) {
      for (const sitter of shownSitters) {
        if (sitter.ice && gearCount < 24) {
          const attributes = iceFisherGear.geometry.attributes;
          attributes.iA.setXYZW(
            gearCount,
            sitter.x - propGeometriesState.instanceOrigin[0],
            sitter.z! + 0.31,
            -(sitter.y - propGeometriesState.instanceOrigin[1]),
            Math.PI - sitter.yaw,
          );
          attributes.iB.setXYZW(gearCount++, 1, 1, 1, 0.5);
        }
      }
      iceFisherGear.userData.on = gearCount > 0;
      iceFisherGear.geometry.instanceCount = gearCount;
      if (gearCount) {
        iceFisherGear.geometry.attributes.iA.needsUpdate = iceFisherGear.geometry.attributes.iB.needsUpdate = true;
        iceFisherGear.userData.originUniform.value.set(propGeometriesState.instanceOrigin[0], 0, -propGeometriesState.instanceOrigin[1]);
      }
    }
  }
  for (const sitter of shownSitters) {
    if (sitter.day) {
      const angularSpeed = (sitter.childIndex! & 1 ? -1 : 1) * 0.34;
      const runAngle = seconds * angularSpeed + sitter.childIndex! * 2.1 + sitter.seed * 6;
      const runRadius = 5.4 + sitter.childIndex! * 0.7 + 0.5 * Math.sin(seconds * 0.7 + sitter.childIndex! * 3);
      sitter.x = sitter.centerX! + Math.sin(runAngle) * runRadius;
      sitter.y = sitter.centerY! + Math.cos(runAngle) * runRadius;
      sitter.yaw = runAngle + ((angularSpeed > 0 ? 1 : -1) * Math.PI) / 2;
    }
  }
  return shownSitters;
}

const obstaclesByCell = new Map<number, number[]>();

let obstacleCellsVersion = -2;

/** свободно ли место на площади для человека */
export const isPlazaSpotFree = (x: number, y: number) => {
  if (obstacleCellsVersion !== sittersVersion) {
    obstacleCellsVersion = sittersVersion;
    obstaclesByCell.clear();
    for (let i = 0; i < sitterObstacles.length; i += 3) {
      const cellKey = Math.floor(sitterObstacles[i] / 1.5) * 65536 + Math.floor(sitterObstacles[i + 1] / 1.5);
      const cellObstacles = obstaclesByCell.get(cellKey);
      if (cellObstacles) {
        cellObstacles.push(i);
      } else {
        obstaclesByCell.set(cellKey, [i]);
      }
    }
  }
  const cellX = Math.floor(x / 1.5);
  const cellY = Math.floor(y / 1.5);
  for (let offsetX = -1; offsetX < 2; offsetX++) {
    for (let offsetY = -1; offsetY < 2; offsetY++) {
      const cellObstacles = obstaclesByCell.get((cellX + offsetX) * 65536 + cellY + offsetY);
      if (cellObstacles) {
        for (const obstacleIndex of cellObstacles) {
          if (
            Math.abs(sitterObstacles[obstacleIndex] - x) < sitterObstacles[obstacleIndex + 2] + 0.35 &&
            Math.abs(sitterObstacles[obstacleIndex + 1] - y) < sitterObstacles[obstacleIndex + 2] + 0.35
          ) {
            return false;
          }
        }
      }
    }
  }
  return (
    !isInsideBuilding(x, y) &&
    !isInsideLandmark(x, y) &&
    !isWaterAt(x, y) &&
    !(hudState.placeScenes && hudState.placeScenes.busy(x, y, 1.5))
  );
};
