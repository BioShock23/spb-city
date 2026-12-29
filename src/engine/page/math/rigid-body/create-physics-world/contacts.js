import { getEffectiveMass } from './impulses.js';
import { physicsTimeStep } from './constants.js';

const MAX_CONTACTS = 1400;

export class Contact {
  constructor() {
    this.a = this.b = null;
    this.nx = this.ny = this.nz = this.ax = this.ay = this.az = this.bx = this.by = this.bz = -0;
    this.t1x = this.t1y = this.t1z = this.t2x = this.t2y = this.t2z = -0;
    this.kx = this.ky = this.kz = -0;
    this.mn = this.m1 = this.m2 = -0;
    this.jn = this.j1 = this.j2 = this.jp = -0;
    this.tv = this.bias = this.fr = -0;
  }
}

/** две оси трения: первая вдоль скольжения (tx, ty, tz), вторая поперёк */
const setTangents = (contact, tx, ty, tz) => {
  const { nx, ny, nz } = contact;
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
  contact.t1x = tx;
  contact.t1y = ty;
  contact.t1z = tz;
  contact.t2x = ny * tz - nz * ty;
  contact.t2y = nz * tx - nx * tz;
  contact.t2z = nx * ty - ny * tx;
};

/** список касаний текущего подшага: место под них выделено заранее, count говорит, сколько занято */
export function createContacts(environment) {
  const contacts = {
    pool: Array.from({ length: MAX_CONTACTS }, () => new Contact()),
    count: 0,
  };
  const addContact = (bodyA, bodyB, nx, ny, nz, x, y, z, penetration, surfaceVx, surfaceVy, surfaceVz, restitution, friction) => {
    if (contacts.count >= MAX_CONTACTS) {
      return;
    }
    const contact = contacts.pool[contacts.count];
    const rax = x - bodyA.x;
    const ray = y - bodyA.y;
    const raz = z - bodyA.z;
    contact.a = bodyA;
    contact.b = bodyB;
    contact.nx = nx;
    contact.ny = ny;
    contact.nz = nz;
    contact.ax = rax;
    contact.ay = ray;
    contact.az = raz;
    contact.kx = surfaceVx;
    contact.ky = surfaceVy;
    contact.kz = surfaceVz;
    let relativeVx = bodyA.vx + bodyA.wy * raz - bodyA.wz * ray - surfaceVx;
    let relativeVy = bodyA.vy + bodyA.wz * rax - bodyA.wx * raz - surfaceVy;
    let relativeVz = bodyA.vz + bodyA.wx * ray - bodyA.wy * rax - surfaceVz;
    if (bodyB) {
      const rbx = x - bodyB.x;
      const rby = y - bodyB.y;
      const rbz = z - bodyB.z;
      contact.bx = rbx;
      contact.by = rby;
      contact.bz = rbz;
      relativeVx -= bodyB.vx + bodyB.wy * rbz - bodyB.wz * rby;
      relativeVy -= bodyB.vy + bodyB.wz * rbx - bodyB.wx * rbz;
      relativeVz -= bodyB.vz + bodyB.wx * rby - bodyB.wy * rbx;
    }
    const normalSpeed = relativeVx * nx + relativeVy * ny + relativeVz * nz;
    if (bodyB && !bodyB.up) {
      if (normalSpeed < -0.14 || bodyA.T.m * Math.abs(normalSpeed) > 0.5 * bodyB.T.m) {
        bodyB.wake();
      } else {
        contact.b = null;
        bodyB = null;
      }
    }
    setTangents(contact, relativeVx - nx * normalSpeed, relativeVy - ny * normalSpeed, relativeVz - nz * normalSpeed);
    contact.mn = getEffectiveMass(contact, nx, ny, nz);
    contact.m1 = getEffectiveMass(contact, contact.t1x, contact.t1y, contact.t1z);
    contact.m2 = getEffectiveMass(contact, contact.t2x, contact.t2y, contact.t2z);
    contact.jn = contact.j1 = contact.j2 = contact.jp = 0;
    contact.tv = normalSpeed < -0.5 ? -restitution * normalSpeed : 0;
    contact.bias = penetration < -0.004 ? Math.min(2.2, ((-penetration - 0.004) * 0.22) / physicsTimeStep) : 0;
    contact.fr = friction;
    contacts.count++;
    if (normalSpeed < -0.7 && environment.hit) {
      environment.hit(bodyA, contact.b, x, y, z, nx, ny, nz, -normalSpeed);
    }
  };
  return { contacts, addContact };
}
