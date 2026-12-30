import { loopClip, playClip } from '../play-clip.ts';
import type { AudioState, Voices } from './voices.ts';
import type { LoopedClip } from '../play-clip.ts';

const TURN = 0.3;

/** метро: зал, поезд, эскалатор, двери и шаги */
/** поездка в метро, какой её слышно */
export interface MetroNoise {
  rideShake: number;
  near: number;
  isOnEscalator: number;
  bobPhase: number;
  step?: unknown;
}

export function createMetroSound(audio: AudioState, { playTone }: Voices, step: (surface: string) => void) {
  const loops: Record<string, LoopedClip | null> = {};
  let lastStepPhase = 0;
  const glide = (name: string, level: number, rate = 1) => {
    if (!loops[name]) return;
    loops[name]!.gain.setTargetAtTime(level, audio.context.currentTime, TURN);
    loops[name]!.rate.setTargetAtTime(rate, audio.context.currentTime, TURN);
  };
  const silence = () => Object.keys(loops).forEach((name) => glide(name, 0));
  const load = (names: string[]) => {
    for (const name of names) {
      loops[name] ??= null;
      audio.loadClip(`city/${name}`).then((clip) => clip && (loops[name] ??= loopClip(audio.context, clip, audio.world)));
    }
  };
  return {
    sub1(kind: string) {
      if (!audio.context || !audio.isOn) return;
      if (kind == 'chime') {
        playTone(784, 0.5, 0.09, 0, 'triangle');
        setTimeout(() => audio.context && playTone(587, 0.7, 0.09, 0, 'triangle'), 260);
        return;
      }
      const doors = audio.pick?.('metro-doors');
      if (doors) playClip(audio.context, doors, audio.world, { level: 0.35 });
    },
    sub(metro: MetroNoise | null) {
      if (!audio.context) return;
      if (!metro) return silence();
      if (!audio.isOn) return;
      load(['metro-hall', 'metro-ride', 'escalator']);
      const { rideShake, near, isOnEscalator } = metro;
      const train = Math.max(rideShake, near * 0.8);
      glide('metro-ride', 1.3 * train, 0.62 + 0.4 * train);
      glide('metro-hall', 0.5 * (1 - rideShake) * (1 - 0.5 * isOnEscalator));
      glide('escalator', 0.6 * isOnEscalator);
      const stepPhase = Math.floor(metro.bobPhase / Math.PI);
      if (metro.step && stepPhase != lastStepPhase) {
        lastStepPhase = stepPhase;
        step('');
      }
    },
    /** спуск и подъём: поезд пронёсся где-то внизу */
    metro() {
      if (!audio.context) return;
      load(['metro-ride']);
      glide('metro-ride', 0.9, 0.8);
      setTimeout(() => glide('metro-ride', 0, 0.6), 1150);
    },
  };
}
