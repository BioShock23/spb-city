// @ts-nocheck
/** найденные игроком сценки, переживают перезагрузку страницы */
export function createFoundScenes(storageKey: string) {
  let ids = {};
  try {
    ids = JSON.parse(localStorage.getItem(storageKey) || '{}');
  } catch {}
  if (!ids || typeof ids != 'object' || Array.isArray(ids)) {
    ids = {};
  }
  return {
    ids,
    markFound(entry) {
      ids[entry.description.id] = 1;
      entry.foundAt = performance.now();
      try {
        localStorage.setItem(storageKey, JSON.stringify(ids));
      } catch {}
    },
  };
}
