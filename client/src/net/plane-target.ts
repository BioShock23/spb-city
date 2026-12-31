import type { GuestTarget } from '../people/targets.ts';
import type { Peer } from './peers.ts';

/** Самолёт другого игрока как мишень: в пилота отдельно не целятся. */
export const planeTarget = ({ id, x, y, height }: Pick<Peer, 'id' | 'x' | 'y' | 'height'>): GuestTarget => ({
  kind: 'player', id, x, z: -y, bottom: height + 0.5, height: 2.8, radius: 3.4, isMetal: true,
});
