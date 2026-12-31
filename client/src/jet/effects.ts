import { burstLayer } from './burst.ts';
import { createTools, createVoice } from '../battle/voice.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { Gun } from '../weapon/index.ts';
import type { JetPose } from './model.ts';

const { sin, cos, hypot, min, max } = Math;
export function effects(game: Game, weapon: Gun) {
  const p = game.player;
  const bursts = burstLayer();
  const engine = createVoice(
    () => game.citySound,
    (ctx, out) => {
      const { gain, filter, noise, tone, sources, set } = createTools(ctx);
      const pan = ctx.createStereoPanner();
      pan.connect(out);
      const volume = gain(0, pan);
      const roar = filter('lowpass', 750, 0.65, volume);
      noise(gain(1.8, roar));
      const whine = tone('sine', 500, gain(0.045, volume));
      const bass = tone('triangle', 70, gain(0.28, volume));
      return {
        sources,
        tune(mix) {
          set(volume.gain, mix.level, 0.065);
          set(pan.pan, mix.pan ?? 0, 0.05);
          set(whine.frequency, mix.tone, 0.065);
          set(bass.frequency, mix.tone * 0.12, 0.065);
          set(roar.frequency, 400 + mix.level * 4600, 0.08);
        },
      };
    },
  );
  let shock = 0;
  return {
    draw: bursts.draw,
    step(planes: JetPose[], own: boolean, dt: number) {
      let nearest = Infinity,
        pan = 0,
        frequency = 0;
      for (const plane of planes) {
        const dx = plane.x - p.x,
          dy = plane.y - p.y;
        const d = hypot(dx, dy, plane.height - p.eyeHeight);
        if (d >= nearest) continue;
        nearest = d;
        pan = (dx * cos(p.yaw) - dy * sin(p.yaw)) / max(1, d);
        const approach = -(dx * sin(plane.yaw) + dy * cos(plane.yaw)) / max(1, d);
        frequency = (plane.boost ? 755 : 570) * (1 + approach * 0.32);
      }
      const level = own ? 0.19 : 0.62 * max(0, 1 - nearest / 600) ** 2;
      engine(level ? { level, tone: frequency, pan } : null, dt);
      shock *= Math.exp(-dt * 12);
      return shock + (!own && nearest < 65 ? 0.006 * (1 - nearest / 65) : 0);
    },
    blast(from: number[], point: number[], impact: boolean) {
      const [x, y, z] = point;
      const distance = hypot(x - p.x, y - p.eyeHeight, z + p.y);
      const gunDistance = hypot(from[0] - p.x, from[1] - p.eyeHeight, from[2] + p.y);
      const side = Math.sin(Math.atan2(x - p.x, -z - p.y) - p.yaw);
      weapon.sound.play('shot', 'ak12', 0.48 / (1 + gunDistance / 125), side, 2300, gunDistance / 340);
      const fx = game.particles;
      bursts.add(from, point, impact);
      if (!impact) return;
      shock = max(shock, 0.026 * max(0, 1 - distance / 48));
      weapon.sound.play('shot', 'barrett', min(1, 1.6 / (1 + distance / 65)), side, 950, distance / 340);
      fx?.emit(6, x, y + 0.55, z, 0, 2, 0, 5, 2.4, 0.16, 0, 9, 2, 0.25, 0.95);
      fx?.emit(13, x, y + 0.3, z, 0, 5, 0, 13, 0.14, 0.48, 16, 6, 2, 0.18, 1);
      fx?.emit(10, x, y + 0.45, z, 0, 3, 0, 4, 2.1, 1.15, -1, 0.24, 0.19, 0.16, 0.66);
    },
  };
}
