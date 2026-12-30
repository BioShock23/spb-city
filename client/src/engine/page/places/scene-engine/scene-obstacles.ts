import { vectorLength } from '../../../shared/math/vector-length.ts';
import { distanceToSightline, zeroQuad } from '../sightlines.ts';
import type { Player } from '../../player/placement.ts';
import type { Scene, SceneEntry } from '../scene-engine.ts';
import type { SceneFocus } from './scene-focus.ts';

interface ObstacleOptions {
  entries: SceneEntry[];
  focus: SceneFocus;
  sceneDefs: Scene[];
  player: Player;
  isNearApproach: (x: number, y: number, clearance: number, viewerRadius?: number) => boolean;
  isInSeason: (def: Scene) => boolean;
}

export type VisitSolid = (x: number, y: number, radius: number) => void;

/** что сценка занимает на улице: столбики, люди и место, куда прохожим нельзя */
export function createSceneObstacles({ entries, focus, sceneDefs, player, isNearApproach, isInSeason }: ObstacleOptions) {
  const clearDefs = sceneDefs.filter((def) => def.clear);
  const clearCount = clearDefs.length;
  const clearCircles = Float64Array.from(clearDefs.flatMap((def) => [def.x, def.y, def.clear!]));
  return {
    push(x: number, y: number) {
      for (const entry of entries) {
        if (!(!entry.stage || entry.stage.hasFailed || vectorLength(entry.description.x - x, entry.description.y - y) > 60)) {
          for (const solid of entry.stage.solids) {
            const [localX, localZ, radius] = solid();
            const worldPoint = entry.stage.world(localX, localZ);
            const dx = x - worldPoint[0];
            const dy = y - worldPoint[1];
            const distance = vectorLength(dx, dy);
            const minDistance = radius + 0.3;
            if (distance < minDistance && distance > 0.0001) {
              x = worldPoint[0] + (dx / distance) * minDistance;
              y = worldPoint[1] + (dy / distance) * minDistance;
            }
          }
        }
      }
      return [x, y];
    },
    sols(x: number, y: number, reach: number, visit: VisitSolid) {
      for (const entry of entries) {
        if (!(!entry.stage || entry.stage.hasFailed || vectorLength(entry.description.x - x, entry.description.y - y) > 60)) {
          for (const solid of entry.stage.solids) {
            const [localX, localZ, radius] = solid();
            const worldPoint = entry.stage.world(localX, localZ);
            if (Math.abs(worldPoint[0] - x) < reach + radius && Math.abs(worldPoint[1] - y) < reach + radius) {
              visit(worldPoint[0], worldPoint[1], radius);
            }
          }
          for (const man of entry.stage.people) {
            const elements = entry.stage.mats[man.firstBone].elements;
            if (elements[13] > 1.2) {
              continue;
            }
            const worldPoint = entry.stage.world(elements[12], elements[14]);
            if (Math.abs(worldPoint[0] - x) < reach + 1 && Math.abs(worldPoint[1] - y) < reach + 1) {
              visit(worldPoint[0], worldPoint[1], 0.3);
            }
          }
        }
      }
    },
    into(x: number, y: number, dx: number, dy: number) {
      if (focus.current && focus.current.elapsed >= 0 && player.eyeHeight < 14 && focus.current.playerDistance! < 26) {
        const segment = zeroQuad;
        segment[0] = player.x;
        segment[1] = player.y;
        segment[2] = focus.current.description.x;
        segment[3] = focus.current.description.y;
        const distanceBefore = distanceToSightline(x, y, segment);
        const distanceAfter = distanceToSightline(x + dx, y + dy, segment);
        if (
          distanceAfter < distanceBefore &&
          (distanceAfter < 1.3 || (distanceAfter < 3 && vectorLength(x + dx - player.x, y + dy - player.y) < 3))
        ) {
          return focus.current.description;
        }
      }
      for (let i = 0; i < clearCount; i++) {
        const dx2 = clearCircles[i * 3] - x;
        const dy2 = clearCircles[i * 3 + 1] - y;
        if (dx2 > 20 || dx2 < -20 || dy2 > 20 || dy2 < -20) {
          continue;
        }
        const def = clearDefs[i];
        if (isInSeason(def) && (def.x - x) * dx + (def.y - y) * dy > 0 && vectorLength(def.x - x - dx, def.y - y - dy) < def.clear!) {
          return def;
        }
      }
      return null;
    },
    busy(x: number, y: number, margin = 0) {
      if (isNearApproach(x, y, 1.2, 3)) {
        return true;
      }
      for (let i = 0; i < clearCount; i++) {
        const dx = clearCircles[i * 3] - x;
        const dy = clearCircles[i * 3 + 1] - y;
        const radius = clearCircles[i * 3 + 2] + margin;
        if (dx < radius && dx > -radius && dy < radius && dy > -radius && dx * dx + dy * dy < radius * radius && isInSeason(clearDefs[i])) {
          return true;
        }
      }
      return false;
    },
  };
}
