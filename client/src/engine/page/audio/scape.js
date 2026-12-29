import { createClips } from './clips.js';
import { createBeds } from './scape/beds.js';
import { CALLERS, createRoll } from './scape/callers.js';
import { bedLevels } from './scape/mood.js';

const FULL = 12;

/** звучание места: фоновые записи и одиночные голоса вокруг игрока */
export function createScape(context, { city, world }) {
  const loadClip = createClips(context);
  const updateBeds = createBeds(context, city, loadClip);
  const roll = createRoll();

  const call = async (name) => {
    const { files, level, distance } = CALLERS[name];
    const clip = await loadClip(`city/${files[Math.floor(Math.random() * files.length)]}`);
    if (!clip) return;
    const away = distance[0] + Math.random() * (distance[1] - distance[0]);
    const source = context.createBufferSource();
    const air = context.createBiquadFilter();
    const gain = context.createGain();
    const panner = context.createStereoPanner();
    source.buffer = clip;
    source.playbackRate.value = 0.94 + Math.random() * 0.12;
    air.type = 'lowpass';
    air.frequency.value = 16000 / (1 + away / 45);
    gain.gain.value = level / (1 + away / FULL);
    panner.pan.value = Math.random() * 1.7 - 0.85;
    source.connect(air);
    air.connect(gain);
    gain.connect(panner);
    panner.connect(world);
    source.start();
  };

  return function update(place, dt) {
    updateBeds(bedLevels(place));
    for (const name of roll(dt, place)) call(name);
  };
}
