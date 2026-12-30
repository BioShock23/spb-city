import type { Contact } from './contacts.ts';
import type { RigidBody } from '../rigid-body.ts';

/** масса, которую чувствует толчок в точке касания вдоль оси */
export const getEffectiveMass = (contact: Contact, x: number, y: number, z: number) => {
  const bodyA = contact.a;
  let inverseMass = bodyA.inverseMass;
  let crossX = contact.offsetAy * z - contact.offsetAz * y;
  let crossY = contact.offsetAz * x - contact.offsetAx * z;
  let crossZ = contact.offsetAx * y - contact.offsetAy * x;
  let inertia = bodyA.worldInverseInertia;
  inverseMass +=
    crossX * (inertia[0] * crossX + inertia[1] * crossY + inertia[2] * crossZ) +
    crossY * (inertia[1] * crossX + inertia[3] * crossY + inertia[4] * crossZ) +
    crossZ * (inertia[2] * crossX + inertia[4] * crossY + inertia[5] * crossZ);
  const bodyB = contact.b;
  if (bodyB) {
    inertia = bodyB.worldInverseInertia;
    crossX = contact.offsetBy * z - contact.offsetBz * y;
    crossY = contact.offsetBz * x - contact.offsetBx * z;
    crossZ = contact.offsetBx * y - contact.offsetBy * x;
    inverseMass +=
      bodyB.inverseMass +
      crossX * (inertia[0] * crossX + inertia[1] * crossY + inertia[2] * crossZ) +
      crossY * (inertia[1] * crossX + inertia[3] * crossY + inertia[4] * crossZ) +
      crossZ * (inertia[2] * crossX + inertia[4] * crossY + inertia[5] * crossZ);
  }
  return 1 / inverseMass;
};

/** толкает тело: меняет скорость и вращение */
export const applyImpulse = (body: RigidBody, magnitude: number, x: number, y: number, z: number, rx: number, ry: number, rz: number) => {
  body.vx += x * body.inverseMass * magnitude;
  body.vy += y * body.inverseMass * magnitude;
  body.vz += z * body.inverseMass * magnitude;
  const torqueX = (ry * z - rz * y) * magnitude;
  const torqueY = (rz * x - rx * z) * magnitude;
  const torqueZ = (rx * y - ry * x) * magnitude;
  const inertia = body.worldInverseInertia;
  body.spinX += inertia[0] * torqueX + inertia[1] * torqueY + inertia[2] * torqueZ;
  body.spinY += inertia[1] * torqueX + inertia[3] * torqueY + inertia[4] * torqueZ;
  body.spinZ += inertia[2] * torqueX + inertia[4] * torqueY + inertia[5] * torqueZ;
};

/** раздвигает тела: эта скорость живёт один подшаг и в движение не переходит */
export const applyPushImpulse = (body: RigidBody, magnitude: number, x: number, y: number, z: number, rx: number, ry: number, rz: number) => {
  body.pushVx += x * body.inverseMass * magnitude;
  body.pushVy += y * body.inverseMass * magnitude;
  body.pushVz += z * body.inverseMass * magnitude;
  const torqueX = (ry * z - rz * y) * magnitude;
  const torqueY = (rz * x - rx * z) * magnitude;
  const torqueZ = (rx * y - ry * x) * magnitude;
  const inertia = body.worldInverseInertia;
  body.pushSpinX += inertia[0] * torqueX + inertia[1] * torqueY + inertia[2] * torqueZ;
  body.pushSpinY += inertia[1] * torqueX + inertia[3] * torqueY + inertia[4] * torqueZ;
  body.pushSpinZ += inertia[2] * torqueX + inertia[4] * torqueY + inertia[5] * torqueZ;
};

/** скорость сближения в точке касания вдоль оси */
export const getRelativeSpeed = (contact: Contact, x: number, y: number, z: number) => {
  const bodyA = contact.a;
  const bodyB = contact.b;
  let relativeVx = bodyA.vx + bodyA.spinY * contact.offsetAz - bodyA.spinZ * contact.offsetAy - contact.surfaceVx;
  let relativeVy = bodyA.vy + bodyA.spinZ * contact.offsetAx - bodyA.spinX * contact.offsetAz - contact.surfaceVy;
  let relativeVz = bodyA.vz + bodyA.spinX * contact.offsetAy - bodyA.spinY * contact.offsetAx - contact.surfaceVz;
  if (bodyB) {
    relativeVx -= bodyB.vx + bodyB.spinY * contact.offsetBz - bodyB.spinZ * contact.offsetBy;
    relativeVy -= bodyB.vy + bodyB.spinZ * contact.offsetBx - bodyB.spinX * contact.offsetBz;
    relativeVz -= bodyB.vz + bodyB.spinX * contact.offsetBy - bodyB.spinY * contact.offsetBx;
  }
  return relativeVx * x + relativeVy * y + relativeVz * z;
};
