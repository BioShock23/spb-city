import { clamp } from '../../../../shared/math/scalar.ts';
import { physicsTimeStep } from './constants.ts';
import type { RigidBody } from '../rigid-body.ts';
import type { createContacts } from './contacts.ts';

/** Проверяет одну точку тела: место в мире и радиус; other есть, когда тело касается другого. */
export type CollidePoint<Other> = (body: RigidBody, x: number, y: number, z: number, radius: number, other: Other) => void;

/** обходит точки, которыми тело касается других: углы и нижний край каждого торца цилиндра */
export const forEachBodyPoint = <Other = undefined>(body: RigidBody, collide: CollidePoint<Other>, other?: Other) => {
  const points = body.bodyType.contactPoints;
  const rotation = body.rotation;
  for (let i = 0; i < points.length; i += 4) {
    const x = points[i];
    const y = points[i + 1];
    const z = points[i + 2];
    collide(
      body,
      body.x + rotation[0] * x + rotation[1] * y + rotation[2] * z,
      body.y + rotation[3] * x + rotation[4] * y + rotation[5] * z,
      body.z + rotation[6] * x + rotation[7] * y + rotation[8] * z,
      points[i + 3],
      other as Other,
    );
  }
  const cylinderPoints = body.bodyType.cylinderRings;
  if (cylinderPoints.length) {
    const axisX = rotation[1];
    const axisY = rotation[4];
    const axisZ = rotation[7];
    let downX = axisX * axisY;
    let downY = axisY * axisY - 1;
    let downZ = axisZ * axisY;
    const magnitude = Math.sqrt(downX * downX + downY * downY + downZ * downZ);
    if (magnitude > 0.05) {
      downX /= magnitude;
      downY /= magnitude;
      downZ /= magnitude;
      for (let i = 0; i < cylinderPoints.length; i += 2) {
        collide(
          body,
          body.x + axisX * cylinderPoints[i] + downX * cylinderPoints[i + 1],
          body.y + axisY * cylinderPoints[i] + downY * cylinderPoints[i + 1],
          body.z + axisZ * cylinderPoints[i] + downZ * cylinderPoints[i + 1],
          0,
          other as Other,
        );
      }
    }
  }
};

/** касания тел между собой: точки одного против коробок другого, шар против шара */
export function createBodyCollider({ contacts, addContact }: ReturnType<typeof createContacts>) {
  const collidePointWithBody = (body: RigidBody, x: number, y: number, z: number, radius: number, other: RigidBody) => {
    const rotation = other.rotation;
    const boxes = other.bodyType.box;
    const dx = x - other.x;
    const dy = y - other.y;
    const dz = z - other.z;
    const localX = rotation[0] * dx + rotation[3] * dy + rotation[6] * dz;
    const localY = rotation[1] * dx + rotation[4] * dy + rotation[7] * dz;
    const localZ = rotation[2] * dx + rotation[5] * dy + rotation[8] * dz;
    for (let i = 0; i < boxes.length; i += 6) {
      const offsetX = localX - boxes[i];
      const offsetY = localY - boxes[i + 1];
      const offsetZ = localZ - boxes[i + 2];
      const halfX = boxes[i + 3];
      const halfY = boxes[i + 4];
      const halfZ = boxes[i + 5];
      if (Math.abs(offsetX) > halfX + radius || Math.abs(offsetY) > halfY + radius || Math.abs(offsetZ) > halfZ + radius) {
        continue;
      }
      let nx = 0;
      let ny = 0;
      let nz = 0;
      let penetration;
      const nearX = clamp(offsetX, -halfX, halfX);
      const nearY = clamp(offsetY, -halfY, halfY);
      const nearZ = clamp(offsetZ, -halfZ, halfZ);
      const outX = offsetX - nearX;
      const outY = offsetY - nearY;
      const outZ = offsetZ - nearZ;
      const distanceSquared = outX * outX + outY * outY + outZ * outZ;
      if (distanceSquared > 1e-10) {
        const distance = Math.sqrt(distanceSquared);
        if (distance >= radius) {
          continue;
        }
        nx = outX / distance;
        ny = outY / distance;
        nz = outZ / distance;
        penetration = distance - radius;
      } else {
        const gapX = halfX - Math.abs(offsetX);
        const gapY = halfY - Math.abs(offsetY);
        const gapZ = halfZ - Math.abs(offsetZ);
        if (gapX < gapY && gapX < gapZ) {
          nx = offsetX < 0 ? -1 : 1;
          penetration = -gapX - radius;
        } else if (gapY < gapZ) {
          ny = offsetY < 0 ? -1 : 1;
          penetration = -gapY - radius;
        } else {
          nz = offsetZ < 0 ? -1 : 1;
          penetration = -gapZ - radius;
        }
      }
      addContact(
        body,
        other,
        rotation[0] * nx + rotation[1] * ny + rotation[2] * nz,
        rotation[3] * nx + rotation[4] * ny + rotation[5] * nz,
        rotation[6] * nx + rotation[7] * ny + rotation[8] * nz,
        x,
        y,
        z,
        penetration,
        0,
        0,
        0,
        Math.max(body.bodyType.restitution, other.bodyType.restitution),
        Math.sqrt(body.bodyType.friction * other.bodyType.friction),
      );
    }
  };
  const collidePointReversed = (body: RigidBody, x: number, y: number, z: number, radius: number, other: RigidBody) => {
    const firstContact = contacts.count;
    const wasAwake = body.up;
    body.up = true;
    collidePointWithBody(body, x, y, z, radius, other);
    body.up = wasAwake;
    const endContact = contacts.count;
    contacts.count = firstContact;
    for (let i = firstContact; i < endContact; i++) {
      const contact = contacts.pool[i];
      const nx = -contact.normalX;
      const ny = -contact.normalY;
      const nz = -contact.normalZ;
      const penetration = contact.bias > 0 ? -((contact.bias * physicsTimeStep) / 0.22 + 0.004) : -0.001;
      addContact(
        other,
        body,
        nx,
        ny,
        nz,
        x,
        y,
        z,
        penetration,
        0,
        0,
        0,
        Math.max(body.bodyType.restitution, other.bodyType.restitution),
        Math.sqrt(body.bodyType.friction * other.bodyType.friction),
      );
    }
  };
  const collideBalls = (bodyA: RigidBody, bodyB: RigidBody, dx: number, dy: number, dz: number, reach: number) => {
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    const moving = bodyA.up ? bodyA : bodyB;
    const target = bodyA.up ? bodyB : bodyA;
    const sign = bodyA.up ? 1 : -1;
    const nx = (dx / distance) * sign;
    const ny = (dy / distance) * sign;
    const nz = (dz / distance) * sign;
    addContact(
      moving,
      target,
      nx,
      ny,
      nz,
      moving.x - nx * moving.bodyType.boundingRadius,
      moving.y - ny * moving.bodyType.boundingRadius,
      moving.z - nz * moving.bodyType.boundingRadius,
      distance - reach,
      0,
      0,
      0,
      Math.min(bodyA.bodyType.restitution, bodyB.bodyType.restitution),
      0.3,
    );
  };
  const collideBodies = (bodyA: RigidBody, bodyB: RigidBody) => {
    if (bodyA.up) {
      forEachBodyPoint(bodyA, collidePointWithBody, bodyB);
    } else if (bodyB.up) {
      forEachBodyPoint(bodyA, collidePointReversed, bodyB);
    }
    if (bodyB.up) {
      forEachBodyPoint(bodyB, collidePointWithBody, bodyA);
    } else if (bodyA.up) {
      forEachBodyPoint(bodyB, collidePointReversed, bodyA);
    }
  };
  const findBodyContacts = (bodies: RigidBody[]) => {
    for (let i = 0; i < bodies.length; i++) {
      const bodyA = bodies[i];
      if (bodyA.on) {
        for (let j = i + 1; j < bodies.length; j++) {
          const bodyB = bodies[j];
          if (!bodyB.on || (!bodyA.up && !bodyB.up) || (bodyA.collisionGroup && bodyA.collisionGroup == bodyB.collisionGroup)) {
            continue;
          }
          const dx = bodyA.x - bodyB.x;
          const reach = bodyA.bodyType.boundingRadius + bodyB.bodyType.boundingRadius;
          if (dx > reach || dx < -reach) {
            continue;
          }
          const dy = bodyA.y - bodyB.y;
          const dz = bodyA.z - bodyB.z;
          if (!(dx * dx + dy * dy + dz * dz > reach * reach)) {
            if (bodyA.bodyType.ball && bodyB.bodyType.ball) {
              collideBalls(bodyA, bodyB, dx, dy, dz, reach);
            } else {
              collideBodies(bodyA, bodyB);
            }
          }
        }
      }
    }
  };
  return findBodyContacts;
}
