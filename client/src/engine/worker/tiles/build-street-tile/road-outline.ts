import { clipperScale, offsetPaths } from '../../geometry/polygon-clipping.ts';
import type { Path } from 'clipper-lib';
import type { StreetTileParts } from '../build-street-tile.ts';

/** контуры проезжей части и трамвайных путей: только куски, лежащие на земле */
export function outlineRoads({ tramLines, originX, originY, roads }: Pick<StreetTileParts, 'tramLines' | 'originX' | 'originY' | 'roads'>) {
  const cutsByWidth: Record<string, Path[]> = {};
  for (const [path, heights] of tramLines) {
    let run: Path = [];
    const flushRun = () => {
      if (run.length > 1) {
        (cutsByWidth[3.7] || (cutsByWidth[3.7] = [])).push(run);
      }
      run = [];
    };
    for (let i = 0; i < path.length / 2; i++) {
      if (!heights || heights[i] < 0.6) {
        run.push({
          X: Math.round((path[i * 2] - originX) * clipperScale),
          Y: Math.round((path[i * 2 + 1] - originY) * clipperScale),
        });
      } else {
        flushRun();
      }
    }
    flushRun();
  }
  for (const road of roads) {
    const pointCount = road.points.length / 2;
    let run: Path = [];
    const flushRun = () => {
      if (run.length > 1) {
        (cutsByWidth[road.w] || (cutsByWidth[road.w] = [])).push(run);
      }
      run = [];
    };
    const heightAt = (i: number) => (road.z ? road.z[i] : 0);
    let maxHeight = 0;
    for (let i = 0; i < pointCount; i++) {
      maxHeight = Math.max(maxHeight, heightAt(i));
    }
    const deckLimit = road.isBridge ? (road.isOverWater && maxHeight < 4 ? 9 : 0.6) : 1;
    const addPoint = (x: number, y: number) =>
      run.push({
        X: Math.round((x - originX) * clipperScale),
        Y: Math.round((y - originY) * clipperScale),
      });
    const addCrossingPoint = (from: number, to: number) => {
      const ratio = (deckLimit - heightAt(from)) / (heightAt(to) - heightAt(from));
      addPoint(
        road.points[from * 2] + (road.points[to * 2] - road.points[from * 2]) * ratio,
        road.points[from * 2 + 1] + (road.points[to * 2 + 1] - road.points[from * 2 + 1]) * ratio,
      );
    };
    for (let i = 0; i < pointCount; i++) {
      if (heightAt(i) < deckLimit) {
        if (i && heightAt(i - 1) >= deckLimit && !run.length) {
          addCrossingPoint(i, i - 1);
        }
        addPoint(road.points[i * 2], road.points[i * 2 + 1]);
        if (i < pointCount - 1 && heightAt(i + 1) >= deckLimit) {
          addCrossingPoint(i, i + 1);
        }
      } else {
        flushRun();
      }
    }
    flushRun();
  }
  const roadPolygons: Path[] = [];
  for (const width in cutsByWidth) {
    roadPolygons.push(...offsetPaths(cutsByWidth[width], (width as unknown as number) / 2, 1));
  }
  return roadPolygons;
}
