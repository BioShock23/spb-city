import { workerCityState } from '../../worker-city.ts';
import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { buildingHits, ROADSIDE_PROBE_OFFSETS } from '../../ground-mask.ts';
import { hash01 } from '../../../../shared/city/grid.ts';
import type { MappedObjectParts } from '../../build-street-tile.ts';

/** знаки пешеходного перехода у широкой дороги, если рядом нет светофора */
export function placeCrossingSigns({ findNearestRoad, x, y, tile, addInstance }: Pick<MappedObjectParts, 'findNearestRoad' | 'x' | 'y' | 'tile' | 'addInstance'>) {
  const near = findNearestRoad(x, y, 6);
  if (
    !near ||
    near.r.w < 6 ||
    (workerCityState.pointsByTile.get(tile) || []).some((other: number[]) => other[0] == 1 && vectorLength(other[1] - x, other[2] - y) < 16)
  ) {
    return;
  }
  const offset = near.r.w / 2 + 0.6;
  for (const side of near.r.isOneWay ? [1] : [1, -1]) {
    if (
      !buildingHits.hitsSquare(
        tile,
        near.x + near.dy * offset * side - near.dx * 2.6 * side,
        near.y - near.dx * offset * side - near.dy * 2.6 * side,
        0.3,
      )
    ) {
      addInstance(
        'crossingSign',
        near.x + near.dy * offset * side - near.dx * 2.6 * side,
        near.y - near.dx * offset * side - near.dy * 2.6 * side,
        near.z + 0.12,
        Math.atan2(-near.dx * side, near.dy * side),
        1,
        1,
        1,
        0,
      );
    }
  }
}

/** остановка у края ближайшей дороги */
export function placeBusStop({ findNearestRoad, x, y, tile, addInstance }: Pick<MappedObjectParts, 'findNearestRoad' | 'x' | 'y' | 'tile' | 'addInstance'>) {
  const near = findNearestRoad(x, y, 30);
  if (!near) {
    return;
  }
  let dx = x - near.x;
  let dy = y - near.y;
  let awayLength = vectorLength(dx, dy);
  if (awayLength < 0.5) {
    dx = near.dy;
    dy = -near.dx;
    awayLength = 1;
  }
  dx /= awayLength;
  dy /= awayLength;
  const offset = near.r.w / 2 + 1.9;
  if (!buildingHits.hitsAtOffsets(tile, near.x + dx * offset, near.y + dy * offset, Math.atan2(-dx, dy), ROADSIDE_PROBE_OFFSETS)) {
    addInstance('stop', near.x + dx * offset, near.y + dy * offset, 0.15, Math.atan2(-dx, dy), 1, 1, 1, hash01(x, y));
  }
}
