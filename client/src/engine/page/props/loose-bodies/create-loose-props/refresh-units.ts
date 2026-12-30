import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { groupIndexByKind, looseGroups } from '../kit.ts';
import type { WorldContext } from '../../../player/on-foot.ts';
import type { DetailTile } from '../../../tiles/tile-assembly/kit.ts';
import type { createPlacement } from './placement.ts';
import type { LooseUnit } from './units.ts';

type Placement = ReturnType<typeof createPlacement>;

const BAG_KIND = 14;

const isTileNear = (tile: DetailTile, player: { x: number; y: number }) => !(Math.abs(tile.originX + 250 - player.x) > 340 || Math.abs(tile.originY + 250 - player.y) > 340);

/** третий ящик в ряду ложится сверху на два предыдущих */
const stackLiftAt = (spots: ArrayLike<number>, offset: number) =>
  spots[offset] == 6 &&
  offset >= 10 &&
  spots[offset - 5] == 6 &&
  spots[offset - 10] == 6 &&
  vectorLength(
    (spots[offset - 4] + spots[offset - 9]) / 2 - spots[offset + 1],
    (spots[offset - 3] + spots[offset - 8]) / 2 - spots[offset + 2],
  ) < 0.05
    ? 0.4
    : 0;

interface RefreshParts {
  context: WorldContext;
  groupPools: LooseUnit[][];
  releaseUnit: Placement['releaseUnit'];
  placeUnit: Placement['placeUnit'];
  isWinter: () => boolean;
  getRichness: () => number;
}

/** раздаёт предметы местам вокруг игрока и забирает их у дальних */
export function createUnitRefresh({ context, groupPools, releaseUnit, placeUnit, isWinter, getRichness }: RefreshParts) {
  const { player, detailTiles } = context;
  const lastScan = { x: 1000000000, y: 0, winter: -1, rich: -1, looseStamp: 0 };
  const releaseFarUnits = (isWinterNow: number, isRich: number, isReset: boolean) => {
    for (let i = 0; i < looseGroups.length; i++) {
      const groupDef = looseGroups[i];
      for (const unit of groupPools[i]) {
        if (!unit.on) {
          continue;
        }
        if (!isRich && !unit.lite) {
          releaseUnit(unit);
          continue;
        }
        const body = unit.b[0];
        const dx = body.x - player.x;
        const dy = -body.z - player.y;
        const distanceSq = dx * dx + dy * dy;
        if (groupDef.kind < 0 || groupDef.kind == BAG_KIND) {
          if (distanceSq > (groupDef.kind == BAG_KIND ? 3600 : 10000) || isReset || (groupDef.kind == BAG_KIND && isWinterNow)) {
            releaseUnit(unit);
          }
          continue;
        }
        const keepRadius = (groupDef.showRadius! + 12) * (isRich ? 1 : 0.75);
        if (
          isReset ||
          distanceSq > keepRadius * keepRadius ||
          !detailTiles.has(unit.tile!.tileIndex) ||
          detailTiles.get(unit.tile!.tileIndex) !== unit.tile
        ) {
          releaseUnit(unit);
        }
      }
    }
  };
  /** ближе по чётности места: так соседние предметы чередуют окраску */
  const chooseUnit = (kind: number, spotIndex: number, isRich: number) => {
    let chosen: LooseUnit | null = null;
    for (const candidate of groupPools[groupIndexByKind[kind]]) {
      if (candidate.on || !(isRich || candidate.lite)) {
        continue;
      }
      const isSameParity = (candidate.variant & 1) == (spotIndex & 1);
      if (chosen && !isSameParity) {
        continue;
      }
      chosen = candidate;
      if (isSameParity) {
        break;
      }
    }
    return chosen;
  };
  const fillSpots = (tile: DetailTile, radiusShare: number, isWinterNow: number, isRich: number) => {
    const spots = tile.loose;
    for (let offset = 0, spotIndex = 0; offset < spots.length; offset += 5, spotIndex++) {
      if (tile.spotUnits![spotIndex] != -1) {
        continue;
      }
      const kind = spots[offset];
      if (kind > 9 && kind != 13 && kind < 15) {
        continue;
      }
      const groupDef = looseGroups[groupIndexByKind[kind]];
      const x = spots[offset + 1];
      const y = spots[offset + 2];
      const dx = x - player.x;
      const dy = y - player.y;
      const radius = groupDef.showRadius! * radiusShare * (isRich ? 1 : 0.75);
      if (dx * dx + dy * dy > radius * radius || (groupDef.season == 1 && isWinterNow) || (groupDef.season == 2 && !isWinterNow)) {
        continue;
      }
      const unit = chooseUnit(kind, spotIndex, isRich);
      if (unit && placeUnit(unit, x, y, spots[offset + 3], spots[offset + 4], stackLiftAt(spots, offset))) {
        unit.tile = tile;
        unit.spotIndex = spotIndex;
        tile.spotUnits![spotIndex] = unit.variant;
      }
    }
  };
  const refreshUnits = () => {
    const isWinterNow = isWinter() ? 1 : 0;
    const isRich = getRichness();
    const moved = Math.abs(player.x - lastScan.x) + Math.abs(player.y - lastScan.y);
    let looseStamp = 0;
    for (const tile of detailTiles.values()) {
      looseStamp += tile.loose ? tile.tileIndex + 1 : 0;
    }
    if (
      (moved < 3 && isWinterNow == lastScan.winter && isRich == lastScan.rich && looseStamp == lastScan.looseStamp) ||
      (context.job && !context.job('looseProps'))
    ) {
      return;
    }
    const isReset = moved > 200 || isWinterNow != lastScan.winter;
    lastScan.x = player.x;
    lastScan.y = player.y;
    lastScan.looseStamp = looseStamp;
    lastScan.winter = isWinterNow;
    lastScan.rich = isRich;
    releaseFarUnits(isWinterNow, isRich, isReset);
    if (!(player.eyeHeight > 60)) {
      for (const radiusShare of [0.18, 0.42, 1]) {
        for (const tile of detailTiles.values()) {
          if (!tile.loose || !tile.loose.length) {
            continue;
          }
          if (!tile.spotUnits) {
            tile.spotUnits = new Int16Array(tile.loose.length / 5).fill(-1);
          }
          if (isTileNear(tile, player)) {
            fillSpots(tile, radiusShare, isWinterNow, isRich);
          }
        }
      }
    }
  };
  return refreshUnits;
}
