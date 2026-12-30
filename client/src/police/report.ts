import type { Place } from '../net/self.ts';
import type { Unit } from './chase/fleet.ts';
import type { Cop } from './patrol/cop.ts';

/** полицейский или его машина, какими их видят другие игроки */
export interface PoliceReport extends Place {
  number: number;
  health: number;
}

const RADIANS = Math.PI / 180;
const FLOOR = 0.15;

const describeCop = ({ number, health, aiming, x, y, height, yaw, pitch }: Cop): PoliceReport => ({
  number, health: Math.ceil(health), mode: 'walk', stance: 'stand', weapon: aiming ? 'pistol' : 'empty', x, y, height, yaw, pitch: aiming ? pitch * RADIANS : 0,
});

const describeCar = ({ number, body: { x, y, z, yaw } }: Unit): PoliceReport => ({ number, health: 100, mode: 'car', stance: 'stand', weapon: 'empty', x, y, height: z + FLOOR, yaw, pitch: 0 });

/** Своя полиция, какой её должны видеть другие игроки. */
export const describePolice = (cops: (Cop | null)[], units: Unit[]) => [...(cops.filter(Boolean) as Cop[]).map(describeCop), ...units.map(describeCar)];
