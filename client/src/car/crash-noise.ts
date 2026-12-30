import { clamp } from '../shared/math.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { Viewer } from '../shared/map-place.ts';
import type { CrashSound, createCrashSound } from './crash-sound.ts';
import type { CrashLinks } from './crash.ts';
import type { Wreck } from './wrecks.ts';

interface NoiseParts {
  game: Game;
  getWorld: () => CrashLinks | null;
  createCrashSound: typeof createCrashSound;
}

const REPEAT_PAUSE = 110;

const { abs, cos, hypot, max, sin } = Math;

const hearFrom = (player: Viewer, x: number, y: number) => {
  const [dx, dy] = [x - player.x, y - player.y];
  const distance = hypot(dx, dy);
  return { nearness: 1 / (1 + (max(0, distance - 4) / 16) ** 1.5), side: distance < 2 ? 0 : (dx * cos(player.yaw) - dy * sin(player.yaw)) / distance };
};

const skidStrength = (body: Wreck) => {
  const sideways = abs(body.vx * cos(body.yaw) - body.vy * sin(body.yaw)) + abs(body.w) * 1.2;
  return clamp((sideways - 1) / 7, 0, 1);
};

/** Удары и визг шин так, как их слышит игрок. */
export const createCrashNoise = ({ game, getWorld, createCrashSound }: NoiseParts) => {
  let sound: CrashSound | null = null;
  let last = { time: 0, power: 0 };

  const speaker = () => {
    const { game: engine } = getWorld()!;
    if (!engine.isSoundOn() || !engine.getAudioContext()) return null;
    return (sound ??= createCrashSound(engine.getAudioContext()!, engine.out() || engine.getAudioContext()!.destination));
  };

  return {
    crunch(x: number, y: number, strength: number) {
      const now = performance.now();
      const power = clamp((strength - 1) / 14, 0.04, 1);
      if (now - last.time < REPEAT_PAUSE && power < last.power * 1.4) return;
      const place = hearFrom(game.player, x, y);
      if (place.nearness < 0.03) return;
      last = { time: now, power };
      speaker()?.hit(power, place);
    },
    squeal(bodies: Wreck[]) {
      const loudest = max(0, ...bodies.map((body) => (body.awake ? skidStrength(body) * hearFrom(game.player, body.x, body.y).nearness : 0)));
      if (loudest || sound) speaker()?.skid(loudest * 0.5 * (1 - 0.7 * game.sharedUniforms.uWinter.value));
    },
  };
};
