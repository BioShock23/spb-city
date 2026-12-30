import { unpackMesh } from '../../../geometry/mesh-unpack.ts';
import { quality } from '../../../boot/quality.ts';
import type { LandmarkEntry, LodDistances } from '../create-landmark-streamer.ts';
import type { LevelGeometries } from './level-geometries.ts';
import type { Nearness } from './nearness.ts';

/** распаковывает пришедшие уровни по одному, ближайшие первыми, и выгружает далёкие */
interface LevelLoaderParts {
  entries: LandmarkEntry[];
  nearness: Nearness;
  levels: LevelGeometries;
  lodDistances: LodDistances;
  isBigDevice: boolean;
  onChanged: () => void;
}

export function createLevelLoader({ entries, nearness, levels, lodDistances, isBigDevice, onChanged }: LevelLoaderParts) {
  const { distanceTo, behindPenalty } = nearness;
  let loadingCount = 0;
  const load = (entry: LandmarkEntry, level: number) => {
    loadingCount++;
    entry.w = 1;
    if (loadingCount < 2) {
      onChanged();
    }
    entry.reloadMask &= ~(1 << level);
    const [counts, buffer] = entry.z[level]!;
    unpackMesh(counts, buffer, isBigDevice ? 7 : quality.mid && quality.go ? 1.5 : 3).then(
      (decoded) => {
        loadingCount--;
        entry.w = 0;
        levels.installLevel(entry, level, counts, decoded);
        onChanged();
      },
      (error) => {
        loadingCount--;
        entry.z[level] = null;
        entry.w = 0;
        console.error('памятник', error);
      },
    );
  };
  const step = () => {
    const distances = lodDistances();
    let best: LandmarkEntry | null = null;
    let bestLevel = 0;
    let bestScore = 1000000000;
    for (const entry of entries) {
      for (const level of [0, 1]) {
        const distance = distanceTo(entry);
        const range = distances[level + 1] + (level ? 150 : 160);
        const slot = level ? 2 : 0;
        if (distance > range + (level ? 450 : 200)) {
          if (entry.reloadMask) {
            entry.reloadMask &= ~(1 << level);
          }
          if (entry.g[slot] !== undefined && entry.z[level] && !entry.w) {
            levels.unloadLevel(entry, level);
          }
        } else if (
          distance < range &&
          (entry.g[slot] === undefined || (entry.reloadMask >> level) & 1) &&
          entry.z[level] &&
          !entry.w &&
          loadingCount < 2
        ) {
          const score = distance + behindPenalty(entry) + (entry.g[slot] === undefined ? 0 : 400);
          if (score < bestScore) {
            bestScore = score;
            best = entry;
            bestLevel = level;
          }
        }
      }
    }
    if (best) {
      load(best, bestLevel);
    }
  };
  return {
    step,
    get busy() {
      return loadingCount;
    },
  };
}
