/** твёрдое тело: положение, кватернион, скорости, сон, импульс */
export class RigidBody {
  constructor(bodyType) {
    this.T = bodyType;
    this.x = this.y = this.z = -0;
    this.qx = this.qy = this.qz = 0;
    this.qw = 1;
    this.vx = this.vy = this.vz = this.wx = this.wy = this.wz = -0;
    this.px = this.py = this.pz = this.ox = this.oy = this.oz = -0;
    this.lx = this.ly = this.lz = 0;
    this.lqx = this.lqy = this.lqz = 0;
    this.lqw = 1;
    this.R = new Float64Array(9);
    this.J = new Float64Array(6);
    this.im = 1 / bodyType.m;
    this.on = false;
    this.up = false;
    this.sl = -0;
    this.s = 1;
    this.wt = 0;
    this.wet = -0;
    this.age = -0;
    this.u = 0;
    this.grp = 0;
    this.w = new Float64Array(56);
    this.nw = 0;
    this.p = new Float64Array(36);
    this.np = 0;
    this.nx = 1000000000;
    this.nz = 0;
    this.gh = 0.15;
    this.wa = false;
    this.was = false;
    this.hitT = -0;
    this.home = null;
    this.gx = 0;
    this.gz = 0;
    this.gd = 9;
    this.gd2 = 0;
    this.g2 = 0.15;
    this.rot();
  }
  rot() {
    const { qx, qy, qz, qw, R: rotation } = this;
    rotation[0] = 1 - 2 * (qy * qy + qz * qz);
    rotation[1] = 2 * (qx * qy - qz * qw);
    rotation[2] = 2 * (qx * qz + qy * qw);
    rotation[3] = 2 * (qx * qy + qz * qw);
    rotation[4] = 1 - 2 * (qx * qx + qz * qz);
    rotation[5] = 2 * (qy * qz - qx * qw);
    rotation[6] = 2 * (qx * qz - qy * qw);
    rotation[7] = 2 * (qy * qz + qx * qw);
    rotation[8] = 1 - 2 * (qx * qx + qy * qy);
    const inverseInertia = this.T.ii;
    const inverseX = inverseInertia[0];
    const inverseY = inverseInertia[1];
    const inverseZ = inverseInertia[2];
    const worldInertia = this.J;
    worldInertia[0] = rotation[0] * rotation[0] * inverseX + rotation[1] * rotation[1] * inverseY + rotation[2] * rotation[2] * inverseZ;
    worldInertia[1] = rotation[0] * rotation[3] * inverseX + rotation[1] * rotation[4] * inverseY + rotation[2] * rotation[5] * inverseZ;
    worldInertia[2] = rotation[0] * rotation[6] * inverseX + rotation[1] * rotation[7] * inverseY + rotation[2] * rotation[8] * inverseZ;
    worldInertia[3] = rotation[3] * rotation[3] * inverseX + rotation[4] * rotation[4] * inverseY + rotation[5] * rotation[5] * inverseZ;
    worldInertia[4] = rotation[3] * rotation[6] * inverseX + rotation[4] * rotation[7] * inverseY + rotation[5] * rotation[8] * inverseZ;
    worldInertia[5] = rotation[6] * rotation[6] * inverseX + rotation[7] * rotation[7] * inverseY + rotation[8] * rotation[8] * inverseZ;
  }
  yaw(heading, pitch = 0, rollAngle = 0) {
    const cosHeading = Math.cos(heading / 2);
    const sinHeading = Math.sin(heading / 2);
    const cosPitch = Math.cos(pitch / 2);
    const sinPitch = Math.sin(pitch / 2);
    const cosRoll = Math.cos(rollAngle / 2);
    const sinRoll = Math.sin(rollAngle / 2);
    this.qx = cosHeading * sinPitch * cosRoll + sinHeading * cosPitch * sinRoll;
    this.qy = sinHeading * cosPitch * cosRoll - cosHeading * sinPitch * sinRoll;
    this.qz = cosHeading * cosPitch * sinRoll - sinHeading * sinPitch * cosRoll;
    this.qw = cosHeading * cosPitch * cosRoll + sinHeading * sinPitch * sinRoll;
    this.rot();
    return this;
  }
  put(x, y, z) {
    this.x = this.lx = x;
    this.y = this.ly = y;
    this.z = this.lz = z;
    this.lqx = this.qx;
    this.lqy = this.qy;
    this.lqz = this.qz;
    this.lqw = this.qw;
    this.vx = this.vy = this.vz = this.wx = this.wy = this.wz = 0;
    this.nx = 1000000000;
    this.wet = 0;
    this.age = 0;
    return this;
  }
  wake() {
    if (this.up) {
      if (this.sl > 0.3) {
        this.sl = 0.3;
      }
    } else {
      this.up = true;
      this.sl = 0;
      this.nx = 1000000000;
    }
  }
  imp(impulseX, impulseY, impulseZ, rx = 0, ry = 0, rz = 0) {
    this.wake();
    this.vx += impulseX * this.im;
    this.vy += impulseY * this.im;
    this.vz += impulseZ * this.im;
    const torqueX = ry * impulseZ - rz * impulseY;
    const torqueY = rz * impulseX - rx * impulseZ;
    const torqueZ = rx * impulseY - ry * impulseX;
    const worldInertia = this.J;
    this.wx += worldInertia[0] * torqueX + worldInertia[1] * torqueY + worldInertia[2] * torqueZ;
    this.wy += worldInertia[1] * torqueX + worldInertia[3] * torqueY + worldInertia[4] * torqueZ;
    this.wz += worldInertia[2] * torqueX + worldInertia[4] * torqueY + worldInertia[5] * torqueZ;
  }
}
