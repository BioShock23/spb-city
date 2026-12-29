import { hooks } from '../../../game.js';
import { vectorLength } from '../../shared/math/vector-length.js';
import {
  DRIVER_EYE,
  GAUGE_LAYOUT,
  INSTRUMENT_PANEL_MOUNT,
  REAR_MIRROR_POSITION,
  STEERING_WHEEL_MOUNT,
  WINDSHIELD_TILT,
  WIPER_PIVOTS,
  cabinFragment,
  cabinVertex,
  drawDashboardAtlas,
  windshieldFragment,
  windshieldVertex,
} from './car-interior.js';
import { buildCarCockpitGeometry, buildWindshieldGlassGeometry } from './car-cockpit.js';
import { clamp } from '../../shared/math/scalar.js';

const { sin: carSin, cos: carCos, abs: carAbs, min: carMin, max: carMax, PI: carPI, sign: carSign, exp: carExp, sqrt: carSqrt } = Math;

const wrapAngle = (angle) => Math.atan2(carSin(angle), carCos(angle));

const carWheelbase = 2.42;

const gearShiftSpeeds = [0, 8.6, 14.5, 21.5, 28, 35.5];

const gearRatios = [0, 4.3, 3.1, 2.2, 1.75, 1.45];

const carTopSpeed = 50;

/** машина игрока: появление, столкновения, езда, камера, салон, звук */
export function createPlayerCar(game) {
  const { T: THREE, G: uniforms, pl: player } = game;
  const Matrix4 = THREE.Matrix4;
  const carState = {
    x: 0,
    y: 0,
    a: 0,
    v: -0,
    st: -0,
    g: 0.15,
    look: 0,
    vl: -0,
    w: -0,
    rpm: 900,
    ge: 1,
    gt: -0,
    thr: -0,
    brk: 0,
    hb: 0,
    ax: -0,
    p: -0,
    pv: -0,
    r: -0,
    rv: -0,
    h: -0,
    hv: -0,
    sp: -0,
    sr: -0,
  };
  const car = {
    D: carState,
    on: false,
    rdy: false,
    sig: 0,
    stuck: false,
    cap: carTopSpeed,
    mesh: null,
    dist: 0,
    hits: 0,
    pk: null,
    c: 0.65,
    ph: 0,
  };
  const findSpawnSpot = (x, y, heading, groundHeight, minDistance = 0) => {
    const sinHeading = carSin(heading);
    const cosHeading = carCos(heading);
    const candidates = [];
    for (const road of game.roadsNear(x, y, 1)) {
      if (road.c > 3 || road.w < 4) {
        continue;
      }
      const points = road.p;
      for (let i = 0; i < points.length - 2; i += 2) {
        const dx = points[i + 2] - points[i];
        const dy = points[i + 3] - points[i + 1];
        const segmentLength = vectorLength(dx, dy) || 1;
        const t = clamp(((x - points[i]) * dx + (y - points[i + 1]) * dy) / (segmentLength * segmentLength), 0, 1);
        const roadHeight = road.z ? road.z[i / 2] + (road.z[i / 2 + 1] - road.z[i / 2]) * t : 0;
        const distance = vectorLength(points[i] + dx * t - x, points[i + 1] + dy * t - y);
        if (!(distance > 260)) {
          candidates.push([
            distance +
              (road.c == 3 ? 8 : 0) +
              (segmentLength < 9 ? 6 : 0) +
              carMax(0, carAbs(roadHeight + 0.15 - groundHeight) - 0.6) * (groundHeight < 30 ? 14 : 0),
            road,
            i,
            t,
            segmentLength,
            dx / segmentLength,
            dy / segmentLength,
          ]);
        }
      }
    }
    candidates.sort((a, b) => a[0] - b[0]);
    for (let candidateIndex = 0; candidateIndex < carMin(candidates.length, 40); candidateIndex++) {
      const [, road, pointIndex, nearestT, segmentLength, ux, uy] = candidates[candidateIndex];
      const travelDirection = road.ow || (ux * sinHeading + uy * cosHeading >= 0 ? 1 : -1);
      const laneOffset = road.ow ? (road.w > 9 ? road.w / 4 : 0) : carMin(road.w / 4, 3.2);
      const points = road.p;
      for (const shift of [0, 5, -5, 11, -11, 18, -18]) {
        const along = nearestT * segmentLength + shift * travelDirection;
        if (along < 1 || along > segmentLength - 1) {
          continue;
        }
        const spotX = points[pointIndex] + ux * along + uy * laneOffset * travelDirection;
        const spotY = points[pointIndex + 1] + uy * along - ux * laneOffset * travelDirection;
        const spotHeight = road.z
          ? road.z[pointIndex / 2] + ((road.z[pointIndex / 2 + 1] - road.z[pointIndex / 2]) * along) / segmentLength
          : 0;
        const spotHeading = Math.atan2(ux * travelDirection, uy * travelDirection);
        if (minDistance && vectorLength(spotX - x, spotY - y) < minDistance) {
          continue;
        }
        const ground = game.ground(spotX, spotY, spotHeight + 0.5);
        if (!(ground === null || carAbs(ground - spotHeight - 0.15) > 0.8 || !canPlaceCar(spotX, spotY, spotHeading, ground))) {
          return [spotX, spotY, spotHeading, ground];
        }
      }
    }
    return null;
  };
  const wallSegments = new Float64Array(4 * 900);
  const obstacles = new Float64Array(1760);
  const obstacleOwners = Array(220).fill(null);
  const solidDots = new Float64Array(2 * 1500);
  let wallCount = 0;
  let obstacleCount = 0;
  let dotCount = 0;
  let isWinter = 0;
  const visitedTiles = [0, 0, 0, 0];
  const addObstacle = (x, y, heading, halfLength, halfWidth, obstacleKind, owner = null) => {
    if (obstacleCount >= 220) {
      return;
    }
    const offset = obstacleCount++ * 8;
    obstacles[offset] = x;
    obstacles[offset + 1] = y;
    obstacles[offset + 2] = carSin(heading);
    obstacles[offset + 3] = carCos(heading);
    obstacles[offset + 4] = halfLength;
    obstacles[offset + 5] = halfWidth;
    obstacles[offset + 6] = obstacleKind;
    obstacleOwners[obstacleCount - 1] = owner;
  };
  const clippedWallsCache = new WeakMap();
  const getWallsOffRoads = (tileKey, x, y) => {
    const walls = game.segs(tileKey);
    let clipped = clippedWallsCache.get(walls);
    if (clipped) {
      return clipped;
    }
    const roadSegments = [];
    for (const road of game.roadsNear(x, y, 1)) {
      if (road.c <= 3 && road.w >= 4) {
        for (let points = road.p, i = 0; i < points.length - 2; i += 2) {
          roadSegments.push(points[i], points[i + 1], points[i + 2], points[i + 3], road.w / 2 + 0.4);
        }
      }
    }
    clipped = [];
    for (const wall of walls) {
      const minX = carMin(wall[0], wall[2]);
      const maxX = carMax(wall[0], wall[2]);
      const minY = carMin(wall[1], wall[3]);
      const maxY = carMax(wall[1], wall[3]);
      const dx = wall[2] - wall[0];
      const dy = wall[3] - wall[1];
      const wallLength = vectorLength(dx, dy) || 1;
      let gaps = null;
      for (let i = 0; i < roadSegments.length; i += 5) {
        const ax = roadSegments[i];
        const ay = roadSegments[i + 1];
        const bx = roadSegments[i + 2];
        const by = roadSegments[i + 3];
        if (carMax(ax, bx) < minX || carMin(ax, bx) > maxX || carMax(ay, by) < minY || carMin(ay, by) > maxY) {
          continue;
        }
        const sideA = dx * (ay - wall[1]) - dy * (ax - wall[0]);
        const sideB = dx * (by - wall[1]) - dy * (bx - wall[0]);
        const roadDx = bx - ax;
        const roadDy = by - ay;
        const sideStart = roadDx * (wall[1] - ay) - roadDy * (wall[0] - ax);
        const sideEnd = roadDx * (wall[3] - ay) - roadDy * (wall[2] - ax);
        if (sideA * sideB < 0 && sideStart * sideEnd < 0) {
          const crossAlong = (sideStart / (sideStart - sideEnd)) * wallLength;
          const halfGap =
            roadSegments[i + 4] / carMax(0.3, carAbs(dx * roadDy - dy * roadDx) / (wallLength * (vectorLength(roadDx, roadDy) || 1)));
          (gaps ||= []).push([crossAlong - halfGap, crossAlong + halfGap]);
        }
      }
      if (!gaps) {
        clipped.push(wall);
        continue;
      }
      gaps.sort((a, b) => a[0] - b[0]);
      let cursor = 0;
      const keepPiece = (from, to) => {
        if (to - from > 0.5) {
          clipped.push([
            wall[0] + (dx * from) / wallLength,
            wall[1] + (dy * from) / wallLength,
            wall[0] + (dx * to) / wallLength,
            wall[1] + (dy * to) / wallLength,
            wall[4],
            wall[5],
          ]);
        }
      };
      for (const [gapStart, gapEnd] of gaps) {
        keepPiece(cursor, gapStart);
        cursor = carMax(cursor, gapEnd);
      }
      keepPiece(cursor, wallLength);
    }
    clippedWallsCache.set(walls, clipped);
    return clipped;
  };
  const footprintCache = new Map();
  const getPropFootprint = (propKind) => {
    let footprint = footprintCache.get(propKind);
    if (footprint !== undefined) {
      return footprint;
    }
    const positionAttribute = game.P[propKind] && (game.P[propKind].attributes || game.P[propKind].geometry.attributes).position;
    const bounds = [1000000000, 1000000000, -1000000000, -1000000000];
    if (positionAttribute) {
      for (
        let positions = positionAttribute.array,
          meshIndices = (game.P[propKind].index || game.P[propKind].geometry.index).array,
          faceStart = 0;
        faceStart < meshIndices.length;
        faceStart += 3
      ) {
        for (let edge = 0; edge < 3; edge++) {
          const a = meshIndices[faceStart + edge] * 3;
          const b = meshIndices[faceStart + ((edge + 1) % 3)] * 3;
          const ya = positions[a + 1];
          const yb = positions[b + 1];
          if (!(carMax(ya, yb) < 0.35 || carMin(ya, yb) > 1.5)) {
            for (const level of [0.35, 1.5, clamp(ya, 0.35, 1.5), clamp(yb, 0.35, 1.5)]) {
              const cutT = carAbs(yb - ya) < 0.000001 ? 0 : (level - ya) / (yb - ya);
              if (!(cutT < 0 || cutT > 1)) {
                for (const t of carAbs(yb - ya) < 0.000001 ? [0, 1] : [cutT]) {
                  const x = positions[a] + (positions[b] - positions[a]) * t;
                  const z = positions[a + 2] + (positions[b + 2] - positions[a + 2]) * t;
                  bounds[0] = carMin(bounds[0], x);
                  bounds[1] = carMin(bounds[1], z);
                  bounds[2] = carMax(bounds[2], x);
                  bounds[3] = carMax(bounds[3], z);
                }
              }
            }
          }
        }
      }
    }
    footprint =
      bounds[2] < bounds[0]
        ? null
        : [(bounds[0] + bounds[2]) / 2, (bounds[1] + bounds[3]) / 2, (bounds[2] - bounds[0]) / 2, (bounds[3] - bounds[1]) / 2];
    footprintCache.set(propKind, footprint);
    return footprint;
  };
  const solidPropKinds = ['sig', 'xsg', 'stop', 'metro', 'stat', 'bust', 'bench', 'mst', 'play', 'swing', 'porch', 'mdoor'];
  const addSceneryPost = (x, y, radius) => addObstacle(x, y, 0, radius, 0, 0);
  const lowerBound = (sortedCodes, code) => {
    let low = 0;
    let high = sortedCodes.length;
    for (; low < high;) {
      const middle = (low + high) >> 1;
      if (sortedCodes[middle] < code) {
        low = middle + 1;
      } else {
        high = middle;
      }
    }
    return low;
  };
  const gatherDetailObstacles = (detail, tile, x, y, range) => {
    if (detail && detail.sol) {
      const solidCells = detail.sol;
      const originX = detail.o[0] - 10;
      const originY = detail.o[1] + 510;
      const columnMin = carMax(0, Math.floor((x - range - originX) / 0.2));
      const columnMax = carMin(2599, Math.floor((x + range - originX) / 0.2));
      const rowMin = carMax(0, Math.floor((originY - y - range) / 0.2));
      const rowMax = carMin(2599, Math.floor((originY - y + range) / 0.2));
      for (let row = rowMin; row <= rowMax && columnMax >= columnMin; row++) {
        for (
          let i = lowerBound(solidCells, (row * 2600 + columnMin) * 2), lastCode = (row * 2600 + columnMax) * 2 + 1;
          i < solidCells.length && solidCells[i] <= lastCode && dotCount < 1500;
          i++
        ) {
          const cellCode = solidCells[i];
          if (cellCode & 1 && isWinter) {
            continue;
          }
          const column = (cellCode >>> 1) % 2600;
          const offset = dotCount++ * 2;
          solidDots[offset] = originX + (column + 0.5) * 0.2;
          solidDots[offset + 1] = originY - (((cellCode >>> 1) / 2600) | 0) * 0.2 - 0.1;
        }
      }
    }
    if (detail && detail.inst) {
      for (const propKind of solidPropKinds) {
        const instances = detail.inst[propKind];
        if (!instances) {
          continue;
        }
        const footprint = getPropFootprint(propKind);
        if (footprint) {
          for (let i = 0; i < instances.length; i += 8) {
            const propX = detail.o[0] + instances[i];
            const propY = detail.o[1] - instances[i + 2];
            if (carAbs(propX - x) > range + 5 || carAbs(propY - y) > range + 5) {
              continue;
            }
            const cosYaw = carCos(instances[i + 3]);
            const sinYaw = carSin(instances[i + 3]);
            const offsetX = footprint[0] * instances[i + 4];
            const offsetZ = footprint[1] * instances[i + 6];
            addObstacle(
              propX + offsetX * cosYaw + offsetZ * sinYaw,
              propY + offsetX * sinYaw - offsetZ * cosYaw,
              carPI / 2 - instances[i + 3],
              footprint[2] * instances[i + 4],
              carMax(0.02, footprint[3] * instances[i + 6]),
              1,
            );
          }
        }
      }
    }
    if (tile && tile.sta) {
      for (let staSpots = tile.sta, i = 0; i < staSpots.length; i += 4) {
        if (carAbs(staSpots[i] - x) < range + 5 && carAbs(staSpots[i + 1] - y) < range + 5) {
          addObstacle(
            staSpots[i] - staSpots[i + 2] * 2.1,
            staSpots[i + 1] - staSpots[i + 3] * 2.1,
            Math.atan2(-staSpots[i + 3], staSpots[i + 2]),
            2.4,
            0.25,
            1,
          );
        }
      }
    }
  };
  const gatherBridgeRailings = (x, y, ground, range) => {
    for (const road of game.roadsNear(x, y, 0)) {
      if (road.br && !road.own && !road.wide && (road.c == 6 || road.wat)) {
        for (let points = road.p, i = 0; i < points.length - 2; i += 2) {
          if (
            carMin(points[i], points[i + 2]) > x + range + 28 ||
            carMax(points[i], points[i + 2]) < x - range - 28 ||
            carMin(points[i + 1], points[i + 3]) > y + range + 28 ||
            carMax(points[i + 1], points[i + 3]) < y - range - 28
          ) {
            continue;
          }
          const dx = points[i + 2] - points[i];
          const dy = points[i + 3] - points[i + 1];
          const segmentLength = vectorLength(dx, dy) || 1;
          const pieceCount = Math.ceil(segmentLength / 3);
          const railOffset = road.w / 2 - 0.1 + (road.c == 6 ? 0 : road.in ? 3.1 : road.c == 5 ? 0.6 : 2.2);
          for (let k = 0; k < pieceCount; k++) {
            const t = (k + 0.5) / pieceCount;
            const midX = points[i] + dx * t;
            const midY = points[i + 1] + dy * t;
            const deckHeight = road.z ? road.z[i / 2] + (road.z[i / 2 + 1] - road.z[i / 2]) * t : 0;
            if (!(
              carAbs(deckHeight + 0.15 - ground) > 1.2 ||
              carAbs(midX - x) > range + railOffset + 2 ||
              carAbs(midY - y) > range + railOffset + 2
            )) {
              for (let side = -1; side < 2; side += 2) {
                if (road.in && side > 0) {
                  continue;
                }
                const railX = midX - (dy / segmentLength) * railOffset * side;
                const railY = midY + (dx / segmentLength) * railOffset * side;
                if (
                  !game.onR(
                    midX - (dy / segmentLength) * (railOffset + 0.5) * side,
                    midY + (dx / segmentLength) * (railOffset + 0.5) * side,
                  )
                ) {
                  addObstacle(railX, railY, Math.atan2(dx, dy), segmentLength / pieceCount / 2, 0.06, 1);
                }
              }
            }
          }
        }
      }
    }
  };
  const gatherParapets = (tile, x, y, range) => {
    if (tile && tile.par) {
      for (let parapets = tile.par, i = 0; i < parapets.length; i += 8) {
        if (
          parapets[i + 5] < 0.35 ||
          carMin(parapets[i], parapets[i + 2]) > x + range ||
          carMax(parapets[i], parapets[i + 2]) < x - range ||
          carMin(parapets[i + 1], parapets[i + 3]) > y + range ||
          carMax(parapets[i + 1], parapets[i + 3]) < y - range
        ) {
          continue;
        }
        const halfThickness = parapets[i + 4] / 2;
        const dx = parapets[i + 2] - parapets[i];
        const dy = parapets[i + 3] - parapets[i + 1];
        addObstacle(
          (parapets[i] + parapets[i + 2]) / 2 - parapets[i + 6] * halfThickness,
          (parapets[i + 1] + parapets[i + 3]) / 2 - parapets[i + 7] * halfThickness,
          Math.atan2(dx, dy),
          vectorLength(dx, dy) / 2 + 0.12,
          halfThickness + 0.1,
          1,
        );
      }
    }
  };
  function gatherCollision(x, y, ground, range) {
    wallCount = obstacleCount = dotCount = 0;
    isWinter = uniforms.uWinter.value > 0.5 ? 1 : 0;
    let tileCount = 0;
    for (let signY = -1; signY < 2; signY += 2) {
      for (let signX = -1; signX < 2; signX += 2) {
        const reach = carMax(range, 40);
        const tileKey = game.tileOf(x + signX * reach, y + signY * reach);
        let isVisited = false;
        for (let i = 0; i < tileCount; i++) {
          if (visitedTiles[i] === tileKey) {
            isVisited = true;
          }
        }
        if (!isVisited) {
          visitedTiles[tileCount++] = tileKey;
          for (const wall of getWallsOffRoads(tileKey, x + signX * reach, y + signY * reach)) {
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
            if (wallCount >= 900) {
              break;
            }
            const offset = wallCount++ * 4;
            wallSegments[offset] = wall[0];
            wallSegments[offset + 1] = wall[1];
            wallSegments[offset + 2] = wall[2];
            wallSegments[offset + 3] = wall[3];
          }
          if (ground < 1) {
            const detail = game.det.get(tileKey);
            const tile = game.tiles.get(tileKey);
            gatherDetailObstacles(detail, tile, x, y, range);
            gatherParapets(tile, x, y, range);
            if (detail && detail.park) {
              const parkedList = detail.park;
              const localX = x - detail.o[0];
              const localY = detail.o[1] - y;
              for (let i = 0; i < parkedList.length; i += 4) {
                if (carAbs(parkedList[i] - localX) < range + 2 && carAbs(parkedList[i + 1] - localY) < range + 2) {
                  addObstacle(
                    detail.o[0] + parkedList[i],
                    detail.o[1] - parkedList[i + 1],
                    carPI - parkedList[i + 2],
                    2.15,
                    0.9,
                    2,
                    hooks.crash.parked(detail, i),
                  );
                }
              }
            }
            if (tile) {
              const localX = x - tile.ox;
              const localY = tile.oy - y;
              if (tile.lamps) {
                for (let lamps = tile.lamps, i = 0; i < lamps.length; i += 5) {
                  if (lamps[i + 4] < 3 && carAbs(lamps[i] - localX) < range && carAbs(lamps[i + 2] - localY) < range) {
                    addObstacle(tile.ox + lamps[i], tile.oy - lamps[i + 2], 0, 0.16, 0, 0);
                  }
                }
              }
              if (tile.tr) {
                for (let trees = tile.tr, i = 0; i < trees.length; i += 2) {
                  if (carAbs(trees[i] - localX) < range && carAbs(trees[i + 1] - localY) < range) {
                    addObstacle(tile.ox + trees[i], tile.oy - trees[i + 1], 0, tile.th[i / 2] < 3.1 ? tile.th[i / 2] * 0.3 : 0.42, 0, 0);
                  }
                }
              }
            }
          }
        }
      }
    }
    for (const vehicle of game.cars) {
      if (carAbs(vehicle.x - x) < range + 7 && carAbs(vehicle.y - y) < range + 7 && carAbs((vehicle.z || 0) + 0.15 - ground) < 2.2) {
        addObstacle(vehicle.x, vehicle.y, vehicle.yaw || 0, (vehicle.hl || 2.2) - 0.05, (vehicle.wd || 0.95) - 0.05, 2, vehicle);
      }
    }
    for (const stillCar of game.still) {
      if (
        stillCar.on !== 0 &&
        (stillCar !== car.pk || hooks.crash.self) &&
        stillCar !== hooks.crash.self &&
        carAbs(stillCar.x - x) < range + 3 &&
        carAbs(stillCar.y - y) < range + 3 &&
        carAbs((stillCar.z || 0) + 0.15 - ground) < 2.2
      ) {
        addObstacle(stillCar.x, stillCar.y, stillCar.yaw || 0, 2.2, 0.95, 2, stillCar);
      }
    }
    gatherBridgeRailings(x, y, ground, range);
    if (ground < 1) {
      game.scn(x, y, range, addSceneryPost);
    }
    const trams = game.TR();
    if (trams) {
      for (const tram of trams) {
        if (tram.sec && tram.d < 60 && carAbs((tram.z || 0) + 0.15 - ground) < 2.5) {
          for (const section of tram.sec) {
            addObstacle(section[0], section[1], section[2], 7, 1.3, 2);
          }
        }
      }
    }
  }
  let pushX = -0;
  let pushY = -0;
  let hitKind = 0;
  let hitOwner = null;
  const pushCircleOut = (x, y, radius) => {
    const startX = x;
    const startY = y;
    hitKind = 0;
    for (let pass = 0; pass < 2; pass++) {
      let isPushed = false;
      for (let i = 0; i < wallCount; i++) {
        const offset = i * 4;
        const ax = wallSegments[offset];
        const ay = wallSegments[offset + 1];
        const dx = wallSegments[offset + 2] - ax;
        const dy = wallSegments[offset + 3] - ay;
        const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1);
        const awayX = x - ax - dx * t;
        const awayY = y - ay - dy * t;
        const distance = carSqrt(awayX * awayX + awayY * awayY);
        if (distance < radius && distance > 0.000001) {
          x += (awayX / distance) * (radius - distance);
          y += (awayY / distance) * (radius - distance);
          isPushed = true;
          hitKind = 1;
        }
      }
      {
        const dotReach = radius + 0.1;
        for (let n = 0, offset = 0; n < dotCount; n++, offset += 2) {
          const dx = x - solidDots[offset];
          const dy = y - solidDots[offset + 1];
          if (dx > dotReach || dx < -dotReach || dy > dotReach || dy < -dotReach) {
            continue;
          }
          const distance = carSqrt(dx * dx + dy * dy);
          if (distance < dotReach && distance > 0.000001) {
            x += (dx / distance) * (dotReach - distance);
            y += (dy / distance) * (dotReach - distance);
            isPushed = true;
            hitKind = 1;
          }
        }
      }
      for (let i = 0; i < obstacleCount; i++) {
        const offset = i * 8;
        const dx = x - obstacles[offset];
        const dy = y - obstacles[offset + 1];
        const halfLength = obstacles[offset + 4];
        const halfWidth = obstacles[offset + 5];
        if (carAbs(dx) > halfLength + halfWidth + radius || carAbs(dy) > halfLength + halfWidth + radius) {
          continue;
        }
        if (!halfWidth) {
          const distance = carSqrt(dx * dx + dy * dy);
          if (distance < radius + halfLength && distance > 0.000001) {
            x += (dx / distance) * (radius + halfLength - distance);
            y += (dy / distance) * (radius + halfLength - distance);
            isPushed = true;
            hitKind = 1;
          }
          continue;
        }
        const sinHeading = obstacles[offset + 2];
        const cosHeading = obstacles[offset + 3];
        const along = dx * sinHeading + dy * cosHeading;
        const across = dx * cosHeading - dy * sinHeading;
        const nearAlong = clamp(along, -halfLength, halfLength);
        const nearAcross = clamp(across, -halfWidth, halfWidth);
        let awayX = along - nearAlong;
        let awayY = across - nearAcross;
        const distance = carSqrt(awayX * awayX + awayY * awayY);
        if (!(distance >= radius)) {
          if (distance > 0.000001) {
            awayX *= (radius - distance) / distance;
            awayY *= (radius - distance) / distance;
          } else if (halfWidth - carAbs(across) < halfLength - carAbs(along)) {
            awayX = 0;
            awayY = (across < 0 ? -1 : 1) * (halfWidth - carAbs(across) + radius);
          } else {
            awayY = 0;
            awayX = (along < 0 ? -1 : 1) * (halfLength - carAbs(along) + radius);
          }
          x += awayX * sinHeading + awayY * cosHeading;
          y += awayX * cosHeading - awayY * sinHeading;
          isPushed = true;
          hitKind = obstacles[offset + 6];
          hitOwner = obstacleOwners[i];
        }
      }
      if (!isPushed) {
        break;
      }
    }
    pushX = x - startX;
    pushY = y - startY;
    return hitKind;
  };
  const sideProbeOffsets = [1.24, 0.84, 0.42, 0, -0.42, -0.84, -1.24];
  const halfBodyWidth = 0.81;
  const bodyProbes = [
    ...sideProbeOffsets.map((along) => [along, 0, halfBodyWidth]),
    ...[
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ].map(([signAlong, signAcross]) => [signAlong * 1.77, signAcross * 0.52, 0.29]),
  ];
  const isDropOrStep = (x, y, ground) => {
    const height = game.ground(x, y, ground + 0.35);
    return height === null || height < ground - 0.8 || height > ground + 0.78;
  };
  const isWheelOverEdge = (x, y, heading, ground) => {
    const sinHeading = carSin(heading);
    const cosHeading = carCos(heading);
    for (const along of [1.7, -1.7]) {
      for (const across of [0.62, -0.62]) {
        if (isDropOrStep(x + sinHeading * along + cosHeading * across, y + cosHeading * along - sinHeading * across, ground)) {
          return true;
        }
      }
    }
    return false;
  };
  const canPlaceCar = (x, y, heading, ground) => {
    gatherCollision(x, y, ground, 4);
    for (const [along, across, radius] of bodyProbes) {
      if (
        pushCircleOut(
          x + carSin(heading) * along + carCos(heading) * across,
          y + carCos(heading) * along - carSin(heading) * across,
          radius + 0.12,
        )
      ) {
        return false;
      }
    }
    return !isWheelOverEdge(x, y, heading, ground);
  };
  hooks.crash.connect({
    gather: gatherCollision,
    press: (x, y, radius) => {
      const hit = pushCircleOut(x, y, radius);
      return [hit, pushX, pushY, hitOwner];
    },
    game,
    parked: () => car.pk,
  });
  car.hit = (x, y, heading) => {
    gatherCollision(x, y, carState.g, 4);
    let worstHit = 0;
    for (const [along, across, radius] of bodyProbes) {
      worstHit = carMax(
        worstHit,
        pushCircleOut(
          x + carSin(heading) * along + carCos(heading) * across,
          y + carCos(heading) * along - carSin(heading) * across,
          radius - 0.03,
        ),
      );
    }
    return worstHit || (isWheelOverEdge(x, y, heading, carState.g) ? 1 : 0);
  };
  let sinceLookTime = 9;
  let lastYaw = 0;
  let stuckTime = 0;
  let safeX = 0;
  let safeY = 0;
  let safeHeading = 0;
  let safeGround = 0.15;
  let safeDistance = 0;
  let pedestrianTimer = 0;
  let pedestrianAhead = 1000000000;
  let speedCapTimer = 0;
  let hornTime = 0;
  let targetSpeedCap = 0;
  let lastBumpCell = 0;
  let hasSteeredIntoTurn = 0;
  const resetCarAt = (spot) => {
    carState.x = spot[0];
    carState.y = spot[1];
    carState.a = spot[2];
    carState.g = spot[3];
    carState.v =
      carState.vl =
      carState.w =
      carState.st =
      carState.ax =
      carState.p =
      carState.pv =
      carState.r =
      carState.rv =
      carState.h =
      carState.hv =
      carState.sp =
      carState.sr =
        0;
    carState.ge = 1;
    carState.rpm = 900;
    carState.look = 0;
    sinceLookTime = 9;
    player.yaw = lastYaw = carState.a;
    player.pitch = -0.09;
    safeX = carState.x;
    safeY = carState.y;
    safeHeading = carState.a;
    safeGround = carState.g;
    safeDistance = 0;
    stuckTime = 0;
    car.stuck = false;
    car.sig = 0;
    syncPlayerToCar();
  };
  car.place = (x, y, heading, ground) => {
    const parkedCar = car.pk;
    let spot = null;
    if (parkedCar && vectorLength(parkedCar.x - x, parkedCar.y - y) < 40 && carAbs(parkedCar.z + 0.15 - ground) < 3) {
      spot = [parkedCar.x, parkedCar.y, parkedCar.yaw, parkedCar.z + 0.15];
    } else {
      spot = findSpawnSpot(x, y, heading, ground);
    }
    if (!spot) {
      return false;
    }
    removeParkedCar();
    for (let i = game.cars.length - 1; i >= 0; i--) {
      if (vectorLength(game.cars[i].x - spot[0], game.cars[i].y - spot[1]) < 11) {
        game.cars.splice(i, 1);
      }
    }
    resetCarAt(spot);
    car.on = true;
    car.ph = 0;
    car.cap = carTopSpeed;
    lastBumpCell = 0;
    return true;
  };
  car.back = () => {
    const spot = findSpawnSpot(carState.x, carState.y, carState.a, carState.g, 4) || findSpawnSpot(safeX, safeY, safeHeading, safeGround);
    if (!spot) {
      game.toast('Рядом нет дороги');
      return false;
    }
    for (let i = game.cars.length - 1; i >= 0; i--) {
      if (vectorLength(game.cars[i].x - spot[0], game.cars[i].y - spot[1]) < 11) {
        game.cars.splice(i, 1);
      }
    }
    resetCarAt(spot);
    game.ui();
    return true;
  };
  const removeParkedCar = () => {
    if (car.pk) {
      const parkedIndex = game.still.indexOf(car.pk);
      if (parkedIndex >= 0) {
        game.still.splice(parkedIndex, 1);
      }
      car.pk = null;
    }
  };
  const leaveParkedCar = () => {
    removeParkedCar();
    car.pk = {
      x: carState.x,
      y: carState.y,
      z: carState.g - 0.15,
      yaw: carState.a,
      k: 9,
      c: car.c,
      lit: 0,
      on: 1,
    };
    game.still.push(car.pk);
  };
  car.leave = () => {
    if (car.on) {
      car.on = false;
      car.stuck = false;
      car.sig = 0;
      carState.v = 0;
      leaveParkedCar();
      setCockpitVisible(false);
      updateCarSound(0);
    }
  };
  car.stand = () => {
    let bestScore = 1000000000;
    let bestSpot = null;
    const sinHeading = carSin(carState.a);
    const cosHeading = carCos(carState.a);
    for (const sideways of [1.75, -1.75, 2.6, -2.6, 3.6, -3.6, 4.8, -4.8]) {
      for (const forward of [0.3, -1.4, 2, -2.6, 3.2]) {
        const x = carState.x + cosHeading * sideways + sinHeading * forward;
        const y = carState.y - sinHeading * sideways + cosHeading * forward;
        const ground = game.ground(x, y, carState.g + 0.6);
        if (
          ground === null ||
          carAbs(ground - carState.g) > 0.5 ||
          game.inB(x, y) ||
          (gatherCollision(x, y, carState.g, 2), pushCircleOut(x, y, 0.42))
        ) {
          continue;
        }
        const score = carAbs(sideways) * 1.3 + carAbs(forward) * 0.4 + (game.onR(x, y) ? 6 : 0) + (sideways < 0 ? 0.3 : 0);
        if (score < bestScore) {
          bestScore = score;
          bestSpot = [x, y, ground];
        }
      }
    }
    return bestSpot || [carState.x, carState.y, carState.g];
  };
  car.hide = () => setCockpitVisible(false);
  car.drop = () => {
    car.on = false;
    setCockpitVisible(false);
    updateCarSound(0);
  };
  function stepCar(dt, gasInput, steerInput, keys) {
    const wetness = uniforms.uWet.value;
    const winter = uniforms.uWinter.value;
    const grip = 8.2 * (1 - 0.22 * wetness - 0.42 * winter);
    const isHandbrake = !!keys.Space;
    carState.hb = isHandbrake ? 1 : 0;
    if (!car.rdy) {
      gasInput = steerInput = 0;
    }
    if ((speedCapTimer -= dt) < 0) {
      speedCapTimer = 0.3;
      let speedCap = carTopSpeed;
      const aheadX = carSin(carState.a) * carSign(carState.v || 1);
      const aheadY = carCos(carState.a) * carSign(carState.v || 1);
      const absSpeed = carAbs(carState.v);
      if (game.near(carState.x + aheadX * (90 + absSpeed * 2), carState.y + aheadY * (90 + absSpeed * 2), 255, 0)) {
        if (!game.near(carState.x + aheadX * (150 + absSpeed * 6), carState.y + aheadY * (150 + absSpeed * 6), 255, 0)) {
          speedCap = carMax(14, carMin(absSpeed, 22));
        }
      } else {
        speedCap = 9;
      }
      targetSpeedCap = speedCap;
    }
    car.cap += clamp(targetSpeedCap - car.cap, -7 * dt, 5 * dt);
    if ((pedestrianTimer -= dt) < 0 && ((pedestrianTimer = 0.08), (pedestrianAhead = 1000000000), false)) {
      const aheadX = carSin(carState.a) * carSign(carState.v);
      const aheadY = carCos(carState.a) * carSign(carState.v);
      const brakingZone = 5 + (carState.v * carState.v) / 9;
      for (const pedestrian of game.men) {
        const dx = pedestrian.x - carState.x;
        const dy = pedestrian.y - carState.y;
        if (carAbs(dx) > brakingZone || carAbs(dy) > brakingZone || carAbs((pedestrian.z || 0) + 0.15 - carState.g) > 2) {
          continue;
        }
        const along = dx * aheadX + dy * aheadY;
        const across = dx * aheadY - dy * aheadX - carState.w * carSign(carState.v) * 0;
        if (
          along > 0 &&
          along < brakingZone &&
          carAbs(across - ((along * along * carState.w) / (2 * carMax(3, carAbs(carState.v)))) * 1) < 1.45 &&
          along < pedestrianAhead
        ) {
          pedestrianAhead = along;
        }
      }
    }
    const isReversing = carState.v < -0.3 || (gasInput < 0 && carState.v < 0.5);
    const previousSpeed = carState.v;
    let throttle = gasInput > 0 ? gasInput : 0;
    let brake = 0;
    if (gasInput < 0 && carState.v > 0.5) {
      brake = -gasInput;
    }
    if (gasInput > 0 && carState.v < -0.4) {
      brake = gasInput;
      throttle = 0;
    }
    0;
    const yawDelta = hooks.car.drive(carState, dt, {
      throttle: isReversing ? (gasInput < 0 ? -gasInput : 0) : throttle,
      brake,
      steering: steerInput,
      handbrake: isHandbrake,
      reverse: isReversing,
      grip: grip / 8.2,
      slope: carState.sp,
      cap: car.cap,
    });
    const speed = carAbs(carState.v);
    const maxSteer = 0.6;
    let sinHeading = carSin(carState.a);
    let cosHeading = carCos(carState.a);
    let velocityX = 0;
    let velocityY = 0;
    player.yaw += yawDelta * hooks.car.follow;
    lastYaw += yawDelta * hooks.car.follow;
    const travel = carAbs(carState.v) * dt + carAbs(carState.vl) * dt;
    const substeps = carMin(8, Math.ceil(travel / 0.35) || 1);
    gatherCollision(carState.x, carState.y, carState.g, 4.5 + travel);
    let contactKind = 0;
    let impact = 0;
    const startX = carState.x;
    const startY = carState.y;
    for (let s = 0; s < substeps; s++) {
      velocityX = sinHeading * carState.v + cosHeading * carState.vl;
      velocityY = cosHeading * carState.v - sinHeading * carState.vl;
      carState.x += (velocityX * dt) / substeps;
      carState.y += (velocityY * dt) / substeps;
      for (let probeIndex = 0; probeIndex < 11; probeIndex++) {
        const probe = bodyProbes[probeIndex];
        const probeAlong = probe[0];
        const contact = pushCircleOut(
          carState.x + sinHeading * probeAlong + cosHeading * probe[1],
          carState.y + cosHeading * probeAlong - sinHeading * probe[1],
          probe[2],
        );
        if (!contact) {
          continue;
        }
        contactKind = contact;
        let pushLength = carSqrt(pushX * pushX + pushY * pushY);
        if (pushLength < 0.00001) {
          continue;
        }
        const normalX = pushX / pushLength;
        const normalY = pushY / pushLength;
        pushLength = carMin(pushLength, 0.45);
        carState.x += normalX * pushLength;
        carState.y += normalY * pushLength;
        const lateralNormal = normalX * cosHeading - normalY * sinHeading;
        carState.a += clamp(lateralNormal * pushLength * probeAlong * 0.32, -0.06, 0.06);
        const normalSpeed = velocityX * normalX + velocityY * normalY;
        const strikeResult =
          contact == 2 && hitOwner
            ? hooks.crash.strike(
                carState,
                hitOwner,
                velocityX,
                velocityY,
                normalX,
                normalY,
                carState.x + sinHeading * probeAlong + cosHeading * probe[1] - normalX * probe[2],
                carState.y + cosHeading * probeAlong - sinHeading * probe[1] - normalY * probe[2],
              )
            : null;
        if (strikeResult) {
          velocityX = strikeResult[0];
          velocityY = strikeResult[1];
          impact = carMax(impact, strikeResult[2]);
        } else if (normalSpeed < 0) {
          impact = carMax(impact, -normalSpeed);
          velocityX -= normalX * normalSpeed * 1.12;
          velocityY -= normalY * normalSpeed * 1.12;
          const damping = 1 - carMin(0.5, -normalSpeed * 0.03);
          velocityX *= damping;
          velocityY *= damping;
          if (contact == 2 && hitOwner && hitOwner.v < 3) {
            hitOwner.jl = 1;
          }
        }
        sinHeading = carSin(carState.a);
        cosHeading = carCos(carState.a);
        carState.v = velocityX * sinHeading + velocityY * cosHeading;
        carState.vl = velocityX * cosHeading - velocityY * sinHeading;
      }
    }
    if (contactKind == 1 && dt > 0) {
      const actualSpeed = ((carState.x - startX) * sinHeading + (carState.y - startY) * cosHeading) / dt;
      if (carAbs(carState.v) > carAbs(actualSpeed) + 0.3) {
        carState.v += (actualSpeed - carState.v) * carMin(1, dt * 8);
      }
    }
    if (isWheelOverEdge(carState.x, carState.y, carState.a, carState.g)) {
      contactKind = contactKind || 1;
      let escapeX = 0;
      let escapeY = 0;
      for (let i = 0; i < 12; i++) {
        const angle = (i * carPI) / 6;
        const sinAngle = carSin(angle);
        const cosAngle = carCos(angle);
        const groundSign = isDropOrStep(carState.x + sinAngle * 2.3, carState.y + cosAngle * 2.3, carState.g) ? -1 : 1;
        escapeX += sinAngle * groundSign;
        escapeY += cosAngle * groundSign;
      }
      const escapeLength = vectorLength(escapeX, escapeY);
      let isFreed = false;
      if (escapeLength > 0.5) {
        escapeX /= escapeLength;
        escapeY /= escapeLength;
        for (const nudge of [0.05, 0.12, 0.25, 0.45]) {
          if (!isFreed && !isWheelOverEdge(carState.x + escapeX * nudge, carState.y + escapeY * nudge, carState.a, carState.g)) {
            carState.x += escapeX * nudge;
            carState.y += escapeY * nudge;
            isFreed = true;
          }
        }
        if (isFreed) {
          velocityX = sinHeading * carState.v + cosHeading * carState.vl;
          velocityY = cosHeading * carState.v - sinHeading * carState.vl;
          const normalSpeed = velocityX * escapeX + velocityY * escapeY;
          if (normalSpeed < 0) {
            impact = carMax(impact, -normalSpeed);
            velocityX -= escapeX * normalSpeed * 1.05;
            velocityY -= escapeY * normalSpeed * 1.05;
            const crossHeading = sinHeading * escapeY - cosHeading * escapeX;
            const dotHeading = sinHeading * escapeX + cosHeading * escapeY;
            if (carAbs(dotHeading) < 0.97) {
              carState.a += clamp(-crossHeading * carSign(carState.v || 1) * 0.02, -0.03, 0.03);
            }
          }
          carState.v = velocityX * carSin(carState.a) + velocityY * carCos(carState.a);
          carState.vl = velocityX * carCos(carState.a) - velocityY * carSin(carState.a);
        }
      }
      if (!isFreed) {
        carState.x = safeX;
        carState.y = safeY;
        carState.a = safeHeading;
        carState.g = safeGround;
        impact = carMax(impact, carAbs(carState.v));
        carState.v *= -0.15;
        carState.vl = 0;
      }
    } else if (!contactKind) {
      safeDistance += vectorLength(carState.x - safeX, carState.y - safeY);
      safeX = carState.x;
      safeY = carState.y;
      safeHeading = carState.a;
      safeGround = carState.g;
    }
    if (impact > 1.2) {
      car.hits++;
      game.bump(carMin(1, impact / 13));
      hooks.crash.crunch(carState.x, carState.y, impact);
      carState.pv += impact * 0.05 * carSign(previousSpeed);
      carState.hv -= impact * 0.03;
      if (contactKind == 2 && hitOwner && !hitOwner.cell && !hitOwner.body) {
        game.honk(0.8);
      }
    }
    const ground = game.ground(carState.x, carState.y, carState.g + 0.6);
    const groundFront = game.ground(carState.x + sinHeading * 1.21, carState.y + cosHeading * 1.21, carState.g + 0.6);
    const groundRear = game.ground(carState.x - sinHeading * 1.21, carState.y - cosHeading * 1.21, carState.g + 0.6);
    if (ground !== null) {
      const rise = ground - carState.g;
      carState.g += carAbs(rise) > 1.5 ? rise : rise * carMin(1, dt * 12);
      if (groundFront !== null && groundRear !== null && carAbs(groundFront - groundRear) < 0.9) {
        carState.sp += (clamp(Math.atan((groundFront - groundRear) / 2.42), -0.15, 0.15) - carState.sp) * carMin(1, dt * 6);
      }
    }
    const bumpCell = Math.floor(carState.x / 2.6) * 7919 + Math.floor(carState.y / 2.6);
    if (bumpCell !== lastBumpCell) {
      const noise = carAbs(carSin(bumpCell * 12.9898) * 43758.5453) % 1;
      const bumpStrength = carMin(1, speed / 12);
      const isOnTracks = game.onT(carState.x, carState.y);
      if (lastBumpCell && speed > 1 && (isOnTracks || noise < 0.3)) {
        carState.hv -= (isOnTracks ? 0.3 : 0.16) * bumpStrength;
        carState.rv += (((noise * 37) % 1) - 0.5) * (isOnTracks ? 0.3 : 0.16) * bumpStrength;
        carState.pv += (((noise * 91) % 1) - 0.5) * 0.14 * bumpStrength;
        if (isOnTracks) {
          playBumpThud(bumpStrength * 0.5);
        }
      }
      lastBumpCell = bumpCell;
    }
    for (let i = 0; i < 3; i++) {
      const step = dt / 3;
      carState.pv += ((clamp(hooks.car.bodyPitch, -0.09, 0.09) - carState.p) * 95 - carState.pv * 9) * step;
      carState.p += carState.pv * step;
      carState.rv += ((clamp(hooks.car.bodyRoll, -0.17, 0.17) - carState.r) * 80 - carState.rv * 8) * step;
      carState.r += carState.rv * step;
      carState.hv += (-carState.h * 170 - carState.hv * 11) * step;
      carState.h = clamp(carState.h + carState.hv * step, -0.06, 0.05);
    }
    const moved = vectorLength(carState.x - startX, carState.y - startY);
    car.dist += moved;
    if (carAbs(gasInput) > 0.3 && moved < 0.4 * dt && car.rdy && pedestrianAhead > 4) {
      stuckTime += dt;
    } else if (speed > 1.5) {
      stuckTime = carMax(0, stuckTime - dt * 2);
    }
    const wasStuck = car.stuck;
    car.stuck = stuckTime > 1.8 || (car.stuck && stuckTime > 0.2);
    if (car.stuck != wasStuck) {
      game.ui();
    }
    if (car.sig) {
      if (carAbs(carState.st) > (0.1 * maxSteer) / 0.6 + 0.02 && carSign(carState.st) == (car.sig == 2 ? 1 : -1) * 1) {
        hasSteeredIntoTurn = 1;
      } else if (hasSteeredIntoTurn && carAbs(carState.st) < 0.015) {
        car.sig = 0;
        hasSteeredIntoTurn = 0;
      }
    }
    if (carAbs(player.yaw - lastYaw) > 0.00001) {
      sinceLookTime = 0;
    } else {
      sinceLookTime += dt;
    }
    let yawOffset = wrapAngle(player.yaw - carState.a);
    if (carAbs(yawOffset) > 2.55) {
      player.yaw = carState.a + carSign(yawOffset) * 2.55;
      yawOffset = carSign(yawOffset) * 2.55;
    }
    if (sinceLookTime > 0.9 && speed > 0.8) {
      const blend = carMin(1, dt * 4.5);
      const targetYawOffset = hooks.car.heading(carState);
      player.yaw += (targetYawOffset - yawOffset) * blend;
      player.pitch += (hooks.car.pitch - player.pitch) * blend;
    }
    player.pitch = clamp(player.pitch, -1.1, 0.7);
    lastYaw = player.yaw;
    syncPlayerToCar();
  }
  const bodyMatrix = new Matrix4();
  const relativeMatrix = new Matrix4();
  const unusedMatrix = new Matrix4();
  const scratchMatrix = new Matrix4();
  const eyePosition = [-0, -0, -0];
  const updateBodyMatrix = () =>
    bodyMatrix
      .makeRotationY(-carState.a)
      .multiply(scratchMatrix.makeRotationX(carState.sp + carState.p))
      .multiply(scratchMatrix.makeRotationZ(carState.r))
      .setPosition(carState.x, carState.g + carState.h, -carState.y);
  const syncPlayerToCar = () => {
    updateBodyMatrix();
    const elements = bodyMatrix.elements;
    const eyeX = DRIVER_EYE[0] + clamp(-carState.w * carState.v * 0.0035, -0.03, 0.03);
    const eyeY = DRIVER_EYE[1];
    const eyeZ = DRIVER_EYE[2] + clamp(carState.ax * 0.006, -0.04, 0.025);
    eyePosition[0] = elements[0] * eyeX + elements[4] * eyeY + elements[8] * eyeZ + elements[12];
    eyePosition[1] = elements[1] * eyeX + elements[5] * eyeY + elements[9] * eyeZ + elements[13];
    eyePosition[2] = elements[2] * eyeX + elements[6] * eyeY + elements[10] * eyeZ + elements[14];
    player.x = carState.x;
    player.y = carState.y;
    player.g = carState.g;
    player.ry = player.y3 = eyePosition[1];
  };
  const cameraTilt = [-0, -0];
  car.cam = (cameraOut) => {
    if (!hooks.car.inside) {
      return hooks.car.camera(carState, cameraOut, player);
    }
    cameraOut.x = eyePosition[0];
    cameraOut.y = eyePosition[1];
    cameraOut.z = eyePosition[2];
    const yawOffset = wrapAngle(player.yaw - carState.a);
    const bodyPitch = carState.sp + carState.p * 0.9;
    const bodyRoll = carState.r * 0.8;
    cameraTilt[0] = bodyPitch * carCos(yawOffset) + bodyRoll * carSin(yawOffset);
    cameraTilt[1] = bodyRoll * carCos(yawOffset) - bodyPitch * carSin(yawOffset);
    return cameraTilt;
  };
  car.own = () =>
    hooks.car.inside
      ? game.own(eyePosition[0], eyePosition[1], eyePosition[2], 0.34, updateBodyMatrix(), depthUnsquashMatrix)
      : game.own(carState.x, carState.g + 6, -carState.y, 6.15, updateBodyMatrix());
  const depthSquash = 0.25;
  const depthSquashMatrix = new Matrix4().set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, depthSquash, depthSquash - 1, 0, 0, 0, 1);
  const depthUnsquashMatrix = depthSquashMatrix.clone().invert();
  let warmupStep = 0;
  let buildSteps = null;
  let cockpitGeometry = null;
  let atlasTexture = null;
  let cockpitMaterial = null;
  let rainGlassMesh = null;
  let prepareStartedAt = 0;
  const partMatrices = Array.from(
    {
      length: 10,
    },
    () => new Matrix4(),
  );
  const partMatricesUniform = {
    value: partMatrices,
  };
  const viewProjectionUniform = {
    value: new Matrix4(),
  };
  const atlasUniform = {
    value: null,
  };
  const dashLightsUniform = {
    value: new THREE.Vector4(),
  };
  const mirrorCarsUniform = {
    value: [0, 1, 2].map(() => new THREE.Vector4()),
  };
  const wiperUniform = {
    value: new THREE.Vector4(-1, 1, 0, 0),
  };
  const timeUniform = {
    value: 0,
  };
  const speedUniform = {
    value: 0,
  };
  const translationMatrix = new Matrix4();
  const setCockpitVisible = (isVisible) => {
    if (car.mesh) {
      car.mesh.userData.on = isVisible;
    }
    if (rainGlassMesh && !isVisible) {
      rainGlassMesh.visible = false;
    }
  };
  car.prep = (budgetMs = 5) => {
    if (car.rdy) {
      return true;
    }
    prepareStartedAt ||= performance.now();
    if (!cockpitMaterial) {
      cockpitMaterial = game.sh(cabinVertex, cabinFragment, {
        uK: partMatricesUniform,
        uVR: viewProjectionUniform,
        uAt: atlasUniform,
        uDl: dashLightsUniform,
        uRv: mirrorCarsUniform,
      });
      cockpitMaterial.userData.ok.want(4);
    }
    cockpitMaterial.userData.ok.see(4);
    const startedAt = performance.now();
    if (!cockpitGeometry) {
      buildSteps ||= buildCarCockpitGeometry(THREE);
      do {
        const buildStep = buildSteps.next();
        if (buildStep.done) {
          cockpitGeometry = buildStep.value;
          buildSteps = null;
        }
      } while (!cockpitGeometry && performance.now() - startedAt < budgetMs);
      return false;
    }
    if (!atlasTexture) {
      buildSteps ||= drawDashboardAtlas();
      let atlas;
      do {
        const atlasStep = buildSteps.next();
        if (atlasStep.done) {
          atlas = atlasStep.value;
        }
      } while (!atlas && performance.now() - startedAt < budgetMs * 0.6);
      if (atlas) {
        buildSteps = null;
        atlasTexture = new THREE.DataTexture(atlas.data, atlas.w, atlas.h);
        atlasTexture.colorSpace = THREE.NoColorSpace;
        atlasTexture.magFilter = THREE.LinearFilter;
        atlasTexture.minFilter = THREE.LinearMipmapLinearFilter;
        atlasTexture.generateMipmaps = true;
        atlasTexture.anisotropy = 4;
        atlasTexture.needsUpdate = true;
        atlasUniform.value = atlasTexture;
        game.up(atlasTexture);
      }
      return false;
    }
    if (!car.mesh) {
      const mesh = (car.mesh = game.add(
        cockpitGeometry,
        cabinVertex,
        cabinFragment,
        {
          uK: partMatricesUniform,
          uVR: viewProjectionUniform,
          uAt: atlasUniform,
          uDl: dashLightsUniform,
          uRv: mirrorCarsUniform,
        },
        '',
        {
          noShadow: true,
          refl: false,
        },
      ));
      mesh.userData.on = false;
      mesh.userData.rk = 0;
      return false;
    }
    if (warmupStep < 4) {
      const warmupX = player.x + (warmupStep & 1 ? 130 : -130);
      const warmupY = player.y + (warmupStep & 2 ? 130 : -130);
      warmupStep++;
      getWallsOffRoads(game.tileOf(warmupX, warmupY), warmupX, warmupY);
      return false;
    }
    if (!cockpitMaterial.userData.ok.r && performance.now() - prepareStartedAt < 6000) {
      return false;
    }
    car.rdy = true;
    return true;
  };
  car.build = () => (prepareStartedAt ? performance.now() - prepareStartedAt : 0);
  car.vp = () => {
    const cameraPosition = uniforms.uCam.value;
    viewProjectionUniform.value
      .copy(depthSquashMatrix)
      .multiply(uniforms.uVP.value)
      .multiply(translationMatrix.makeTranslation(cameraPosition.x, cameraPosition.y, cameraPosition.z));
  };
  const setPartMatrix = (target, pivotX, pivotY, pivotZ, tiltAngle, spinAngle) =>
    target
      .copy(relativeMatrix)
      .multiply(scratchMatrix.makeTranslation(pivotX, pivotY, pivotZ))
      .multiply(scratchMatrix.makeRotationX(tiltAngle))
      .multiply(scratchMatrix.makeRotationZ(spinAngle));
  const unusedZero = 0;
  let wiperTime = 0;
  let freshenerSwingZ = 0;
  let freshenerSpeedZ = 0;
  let freshenerSwingX = 0;
  let freshenerSpeedX = 0;
  let shownKmh = 0;
  let shownRpm = 0;
  let lastBlink = 0;
  car.draw = (dt, camera) => {
    hooks.car.draw(carState);
    if (!car.mesh) {
      return;
    }
    if (!hooks.car.inside) {
      setCockpitVisible(false);
      return;
    }
    setCockpitVisible(true);
    const cameraPosition = camera.position;
    relativeMatrix.copy(bodyMatrix);
    const elements = relativeMatrix.elements;
    elements[12] -= cameraPosition.x;
    elements[13] -= cameraPosition.y;
    elements[14] -= cameraPosition.z;
    partMatrices[0].copy(relativeMatrix);
    const kmh = carAbs(carState.v) * 3.6;
    shownKmh += (kmh - shownKmh) * carMin(1, dt * 8);
    shownRpm += (carState.rpm - shownRpm) * carMin(1, dt * 12);
    setPartMatrix(
      partMatrices[1],
      STEERING_WHEEL_MOUNT[0],
      STEERING_WHEEL_MOUNT[1],
      STEERING_WHEEL_MOUNT[2],
      -STEERING_WHEEL_MOUNT[3],
      -carState.st * 7.5,
    );
    const cosTilt = carCos(INSTRUMENT_PANEL_MOUNT[3]);
    const sinTilt = carSin(INSTRUMENT_PANEL_MOUNT[3]);
    for (let needleIndex = 0; needleIndex < 2; needleIndex++) {
      const gauge = GAUGE_LAYOUT[needleIndex];
      const gaugeY = gauge[1];
      const gaugeZ = 0;
      setPartMatrix(
        partMatrices[2 + needleIndex],
        INSTRUMENT_PANEL_MOUNT[0] + gauge[0],
        INSTRUMENT_PANEL_MOUNT[1] + gaugeY * cosTilt + gaugeZ * sinTilt,
        INSTRUMENT_PANEL_MOUNT[2] - gaugeY * sinTilt + gaugeZ * cosTilt,
        -INSTRUMENT_PANEL_MOUNT[3],
        2.25 -
          4.5 * (needleIndex ? shownRpm / 8000 : carMin(shownKmh, 180) / 180) +
          (needleIndex ? carSin(timeUniform.value * 31) * 0.004 : 0),
      );
    }
    const gearColumn = carState.ge < 0 ? 1 : ((carState.ge - 1) / 2) | 0;
    const gearRow = carState.ge < 0 || (carState.ge - 1) % 2 ? 1 : -1;
    const shiftBlend = carState.gt > 0 ? 0.35 : 1;
    setPartMatrix(
      partMatrices[4],
      0,
      0.53,
      -0.12,
      gearRow * 0.13 * shiftBlend + carSin(timeUniform.value * 23) * 0.004,
      -(gearColumn - 1) * 0.09,
    );
    const pouring = uniforms.uPour.value;
    const rainAmount = carMax(pouring, uniforms.uSnow.value * 0.6);
    const isRaining = rainAmount > 0.02;
    const wiperPeriod = rainAmount > 0.6 ? 1.05 : 1.6;
    if (isRaining || wiperTime > 0) {
      wiperTime += dt;
      if (wiperTime >= wiperPeriod) {
        wiperTime = isRaining ? wiperTime % wiperPeriod : 0;
      }
      if (!isRaining && wiperTime < dt * 1.5) {
        wiperTime = 0;
      }
    }
    const wiperPhase = (wiperTime / wiperPeriod) * 2;
    const pingPong = wiperPhase < 1 ? wiperPhase : 2 - wiperPhase;
    const wiperAngle = pingPong * pingPong * (3 - 2 * pingPong) * 1.95;
    for (let wiperIndex = 0; wiperIndex < 2; wiperIndex++) {
      setPartMatrix(
        partMatrices[5 + wiperIndex],
        WIPER_PIVOTS[wiperIndex][0],
        WIPER_PIVOTS[wiperIndex][1],
        WIPER_PIVOTS[wiperIndex][2],
        WINDSHIELD_TILT,
        0.02 + wiperAngle,
      );
    }
    {
      const step = dt / 3;
      for (let i = 0; i < 3; i++) {
        freshenerSpeedZ += (-(freshenerSwingZ - clamp(carState.ax * 0.09, -0.6, 0.6) * 1) * 85 - freshenerSpeedZ * 2.2) * step;
        freshenerSwingZ += freshenerSpeedZ * step;
        freshenerSpeedX += (-(freshenerSwingX + clamp(carState.w * carState.v * 0.09, -0.7, 0.7)) * 85 - freshenerSpeedX * 2.2) * step;
        freshenerSwingX += freshenerSpeedX * step;
      }
    }
    setPartMatrix(
      partMatrices[7],
      REAR_MIRROR_POSITION[0] + 0,
      REAR_MIRROR_POSITION[1] - 0.03,
      REAR_MIRROR_POSITION[2] - 0.012,
      freshenerSwingZ,
      freshenerSwingX,
    );
    const night = uniforms.uNight.value;
    const isBlinkOn = (uniforms.uTime.value * 1.45) % 1 < 0.5;
    if (car.sig && isBlinkOn != lastBlink) {
      lastBlink = isBlinkOn;
      playBlinkerClick(isBlinkOn);
    }
    dashLightsUniform.value.set(
      clamp(night * 1.6, 0, 1),
      (car.sig && isBlinkOn ? (car.sig == 4 ? 1 : 2) : 0) + (carState.hb ? 4 : 0),
      0,
      carState.g,
    );
    if ((mirrorTimer -= dt) < 0) {
      mirrorTimer = 0.05;
      const sinHeading = carSin(carState.a);
      const cosHeading = carCos(carState.a);
      let mirrorCarCount = 0;
      for (const mirrorSlot of mirrorCarsUniform.value) {
        mirrorSlot.w = 0;
      }
      for (const vehicle of game.cars) {
        const dx = vehicle.x - carState.x;
        const dy = vehicle.y - carState.y;
        const behind = -(dx * sinHeading + dy * cosHeading);
        if (behind < 4 || behind > 70 || mirrorCarCount > 2) {
          continue;
        }
        const sideways = dx * cosHeading - dy * sinHeading;
        if (!(carAbs(sideways) > 9)) {
          mirrorCarsUniform.value[mirrorCarCount++].set(sideways, behind - 2, vehicle.c || 0, vehicle.bus ? 1.25 : 0.86);
        }
      }
    }
    timeUniform.value = (timeUniform.value + dt) % 600;
    speedUniform.value = carAbs(carState.v);
    if (rainAmount > 0.03 || dryingTimer > 0) {
      if (!rainGlassMesh) {
        const rainMaterial = game.sh(
          windshieldVertex,
          windshieldFragment,
          {
            uK0: {
              value: partMatrices[0],
            },
            uVR: viewProjectionUniform,
            uW: wiperUniform,
            uWp: {
              value: WIPER_PIVOTS.map((wiperPivot) => new THREE.Vector2(wiperPivot[0], 0)),
            },
            uRt: timeUniform,
            uRs: speedUniform,
          },
          {
            transparent: true,
            depthWrite: false,
          },
        );
        rainGlassMesh = new THREE.Mesh(buildWindshieldGlassGeometry(THREE), rainMaterial);
        rainGlassMesh.frustumCulled = false;
        rainGlassMesh.renderOrder = 40;
        game.scene.add(rainGlassMesh);
      }
      dryingTimer = rainAmount > 0.03 ? 25 : dryingTimer - dt;
      rainGlassMesh.visible = true;
      wiperUniform.value.set(
        wiperTime > 0 ? wiperTime : -1,
        wiperPeriod,
        rainAmount > 0.03 ? 0.35 + 0.65 * rainAmount : (0.35 * dryingTimer) / 25,
        0,
      );
    } else if (rainGlassMesh) {
      rainGlassMesh.visible = false;
    }
  };
  let mirrorTimer = 0;
  let dryingTimer = 0;
  let engineAudio = null;
  const makeNoiseBuffer = (audioContext, seconds) => {
    const buffer = audioContext.createBuffer(1, audioContext.sampleRate * seconds, audioContext.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      samples[i] = Math.random() * 2 - 1;
    }
    return buffer;
  };
  const createEngineAudio = () => {
    const audioContext = game.ac();
    if (!audioContext) {
      return null;
    }
    const destination = game.out() || audioContext.destination;
    const masterGain = audioContext.createGain();
    masterGain.gain.value = 0;
    masterGain.connect(destination);
    const harmonics = [0, 0.16, 1, 0.22, 0.62, 0.12, 0.34, 0.08, 0.2, 0.05, 0.12];
    const engineWave = audioContext.createPeriodicWave(new Float32Array(harmonics.length), new Float32Array(harmonics));
    const engineOscillator = audioContext.createOscillator();
    const engineFilter = audioContext.createBiquadFilter();
    const engineGain = audioContext.createGain();
    const tremoloGain = audioContext.createGain();
    const firingLfo = audioContext.createOscillator();
    const lfoDepth = audioContext.createGain();
    engineOscillator.setPeriodicWave(engineWave);
    engineFilter.type = 'lowpass';
    engineFilter.Q.value = 1.1;
    engineGain.gain.value = 0;
    tremoloGain.gain.value = 1;
    firingLfo.type = 'triangle';
    lfoDepth.gain.value = 0.12;
    firingLfo.connect(lfoDepth);
    lfoDepth.connect(tremoloGain.gain);
    engineOscillator.connect(engineFilter);
    engineFilter.connect(tremoloGain);
    tremoloGain.connect(engineGain);
    engineGain.connect(masterGain);
    engineOscillator.start();
    firingLfo.start();
    const noiseBuffer = makeNoiseBuffer(audioContext, 2.7);
    const makeNoiseVoice = (filterType, frequency, quality) => {
      const source = audioContext.createBufferSource();
      const filter = audioContext.createBiquadFilter();
      const gain = audioContext.createGain();
      source.buffer = noiseBuffer;
      source.loop = true;
      filter.type = filterType;
      filter.frequency.value = frequency;
      filter.Q.value = quality;
      gain.gain.value = 0;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      source.start(0, Math.random() * 2);
      return {
        f: filter.frequency,
        g: gain.gain,
      };
    };
    const hornGain = audioContext.createGain();
    hornGain.gain.value = 0;
    hornGain.connect(masterGain);
    for (const hornFrequency of [392, 494]) {
      const hornOscillator = audioContext.createOscillator();
      const hornFilter = audioContext.createBiquadFilter();
      hornOscillator.type = 'sawtooth';
      hornOscillator.frequency.value = hornFrequency;
      hornFilter.type = 'bandpass';
      hornFilter.frequency.value = 1100;
      hornFilter.Q.value = 0.7;
      hornOscillator.connect(hornFilter);
      hornFilter.connect(hornGain);
      hornOscillator.start();
    }
    return {
      ac: audioContext,
      m: masterGain.gain,
      ef: engineOscillator.frequency,
      lf: firingLfo.frequency,
      lp: engineFilter.frequency,
      g: engineGain.gain,
      h: hornGain.gain,
      nb: noiseBuffer,
      o: masterGain,
      int: makeNoiseVoice('bandpass', 420, 0.9),
      tyre: makeNoiseVoice('lowpass', 220, 0.6),
      wind: makeNoiseVoice('bandpass', 900, 0.5),
      wet: makeNoiseVoice('highpass', 2600, 0.4),
    };
  };
  let soundTimer = 0;
  const updateCarSound = (dt) => {
    return hooks.car.sound(car, dt, hornTime > 0, {
      ac: game.ac(),
      out: game.out(),
      on: game.snd(),
    });
    if (!engineAudio && !car.on) {
      return;
    }
    if (!dt) {
      if (engineAudio) {
        engineAudio.m.setTargetAtTime(0, engineAudio.ac.currentTime, 0.08);
      }
      return;
    }
    if ((soundTimer -= dt) > 0) {
      return;
    }
    soundTimer = 0.03;
    if (!game.snd()) {
      if (engineAudio) {
        engineAudio.m.setTargetAtTime(0, engineAudio.ac.currentTime, 0.05);
      }
      return;
    }
    if (!(engineAudio ||= createEngineAudio())) {
      return;
    }
    const now = engineAudio.ac.currentTime;
    const speed = carAbs(carState.v);
    const rpm = carState.rpm;
    const throttle = carState.thr;
    const rampParam = (audioParam, target, smoothing = 0.05) => audioParam.setTargetAtTime(target, now, smoothing);
    rampParam(engineAudio.m, 1, 0.1);
    rampParam(engineAudio.ef, rpm / 60, 0.04);
    rampParam(engineAudio.lf, rpm / 120, 0.05);
    rampParam(engineAudio.lp, 170 + rpm * 0.09 + throttle * 520);
    rampParam(engineAudio.g, 0.085 + 0.05 * throttle + 0.03 * carMin(1, rpm / 5000));
    rampParam(engineAudio.int.f, 260 + rpm * 0.11);
    rampParam(engineAudio.int.g, 0.012 + 0.05 * throttle * carMin(1, rpm / 3500));
    rampParam(engineAudio.tyre.f, 130 + speed * 13);
    rampParam(engineAudio.tyre.g, carMin(0.22, speed * 0.011));
    rampParam(engineAudio.wind.f, 500 + speed * 22);
    rampParam(engineAudio.wind.g, carMin(0.07, speed * speed * 0.00008));
    rampParam(engineAudio.wet.g, uniforms.uWet.value * carMin(0.05, speed * 0.003) * (1 - uniforms.uWinter.value));
    rampParam(engineAudio.h, hornTime > 0 ? 0.16 : 0, 0.012);
  };
  const playNoiseBurst = (frequency, quality, duration, volume, filterType = 'bandpass') => {
    if (!engineAudio || !game.snd()) {
      return;
    }
    const audioContext = engineAudio.ac;
    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();
    const now = audioContext.currentTime;
    source.buffer = engineAudio.nb;
    filter.type = filterType;
    filter.frequency.value = frequency;
    filter.Q.value = quality;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(engineAudio.o);
    source.start(now, Math.random() * 2, duration + 0.05);
  };
  const playGearClunk = () => playNoiseBurst(210, 1.2, 0.07, 0.2);
  const playBumpThud = (strength) => playNoiseBurst(95, 0.8, 0.12, 0.5 * strength, 'lowpass');
  const playBlinkerClick = (isOn) => playNoiseBurst(isOn ? 1900 : 1300, 5, 0.022, 0.16);
  car.horn = (isLongPress) => {
    hornTime = isLongPress ? 9 : carMin(hornTime, 0.12);
  };
  car.snd = (dt) => {
    if (hornTime > 0) {
      hornTime -= dt;
    }
    if (car.on) {
      updateCarSound(dt);
    }
  };
  car.step = stepCar;
  car.sigSet = (signalMode) => {
    car.sig = car.sig == signalMode ? 0 : signalMode;
    hasSteeredIntoTurn = 0;
  };
  car.look = () => {
    sinceLookTime = 0;
  };
  car.why = () => {
    gatherCollision(carState.x, carState.y, carState.g, 4);
    const report = [];
    for (let i = 0; i < wallCount; i++) {
      const offset = i * 4;
      const ax = wallSegments[offset];
      const ay = wallSegments[offset + 1];
      const dx = wallSegments[offset + 2] - ax;
      const dy = wallSegments[offset + 3] - ay;
      const t = clamp(((carState.x - ax) * dx + (carState.y - ay) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1);
      const distance = vectorLength(carState.x - ax - dx * t, carState.y - ay - dy * t);
      if (distance < 2.6) {
        report.push('стена ' + distance.toFixed(1) + ' дл ' + vectorLength(dx, dy).toFixed(1));
      }
    }
    for (let i = 0; i < obstacleCount; i++) {
      const offset = i * 8;
      const distance = vectorLength(obstacles[offset] - carState.x, obstacles[offset + 1] - carState.y);
      if (distance < obstacles[offset + 4] + 2.6) {
        report.push(['столб', 'машина', 'ход'][obstacles[offset + 6]] + ' ' + distance.toFixed(1) + ' ' + obstacles[offset + 4]);
      }
    }
    if (isWheelOverEdge(carState.x, carState.y, carState.a, carState.g)) {
      report.push('край');
    }
    return (
      report.join('; ') +
      ' | v ' +
      carState.v.toFixed(2) +
      ' ge ' +
      carState.ge +
      ' thr ' +
      carState.thr.toFixed(2) +
      ' pd ' +
      (pedestrianAhead < 100000000 ? pedestrianAhead.toFixed(1) : '-') +
      ' cap ' +
      car.cap.toFixed(0) +
      ' sp ' +
      carState.sp.toFixed(3) +
      ' h ' +
      hitKind
    );
  };
  car.stats = () => ({
    stk: stuckTime,
    pd: pedestrianAhead,
    cap: car.cap,
    v: carState.v,
    hit: car.hits,
    dist: car.dist,
    tris: cockpitGeometry ? cockpitGeometry.index.count / 3 : 0,
    vert: cockpitGeometry ? cockpitGeometry.attributes.position.count : 0,
  });
  return car;
}
