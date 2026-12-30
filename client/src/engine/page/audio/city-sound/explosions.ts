import { playClip } from '../play-clip.ts';
import type { AudioState } from './voices.ts';

/** ближе гром трещит, дальше только раскатывается, метры */
const NEAR_STRIKE = 1300;
const SOUND_SPEED = 340;
const LONGEST_WAIT: Record<string, number> = { boom: 3, cannon: 3, thunder: 9 };

/** салют, гром и полуденная пушка: звук доходит с задержкой по расстоянию */
export function createExplosions(audio: AudioState) {
  const play = (kind: string, clip: AudioBuffer | undefined, distance: number, level: number, air: number) => {
    if (!audio.isOn || !clip) return;
    playClip(audio.context, clip, audio.world, {
      level,
      air,
      rate: 0.92 + Math.random() * 0.14,
      pan: Math.random() * 0.8 - 0.4,
      delay: Math.min(LONGEST_WAIT[kind], distance / SOUND_SPEED),
    });
  };
  return {
    boom(distance: number) {
      play('boom', audio.pick?.('firework'), distance, 1.1 / (1 + distance / 260), 16000 / (1 + distance / 300));
    },
    thunder(distance: number) {
      const isNear = distance < NEAR_STRIKE;
      const level = isNear ? 1.1 - (0.6 * distance) / NEAR_STRIKE : 0.9 / (1 + (distance - NEAR_STRIKE) / 2500);
      play('thunder', audio.pick?.(isNear ? 'thunder-near' : 'thunder-far'), distance, level, 0);
    },
    cannon(distance: number) {
      play('cannon', audio.pick?.('cannon'), distance, 1.6 / (1 + distance / 900), 9000 / (1 + distance / 500));
    },
  };
}
