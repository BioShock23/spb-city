import { clamp } from '../../../shared/math/scalar.js';

/** салют, гром и полуденная пушка: звук доходит с задержкой по расстоянию */
export function createExplosions(audio, { playNoise }) {
  /** треск близкой молнии и раскаты после него */
  const rumble = (closeness, volume, rumbleDuration) => {
    if (closeness > 0) {
      playNoise(3200, 0.6, 0.16, closeness * 0.5);
      playNoise(1400, 0.5, 0.5, closeness * 0.6);
      setTimeout(() => audio.isOn && playNoise(2200, 0.6, 0.2, closeness * 0.35), 90);
    }
    playNoise(75, 0.7, rumbleDuration, volume * 2.4, 'lowpass', audio.brownNoise);
    playNoise(260 - closeness * -240, 0.5, 0.9 + closeness * 0.5, volume * (0.5 + closeness * 0.6), 'lowpass');
    for (let i = 0, delay = 0.25; delay < rumbleDuration; i++, delay += 0.2 + Math.random() * 0.55) {
      setTimeout(
        () =>
          audio.isOn &&
          playNoise(
            60 + Math.random() * 90,
            0.8,
            0.7 + Math.random(),
            volume * 1.5 * Math.exp(-delay * 0.45) * (0.5 + Math.random()),
            'lowpass',
            audio.brownNoise,
          ),
        delay * 1000,
      );
    }
  };
  return {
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
      const volume = 1 / (1 + distance / 1500);
      const closeness = clamp(1 - distance / 1800, 0, 1);
      const rumbleDuration = 2.6 + Math.min(4, distance / 900);
      setTimeout(
        () => {
          if (!(!audio.isOn || !audio.context)) {
            rumble(closeness, volume, rumbleDuration);
          }
        },
        Math.min(9000, distance / 0.34),
      );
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
