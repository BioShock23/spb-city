/** удары предметов, крики, шаги и мурлыканье */
export function createImpacts(audio, { playTone, playNoise }) {
  return {
    hit(kind, strength, pan = 0) {
      if (!audio.context || !audio.isOn || strength < 0.02) {
        return;
      }
      const pitchJitter = 0.9 + Math.random() * 0.2;
      if (kind == 'metal') {
        playTone(520 * pitchJitter, 0.22, 0.1 * strength, pan, 'triangle');
        playTone(1370 * pitchJitter, 0.12, 0.05 * strength, pan, 'triangle');
        playNoise(900 * pitchJitter, 1.2, 0.09, 0.3 * strength);
      } else if (kind == 'glass') {
        playTone(2900 * pitchJitter, 0.28, 0.09 * strength, pan);
        playTone(4350 * pitchJitter, 0.16, 0.05 * strength, pan);
      } else if (kind == 'ball') {
        playTone(190 * pitchJitter, 0.13, 0.4 * strength, pan, 'sine', 110);
        playNoise(520, 0.8, 0.05, 0.16 * strength);
      } else if (kind == 'snow') {
        playNoise(1500 * pitchJitter, 0.6, 0.11, 0.34 * strength);
        playNoise(260, 0.8, 0.09, 0.3 * strength, 'lowpass');
      } else if (kind == 'splash') {
        playNoise(700 * pitchJitter, 0.5, 0.5, 0.3 * strength);
        playNoise(2600, 0.6, 0.7, 0.12 * strength);
      } else if (kind == 'melon') {
        playNoise(240, 0.8, 0.16, 0.8 * strength, 'lowpass');
        playNoise(900, 0.7, 0.22, 0.3 * strength);
      } else if (kind == 'alarm0' || kind == 'alarm1') {
        playTone(kind == 'alarm0' ? 620 : 830, 0.3, 0.22 * strength, pan, 'square');
      } else if (kind == 'horn') {
        for (const frequency of [415, 330]) {
          playTone(frequency, 0.34, 0.13 * strength, pan, 'square');
        }
      } else if (kind == 'quack') {
        playTone(210, 0.22, 0.22 * strength, pan, 'sawtooth', 150);
        playTone(318, 0.22, 0.1 * strength, pan, 'square', 225);
      } else if (kind == 'wing') {
        for (let flapIndex = 0; flapIndex < 9; flapIndex++) {
          setTimeout(
            () => audio.isOn && playNoise(1100 + Math.random() * 500, 0.9, 0.045, 0.085 * strength * (1 - flapIndex * 0.07)),
            flapIndex * 58 + Math.random() * 20,
          );
        }
      } else if (kind == 'flap') {
        playNoise(300, 0.7, 0.14, 0.2 * strength, 'lowpass');
      } else {
        playNoise((kind == 'box' ? 230 : 480) * pitchJitter, 0.9, 0.1, 0.5 * strength, kind == 'box' ? 'lowpass' : 'bandpass');
      }
    },
    ouch(voice) {
      if (!(!audio.context || !audio.isOn)) {
        playTone(voice < 0.5 ? 430 : 300, 0.16, 0.05, 0, 'sawtooth', voice < 0.5 ? 620 : 240);
      }
    },
    bump(strength) {
      if (!(!audio.context || !audio.isOn)) {
        playNoise(180, 0.8, 0.28, 0.5 * strength, 'lowpass');
        playNoise(2400, 1.5, 0.12, 0.12 * strength);
      }
    },
    purr() {
      if (!(!audio.context || !audio.isOn)) {
        for (let i = 0; i < 46; i++) {
          setTimeout(() => audio.isOn && playNoise(95, 1.4, 0.05, 0.16 * (0.6 + 0.4 * Math.sin(i * 0.27)), 'lowpass'), i * 42);
        }
      }
    },
    step(surface) {
      if (!(!audio.context || !audio.isOn)) {
        if (surface == 'snow') {
          playNoise(2600 + Math.random() * 700, 0.9, 0.13, 0.16);
        } else if (surface == 'roof') {
          playNoise(420 + Math.random() * 120, 2.2, 0.16, 0.2);
          playNoise(1900, 2.5, 0.05, 0.05);
        } else if (surface == 'grass') {
          playNoise(700 + Math.random() * 300, 0.6, 0.1, 0.1);
        } else {
          playNoise(1500 + Math.random() * 500, 1.2, 0.045, 0.13);
          playNoise(170, 1.1, 0.07, 0.22, 'lowpass');
        }
      }
    },
  };
}
