import { tileIndexAt } from '../../shared/city/grid.ts';
import { createCatBehavior } from './street-cats/cat-behavior.ts';
import { catPoses } from './street-cats/cat-poses.ts';
import { CAT_CELL_SIZE } from './street-cats/constants.ts';
import { createCatDrawing } from './street-cats/drawing.ts';
import { createCatPopulation } from './street-cats/population.ts';
import { placeRoofCat } from './street-cats/roof-cat.ts';
import { createSpotFinder } from './street-cats/spawn-spot.ts';
import { createSurroundings } from './street-cats/surroundings.ts';
import type { WorldContext } from '../player/on-foot.ts';
import type { TrackMotion } from './street-cats/drawing.ts';

type StreetCatsWorld = Pick<
  WorldContext,
  | 'add'
  | 'proto'
  | 'player'
  | 'city'
  | 'segs'
  | 'segsUp'
  | 'isInsideBuilding'
  | 'ground'
  | 'roadsNear'
  | 'detailTiles'
  | 'tiles'
  | 'citySound'
  | 'toast'
  | 'mode'
>;

interface StreetCatsOptions extends StreetCatsWorld {
  inSol: (x: number, y: number) => unknown;
  qual: WorldContext['qualityLevel'];
  /** где сидит кот на крыше, false: игрок не на крыше */
  roof: () => number[] | null | false;
  motionSlot: TrackMotion;
}

/** расселяет уличных котов и воробьёв и управляет поведением */
export function createStreetCats({
  add: addMesh,
  proto: toGeometry,
  player,
  city,
  segs: wallsAt,
  segsUp: isLoaded,
  isInsideBuilding: isInBuilding,
  inSol: isInSolid,
  ground: groundHeight,
  roadsNear,
  detailTiles: details,
  tiles,
  citySound: sounds,
  toast,
  mode: getMode,
  qual: getQuality,
  roof: getRoofCatSpot,
  motionSlot: catNumber,
}: StreetCatsOptions) {
  const drawing = createCatDrawing({ addMesh, toGeometry, player, getQuality, catNumber });
  const surroundings = createSurroundings({ wallsAt, isLoaded, isInBuilding, isInSolid, groundHeight, roadsNear, tiles });
  const spawnSpot = createSpotFinder({ details, isInBuilding, surroundings });
  const population = createCatPopulation({ player, getQuality });
  const { cellSpots, liveCats } = population;
  const behavior = createCatBehavior({ player, isPathClear: surroundings.isPathClear, getMode, toast, sounds });
  let refreshTimer = 0;
  /** заселяет одну ближайшую клетку, если вокруг неё уже загружен город */
  const settleNextCell = () => {
    const { pendingCells } = population;
    if (pendingCells.length) {
      const [, cellX, cellY, key] = pendingCells[pendingCells.length - 1];
      const x = (cellX + 0.5) * CAT_CELL_SIZE;
      const y = (cellY + 0.5) * CAT_CELL_SIZE;
      if (!details.has(tileIndexAt(x, y)) || !tiles.has(tileIndexAt(x, y))) {
        pendingCells.pop();
      } else if (surroundings.isAreaLoaded(x, y, 58)) {
        pendingCells.pop();
        cellSpots.set(key, spawnSpot(cellX, cellY));
      }
    }
  };
  return {
    live: liveCats,
    cells: cellSpots,
    catPoses,
    place: spawnSpot,
    step(dt: number) {
      behavior.purrCooldown -= dt;
      if (getMode() == 'sub' || player.eyeHeight > 70) {
        if (drawing.isShown()) {
          drawing.hide();
        }
        return;
      }
      if ((refreshTimer -= dt) < 0) {
        refreshTimer = 0.4;
        population.refresh();
      }
      settleNextCell();
      placeRoofCat(liveCats, getRoofCatSpot());
      drawing.draw(liveCats, behavior.update, dt);
    },
  };
}
