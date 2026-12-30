import { hooks } from '../../../../game.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { MAX_SOLID_DOTS, addObstacle } from './contacts.ts';
import type { DetailTile, Tile } from '../../tiles/tile-assembly/kit.ts';
import type { CarGame } from '../car-drive.ts';
import type { Contacts } from './contacts.ts';
import type { createPropFootprints } from './prop-footprint.ts';

const solidPropKinds = [
  'trafficLight',
  'crossingSign',
  'stop',
  'metro',
  'stat',
  'bust',
  'bench',
  'metroStairs',
  'play',
  'swing',
  'porch',
  'mdoor',
];

const lowerBound = (sortedCodes: ArrayLike<number>, code: number) => {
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

/** клетки 20 на 20 см, занятые на высоте пешехода; нечётные зимой не мешают */
export function gatherSolidDots(contacts: Contacts, detail: DetailTile, isWinter: boolean, x: number, y: number, range: number) {
  const solidCells = detail.solidCells!;
  const originX = detail.origin[0] - 10;
  const originY = detail.origin[1] + 510;
  const columnMin = Math.max(0, Math.floor((x - range - originX) / 0.2));
  const columnMax = Math.min(2599, Math.floor((x + range - originX) / 0.2));
  const rowMin = Math.max(0, Math.floor((originY - y - range) / 0.2));
  const rowMax = Math.min(2599, Math.floor((originY - y + range) / 0.2));
  for (let row = rowMin; row <= rowMax && columnMax >= columnMin; row++) {
    for (
      let i = lowerBound(solidCells, (row * 2600 + columnMin) * 2), lastCode = (row * 2600 + columnMax) * 2 + 1;
      i < solidCells.length && solidCells[i] <= lastCode && contacts.dotCount < MAX_SOLID_DOTS;
      i++
    ) {
      const cellCode = solidCells[i];
      if (cellCode & 1 && isWinter) {
        continue;
      }
      const column = (cellCode >>> 1) % 2600;
      const offset = contacts.dotCount++ * 2;
      contacts.solidDots[offset] = originX + (column + 0.5) * 0.2;
      contacts.solidDots[offset + 1] = originY - (((cellCode >>> 1) / 2600) | 0) * 0.2 - 0.1;
    }
  }
}

export function gatherProps(contacts: Contacts, detail: DetailTile, getPropFootprint: ReturnType<typeof createPropFootprints>, x: number, y: number, range: number) {
  for (const propKind of solidPropKinds) {
    const instances = detail.inst![propKind];
    if (!instances) {
      continue;
    }
    const footprint = getPropFootprint(propKind);
    if (footprint) {
      for (let i = 0; i < instances.length; i += 8) {
        const propX = detail.origin[0] + instances[i];
        const propY = detail.origin[1] - instances[i + 2];
        if (Math.abs(propX - x) > range + 5 || Math.abs(propY - y) > range + 5) {
          continue;
        }
        const cosYaw = Math.cos(instances[i + 3]);
        const sinYaw = Math.sin(instances[i + 3]);
        const offsetX = footprint[0] * instances[i + 4];
        const offsetZ = footprint[1] * instances[i + 6];
        addObstacle(
          contacts,
          propX + offsetX * cosYaw + offsetZ * sinYaw,
          propY + offsetX * sinYaw - offsetZ * cosYaw,
          Math.PI / 2 - instances[i + 3],
          footprint[2] * instances[i + 4],
          Math.max(0.02, footprint[3] * instances[i + 6]),
          1,
        );
      }
    }
  }
}

/** гранитные спуски к воде */
export function gatherDescents(contacts: Contacts, tile: Tile, x: number, y: number, range: number) {
  for (let staSpots = tile.waterStairs, i = 0; i < staSpots.length; i += 4) {
    if (Math.abs(staSpots[i] - x) < range + 5 && Math.abs(staSpots[i + 1] - y) < range + 5) {
      addObstacle(
        contacts,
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

export function gatherParapets(contacts: Contacts, tile: Tile, x: number, y: number, range: number) {
  for (let parapets = tile.parapets, i = 0; i < parapets.length; i += 8) {
    if (
      parapets[i + 5] < 0.35 ||
      Math.min(parapets[i], parapets[i + 2]) > x + range ||
      Math.max(parapets[i], parapets[i + 2]) < x - range ||
      Math.min(parapets[i + 1], parapets[i + 3]) > y + range ||
      Math.max(parapets[i + 1], parapets[i + 3]) < y - range
    ) {
      continue;
    }
    const halfThickness = parapets[i + 4] / 2;
    const dx = parapets[i + 2] - parapets[i];
    const dy = parapets[i + 3] - parapets[i + 1];
    addObstacle(
      contacts,
      (parapets[i] + parapets[i + 2]) / 2 - parapets[i + 6] * halfThickness,
      (parapets[i + 1] + parapets[i + 3]) / 2 - parapets[i + 7] * halfThickness,
      Math.atan2(dx, dy),
      vectorLength(dx, dy) / 2 + 0.12,
      halfThickness + 0.1,
      1,
    );
  }
}

export function gatherParkedCars(contacts: Contacts, detail: DetailTile, x: number, y: number, range: number) {
  const parkedList = detail.park;
  const localX = x - detail.origin[0];
  const localY = detail.origin[1] - y;
  for (let i = 0; i < parkedList.length; i += 4) {
    if (Math.abs(parkedList[i] - localX) < range + 2 && Math.abs(parkedList[i + 1] - localY) < range + 2) {
      addObstacle(
        contacts,
        detail.origin[0] + parkedList[i],
        detail.origin[1] - parkedList[i + 1],
        Math.PI - parkedList[i + 2],
        2.15,
        0.9,
        2,
        hooks.crash.parked(detail, i),
      );
    }
  }
}

export function gatherLampPosts(contacts: Contacts, tile: Tile, x: number, y: number, range: number) {
  const localX = x - tile.originX;
  const localY = tile.originY - y;
  for (let lamps = tile.lamps, i = 0; i < lamps.length; i += 5) {
    if (lamps[i + 4] < 3 && Math.abs(lamps[i] - localX) < range && Math.abs(lamps[i + 2] - localY) < range) {
      addObstacle(contacts, tile.originX + lamps[i], tile.originY - lamps[i + 2], 0, 0.16, 0, 0);
    }
  }
}

export function gatherTrees(contacts: Contacts, tile: Tile, x: number, y: number, range: number) {
  const localX = x - tile.originX;
  const localY = tile.originY - y;
  for (let trees = tile.trees, i = 0; i < trees.length; i += 2) {
    if (Math.abs(trees[i] - localX) < range && Math.abs(trees[i + 1] - localY) < range) {
      addObstacle(
        contacts,
        tile.originX + trees[i],
        tile.originY - trees[i + 1],
        0,
        tile.treeHeights[i / 2] < 3.1 ? tile.treeHeights[i / 2] * 0.3 : 0.42,
        0,
        0,
      );
    }
  }
}

export function gatherBridgeRailings(contacts: Contacts, game: CarGame, x: number, y: number, ground: number, range: number) {
  for (const road of game.roadsNear(x, y, 0)) {
    if (road.isBridge && !road.own && !road.wide && (road.roadClass == 6 || road.isOverWater)) {
      for (let points = road.points, i = 0; i < points.length - 2; i += 2) {
        if (
          Math.min(points[i], points[i + 2]) > x + range + 28 ||
          Math.max(points[i], points[i + 2]) < x - range - 28 ||
          Math.min(points[i + 1], points[i + 3]) > y + range + 28 ||
          Math.max(points[i + 1], points[i + 3]) < y - range - 28
        ) {
          continue;
        }
        const dx = points[i + 2] - points[i];
        const dy = points[i + 3] - points[i + 1];
        const segmentLength = vectorLength(dx, dy) || 1;
        const pieceCount = Math.ceil(segmentLength / 3);
        const railOffset = road.w / 2 - 0.1 + (road.roadClass == 6 ? 0 : road.in ? 3.1 : road.roadClass == 5 ? 0.6 : 2.2);
        for (let k = 0; k < pieceCount; k++) {
          const t = (k + 0.5) / pieceCount;
          const midX = points[i] + dx * t;
          const midY = points[i + 1] + dy * t;
          const deckHeight = road.z ? road.z[i / 2] + (road.z[i / 2 + 1] - road.z[i / 2]) * t : 0;
          if (!(
            Math.abs(deckHeight + 0.15 - ground) > 1.2 ||
            Math.abs(midX - x) > range + railOffset + 2 ||
            Math.abs(midY - y) > range + railOffset + 2
          )) {
            for (let side = -1; side < 2; side += 2) {
              if (road.in && side > 0) {
                continue;
              }
              const railX = midX - (dy / segmentLength) * railOffset * side;
              const railY = midY + (dx / segmentLength) * railOffset * side;
              if (
                !game.roadDirectionAt(
                  midX - (dy / segmentLength) * (railOffset + 0.5) * side,
                  midY + (dx / segmentLength) * (railOffset + 0.5) * side,
                )
              ) {
                addObstacle(contacts, railX, railY, Math.atan2(dx, dy), segmentLength / pieceCount / 2, 0.06, 1);
              }
            }
          }
        }
      }
    }
  }
}
