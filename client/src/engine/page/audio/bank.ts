// @ts-nocheck
/** наборы похожих записей: берёт случайную, но не ту же самую два раза подряд */
export const createBank = (loadClip, sets) => {
  const clips = {};
  const last = {};
  for (const [name, count] of Object.entries(sets)) {
    clips[name] = [];
    for (let number = 1; number <= count; number++) {
      loadClip(`city/${name}-${number}`).then((clip) => clip && clips[name].push(clip));
    }
  }
  return (name: number) => {
    const fresh = clips[name].filter((clip) => clips[name].length === 1 || clip !== last[name]);
    return (last[name] = fresh[Math.floor(Math.random() * fresh.length)]);
  };
};
