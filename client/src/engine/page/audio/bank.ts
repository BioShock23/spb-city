import type { LoadClip } from './clips.ts';

/** наборы похожих записей: берёт случайную, но не ту же самую два раза подряд */
export const createBank = (loadClip: LoadClip, sets: Record<string, number>) => {
  const clips: Record<string, AudioBuffer[]> = {};
  const last: Record<string, AudioBuffer> = {};
  for (const [name, count] of Object.entries(sets)) {
    clips[name] = [];
    for (let number = 1; number <= count; number++) {
      loadClip(`city/${name}-${number}`).then((clip) => clip && clips[name].push(clip));
    }
  }
  return (name: string): AudioBuffer | undefined => {
    const fresh = clips[name].filter((clip) => clips[name].length === 1 || clip !== last[name]);
    return (last[name] = fresh[Math.floor(Math.random() * fresh.length)]);
  };
};
