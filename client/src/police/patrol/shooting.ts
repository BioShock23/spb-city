// @ts-nocheck
import { createFarShot, directionTo } from '../../weapon/far-shot.ts';
import { CAUSE, hitChance, missPoint, shotPause, WOUND } from './marksmanship.ts';

const RANGE = 90;

export const createShooting = ({ game, weapon, health, squad, wanted, onWound, onShot }) => {
  const showShot = createFarShot({ game, weapon });

  const hitTown = (from, dir) => {
    const hit = weapon.world.trace(from, dir, RANGE, { people: false });
    weapon.world.impact(hit, dir, { punch: 4, force: 1 });
    return hit.point;
  };

  return {
    /** target.id есть только у другого игрока: его ранит его же игра. */
    shoot(cop, target, distance: number) {
      const from = squad.muzzle(cop.slot, cop);
      const chest = [target.x, target.eyes - 0.35, -target.y];
      const lucky = Math.random() < hitChance(wanted.state.level, distance, target.speed);
      const aim = lucky ? chest : missPoint(chest, cop.yaw);
      const to = lucky ? aim : hitTown(from, directionTo(from, aim));
      onShot?.({ number: cop.number, from, to, lucky, rival: target.id });
      showShot({ name: 'pistol', shooter: cop, distance: Math.hypot(cop.x - game.player.x, cop.y - game.player.y), from, ends: [to] });
      Object.assign(cop, { kick: 1, cooldown: shotPause(wanted.state.level) });
      if (lucky && !target.id && health.hurt(WOUND, CAUSE)) onWound({ x: cop.x, y: cop.y });
    },
  };
};
