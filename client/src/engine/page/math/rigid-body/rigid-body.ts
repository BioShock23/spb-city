import type { BodyType } from '../rigid-body.ts';
import type { LooseUnit } from '../../props/loose-bodies/create-loose-props/units.ts';

/** твёрдое тело: положение, кватернион, скорости, сон, импульс */
export class RigidBody {
  declare bodyType: BodyType;
  declare x: number;
  declare y: number;
  declare z: number;
  declare qx: number;
  declare qy: number;
  declare qz: number;
  declare qw: number;
  declare vx: number;
  declare vy: number;
  declare vz: number;
  declare spinX: number;
  declare spinY: number;
  declare spinZ: number;
  declare pushVx: number;
  declare pushVy: number;
  declare pushVz: number;
  declare pushSpinX: number;
  declare pushSpinY: number;
  declare pushSpinZ: number;
  declare previousX: number;
  declare previousY: number;
  declare previousZ: number;
  declare previousQx: number;
  declare previousQy: number;
  declare previousQz: number;
  declare previousQw: number;
  declare rotation: Float64Array;
  declare worldInverseInertia: Float64Array;
  declare inverseMass: number;
  /** есть в мире */
  declare on: boolean;
  /** не спит */
  declare up: boolean;
  declare stillTime: number;
  declare scale: number;
  declare isShattered: boolean;
  declare wet: number;
  declare age: number;
  /** место в общей сетке предметов */
  declare slot: number;
  declare collisionGroup: number;
  /** стены вокруг: по четыре числа на отрезок */
  declare w: Float64Array;
  declare wallCount: number;
  declare parapets: Float64Array;
  declare parapetCount: number;
  declare surveyedX: number;
  declare surveyedZ: number;
  declare groundHeight: number;
  declare isOverWater: boolean;
  declare wasAwake: boolean;
  declare hitT: number;
  declare home: null;
  /** предмет, частью которого тело стало, и место, где его поставили */
  declare unit: LooseUnit | null;
  declare homeX: number;
  declare homeZ: number;
  declare lastTouchTime: number | undefined;
  declare isVisible: boolean | undefined;
  declare ice: number | undefined;
  declare curbNormalX: number;
  declare curbNormalZ: number;
  declare curbDistance: number;
  declare curbOffset: number;
  declare sidewalkHeight: number;

  constructor(bodyType: BodyType) {
    this.bodyType = bodyType;
    this.x = this.y = this.z = -0;
    this.qx = this.qy = this.qz = 0;
    this.qw = 1;
    this.vx = this.vy = this.vz = this.spinX = this.spinY = this.spinZ = -0;
    this.pushVx = this.pushVy = this.pushVz = this.pushSpinX = this.pushSpinY = this.pushSpinZ = -0;
    this.previousX = this.previousY = this.previousZ = 0;
    this.previousQx = this.previousQy = this.previousQz = 0;
    this.previousQw = 1;
    this.rotation = new Float64Array(9);
    this.worldInverseInertia = new Float64Array(6);
    this.inverseMass = 1 / bodyType.mass;
    this.on = false;
    this.up = false;
    this.stillTime = -0;
    this.scale = 1;
    this.isShattered = false;
    this.wet = -0;
    this.age = -0;
    this.slot = 0;
    this.collisionGroup = 0;
    this.w = new Float64Array(56);
    this.wallCount = 0;
    this.parapets = new Float64Array(36);
    this.parapetCount = 0;
    this.surveyedX = 1000000000;
    this.surveyedZ = 0;
    this.groundHeight = 0.15;
    this.isOverWater = false;
    this.wasAwake = false;
    this.hitT = -0;
    this.home = null;
    this.curbNormalX = 0;
    this.curbNormalZ = 0;
    this.curbDistance = 9;
    this.curbOffset = 0;
    this.sidewalkHeight = 0.15;
    this.updateRotation();
  }
  updateRotation() {
    const { qx, qy, qz, qw, rotation } = this;
    rotation[0] = 1 - 2 * (qy * qy + qz * qz);
    rotation[1] = 2 * (qx * qy - qz * qw);
    rotation[2] = 2 * (qx * qz + qy * qw);
    rotation[3] = 2 * (qx * qy + qz * qw);
    rotation[4] = 1 - 2 * (qx * qx + qz * qz);
    rotation[5] = 2 * (qy * qz - qx * qw);
    rotation[6] = 2 * (qx * qz - qy * qw);
    rotation[7] = 2 * (qy * qz + qx * qw);
    rotation[8] = 1 - 2 * (qx * qx + qy * qy);
    const inverseInertia = this.bodyType.inverseInertia;
    const inverseX = inverseInertia[0];
    const inverseY = inverseInertia[1];
    const inverseZ = inverseInertia[2];
    const worldInertia = this.worldInverseInertia;
    worldInertia[0] = rotation[0] * rotation[0] * inverseX + rotation[1] * rotation[1] * inverseY + rotation[2] * rotation[2] * inverseZ;
    worldInertia[1] = rotation[0] * rotation[3] * inverseX + rotation[1] * rotation[4] * inverseY + rotation[2] * rotation[5] * inverseZ;
    worldInertia[2] = rotation[0] * rotation[6] * inverseX + rotation[1] * rotation[7] * inverseY + rotation[2] * rotation[8] * inverseZ;
    worldInertia[3] = rotation[3] * rotation[3] * inverseX + rotation[4] * rotation[4] * inverseY + rotation[5] * rotation[5] * inverseZ;
    worldInertia[4] = rotation[3] * rotation[6] * inverseX + rotation[4] * rotation[7] * inverseY + rotation[5] * rotation[8] * inverseZ;
    worldInertia[5] = rotation[6] * rotation[6] * inverseX + rotation[7] * rotation[7] * inverseY + rotation[8] * rotation[8] * inverseZ;
  }
  yaw(heading: number, pitch = 0, rollAngle = 0) {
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
    this.updateRotation();
    return this;
  }
  put(x: number, y: number, z: number) {
    this.x = this.previousX = x;
    this.y = this.previousY = y;
    this.z = this.previousZ = z;
    this.previousQx = this.qx;
    this.previousQy = this.qy;
    this.previousQz = this.qz;
    this.previousQw = this.qw;
    this.vx = this.vy = this.vz = this.spinX = this.spinY = this.spinZ = 0;
    this.surveyedX = 1000000000;
    this.wet = 0;
    this.age = 0;
    return this;
  }
  wake() {
    if (this.up) {
      if (this.stillTime > 0.3) {
        this.stillTime = 0.3;
      }
    } else {
      this.up = true;
      this.stillTime = 0;
      this.surveyedX = 1000000000;
    }
  }
  applyImpulse(impulseX: number, impulseY: number, impulseZ: number, rx = 0, ry = 0, rz = 0) {
    this.wake();
    this.vx += impulseX * this.inverseMass;
    this.vy += impulseY * this.inverseMass;
    this.vz += impulseZ * this.inverseMass;
    const torqueX = ry * impulseZ - rz * impulseY;
    const torqueY = rz * impulseX - rx * impulseZ;
    const torqueZ = rx * impulseY - ry * impulseX;
    const worldInertia = this.worldInverseInertia;
    this.spinX += worldInertia[0] * torqueX + worldInertia[1] * torqueY + worldInertia[2] * torqueZ;
    this.spinY += worldInertia[1] * torqueX + worldInertia[3] * torqueY + worldInertia[4] * torqueZ;
    this.spinZ += worldInertia[2] * torqueX + worldInertia[4] * torqueY + worldInertia[5] * torqueZ;
  }
}
