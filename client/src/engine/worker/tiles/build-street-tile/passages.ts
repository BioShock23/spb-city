import { addPassageSection } from './passages/passage-section.ts';
import { tracePassageAxis } from './passages/passage-axis.ts';
import { workerCityState } from '../worker-city.ts';
import { TILE_SIZE, hash01 } from '../../../shared/city/grid.ts';
import { firstOfGroups, wallColorOf } from '../../geometry/facades.ts';
import type { Passage } from '../../../shared/city/decode/buildings.ts';
import type { StreetTileParts } from '../build-street-tile.ts';

/** арка проезда: ось, нормали и размеры */
export interface PassageParts extends Pick<StreetTileParts, 'tile' | 'originX' | 'originY' | 'ground'> {
  passage: Passage;
  path: ArrayLike<number>;
  pointCount: number;
  halfWidth: number;
  height: number;
  vaultColor: number[];
  i: number;
  xs: number[];
  ys: number[];
  normalsX: number[];
  normalsY: number[];
  /** точки, продлённые до стены дома */
  extendedEnds: number[];
}

/** арки проездов сквозь дома: свод, пол и торцы */
export function addPassages({ tile, originX, originY, ground }: Pick<StreetTileParts, 'tile' | 'originX' | 'originY' | 'ground'>) {
  for (const passage of workerCityState.passagesByTileWorkerCity.get(tile) || []) {
    const path = passage.path;
    const halfWidth = passage.w / 2;
    const pointCount = path.length / 2;
    let height = passage.w > 3 ? 3.9 : 3;
    if (path[0] < originX || path[0] >= originX + TILE_SIZE || path[1] < originY || path[1] >= originY + TILE_SIZE) {
      continue;
    }
    const buildingIndex = firstOfGroups(passage as Required<Passage>);
    const vaultColor = passageWallColor(buildingIndex);
    if (buildingIndex >= 0) {
      height = Math.max(
        2.2,
        Math.min(
          height,
          (workerCityState.workerCity.buildings.heightQuarters[buildingIndex] -
            workerCityState.workerCity.buildings.baseHeightQuarters[buildingIndex]) /
            4 -
            0.35,
        ),
      );
    }
    const { xs, ys, normalsX, normalsY, extendedEnds } = tracePassageAxis({ pointCount, path, passage, originX, originY, halfWidth, tile });
    for (let i = 0; i < pointCount - 1; i++) {
      addPassageSection({ xs, i, ys, ground, normalsX, normalsY, vaultColor, halfWidth, height, extendedEnds });
    }
  }
}

/** цвет стен арки: приглушённый цвет дома */
function passageWallColor(buildingIndex: number) {
  return buildingIndex < 0 ||
    ([4, 5, 7, 9].includes(workerCityState.workerCity.buildings.style[buildingIndex]) &&
      !workerCityState.workerCity.buildings.wallColorIndex[buildingIndex])
    ? [196, 176, 140]
    : wallColorOf(
        buildingIndex,
        workerCityState.workerCity.buildings.style[buildingIndex] == 10 ? 6 : workerCityState.workerCity.buildings.style[buildingIndex],
        hash01(buildingIndex, 1),
        workerCityState.workerCity.buildings.flags[buildingIndex] & 1,
      ).map((channel: number, channelIndex: number) => channel * 0.62 + [72, 65, 52][channelIndex]);
}
