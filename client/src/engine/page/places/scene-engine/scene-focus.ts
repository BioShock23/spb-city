import { vectorLength } from '../../../shared/math/vector-length.ts';
import { getSpotViewpoint } from '../sightlines.ts';
import type { Player } from '../../player/placement.ts';
import type { Scene, SceneEntry, SceneView } from '../scene-engine.ts';
import type { FoundScenes } from './found-scenes.ts';

interface FocusOptions {
  entries: SceneEntry[];
  player: Player;
  found: FoundScenes;
  getSceneCount: () => number;
}

/** номер, текст, счёт найденных, только что найдена, найдены все */
export type SceneNote = [id: string, text: string, count: string, isNew: boolean | 0 | undefined, isAllFound: boolean];

export interface SceneFocus {
  current: SceneEntry | null;
  pinned: SceneEntry | null;
  follow(entry: SceneEntry, view: SceneView): void;
  keepPinned(): void;
  pin(def: Scene): void;
  note(): SceneNote | null;
}

/** какую сценку игрок сейчас смотрит: ближайшая или та, к которой его перенесли */
export function createSceneFocus({ entries, player, found, getSceneCount }: FocusOptions) {
  const focus: SceneFocus = {
    current: null,
    pinned: null,
    follow(entry, { distance, isFacing, isShaderReady }) {
      const def = entry.description;
      const noteRadius = def.r || 28;
      if (
        (!def.hidden || def.note) &&
        isShaderReady &&
        distance < noteRadius * (focus.current == entry ? 1.5 : 1) &&
        (isFacing || focus.current == entry)
      ) {
        if (focus.current != entry && (!focus.current || distance < focus.current.playerDistance!)) {
          focus.current = entry;
        }
        entry.playerDistance = distance;
        if (!def.hidden && !found.ids[def.id]) {
          found.markFound(entry);
        }
      } else if (focus.current == entry) {
        focus.current = null;
      }
    },
    keepPinned() {
      const { pinned } = focus;
      if (!pinned) {
        return;
      }
      const def = pinned.description;
      const distance = vectorLength(def.x - player.x, def.y - player.y);
      if ((player.eyeHeight > 30 && !def.z) || distance > pinned.unpinDistance!) {
        focus.pinned = null;
      } else if (pinned.stage && !pinned.stage.hasFailed && (def.note || !def.hidden)) {
        if (focus.current != pinned) {
          focus.current = pinned;
          pinned.playerDistance = distance;
        }
        if (!def.hidden && !found.ids[def.id]) {
          found.markFound(pinned);
        }
      }
    },
    pin(def) {
      focus.pinned = entries.find((entry) => entry.description == def) || null;
      if (focus.pinned) {
        const approach = getSpotViewpoint(def);
        focus.pinned.unpinDistance = Math.max((def.r || 28) * 1.3, vectorLength(approach[0] - def.x, approach[1] - def.y) * 1.6 + 6);
      }
    },
    /** подпись для интерфейса: номер, текст, счёт найденных, только что найдена, найдены все */
    note() {
      const { current } = focus;
      if (!current) {
        return null;
      }
      const def = current.description;
      const foundCount = entries.filter((entry) => !entry.description.hidden && found.ids[entry.description.id]).length;
      return [
        def.id,
        /[.!?…]$/.test(def.note!) ? def.note! : def.note + '.',
        `${foundCount} из ${getSceneCount()}`,
        current.foundAt && performance.now() - current.foundAt < 9000,
        foundCount == getSceneCount(),
      ];
    },
  };
  return focus;
}
