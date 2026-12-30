import { createWireSupportFinder } from './overhead-wires/wire-support.ts';
import { anchorWireEnds, addCrossSpans } from './overhead-wires/contact-wires.ts';
import { capHeightNearBridge, tileTouchesBridgeApproach } from '../../landmarks/nevsky-bridge.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { TILE_SIZE } from '../../../shared/city/grid.ts';
import { workerCityState } from '../worker-city.ts';
import { SKIPPED_BRIDGES } from '../exclusions.ts';
import type { StreetTileParts } from '../build-street-tile.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';

/** рисует отрезок провода, если его середина в плитке */
export function createWireDrawer({ isInTile, decals, originX, originY }: Pick<StreetTileParts, 'isInTile' | 'decals' | 'originX' | 'originY'>) {
  return (ax: number, ay: number, az: number, bx: number, by: number, bz: number) => {
    az = capHeightNearBridge(ax, ay, az);
    bz = capHeightNearBridge(bx, by, bz);
    const wireLength = vectorLength(bx - ax, by - ay, bz - az);
    if (wireLength < 0.3 || !isInTile((ax + bx) / 2, (ay + by) / 2)) {
      return;
    }
    const tangent: Vec3 = [(bx - ax) / wireLength, (bz - az) / wireLength, -(by - ay) / wireLength];
    const wireColor: Vec3 = [26, 27, 30];
    const startLeft = decals.addVertex(ax - originX, az, -(ay - originY), 25, ...tangent, ...wireColor, 0, 1);
    const startRight = decals.addVertex(ax - originX, az, -(ay - originY), 25, ...tangent, ...wireColor, 0, -1);
    const endRight = decals.addVertex(bx - originX, bz, -(by - originY), 25, ...tangent, ...wireColor, 0, -1);
    const endLeft = decals.addVertex(bx - originX, bz, -(by - originY), 25, ...tangent, ...wireColor, 0, 1);
    decals.quad(startLeft, startRight, endRight, endLeft);
  };
}

/** провод вдоль одной линии и его крепления */
export interface WireParts extends Pick<StreetTileParts, 'isInTile' | 'addWire'> {
  path: ArrayLike<number>;
  heights: ArrayLike<number> | null | undefined;
  /** сдвиги проводов поперёк линии */
  offsets: number[];
  /** линия, к которой относится конец провода */
  group: string | number;
  /** сколько линий сходится в конце */
  endCounts: Map<string, number>;
  endKey: (path: ArrayLike<number>, i: number, group: string | number) => string;
  findWireSupport: ReturnType<typeof createWireSupportFinder>;
  supportReach: number;
  supportY: number;
  wireY: number;
  nextAt: number;
  segmentLength: number;
  x: number;
  y: number;
  dirX: number;
  dirY: number;
  fromZ: number;
  toZ: number;
}

/** контактная сеть трамвая и троллейбуса с растяжками к домам и столбам */
export function addContactNetwork({ isInTile, originX, originY, blocks, tile, isOnRoadway, ground, addWire, tramLines, roads }: Pick<StreetTileParts, 'isInTile' | 'originX' | 'originY' | 'blocks' | 'tile' | 'isOnRoadway' | 'ground' | 'addWire' | 'tramLines' | 'roads'>) {
  const findWireSupport = createWireSupportFinder({ isInTile, originX, originY, blocks, tile, isOnRoadway, ground });
  const endCounts = new Map<string, number>();
  const endKey = (path: ArrayLike<number>, i: number, group: string | number) => Math.round(path[i] * 2) + ',' + Math.round(path[i + 1] * 2) + ',' + group;
  const countEnds = (path: ArrayLike<number>, group: string | number) => {
    for (const i of [0, path.length - 2]) {
      const key = endKey(path, i, group);
      endCounts.set(key, (endCounts.get(key) || 0) + 1);
    }
  };
  const addContactWires = (path: ArrayLike<number>, heights: ArrayLike<number> | null | undefined, offsets: number[], wireY: number, supportReach: number, supportY: number, group: string | number) => {
    let nextAt = 8;
    anchorWireEnds({ path, isInTile, endCounts, endKey, group, heights, offsets, findWireSupport, supportReach, supportY, addWire, wireY });
    for (let i = 0; i < path.length - 2; i += 2) {
      const x = path[i];
      const y = path[i + 1];
      const segmentLength = vectorLength(path[i + 2] - x, path[i + 3] - y);
      if (segmentLength < 0.2) {
        continue;
      }
      const dirX = (path[i + 2] - x) / segmentLength;
      const dirY = (path[i + 3] - y) / segmentLength;
      const fromZ = heights ? heights[i / 2] : 0;
      const toZ = heights ? heights[i / 2 + 1] : 0;
      const pieces = Math.max(
        1,
        Math.ceil(segmentLength / (fromZ + toZ < 0.6 && tileTouchesBridgeApproach(originX, originY, TILE_SIZE) ? 6 : 40)),
      );
      const miterAt = (i: number) => {
        if (i < 0 || i + 3 >= path.length) {
          return 0;
        }
        const dx = path[i + 2] - path[i];
        const dy = path[i + 3] - path[i + 1];
        const otherLength = vectorLength(dx, dy) || 1;
        const denominator = 1 + (dirX * dx + dirY * dy) / otherLength;
        return denominator < 0.5 ? 0 : Math.max(-1.5, Math.min(1.5, (dirX * dy - dirY * dx) / otherLength / denominator));
      };
      const startMiter = miterAt(i - 2);
      const endMiter = miterAt(i + 2);
      for (const offset of offsets) {
        for (let k = 0; k < pieces; k++) {
          const from = (segmentLength * k) / pieces + (k ? 0 : offset * -startMiter);
          const to = (segmentLength * (k + 1)) / pieces - (k == pieces - 1 ? offset * endMiter : 0);
          addWire(
            x + dirX * from - dirY * offset,
            y + dirY * from + dirX * offset,
            fromZ + ((toZ - fromZ) * k) / pieces + wireY,
            x + dirX * to - dirY * offset,
            y + dirY * to + dirX * offset,
            fromZ + ((toZ - fromZ) * (k + 1)) / pieces + wireY,
          );
        }
      }
      nextAt = addCrossSpans({
        nextAt,
        segmentLength,
        x,
        dirX,
        y,
        dirY,
        fromZ,
        toZ,
        isInTile,
        findWireSupport,
        supportReach,
        supportY,
        addWire,
      });
      nextAt -= segmentLength;
    }
  };
  for (const [path] of tramLines) {
    countEnds(path, 0);
  }
  for (const [path, heights] of tramLines) {
    addContactWires(path, heights, [0], 5.7, 3, 5.95, 0);
  }
  const trolleyRoads =
    vectorLength(originX + 250, originY + 250) > 6500
      ? []
      : roads.filter(
          (road) =>
            road.roadClass > 0 &&
            road.roadClass < 3 &&
            road.w >= 10 &&
            !road.isShortNetwork &&
            !SKIPPED_BRIDGES.has(workerCityState.workerCity.nameSkip[road.nameIndex]),
        );
  for (const road of trolleyRoads) {
    countEnds(road.points, road.w + '/' + road.isOneWay);
  }
  for (const road of trolleyRoads) {
    const wireOffset = road.w / 2 - 3.4;
    addContactWires(
      road.points,
      road.z,
      road.isOneWay ? [wireOffset - 0.3, wireOffset + 0.3] : [wireOffset - 0.3, wireOffset + 0.3, -wireOffset - 0.3, -wireOffset + 0.3],
      5.6,
      road.w / 2 + 0.9,
      5.9,
      road.w + '/' + road.isOneWay,
    );
  }
}
