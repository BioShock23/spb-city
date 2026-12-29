// @ts-nocheck
import { playClip } from './play-clip.ts';
import { createBeds } from './scape/beds.ts';
import { CALLERS, createRoll } from './scape/callers.ts';
import { bedLevels } from './scape/mood.ts';

const FULL = 12;

/** звучание места: фоновые записи и одиночные голоса вокруг игрока */
export function createScape(context, { city, world }, loadClip) {
  const updateBeds = createBeds(context, city, loadClip);
  const roll = createRoll();

  const call = async (name: string) => {
    const { files, level, distance } = CALLERS[name];
    const clip = await loadClip(`city/${files[Math.floor(Math.random() * files.length)]}`);
    if (!clip) return;
    const away = distance[0] + Math.random() * (distance[1] - distance[0]);
    playClip(context, clip, world, {
      level: level / (1 + away / FULL),
      rate: 0.94 + Math.random() * 0.12,
      pan: Math.random() * 1.7 - 0.85,
      air: 16000 / (1 + away / 45),
    });
  };

  return function update(place, dt: number) {
    updateBeds(bedLevels(place));
    for (const name of roll(dt, place)) call(name);
  };
}
