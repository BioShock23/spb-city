// @ts-nocheck
import { MODELS } from './models.ts';

export const MASS = 1.15;
const SPEED = 15;
/** Номера до него заняты пешими. */
const FIRST_NUMBER = 20;
const NUMBERS = 200;

const { cos, sin } = Math;

const createBody = (x, y, yaw: number, height: number) => ({
  on: 1, x, y, yaw, z: height - 0.15, ...MODELS[Math.floor(Math.random() * MODELS.length)], big: 1.03, lit: 1,
  vx: sin(yaw) * SPEED, vy: cos(yaw) * SPEED, w: 0, mass: MASS, bodySway: [0, 0, 0, 0, 0, 0], damage: 0, smoke: 0, awake: true, body: true, grip: 0,
});

const createUnit = (body, role, number: number) => ({
  body, number, role, offset: 0, watch: Math.random() * 0.3, scan: 0, sight: false, stuck: 0, back: 0, rest: 0, idle: 0, rival: null, search: 0, faded: 0, anchor: [body.x, body.y],
});

/** Полицейские машины в мире: ставит их, убирает и замораживает на паузе. */
export const createFleet = (game, crash) => {
  const units = [];
  let enlisted = 0;

  const forget = (unit) => units.splice(units.indexOf(unit), 1);

  const remove = (unit) => {
    const { body } = unit;
    forget(unit);
    crash.bodies.splice(crash.bodies.indexOf(body), 1);
    const at = game.still.indexOf(body);
    if (at >= 0) game.still.splice(at, 1);
    body.body = false;
  };

  return {
    units,
    forget,
    remove,
    enlist(x, y, yaw: number, role) {
      const height = game.ground(x, y, (game.mode === 'car' ? game.carState.g : 0) + 1.5);
      if (height === null || game.isInsideBuilding(x, y)) return false;
      const body = createBody(x, y, yaw, height);
      crash.bodies.push(body);
      game.still.push(body);
      units.push(createUnit(body, role, FIRST_NUMBER + (enlisted++ % NUMBERS)));
      return true;
    },
    /** Разбитая машина остаётся стоять на улице. */
    abandon(unit) {
      forget(unit);
      Object.assign(unit.body, { lit: 0, grip: 1 });
    },
    removeAll() {
      for (const unit of [...units]) remove(unit);
    },
    freeze() {
      for (const unit of units) {
        const { vx, vy, w } = unit.body;
        unit.held ??= { vx, vy, w };
        Object.assign(unit.body, { vx: 0, vy: 0, w: 0 });
      }
    },
    unfreeze() {
      for (const unit of units) {
        if (!unit.held) continue;
        Object.assign(unit.body, unit.held);
        unit.held = null;
      }
    },
  };
};
