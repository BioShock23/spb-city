import { pistol, rifle, RIFLE_GRAB, shotgun } from './reload.js';

export const REST = [0, 0, 0];
const HIDDEN = [-0.08, -0.5, 0.1];

/** Урон и дальность те же, что на сервере: server/src/weapons.rs. */
export const WEAPONS = {
  rifle: {
    key: 'Digit1', title: 'AR-15', automatic: true, interval: 0.08, damage: 16, capacity: 30, reserve: 120, boltLocks: true,
    at: [0.105, -0.125, -0.4], turn: [0.015, 0.05, 0], muzzle: [0, 0.017, -0.35], slideTravel: 0.04, climb: 0.0065, spread: 0.006, flash: 0.12, port: [0.02, 0.03, -0.02], toss: 1.1, smoke: { heat: 0.16, puffs: 2 }, punch: 8, force: 3,
    hand: REST, grip: [0, -0.04, -0.17], grab: RIFLE_GRAB, reload: rifle,
  },
  pistol: {
    key: 'Digit2', title: 'Пистолет', automatic: false, interval: 0.14, damage: 26, capacity: 15, reserve: 60, boltLocks: true,
    at: [0.1, -0.105, -0.36], turn: [0, 0.03, 0], muzzle: [0, 0.024, -0.12], slideTravel: 0.03, climb: 0.011, spread: 0.002, flash: 0.075, port: [0.014, 0.03, -0.01], toss: 0.85, smoke: { heat: 0.4, puffs: 3 }, punch: 5, force: 2,
    hand: HIDDEN, grip: [-0.004, -0.1, 0.06], grab: REST, reload: pistol,
  },
  shotgun: {
    key: 'Digit3', title: 'Дробовик', automatic: false, interval: 0.8, damage: 14, capacity: 7, reserve: 28, pellets: 9, range: 50, falloff: [8, 22], pump: true,
    at: [0.125, -0.135, -0.46], turn: [0, 0.03, 0], muzzle: [0, 0.04, -0.28], slideTravel: 0.07, climb: 0.03, spread: 0.045, flash: 0.17, port: [0.02, 0.025, 0.06], toss: 0.75, smoke: { heat: 0.9, puffs: 9 }, punch: 3, force: 2.6,
    hand: REST, grip: [0, -0.022, -0.17], grab: [0, -0.005, 0.18], reload: shotgun,
  },
};
