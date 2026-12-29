import { createFarShot, directionTo } from '../../weapon/far-shot.js';
import { hitChance, missPoint, shotPause } from './marksmanship.js';

const WOUND = 8;
const RANGE = 90;

export const createShooting = ({ game, weapon, health, squad, wanted, suspect, onWound, onShot }) => {
  const showShot = createFarShot({ game, weapon });

  const hitTown = (from, dir) => {
    const hit = weapon.world.trace(from, dir, RANGE, { people: false });
    weapon.world.impact(hit, dir, { punch: 4, force: 1 });
    return hit.point;
  };

  return {
    shoot(cop, distance) {
      const from = squad.muzzle(cop.slot, cop);
      const { x, y, y3 } = game.pl;
      const chest = [x, y3 - 0.35, -y];
      const lucky = Math.random() < hitChance(wanted.state.level, distance, suspect.motion.speed);
      const aim = lucky ? chest : missPoint(chest, cop.yaw);
      const to = lucky ? aim : hitTown(from, directionTo(from, aim));
      onShot?.({ number: cop.number, to, lucky });
      showShot({ name: 'pistol', shooter: cop, distance, from, ends: [to] });
      Object.assign(cop, { kick: 1, cooldown: shotPause(wanted.state.level) });
      if (lucky && health.hurt(WOUND, 'Застрелила полиция')) onWound({ x: cop.x, y: cop.y });
    },
  };
};
