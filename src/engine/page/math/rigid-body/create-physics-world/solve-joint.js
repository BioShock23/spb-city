import { physicsTimeStep } from './constants.js';
import { Contact } from './contacts.js';
import { applyImpulse, getEffectiveMass, getRelativeSpeed } from './impulses.js';

const jointScratch = new Contact();

/** держит две точки двух тел вместе; brk рвёт соединение, lim ограничивает угол между телами */
export const solveJoint = (joint) => {
  const { a: bodyA, b: bodyB } = joint;
  if (!bodyA.up && !bodyB.up) {
    return;
  }
  const rotationA = bodyA.R;
  const rotationB = bodyB.R;
  const scratch = jointScratch;
  scratch.a = bodyA;
  scratch.b = bodyB;
  scratch.kx = scratch.ky = scratch.kz = 0;
  scratch.ax = rotationA[0] * joint.ax + rotationA[1] * joint.ay + rotationA[2] * joint.az;
  scratch.ay = rotationA[3] * joint.ax + rotationA[4] * joint.ay + rotationA[5] * joint.az;
  scratch.az = rotationA[6] * joint.ax + rotationA[7] * joint.ay + rotationA[8] * joint.az;
  scratch.bx = rotationB[0] * joint.bx + rotationB[1] * joint.by + rotationB[2] * joint.bz;
  scratch.by = rotationB[3] * joint.bx + rotationB[4] * joint.by + rotationB[5] * joint.bz;
  scratch.bz = rotationB[6] * joint.bx + rotationB[7] * joint.by + rotationB[8] * joint.bz;
  const errorX = bodyA.x + scratch.ax - bodyB.x - scratch.bx;
  const errorY = bodyA.y + scratch.ay - bodyB.y - scratch.by;
  const errorZ = bodyA.z + scratch.az - bodyB.z - scratch.bz;
  const correctionRate = 0.2 / physicsTimeStep;
  const errorSquared = errorX * errorX + errorY * errorY + errorZ * errorZ;
  if (joint.brk && errorSquared > joint.brk * joint.brk) {
    joint.on = false;
    bodyA.grp = bodyB.grp = 0;
    return;
  }
  for (let axis = 0; axis < 3; axis++) {
    const x = axis == 0 ? 1 : 0;
    const y = axis == 1 ? 1 : 0;
    const z = axis == 2 ? 1 : 0;
    const error = axis == 0 ? errorX : axis == 1 ? errorY : errorZ;
    const impulse = (-getRelativeSpeed(scratch, x, y, z) - error * correctionRate) * getEffectiveMass(scratch, x, y, z);
    applyImpulse(bodyA, impulse, x, y, z, scratch.ax, scratch.ay, scratch.az);
    applyImpulse(bodyB, -impulse, x, y, z, scratch.bx, scratch.by, scratch.bz);
  }
  if (joint.lim !== undefined) {
    const alignment = rotationA[1] * rotationB[1] + rotationA[4] * rotationB[4] + rotationA[7] * rotationB[7];
    if (alignment < joint.lim) {
      const axisX = rotationA[4] * rotationB[7] - rotationA[7] * rotationB[4];
      const axisY = rotationA[7] * rotationB[1] - rotationA[1] * rotationB[7];
      const axisZ = rotationA[1] * rotationB[4] - rotationA[4] * rotationB[1];
      const correction = (joint.lim - alignment) * 1.6;
      bodyA.wx += axisX * correction;
      bodyA.wy += axisY * correction;
      bodyA.wz += axisZ * correction;
      bodyB.wx -= axisX * correction;
      bodyB.wy -= axisY * correction;
      bodyB.wz -= axisZ * correction;
    }
  }
};
