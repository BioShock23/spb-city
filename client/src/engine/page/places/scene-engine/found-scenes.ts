import type { SceneEntry } from '../scene-engine.ts';

export type FoundScenes = ReturnType<typeof createFoundScenes>;

/** найденные игроком сценки, переживают перезагрузку страницы */
export function createFoundScenes(storageKey: string) {
  let ids: Record<string, number> = {};
  try {
    ids = JSON.parse(localStorage.getItem(storageKey) || '{}');
  } catch {}
  if (!ids || typeof ids != 'object' || Array.isArray(ids)) {
    ids = {};
  }
  return {
    ids,
    markFound(entry: SceneEntry) {
      ids[entry.description.id] = 1;
      entry.foundAt = performance.now();
      try {
        localStorage.setItem(storageKey, JSON.stringify(ids));
      } catch {}
    },
  };
}
