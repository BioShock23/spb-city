import { playClip } from '../play-clip.ts';
import type { AudioState, Voices } from './voices.ts';

/** чем звучит удар: набор записей и громкость при силе 1; остального в записях нет, его играет синтез */
const RECORDED: Record<string, { set: string; level: number; rate?: number }> = {
  metal: { set: 'hit-metal', level: 0.5 },
  glass: { set: 'hit-glass', level: 0.6 },
  melon: { set: 'hit-body', level: 0.8 },
  box: { set: 'hit-wood', level: 0.7 },
  splash: { set: 'splash', level: 0.9 },
  horn: { set: 'horn', level: 0.35 },
};

/** удары предметов, крики, мурлыканье и свист пуль */
export function createImpacts(audio: AudioState, { playTone, playNoise }: Voices) {
  return {
    hit(kind: string, strength: number, pan = 0) {
      if (!audio.context || !audio.isOn || strength < 0.02) {
        return;
      }
      const pitchJitter = 0.9 + Math.random() * 0.2;
      const recorded = RECORDED[kind];
      const clip = recorded && audio.pick?.(recorded.set);
      if (clip) {
        playClip(audio.context, clip, audio.world, { level: recorded.level * Math.min(1.5, strength), rate: pitchJitter * (recorded.rate ?? 1), pan });
      } else if (kind == 'ball') {
        playTone(190 * pitchJitter, 0.13, 0.4 * strength, pan, 'sine', 110);
        playNoise(520, 0.8, 0.05, 0.16 * strength);
      } else if (kind == 'snow') {
        playNoise(1500 * pitchJitter, 0.6, 0.11, 0.34 * strength);
        playNoise(260, 0.8, 0.09, 0.3 * strength, 'lowpass');
      } else if (kind == 'alarm0' || kind == 'alarm1') {
        playTone(kind == 'alarm0' ? 620 : 830, 0.3, 0.22 * strength, pan, 'square');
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
      }
    },
    /** voice от 0 до 1: до половины голоса выше */
    ouch(voice: number) {
      const clip = audio.isOn && audio.pick?.('ouch');
      if (clip) playClip(audio.context, clip, audio.world, { level: 0.3, rate: voice < 0.5 ? 1.32 + voice * 0.3 : 0.8 + voice * 0.3 });
    },
    bump(strength: number) {
      const clip = audio.isOn && audio.pick?.('hit-body');
      if (clip) playClip(audio.context, clip, audio.world, { level: 0.9 * strength, rate: 0.75 + Math.random() * 0.15 });
    },
    purr() {
      const clip = audio.isOn && audio.pick?.('purr');
      if (clip) playClip(audio.context, clip, audio.world, { level: 0.35 });
    },
    /** пуля прошла рядом; closeness: 1 у самого уха */
    whizz(closeness: number, pan: number) {
      const clip = audio.isOn && audio.pick?.('whizz');
      if (clip) playClip(audio.context, clip, audio.world, { level: 0.25 + 0.5 * closeness, rate: 0.95 + Math.random() * 0.3, pan });
    },
  };
}
