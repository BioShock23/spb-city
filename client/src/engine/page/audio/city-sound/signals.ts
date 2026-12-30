import { playClip } from '../play-clip.ts';
import type { AudioState, Voices } from './voices.ts';
import type { LoadClip } from '../clips.ts';

/** сирена и трамвайный звонок */
export function createSignals(audio: AudioState, { now, glide }: Voices) {
  const createSirenChannel = () => {
    const sawWave = audio.context.createOscillator();
    const squareWave = audio.context.createOscillator();
    const wobble = audio.context.createOscillator();
    const wobbleDepth = audio.context.createGain();
    const filter = audio.context.createBiquadFilter();
    const gain = audio.context.createGain();
    const panner = audio.context.createStereoPanner();
    sawWave.type = 'sawtooth';
    squareWave.type = 'square';
    sawWave.frequency.value = 900;
    squareWave.frequency.value = 905;
    wobble.type = 'triangle';
    wobble.frequency.value = 0.42;
    wobbleDepth.gain.value = 430;
    wobble.connect(wobbleDepth);
    wobbleDepth.connect(sawWave.frequency);
    wobbleDepth.connect(squareWave.frequency);
    filter.type = 'lowpass';
    filter.frequency.value = 2200;
    filter.Q.value = 0.6;
    gain.gain.value = 0;
    sawWave.connect(filter);
    squareWave.connect(filter);
    filter.connect(gain);
    gain.connect(panner);
    panner.connect(audio.world);
    sawWave.start();
    squareWave.start();
    wobble.start();
    audio.channels.siren = {
      g: gain.gain,
      frequency: filter.frequency,
      pan: panner.pan,
      wobbleFrequency: wobble.frequency,
    };
  };
  let bell: AudioBuffer | null = null;
  return {
    useBell: (loadClip: LoadClip) => loadClip('city/tram-bell').then((clip) => (bell = clip)),
    siren(distance: number, pan: number) {
      if (audio.context) {
        if (distance > 600 || !audio.isOn) {
          if (audio.channels.siren) {
            glide(audio.channels.siren.g, 0, 0.4);
          }
          return;
        }
        if (!audio.channels.siren) {
          createSirenChannel();
        }
        audio.channels.siren!.g.cancelScheduledValues(now());
        glide(audio.channels.siren!.g, (0.1 / (1 + (distance * distance) / 3600)) * Math.max(0, 1 - distance / 420), 0.2);
        audio.channels.siren!.g.setTargetAtTime(0, now() + 1, 0.3);
        audio.channels.siren!.frequency.setTargetAtTime(500 + 2600 / (1 + distance / 60), now(), 0.2);
        audio.channels.siren!.pan.setTargetAtTime(pan, now(), 0.15);
        audio.channels.siren!.wobbleFrequency.setTargetAtTime(Math.floor(now() / 6) % 3 == 2 ? 3.2 : 0.42, now(), 0.05);
      }
    },
    tramBell(tram: { x: number; y: number; distance: number }, panAt: (x: number, y: number) => number) {
      if (!audio.context || !audio.isOn) {
        return;
      }
      if (!bell) {
        return;
      }
      playClip(audio.context, bell, audio.world, { level: 0.4 / (1 + (tram.distance * tram.distance) / 500), pan: panAt(tram.x, tram.y) });
    },
  };
}
