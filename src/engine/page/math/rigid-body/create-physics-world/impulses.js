/** масса, которую чувствует толчок в точке касания вдоль оси */
export const getEffectiveMass = (contact, x, y, z) => {
  const bodyA = contact.a;
  let inverseMass = bodyA.im;
  let crossX = contact.ay * z - contact.az * y;
  let crossY = contact.az * x - contact.ax * z;
  let crossZ = contact.ax * y - contact.ay * x;
  let inertia = bodyA.J;
  inverseMass +=
    crossX * (inertia[0] * crossX + inertia[1] * crossY + inertia[2] * crossZ) +
    crossY * (inertia[1] * crossX + inertia[3] * crossY + inertia[4] * crossZ) +
    crossZ * (inertia[2] * crossX + inertia[4] * crossY + inertia[5] * crossZ);
  const bodyB = contact.b;
  if (bodyB) {
    inertia = bodyB.J;
    crossX = contact.by * z - contact.bz * y;
    crossY = contact.bz * x - contact.bx * z;
    crossZ = contact.bx * y - contact.by * x;
    inverseMass +=
      bodyB.im +
      crossX * (inertia[0] * crossX + inertia[1] * crossY + inertia[2] * crossZ) +
      crossY * (inertia[1] * crossX + inertia[3] * crossY + inertia[4] * crossZ) +
      crossZ * (inertia[2] * crossX + inertia[4] * crossY + inertia[5] * crossZ);
  }
  return 1 / inverseMass;
};

/** толкает тело: меняет скорость и вращение */
export const applyImpulse = (body, magnitude, x, y, z, rx, ry, rz) => {
  body.vx += x * body.im * magnitude;
  body.vy += y * body.im * magnitude;
  body.vz += z * body.im * magnitude;
  const torqueX = (ry * z - rz * y) * magnitude;
  const torqueY = (rz * x - rx * z) * magnitude;
  const torqueZ = (rx * y - ry * x) * magnitude;
  const inertia = body.J;
  body.wx += inertia[0] * torqueX + inertia[1] * torqueY + inertia[2] * torqueZ;
  body.wy += inertia[1] * torqueX + inertia[3] * torqueY + inertia[4] * torqueZ;
  body.wz += inertia[2] * torqueX + inertia[4] * torqueY + inertia[5] * torqueZ;
};

/** раздвигает тела: эта скорость живёт один подшаг и в движение не переходит */
export const applyPushImpulse = (body, magnitude, x, y, z, rx, ry, rz) => {
  body.px += x * body.im * magnitude;
  body.py += y * body.im * magnitude;
  body.pz += z * body.im * magnitude;
  const torqueX = (ry * z - rz * y) * magnitude;
  const torqueY = (rz * x - rx * z) * magnitude;
  const torqueZ = (rx * y - ry * x) * magnitude;
  const inertia = body.J;
  body.ox += inertia[0] * torqueX + inertia[1] * torqueY + inertia[2] * torqueZ;
  body.oy += inertia[1] * torqueX + inertia[3] * torqueY + inertia[4] * torqueZ;
  body.oz += inertia[2] * torqueX + inertia[4] * torqueY + inertia[5] * torqueZ;
};

/** скорость сближения в точке касания вдоль оси */
export const getRelativeSpeed = (contact, x, y, z) => {
  const bodyA = contact.a;
  const bodyB = contact.b;
  let relativeVx = bodyA.vx + bodyA.wy * contact.az - bodyA.wz * contact.ay - contact.kx;
  let relativeVy = bodyA.vy + bodyA.wz * contact.ax - bodyA.wx * contact.az - contact.ky;
  let relativeVz = bodyA.vz + bodyA.wx * contact.ay - bodyA.wy * contact.ax - contact.kz;
  if (bodyB) {
    relativeVx -= bodyB.vx + bodyB.wy * contact.bz - bodyB.wz * contact.by;
    relativeVy -= bodyB.vy + bodyB.wz * contact.bx - bodyB.wx * contact.bz;
    relativeVz -= bodyB.vz + bodyB.wx * contact.by - bodyB.wy * contact.bx;
  }
  return relativeVx * x + relativeVy * y + relativeVz * z;
};
