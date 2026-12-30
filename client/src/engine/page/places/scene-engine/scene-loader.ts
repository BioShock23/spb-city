import { vectorLength } from '../../../shared/math/vector-length.ts';
import { quality } from '../../boot/quality.ts';
import { deviceModeFlags } from '../../ui/graphics-settings.ts';
import { createSceneBuilder } from './scene-builder.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { Player } from '../../player/placement.ts';
import type { TimeOfDay } from '../../render/time-of-day.ts';
import type { RemoveMesh, Scene, SceneEntry, SceneTools } from '../scene-engine.ts';
import type { SceneFocus } from './scene-focus.ts';
import type { Stage } from './stage.ts';

interface LoaderOptions {
  entries: SceneEntry[];
  focus: SceneFocus;
  tools: SceneTools;
  player: Player;
  getSeason: () => TimeOfDay;
  isWeak: () => boolean;
  isLite: () => boolean;
  isLean: () => Flag | undefined;
}

/** собирает сценки рядом с игроком и убирает далёкие и не по сезону */
export function createSceneLoader({ entries, focus, tools, player, getSeason, isWeak, isLite, isLean }: LoaderOptions) {
  const seasonIndex = () => {
    const season = getSeason();
    return season == 'winter' || season == 'frost' ? 1 : 0;
  };
  const failBuild = (entry: SceneEntry, error: unknown) => {
    console.error('сцена ' + entry.description.id, error);
    entry.stage = {
      hasFailed: 1,
    } as Stage;
  };
  const takeBuilt = (entry: SceneEntry) => {
    const built = entry.buildNext!();
    if (built) {
      entry.stage = built;
      entry.buildNext = null;
    }
    return built;
  };
  const removeStage = (stage: Stage, removeMesh: RemoveMesh) => {
    removeMesh(stage.sceneMesh);
    removeMesh(stage.airMesh);
    stage.free();
  };
  return {
    seasonIndex,
    isInSeason: (def: Scene) => def.win === undefined || def.win == 2 || def.win == seasonIndex(),
    /** строит заранее одну сценку за вызов, true: рядом всё построено */
    warm() {
      const seasonNow = seasonIndex();
      for (const entry of entries) {
        const def = entry.description;
        if (!(
          entry.stage ||
          (def.win !== undefined && def.win != 2 && def.win != seasonNow) ||
          vectorLength(def.x - player.x, def.y - player.y) >= (isWeak() ? 60 : def.see || 220) * 0.9
        )) {
          try {
            if (entry.buildNext) {
              const built = takeBuilt(entry);
              if (built) {
                built.sceneMesh.userData.on = false;
                if (built.airMesh) {
                  built.airMesh.userData.on = false;
                }
              }
            } else {
              if (def.win == 2) {
                entry.w = seasonNow;
              }
              entry.buildNext = createSceneBuilder(def, tools);
            }
          } catch (error) {
            failBuild(entry, error);
          }
          return;
        }
      }
      return true;
    },
    advanceBuild(entry: SceneEntry) {
      try {
        if (entry.buildNext) {
          takeBuilt(entry);
        } else {
          entry.buildNext = createSceneBuilder(entry.description, tools);
        }
      } catch (error) {
        failBuild(entry, error);
      }
    },
    /** убирает сценку другого сезона, false: этой сценки сейчас нет */
    fitSeason(entry: SceneEntry, seasonNow: number, removeMesh: RemoveMesh) {
      const def = entry.description;
      if (def.win === undefined) {
        return true;
      }
      const isSeasonal = def.win == 2;
      if (isSeasonal ? entry.w !== undefined && entry.w != seasonNow : def.win != seasonNow) {
        entry.buildNext = null;
        if (focus.current == entry) {
          focus.current = null;
        }
        if (entry.stage) {
          if (!entry.stage.hasFailed) {
            removeStage(entry.stage, removeMesh);
          }
          entry.stage = null;
        }
        entry.elapsed = -1;
        entry.away = 0;
        entry.w = undefined;
        if (!isSeasonal) {
          return false;
        }
      }
      if (entry.stage || entry.buildNext) {
        entry.w = seasonNow;
      }
      return true;
    },
    loadRadiusOf: (def: Scene): number =>
      def.moving
        ? def.see!
        : isWeak()
          ? 60
          : ((player.eyeHeight < 14 && def.seeg) ||
              def.see ||
              ((isLite() || deviceModeFlags.lite()) && player.eyeHeight > 30 ? 130 : 220)) * (isLean() ? 0.4 : quality.mid ? 0.65 : 1),
    unload(entry: SceneEntry, removeMesh: RemoveMesh) {
      if (focus.current == entry) {
        focus.current = null;
      }
      removeStage(entry.stage!, removeMesh);
      entry.stage = null;
      entry.elapsed = -1;
    },
  };
}
