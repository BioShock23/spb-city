import { Matrix4, Vector3 } from 'three';
import { vectorLength } from '../../shared/math/vector-length.js';
import { CITY_MIN_X, CITY_MIN_Y, TILE_COLUMNS, TILE_ROWS, TILE_SIZE, projectLonLat, tileIndexAt } from '../../shared/city/grid.js';
import { distanceOutsideCity } from './bounds.js';
import { queryElement } from '../boot/page-context.js';
import { tileStreamingState } from '../tiles/tile-streaming.js';
import { placePlayer, placementState, player, setPlayerMode } from '../player/placement.js';
import { showToast } from '../ui/hud.js';
import { streetLightsState, towerLightSpots } from '../render/street-lights.js';
import { launchShip, riverFestivalState } from '../places/river-festival.js';
import { clamp } from '../../shared/math/scalar.js';

export const groundHeightState = {
  isInsidePier: undefined,
  bridgeRaise: 0,
  bridgeRaiseGoal: 0,
  isBridgeRaisedByPlayers: false,
  palaceBridge: undefined,
};

/** точка внутри контура воды, за городом берётся край */
export function isWaterAt(x, y) {
  if (distanceOutsideCity(x, y) >= 0) {
    x = clamp(x, CITY_MIN_X + 1, CITY_MIN_X + TILE_COLUMNS * TILE_SIZE - 1);
    y = clamp(y, CITY_MIN_Y + 1, CITY_MIN_Y + TILE_ROWS * TILE_SIZE - 1);
  }
  const waterAreas = tileStreamingState.city.W.get(tileIndexAt(x, y));
  if (!waterAreas) {
    return false;
  }
  let isInside = false;
  for (const area of waterAreas) {
    const points = area.p;
    for (let i = 0, previous = points.length - 2; i < points.length; previous = i, i += 2) {
      if (
        points[i + 1] > y != points[previous + 1] > y &&
        x < ((points[previous] - points[i]) * (y - points[i + 1])) / (points[previous + 1] - points[i + 1]) + points[i]
      ) {
        isInside = !isInside;
      }
    }
  }
  return isInside;
}

export const elevatedRoadsByTile = new Map();

export const roadsByTile = new Map();

groundHeightState.isInsidePier = () => false;

/** высота полотна моста под точкой, минус 9 если нет */
export function roadDeckHeightAt(x, y, maxHeight) {
  let highest = -9;
  for (const road of elevatedRoadsByTile.get(tileIndexAt(x, y)) || []) {
    if (road.nm && groundHeightState.bridgeRaise > 0.02 && tileStreamingState.city.names[road.nm - 1] == 'Дворцовый мост') {
      const alongBridge =
        groundHeightState.palaceBridge &&
        ((x - groundHeightState.palaceBridge.A[0]) * (groundHeightState.palaceBridge.B[0] - groundHeightState.palaceBridge.A[0]) +
          (y - groundHeightState.palaceBridge.A[1]) * (groundHeightState.palaceBridge.B[1] - groundHeightState.palaceBridge.A[1])) /
          groundHeightState.palaceBridge.L;
      if (
        groundHeightState.palaceBridge &&
        alongBridge > groundHeightState.palaceBridge.c0 &&
        alongBridge < groundHeightState.palaceBridge.c1
      ) {
        continue;
      }
    }
    const points = road.p;
    for (let i = 0; i < points.length - 2; i += 2) {
      const startHeight = road.z ? road.z[i / 2] : 0;
      const endHeight = road.z ? road.z[i / 2 + 1] : 0;
      if (!road.br && startHeight < 0.3 && endHeight < 0.3) {
        continue;
      }
      const dx = points[i + 2] - points[i];
      const dy = points[i + 3] - points[i + 1];
      const t = clamp(((x - points[i]) * dx + (y - points[i + 1]) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1);
      if (vectorLength(points[i] + dx * t - x, points[i + 1] + dy * t - y) < road.w / 2 + (road.own ? 0.5 : road.wat ? 2.1 : 0.9)) {
        const deckHeight = startHeight + (endHeight - startHeight) * t + 0.15;
        if (deckHeight < maxHeight + 1.1 && deckHeight > highest) {
          highest = deckHeight;
        }
      }
    }
  }
  return highest;
}

/** высота низа моста над водой, 99 если моста нет */
export function bridgeUndersideAt(x, y) {
  let lowest = 99;
  for (const road of elevatedRoadsByTile.get(tileIndexAt(x, y)) || []) {
    if (!road.br || !road.wat) {
      continue;
    }
    const points = road.p;
    if (!road.L_) {
      road.L_ = [0];
      for (let i = 2; i < points.length; i += 2) {
        road.L_.push(road.L_[i / 2 - 1] + vectorLength(points[i] - points[i - 2], points[i + 1] - points[i - 1]));
      }
    }
    const bridgeLength = road.L_[road.L_.length - 1] || 1;
    const spanCount = bridgeLength > 90 ? Math.max(1, Math.round(bridgeLength / 48)) : 1;
    for (let i = 0; i < points.length - 2; i += 2) {
      const dx = points[i + 2] - points[i];
      const dy = points[i + 3] - points[i + 1];
      const t = clamp(((x - points[i]) * dx + (y - points[i + 1]) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1);
      if (vectorLength(points[i] + dx * t - x, points[i + 1] + dy * t - y) > road.w / 2 + 2.5) {
        continue;
      }
      const deckHeight = road.z ? road.z[i / 2] + (road.z[i / 2 + 1] - road.z[i / 2]) * t : 0;
      const deckThicknessAt = (distance) => {
        const nearPier = Math.abs((((distance / bridgeLength) * spanCount) % 1) * 2 - 1);
        const thickness =
          spanCount > 1 ? 1.1 + 2.4 * nearPier * nearPier : Math.min(0.5 + 2.2 * nearPier * nearPier * nearPier, deckHeight + 2.6);
        return road.c == 6 ? Math.min(0.35 + nearPier * nearPier * 0.5, thickness) : thickness;
      };
      const startDistance = road.L_[i / 2];
      const endDistance = road.L_[i / 2 + 1];
      lowest = Math.min(
        lowest,
        deckHeight -
          (spanCount > 1
            ? deckThicknessAt(startDistance) + (deckThicknessAt(endDistance) - deckThicknessAt(startDistance)) * t
            : deckThicknessAt(startDistance + (endDistance - startDistance) * t)),
      );
    }
  }
  return lowest;
}

export function groundHeightAt(x, y, maxHeight) {
  const deckHeight = roadDeckHeightAt(x, y, maxHeight);
  return isWaterAt(x, y) ? (deckHeight > -9 ? deckHeight : null) : Math.max(deckHeight, 0.15);
}

/** попадает ли точка моста на соседнюю дорогу той же высоты */
export function isOnAnotherRoad(ownRoad, x, y, height, directionX, directionY) {
  for (const road of elevatedRoadsByTile.get(tileIndexAt(x, y)) || []) {
    if (road === ownRoad || road.c > 4) {
      continue;
    }
    const points = road.p;
    for (let i = 0; i < points.length - 2; i += 2) {
      const dx = points[i + 2] - points[i];
      const dy = points[i + 3] - points[i + 1];
      const pieceLength = vectorLength(dx, dy) || 1;
      const along = ((x - points[i]) * dx + (y - points[i + 1]) * dy) / pieceLength;
      if (along < 0 || along > pieceLength) {
        continue;
      }
      if (
        Math.abs((x - points[i]) * dy - (y - points[i + 1]) * dx) / pieceLength <
          road.w / 2 + (Math.abs(directionX * dx + directionY * dy) / pieceLength > 0.9 ? 2.6 : -0.2) &&
        Math.abs((road.z ? road.z[i / 2] + ((road.z[i / 2 + 1] - road.z[i / 2]) * along) / pieceLength : 0) - height) < 1.3
      ) {
        return true;
      }
    }
  }
  return false;
}

const roadsNearCache = new Map();

/** дороги в плитках вокруг точки */
export const roadsNear = (x, y, tileRadius) => {
  const key = (Math.floor((x - CITY_MIN_X) / TILE_SIZE) * 10000 + Math.floor((y - CITY_MIN_Y) / TILE_SIZE)) * 2 + tileRadius;
  let roads = roadsNearCache.get(key);
  if (roads) {
    return roads;
  }
  if (roadsNearCache.size > 60) {
    roadsNearCache.clear();
  }
  roadsNearCache.set(key, (roads = new Set()));
  for (let rowOffset = -tileRadius; rowOffset <= tileRadius; rowOffset++) {
    for (let columnOffset = -tileRadius; columnOffset <= tileRadius; columnOffset++) {
      for (const road of roadsByTile.get(tileIndexAt(x + columnOffset * TILE_SIZE, y + rowOffset * TILE_SIZE)) || []) {
        roads.add(road);
      }
    }
  }
  return roads;
};

/** название ближайшей улицы */
export function streetNameAt(x, y, maxDistance = 45) {
  let nearest = maxDistance;
  let nameIndex = 0;
  for (const road of roadsNear(x, y, 0)) {
    if (!road.nm) {
      continue;
    }
    const points = road.p;
    for (let i = 0; i < points.length - 2; i += 2) {
      const dx = points[i + 2] - points[i];
      const dy = points[i + 3] - points[i + 1];
      const t = clamp(((x - points[i]) * dx + (y - points[i + 1]) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1);
      const distance = vectorLength(points[i] + dx * t - x, points[i + 1] + dy * t - y) - road.w / 2;
      if (distance < nearest) {
        nearest = distance;
        nameIndex = road.nm;
      }
    }
  }
  return nameIndex ? tileStreamingState.city.names[nameIndex - 1] : '';
}

/** адрес и название дома, на который смотрит игрок */
export function addressInFront(x, y) {
  const buildings = tileStreamingState.city.B;
  const lookX = Math.sin(player.yaw);
  const lookY = Math.cos(player.yaw);
  let bestScore = 28;
  let address = '';
  for (let rowOffset = -1; rowOffset < 2; rowOffset++) {
    for (let columnOffset = -1; columnOffset < 2; columnOffset++) {
      const tileIndex = tileIndexAt(x + columnOffset * 250, y + rowOffset * 250);
      const firstBuilding = buildings.t0[tileIndex];
      if (!(firstBuilding === undefined || firstBuilding < 0)) {
        for (let buildingIndex = firstBuilding; buildingIndex < firstBuilding + buildings.tn[tileIndex]; buildingIndex++) {
          const nameIndex = buildings.name.get(buildingIndex);
          if (buildings.num[buildingIndex] < 0 && !nameIndex) {
            continue;
          }
          const ringStart = buildings.ring[buildings.r0[buildingIndex]];
          const ringEnd = buildings.ring[buildings.r0[buildingIndex] + 1];
          if (!(Math.abs(buildings.px[ringStart] - x) > 140 || Math.abs(buildings.py[ringStart] - y) > 140)) {
            for (let pointIndex = ringStart; pointIndex < ringEnd; pointIndex++) {
              const nextPoint = pointIndex + 1 < ringEnd ? pointIndex + 1 : ringStart;
              const dx = buildings.px[nextPoint] - buildings.px[pointIndex];
              const dy = buildings.py[nextPoint] - buildings.py[pointIndex];
              const t = clamp(
                ((x - buildings.px[pointIndex]) * dx + (y - buildings.py[pointIndex]) * dy) / (dx * dx + dy * dy + 1e-9),
                0,
                1,
              );
              const toWallX = buildings.px[pointIndex] + dx * t - x;
              const toWallY = buildings.py[pointIndex] + dy * t - y;
              const distance = vectorLength(toWallX, toWallY);
              const score = distance + (distance > 1 ? 5 - (5 * (toWallX * lookX + toWallY * lookY)) / distance : 0);
              if (score < bestScore) {
                bestScore = score;
                address = [
                  buildings.num[buildingIndex] >= 0
                    ? tileStreamingState.city.names[buildings.street[buildingIndex] - 1] +
                      ', ' +
                      tileStreamingState.city.nums[buildings.num[buildingIndex]]
                    : '',
                  nameIndex ? tileStreamingState.city.names[nameIndex - 1] : '',
                ];
              }
            }
          }
        }
      }
    }
  }
  return address;
}

const distanceToPalaceBridge = () => vectorLength(player.x + 430, player.y - 240);

/** разводит или сводит мост, пешехода с моста убирает на берег */
export function raisePalaceBridge(isRaised) {
  groundHeightState.isBridgeRaisedByPlayers = isRaised;
  if (isRaised == !!groundHeightState.bridgeRaiseGoal) {
    return;
  }
  groundHeightState.bridgeRaiseGoal = isRaised ? 1 : 0;
  queryElement('#bbr').classList.toggle('on', !!groundHeightState.bridgeRaiseGoal);
  showToast(groundHeightState.bridgeRaiseGoal ? 'Дворцовый мост разводится, идёт бриг с алыми парусами' : 'Дворцовый мост сводится');
  if (groundHeightState.bridgeRaiseGoal) {
    launchShip();
    riverFestivalState.burstDelay = 8;
  }
  if (isRaised && placementState.playerMode == 'walk' && distanceToPalaceBridge() < 130) {
    placePlayer(-262, 196, 287);
  }
}

/** разводит или сводит мост и подводит к нему игрока */
export function togglePalaceBridge() {
  if (placementState.playerMode == 'sub') {
    placementState.playerMode = 'walk';
  }
  raisePalaceBridge(!groundHeightState.bridgeRaiseGoal);
  const distance = distanceToPalaceBridge();
  if (
    groundHeightState.bridgeRaiseGoal &&
    placementState.playerMode != 'boat' &&
    (distance > 900 || (placementState.playerMode == 'walk' && distance > 450))
  ) {
    if (placementState.playerMode == 'fly') {
      setPlayerMode('walk');
    }
    placePlayer(-262, 196, 287);
  }
}

export const bridgeLeaves = [];

/** поворачивает створки Дворцового моста и сообщает подсветке их положение */
export function stepPalaceBridge(dt) {
  if (!groundHeightState.palaceBridge) {
    return;
  }
  const gap = groundHeightState.bridgeRaiseGoal - groundHeightState.bridgeRaise;
  if (Math.abs(gap) > 0.0001) {
    groundHeightState.bridgeRaise = clamp(groundHeightState.bridgeRaise + (Math.sign(gap) * dt) / 9, 0, 1);
  }
  const openness = groundHeightState.bridgeRaise * groundHeightState.bridgeRaise * (3 - 2 * groundHeightState.bridgeRaise);
  const axis = new Vector3(...groundHeightState.palaceBridge.axis).normalize();
  for (const [leafMatrix, hinge, side] of bridgeLeaves) {
    leafMatrix
      .makeTranslation(hinge[0], hinge[1], hinge[2])
      .multiply(new Matrix4().makeRotationAxis(axis, side * openness * 0.76))
      .multiply(new Matrix4().makeTranslation(-hinge[0], -hinge[1], -hinge[2]));
  }
  if (streetLightsState.nightLights) {
    if (!streetLightsState.nightLights.N.leaf && bridgeLeaves.length) {
      const [hingeA, hingeB] = bridgeLeaves.map((bridgeLeaf) => bridgeLeaf[1]);
      const halfSpan = [(hingeB[0] - hingeA[0]) / 2, 0, (hingeB[2] - hingeA[2]) / 2];
      streetLightsState.nightLights.hi({
        tower: [...projectLonLat(30.1781, 59.98703), 10],
        tips: towerLightSpots,
        leaf: bridgeLeaves.map(([leafMatrix, hinge], leafIndex) => [
          leafMatrix,
          hinge,
          halfSpan.map((component) => (leafIndex ? -component * 0.99 : component * 0.99)),
          [axis.x * 14.6, 0, axis.z * 14.6],
        ]),
      });
    } else if (streetLightsState.nightLights.N.leaf && Math.abs(gap) > 0.0001) {
      streetLightsState.nightLights.N.leaf();
    }
  }
}
