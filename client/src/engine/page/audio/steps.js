const SETS = { stone: ['step-stone', 6], grass: ['step-grass', 5], snow: ['step-snow', 6] };
const LEVELS = { stone: 0.3, grass: 0.5, snow: 0.34 };
const RUN = 0.3;
const STROLL = 0.75;

/** как сильно ступает нога: чем короче пауза между шагами, тем твёрже */
export const stepForce = (pause) => 0.5 + 0.5 * Math.min(1, Math.max(0, (STROLL - pause) / (STROLL - RUN)));

/** шаги игрока записями: каждый раз другая, со своей высотой, ноги чуть слева и справа */
export function createSteps(context, output, loadClip) {
  const clips = {};
  const last = {};
  let side = 1;
  let steppedAt = 0;
  for (const [surface, [name, count]] of Object.entries(SETS)) {
    Promise.all(Array.from({ length: count }, (_, i) => loadClip(`city/${name}-${i + 1}`))).then((all) => (clips[surface] = all.filter(Boolean)));
  }
  /** false: записи ещё не загрузились */
  return function step(surface) {
    const set = clips[surface];
    if (!set?.length) return false;
    let index = Math.floor(Math.random() * (set.length - 1));
    if (index >= (last[surface] ?? set.length)) index++;
    last[surface] = index;
    side = -side;
    const now = context.currentTime;
    const force = stepForce(now - steppedAt);
    steppedAt = now;
    const source = context.createBufferSource();
    const gain = context.createGain();
    const panner = context.createStereoPanner();
    source.buffer = set[index];
    source.playbackRate.value = 0.93 + Math.random() * 0.14;
    gain.gain.value = LEVELS[surface] * force * (0.85 + Math.random() * 0.3);
    panner.pan.value = side * 0.12;
    source.connect(gain);
    gain.connect(panner);
    panner.connect(output);
    source.start();
    return true;
  };
}
