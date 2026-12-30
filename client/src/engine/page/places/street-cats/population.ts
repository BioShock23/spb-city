import { vectorLength } from '../../../shared/math/vector-length.ts';
import { catPoses } from './cat-poses.ts';
import { CAT_CELL_SIZE, CAT_RADIUS } from './constants.ts';
import type { WorldContext } from '../../player/on-foot.ts';
import type { CatSpot } from './spawn-spot.ts';
import type { Flag } from '../../../shared/math/scalar.ts';

/** дом, встреча с игроком, бегство, ожидание в стороне и возвращение */
export type CatState = 'home' | 'hi' | 'run' | 'away' | 'back';

/** живой кот рядом с игроком */
export interface LiveCat {
  spot: CatSpot;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pose: number[];
  state: CatState;
  elapsed: number;
  gaitPhase: number;
  headYaw: number;
  speed: number;
  /** сколько секунд длится охота, 0: ещё не начал */
  go?: number;
  /** виляние перед прыжком */
  wiggle?: number;
  /** взмах лапы при умывании */
  w?: number;
  /** спугнул воробьёв */
  scare?: Flag;
  /** сколько летят воробьи */
  sparrowFlight?: number;
  hasMetPlayer?: Flag;
  /** куда убегает */
  to?: number[];
  /** когда добежал */
  at?: number;
  back?: Flag;
}

/** ключ клетки или кот на крыше */
export type CatKey = number | 'roof';

export type LiveCats = Map<CatKey, LiveCat>;

type CatPopulation = Pick<WorldContext, 'player'> & { getQuality: WorldContext['qualityLevel'] };

export const createLiveCat = (spot: CatSpot): LiveCat => ({
  spot,
  x: spot.x,
  y: spot.y,
  z: spot.z,
  yaw: spot.yaw,
  pose: [...catPoses[spot.kind == 'wash' ? 'sit' : spot.kind == 'walk' ? 'trot' : spot.kind == 'hunt' ? 'crouch' : spot.kind]],
  state: 'home',
  elapsed: spot.seed * 9,
  gaitPhase: 0,
  headYaw: 0,
  speed: 0,
});

/** какие коты сейчас живы: ближайшие к игроку клетки, дальние забываются */
export function createCatPopulation({ player, getQuality }: CatPopulation) {
  const cellSpots = new Map<number, CatSpot | 0>();
  const liveCats: LiveCats = new Map();
  const cellKey = (cellX: number, cellY: number) => cellX * 20011 + cellY;
  const population = {
    cellSpots,
    liveCats,
    pendingCells: [] as [distance: number, cellX: number, cellY: number, key: number][],
    refresh: refreshCells,
  };
  function refreshCells() {
    const playerCellX = Math.floor(player.x / CAT_CELL_SIZE);
    const playerCellY = Math.floor(player.y / CAT_CELL_SIZE);
    const nearby: [number, number, CatSpot][] = [];
    population.pendingCells = [];
    for (let j = -3; j < 4; j++) {
      for (let i = -3; i < 4; i++) {
        const cellX = playerCellX + i;
        const cellY = playerCellY + j;
        const key = cellKey(cellX, cellY);
        const distance = vectorLength((cellX + 0.5) * CAT_CELL_SIZE - player.x, (cellY + 0.5) * CAT_CELL_SIZE - player.y);
        if (distance > CAT_RADIUS + 15) {
          continue;
        }
        const spot = cellSpots.get(key);
        if (spot === undefined) {
          population.pendingCells.push([distance, cellX, cellY, key]);
        } else if (spot) {
          const live = liveCats.get(key);
          spot.playerDistance = vectorLength((live ? live.x : spot.x) - player.x, (live ? live.y : spot.y) - player.y);
          if (spot.playerDistance < CAT_RADIUS) {
            nearby.push([spot.playerDistance, key, spot]);
          }
        }
      }
    }
    population.pendingCells.sort((a, b) => b[0] - a[0]);
    nearby.sort((a, b) => a[0] - b[0]);
    const limit = [12, 14, 16][getQuality()];
    nearby.length = Math.min(nearby.length, limit);
    const keptKeys = new Set<CatKey>(nearby.map((entry) => entry[1]));
    for (const key of [...liveCats.keys()]) {
      if (!keptKeys.has(key) && key != 'roof') {
        liveCats.delete(key);
      }
    }
    for (const [, key, spot] of nearby) {
      if (!liveCats.has(key)) {
        liveCats.set(key, createLiveCat(spot));
      }
    }
    if (cellSpots.size > 900) {
      for (const key of [...cellSpots.keys()].slice(0, 300)) {
        if (!liveCats.has(key)) {
          cellSpots.delete(key);
        }
      }
    }
  }
  return population;
}
