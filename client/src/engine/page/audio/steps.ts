import { playClip } from './play-clip.ts';
import type { LoadClip } from './clips.ts';

const SETS: Record<string, [name: string, count: number]> = { stone: ['step-stone', 6], grass: ['step-grass', 5], snow: ['step-snow', 6], roof: ['step-roof', 6] };
const LEVELS = { stone: 0.3, grass: 0.5, snow: 0.34, roof: 0.3 };
const RUN = 0.3;
const STROLL = 0.75;

/** как сильно ступает нога: чем короче пауза между шагами, тем твёрже */
export const stepForce = (pause: number) => 0.5 + 0.5 * Math.min(1, Math.max(0, (STROLL - pause) / (STROLL - RUN)));

/** шаги игрока записями: каждый раз другая, со своей высотой, ноги чуть слева и справа */
export function createSteps(context: AudioContext, output: AudioNode, loadClip: LoadClip) {
  const clips: Record<string, AudioBuffer[]> = {};
  const last: Record<string, number> = {};
  let side = 1;
  let steppedAt = 0;
  for (const [surface, [name, count]] of Object.entries(SETS)) {
    Promise.all(Array.from({ length: count }, (_, i) => loadClip(`city/${name}-${i + 1}`))).then((all) => (clips[surface] = all.filter(Boolean) as AudioBuffer[]));
  }
  /** false: записи ещё не загрузились */
  return function step(surface: string) {
    const set = clips[surface];
    if (!set?.length) return false;
    let index = Math.floor(Math.random() * (set.length - 1));
    if (index >= (last[surface] ?? set.length)) index++;
    last[surface] = index;
    side = -side;
    const now = context.currentTime;
    const force = stepForce(now - steppedAt);
    steppedAt = now;
    playClip(context, set[index], output, {
      level: LEVELS[surface as keyof typeof LEVELS] * force * (0.85 + Math.random() * 0.3),
      rate: 0.93 + Math.random() * 0.14,
      pan: side * 0.12,
    });
    return true;
  };
}
