import { getEffectiveMass } from './impulses.ts';
import { physicsTimeStep } from './constants.ts';
import type { RigidBody } from '../rigid-body.ts';
import type { PhysicsEnvironment } from '../create-physics-world.ts';

const MAX_CONTACTS = 1400;

export class Contact {
  declare a: RigidBody;
  declare b: RigidBody | null;
  declare normalX: number;
  declare normalY: number;
  declare normalZ: number;
  declare offsetAx: number;
  declare offsetAy: number;
  declare offsetAz: number;
  declare offsetBx: number;
  declare offsetBy: number;
  declare offsetBz: number;
  declare tangent1X: number;
  declare tangent1Y: number;
  declare tangent1Z: number;
  declare tangent2X: number;
  declare tangent2Y: number;
  declare tangent2Z: number;
  declare surfaceVx: number;
  declare surfaceVy: number;
  declare surfaceVz: number;
  declare normalMass: number;
  declare tangent1Mass: number;
  declare tangent2Mass: number;
  declare normalImpulse: number;
  declare tangent1Impulse: number;
  declare tangent2Impulse: number;
  declare pushImpulse: number;
  declare tv: number;
  declare bias: number;
  declare friction: number;

  constructor() {
    this.a = this.b = null as unknown as RigidBody;
    this.normalX =
      this.normalY =
      this.normalZ =
      this.offsetAx =
      this.offsetAy =
      this.offsetAz =
      this.offsetBx =
      this.offsetBy =
      this.offsetBz =
        -0;
    this.tangent1X = this.tangent1Y = this.tangent1Z = this.tangent2X = this.tangent2Y = this.tangent2Z = -0;
    this.surfaceVx = this.surfaceVy = this.surfaceVz = -0;
    this.normalMass = this.tangent1Mass = this.tangent2Mass = -0;
    this.normalImpulse = this.tangent1Impulse = this.tangent2Impulse = this.pushImpulse = -0;
    this.tv = this.bias = this.friction = -0;
  }
}

/** две оси трения: первая вдоль скольжения (tx, ty, tz), вторая поперёк */
const setTangents = (contact: Contact, tx: number, ty: number, tz: number) => {
  const { normalX: nx, normalY: ny, normalZ: nz } = contact;
  const tangentSpeed = Math.sqrt(tx * tx + ty * ty + tz * tz);
  if (tangentSpeed > 0.001) {
    tx /= tangentSpeed;
    ty /= tangentSpeed;
    tz /= tangentSpeed;
  } else if (Math.abs(nx) < 0.7) {
    const inverseLength = 1 / Math.sqrt(ny * ny + nz * nz);
    tx = 0;
    ty = nz * inverseLength;
    tz = -ny * inverseLength;
  } else {
    const inverseLength = 1 / Math.sqrt(nx * nx + ny * ny);
    tx = -ny * inverseLength;
    ty = nx * inverseLength;
    tz = 0;
  }
  contact.tangent1X = tx;
  contact.tangent1Y = ty;
  contact.tangent1Z = tz;
  contact.tangent2X = ny * tz - nz * ty;
  contact.tangent2Y = nz * tx - nx * tz;
  contact.tangent2Z = nx * ty - ny * tx;
};

export type AddContact = ReturnType<typeof createContacts>['addContact'];

/** список касаний текущего подшага: место под них выделено заранее, count говорит, сколько занято */
export function createContacts(environment: PhysicsEnvironment) {
  const contacts = {
    pool: Array.from({ length: MAX_CONTACTS }, () => new Contact()),
    count: 0,
  };
  const addContact = (bodyA: RigidBody, bodyB: RigidBody | null, nx: number, ny: number, nz: number, x: number, y: number, z: number, penetration: number, surfaceVx: number, surfaceVy: number, surfaceVz: number, restitution: number, friction: number) => {
    if (contacts.count >= MAX_CONTACTS) {
      return;
    }
    const contact = contacts.pool[contacts.count];
    const rax = x - bodyA.x;
    const ray = y - bodyA.y;
    const raz = z - bodyA.z;
    contact.a = bodyA;
    contact.b = bodyB;
    contact.normalX = nx;
    contact.normalY = ny;
    contact.normalZ = nz;
    contact.offsetAx = rax;
    contact.offsetAy = ray;
    contact.offsetAz = raz;
    contact.surfaceVx = surfaceVx;
    contact.surfaceVy = surfaceVy;
    contact.surfaceVz = surfaceVz;
    let relativeVx = bodyA.vx + bodyA.spinY * raz - bodyA.spinZ * ray - surfaceVx;
    let relativeVy = bodyA.vy + bodyA.spinZ * rax - bodyA.spinX * raz - surfaceVy;
    let relativeVz = bodyA.vz + bodyA.spinX * ray - bodyA.spinY * rax - surfaceVz;
    if (bodyB) {
      const rbx = x - bodyB.x;
      const rby = y - bodyB.y;
      const rbz = z - bodyB.z;
      contact.offsetBx = rbx;
      contact.offsetBy = rby;
      contact.offsetBz = rbz;
      relativeVx -= bodyB.vx + bodyB.spinY * rbz - bodyB.spinZ * rby;
      relativeVy -= bodyB.vy + bodyB.spinZ * rbx - bodyB.spinX * rbz;
      relativeVz -= bodyB.vz + bodyB.spinX * rby - bodyB.spinY * rbx;
    }
    const normalSpeed = relativeVx * nx + relativeVy * ny + relativeVz * nz;
    if (bodyB && !bodyB.up) {
      if (normalSpeed < -0.14 || bodyA.bodyType.mass * Math.abs(normalSpeed) > 0.5 * bodyB.bodyType.mass) {
        bodyB.wake();
      } else {
        contact.b = null;
        bodyB = null;
      }
    }
    setTangents(contact, relativeVx - nx * normalSpeed, relativeVy - ny * normalSpeed, relativeVz - nz * normalSpeed);
    contact.normalMass = getEffectiveMass(contact, nx, ny, nz);
    contact.tangent1Mass = getEffectiveMass(contact, contact.tangent1X, contact.tangent1Y, contact.tangent1Z);
    contact.tangent2Mass = getEffectiveMass(contact, contact.tangent2X, contact.tangent2Y, contact.tangent2Z);
    contact.normalImpulse = contact.tangent1Impulse = contact.tangent2Impulse = contact.pushImpulse = 0;
    contact.tv = normalSpeed < -0.5 ? -restitution * normalSpeed : 0;
    contact.bias = penetration < -0.004 ? Math.min(2.2, ((-penetration - 0.004) * 0.22) / physicsTimeStep) : 0;
    contact.friction = friction;
    contacts.count++;
    if (normalSpeed < -0.7 && environment.hit) {
      environment.hit(bodyA, contact.b, x, y, z, nx, ny, nz, -normalSpeed);
    }
  };
  return { contacts, addContact };
}
