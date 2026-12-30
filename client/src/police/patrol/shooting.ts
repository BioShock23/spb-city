import { createFarShot, directionTo } from '../../weapon/far-shot.ts';
import { CAUSE, hitChance, missPoint, shotPause, WOUND } from './marksmanship.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { PoliceShot } from '../../net/fight.ts';
import type { Health } from '../../player/health.ts';
import type { Gun } from '../../weapon/index.ts';
import type { Squad } from '../squad.ts';
import type { Prey } from '../suspect.ts';
import type { Wanted } from '../wanted.ts';
import type { Cop } from './cop.ts';

const RANGE = 90;

interface ShootingParts {
  game: Game;
  weapon: Pick<Gun, 'state' | 'sound' | 'world'>;
  health: Pick<Health, 'hurt'>;
  squad: Pick<Squad, 'muzzle'>;
  wanted: Wanted;
  /** откуда ранили игрока */
  onWound: (from: { x: number; y: number }) => void;
  onShot?: (shot: PoliceShot) => void;
}

export type Shooting = ReturnType<typeof createShooting>;

export const createShooting = ({ game, weapon, health, squad, wanted, onWound, onShot }: ShootingParts) => {
  const showShot = createFarShot({ game, weapon });

  const hitTown = (from: number[], dir: number[]) => {
    const hit = weapon.world.trace(from, dir, RANGE, { people: false });
    weapon.world.impact(hit, dir, { punch: 4, force: 1 });
    return hit.point;
  };

  return {
    /** target.id есть только у другого игрока: его ранит его же игра. */
    shoot(cop: Cop, target: Prey, distance: number) {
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
