import { clamp } from '../../../../shared/math/scalar.js';
import { solverIterations } from './constants.js';
import { applyImpulse, applyPushImpulse, getRelativeSpeed } from './impulses.js';
import { solveJoint } from './solve-joint.js';

const solveNormal = (contact) => {
  const { a: bodyA, b: bodyB } = contact;
  let lambda = (contact.tv - getRelativeSpeed(contact, contact.nx, contact.ny, contact.nz)) * contact.mn;
  const previous = contact.jn;
  contact.jn = Math.max(0, previous + lambda);
  lambda = contact.jn - previous;
  applyImpulse(bodyA, lambda, contact.nx, contact.ny, contact.nz, contact.ax, contact.ay, contact.az);
  if (bodyB) {
    applyImpulse(bodyB, -lambda, contact.nx, contact.ny, contact.nz, contact.bx, contact.by, contact.bz);
  }
};

const solveFriction = (contact) => {
  const { a: bodyA, b: bodyB } = contact;
  const maxFriction = contact.fr * contact.jn;
  {
    let lambda = -getRelativeSpeed(contact, contact.t1x, contact.t1y, contact.t1z) * contact.m1;
    const previous = contact.j1;
    contact.j1 = clamp(previous + lambda, -maxFriction, maxFriction);
    lambda = contact.j1 - previous;
    applyImpulse(bodyA, lambda, contact.t1x, contact.t1y, contact.t1z, contact.ax, contact.ay, contact.az);
    if (bodyB) {
      applyImpulse(bodyB, -lambda, contact.t1x, contact.t1y, contact.t1z, contact.bx, contact.by, contact.bz);
    }
  }
  {
    let lambda = -getRelativeSpeed(contact, contact.t2x, contact.t2y, contact.t2z) * contact.m2;
    const previous = contact.j2;
    contact.j2 = clamp(previous + lambda, -maxFriction, maxFriction);
    lambda = contact.j2 - previous;
    applyImpulse(bodyA, lambda, contact.t2x, contact.t2y, contact.t2z, contact.ax, contact.ay, contact.az);
    if (bodyB) {
      applyImpulse(bodyB, -lambda, contact.t2x, contact.t2y, contact.t2z, contact.bx, contact.by, contact.bz);
    }
  }
};

const solvePush = (contact) => {
  const { a: bodyA, b: bodyB } = contact;
  let pushSpeed =
    (bodyA.px + bodyA.oy * contact.az - bodyA.oz * contact.ay) * contact.nx +
    (bodyA.py + bodyA.oz * contact.ax - bodyA.ox * contact.az) * contact.ny +
    (bodyA.pz + bodyA.ox * contact.ay - bodyA.oy * contact.ax) * contact.nz;
  if (bodyB) {
    pushSpeed -=
      (bodyB.px + bodyB.oy * contact.bz - bodyB.oz * contact.by) * contact.nx +
      (bodyB.py + bodyB.oz * contact.bx - bodyB.ox * contact.bz) * contact.ny +
      (bodyB.pz + bodyB.ox * contact.by - bodyB.oy * contact.bx) * contact.nz;
  }
  let lambda = (contact.bias - pushSpeed) * contact.mn;
  const previous = contact.jp;
  contact.jp = Math.max(0, previous + lambda);
  lambda = contact.jp - previous;
  applyPushImpulse(bodyA, lambda, contact.nx, contact.ny, contact.nz, contact.ax, contact.ay, contact.az);
  if (bodyB) {
    applyPushImpulse(bodyB, -lambda, contact.nx, contact.ny, contact.nz, contact.bx, contact.by, contact.bz);
  }
};

/** гасит скорости сближения: несколько проходов по соединениям и касаниям в порядке их появления */
export const solveContacts = (contacts, joints) => {
  for (let iteration = 0; iteration < solverIterations; iteration++) {
    for (const joint of joints) {
      if (joint.on) {
        solveJoint(joint);
      }
    }
    for (let i = 0; i < contacts.count; i++) {
      const contact = contacts.pool[i];
      solveNormal(contact);
      solveFriction(contact);
      if (contact.bias > 0) {
        solvePush(contact);
      }
    }
  }
};
