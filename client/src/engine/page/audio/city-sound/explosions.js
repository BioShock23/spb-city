import { playClip } from '../play-clip.js';

/** ближе гром трещит, дальше только раскатывается, метры */
const NEAR_STRIKE = 1300;
const SOUND_SPEED = 340;

/** салют, гром и полуденная пушка: звук доходит с задержкой по расстоянию */
export function createExplosions(audio, { playNoise }) {
  const thunders = { near: [], far: [] };
  return {
    useThunder(loadClip) {
      for (const [kind, list] of Object.entries(thunders)) {
        for (const number of [1, 2]) loadClip(`city/thunder-${kind}-${number}`).then((clip) => clip && list.push(clip));
      }
    },
    boom(distance) {
      if (!audio.context || !audio.isOn) {
        return;
      }
      const volume = 1 / (1 + distance / 260);
      const unusedPan = Math.random() * 0.8 - 0.4;
      setTimeout(
        () => {
          if (audio.isOn) {
            playNoise(120, 0.7, 1.1, volume * 1.1, 'lowpass', audio.brownNoise);
            playNoise(700, 0.5, 0.22, volume * 0.22, 'lowpass');
            for (let i = 0; i < 14; i++) {
              setTimeout(() => audio.isOn && playNoise(3000 + Math.random() * 2500, 3, 0.035, volume * 0.09), 500 + Math.random() * 1300);
            }
          }
        },
        Math.min(3000, distance / 0.34),
      );
    },
    thunder(distance) {
      if (!audio.context || !audio.isOn) {
        return;
      }
      const kind = distance < NEAR_STRIKE ? 'near' : 'far';
      const clip = thunders[kind][Math.floor(Math.random() * thunders[kind].length)];
      if (clip) {
        playClip(audio.context, clip, audio.world, {
          level: kind === 'near' ? 1.1 - (0.6 * distance) / NEAR_STRIKE : 0.9 / (1 + (distance - NEAR_STRIKE) / 2500),
          rate: 0.92 + Math.random() * 0.14,
          pan: Math.random() * 0.8 - 0.4,
          delay: Math.min(9, distance / SOUND_SPEED),
        });
      }
    },
    cannon(distance) {
      if (!audio.context) {
        return;
      }
      const volume = 1.4 / (1 + distance / 900);
      playNoise(90, 0.8, 2.6, volume * 2, 'lowpass', audio.brownNoise);
      playNoise(400, 0.5, 0.6, volume * 0.5, 'lowpass');
    },
  };
}
