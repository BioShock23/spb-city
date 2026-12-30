import { clamp } from '../../../../shared/math/scalar.ts';
import { solverIterations } from './constants.ts';
import { applyImpulse, applyPushImpulse, getRelativeSpeed } from './impulses.ts';
import { solveJoint } from './solve-joint.ts';
import type { Joint } from '../create-physics-world.ts';
import type { Contact, createContacts } from './contacts.ts';

const solveNormal = (contact: Contact) => {
  const { a: bodyA, b: bodyB } = contact;
  let lambda = (contact.tv - getRelativeSpeed(contact, contact.normalX, contact.normalY, contact.normalZ)) * contact.normalMass;
  const previous = contact.normalImpulse;
  contact.normalImpulse = Math.max(0, previous + lambda);
  lambda = contact.normalImpulse - previous;
  applyImpulse(bodyA, lambda, contact.normalX, contact.normalY, contact.normalZ, contact.offsetAx, contact.offsetAy, contact.offsetAz);
  if (bodyB) {
    applyImpulse(bodyB, -lambda, contact.normalX, contact.normalY, contact.normalZ, contact.offsetBx, contact.offsetBy, contact.offsetBz);
  }
};

const solveFriction = (contact: Contact) => {
  const { a: bodyA, b: bodyB } = contact;
  const maxFriction = contact.friction * contact.normalImpulse;
  {
    let lambda = -getRelativeSpeed(contact, contact.tangent1X, contact.tangent1Y, contact.tangent1Z) * contact.tangent1Mass;
    const previous = contact.tangent1Impulse;
    contact.tangent1Impulse = clamp(previous + lambda, -maxFriction, maxFriction);
    lambda = contact.tangent1Impulse - previous;
    applyImpulse(
      bodyA,
      lambda,
      contact.tangent1X,
      contact.tangent1Y,
      contact.tangent1Z,
      contact.offsetAx,
      contact.offsetAy,
      contact.offsetAz,
    );
    if (bodyB) {
      applyImpulse(
        bodyB,
        -lambda,
        contact.tangent1X,
        contact.tangent1Y,
        contact.tangent1Z,
        contact.offsetBx,
        contact.offsetBy,
        contact.offsetBz,
      );
    }
  }
  {
    let lambda = -getRelativeSpeed(contact, contact.tangent2X, contact.tangent2Y, contact.tangent2Z) * contact.tangent2Mass;
    const previous = contact.tangent2Impulse;
    contact.tangent2Impulse = clamp(previous + lambda, -maxFriction, maxFriction);
    lambda = contact.tangent2Impulse - previous;
    applyImpulse(
      bodyA,
      lambda,
      contact.tangent2X,
      contact.tangent2Y,
      contact.tangent2Z,
      contact.offsetAx,
      contact.offsetAy,
      contact.offsetAz,
    );
    if (bodyB) {
      applyImpulse(
        bodyB,
        -lambda,
        contact.tangent2X,
        contact.tangent2Y,
        contact.tangent2Z,
        contact.offsetBx,
        contact.offsetBy,
        contact.offsetBz,
      );
    }
  }
};

const solvePush = (contact: Contact) => {
  const { a: bodyA, b: bodyB } = contact;
  let pushSpeed =
    (bodyA.pushVx + bodyA.pushSpinY * contact.offsetAz - bodyA.pushSpinZ * contact.offsetAy) * contact.normalX +
    (bodyA.pushVy + bodyA.pushSpinZ * contact.offsetAx - bodyA.pushSpinX * contact.offsetAz) * contact.normalY +
    (bodyA.pushVz + bodyA.pushSpinX * contact.offsetAy - bodyA.pushSpinY * contact.offsetAx) * contact.normalZ;
  if (bodyB) {
    pushSpeed -=
      (bodyB.pushVx + bodyB.pushSpinY * contact.offsetBz - bodyB.pushSpinZ * contact.offsetBy) * contact.normalX +
      (bodyB.pushVy + bodyB.pushSpinZ * contact.offsetBx - bodyB.pushSpinX * contact.offsetBz) * contact.normalY +
      (bodyB.pushVz + bodyB.pushSpinX * contact.offsetBy - bodyB.pushSpinY * contact.offsetBx) * contact.normalZ;
  }
  let lambda = (contact.bias - pushSpeed) * contact.normalMass;
  const previous = contact.pushImpulse;
  contact.pushImpulse = Math.max(0, previous + lambda);
  lambda = contact.pushImpulse - previous;
  applyPushImpulse(bodyA, lambda, contact.normalX, contact.normalY, contact.normalZ, contact.offsetAx, contact.offsetAy, contact.offsetAz);
  if (bodyB) {
    applyPushImpulse(
      bodyB,
      -lambda,
      contact.normalX,
      contact.normalY,
      contact.normalZ,
      contact.offsetBx,
      contact.offsetBy,
      contact.offsetBz,
    );
  }
};

/** гасит скорости сближения: несколько проходов по соединениям и касаниям в порядке их появления */
export const solveContacts = (contacts: ReturnType<typeof createContacts>['contacts'], joints: Joint[]) => {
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
