// @ts-nocheck
const RADIANS = Math.PI / 180;
const FLOOR = 0.15;

const describeCop = ({ number, health, aiming, x, y, height, yaw, pitch }) => ({
  number, health: Math.ceil(health), mode: 'walk', stance: 'stand', weapon: aiming ? 'pistol' : 'empty', x, y, height, yaw, pitch: aiming ? pitch * RADIANS : 0,
});

const describeCar = ({ number, body: { x, y, z, yaw } }) => ({ number, health: 100, mode: 'car', stance: 'stand', weapon: 'empty', x, y, height: z + FLOOR, yaw, pitch: 0 });

/** Своя полиция, какой её должны видеть другие игроки. */
export const describePolice = (cops, units) => [...cops.filter(Boolean).map(describeCop), ...units.map(describeCar)];
