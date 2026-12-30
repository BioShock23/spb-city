import { physicsTimeStep } from './constants.ts';
import { Contact } from './contacts.ts';
import { applyImpulse, getEffectiveMass, getRelativeSpeed } from './impulses.ts';
import type { Joint } from '../create-physics-world.ts';

const jointScratch = new Contact();

/** держит две точки двух тел вместе; breakForce рвёт соединение, lim ограничивает угол между телами */
export const solveJoint = (joint: Joint) => {
  const { a: bodyA, b: bodyB } = joint;
  if (!bodyA.up && !bodyB.up) {
    return;
  }
  const rotationA = bodyA.rotation;
  const rotationB = bodyB.rotation;
  const scratch = jointScratch;
  scratch.a = bodyA;
  scratch.b = bodyB;
  scratch.surfaceVx = scratch.surfaceVy = scratch.surfaceVz = 0;
  scratch.offsetAx = rotationA[0] * joint.anchorAx + rotationA[1] * joint.anchorAy + rotationA[2] * joint.anchorAz;
  scratch.offsetAy = rotationA[3] * joint.anchorAx + rotationA[4] * joint.anchorAy + rotationA[5] * joint.anchorAz;
  scratch.offsetAz = rotationA[6] * joint.anchorAx + rotationA[7] * joint.anchorAy + rotationA[8] * joint.anchorAz;
  scratch.offsetBx = rotationB[0] * joint.anchorBx + rotationB[1] * joint.anchorBy + rotationB[2] * joint.anchorBz;
  scratch.offsetBy = rotationB[3] * joint.anchorBx + rotationB[4] * joint.anchorBy + rotationB[5] * joint.anchorBz;
  scratch.offsetBz = rotationB[6] * joint.anchorBx + rotationB[7] * joint.anchorBy + rotationB[8] * joint.anchorBz;
  const errorX = bodyA.x + scratch.offsetAx - bodyB.x - scratch.offsetBx;
  const errorY = bodyA.y + scratch.offsetAy - bodyB.y - scratch.offsetBy;
  const errorZ = bodyA.z + scratch.offsetAz - bodyB.z - scratch.offsetBz;
  const correctionRate = 0.2 / physicsTimeStep;
  const errorSquared = errorX * errorX + errorY * errorY + errorZ * errorZ;
  if (joint.breakDistance && errorSquared > joint.breakDistance * joint.breakDistance) {
    joint.on = false;
    bodyA.collisionGroup = bodyB.collisionGroup = 0;
    return;
  }
  for (let axis = 0; axis < 3; axis++) {
    const x = axis == 0 ? 1 : 0;
    const y = axis == 1 ? 1 : 0;
    const z = axis == 2 ? 1 : 0;
    const error = axis == 0 ? errorX : axis == 1 ? errorY : errorZ;
    const impulse = (-getRelativeSpeed(scratch, x, y, z) - error * correctionRate) * getEffectiveMass(scratch, x, y, z);
    applyImpulse(bodyA, impulse, x, y, z, scratch.offsetAx, scratch.offsetAy, scratch.offsetAz);
    applyImpulse(bodyB, -impulse, x, y, z, scratch.offsetBx, scratch.offsetBy, scratch.offsetBz);
  }
  if (joint.minAlignment !== undefined) {
    const alignment = rotationA[1] * rotationB[1] + rotationA[4] * rotationB[4] + rotationA[7] * rotationB[7];
    if (alignment < joint.minAlignment) {
      const axisX = rotationA[4] * rotationB[7] - rotationA[7] * rotationB[4];
      const axisY = rotationA[7] * rotationB[1] - rotationA[1] * rotationB[7];
      const axisZ = rotationA[1] * rotationB[4] - rotationA[4] * rotationB[1];
      const correction = (joint.minAlignment - alignment) * 1.6;
      bodyA.spinX += axisX * correction;
      bodyA.spinY += axisY * correction;
      bodyA.spinZ += axisZ * correction;
      bodyB.spinX -= axisX * correction;
      bodyB.spinY -= axisY * correction;
      bodyB.spinZ -= axisZ * correction;
    }
  }
};
