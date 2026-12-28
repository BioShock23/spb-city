import { clamp } from '../../shared/math.js';
import { directionTo, hitChance, loudnessAt, missPoint, shotPause } from './marksmanship.js';

const WOUND = 8;
const RANGE = 90;

export const createShooting = ({ game, weapon, health, squad, wanted, suspect, onWound }) => {
  const hitTown = (from, dir) => {
    const hit = weapon.world.trace(from, dir, RANGE, { people: false });
    weapon.world.impact(hit, dir, { punch: 4, force: 1 });
    return hit.point;
  };

  const flash = (from, dir) => {
    game.DB?.emit(3, ...from, 0, 0, 0, 0.3, 0.13, 0.06, 0, 6, 4, 1.8, 0.9);
    game.DB?.emit(5, ...from, ...dir.map((value) => value * 3), 1.2, 0.03, 0.12, 0, 6, 3.4, 1, 1);
  };

  const bang = (cop, distance) => {
    const { x, y, yaw } = game.pl;
    const side = clamp(Math.sin(Math.atan2(cop.x - x, cop.y - y) - yaw), -0.8, 0.8);
    weapon.sound.play('shot', 'pistol', loudnessAt(distance), side);
  };

  return {
    shoot(cop, distance) {
      const from = squad.muzzle(cop.slot, cop);
      const { x, y, y3 } = game.pl;
      const chest = [x, y3 - 0.35, -y];
      const lucky = Math.random() < hitChance(wanted.state.level, distance, suspect.motion.speed);
      const aim = lucky ? chest : missPoint(chest, cop.yaw);
      const dir = directionTo(from, aim);
      const to = lucky ? aim : hitTown(from, dir);
      weapon.state.tracers.push({ from, to, age: 0 });
      flash(from, dir);
      bang(cop, distance);
      Object.assign(cop, { kick: 1, cooldown: shotPause(wanted.state.level) });
      if (lucky && health.hurt(WOUND, 'Застрелила полиция')) onWound({ x: cop.x, y: cop.y });
    },
  };
};
