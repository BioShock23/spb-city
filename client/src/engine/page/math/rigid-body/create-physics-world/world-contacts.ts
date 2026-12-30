import type { RigidBody } from '../rigid-body.ts';
import type { CountedList, KinematicVehicle, PhysicsEnvironment } from '../create-physics-world.ts';
import type { AddContact } from './contacts.ts';

/** касания точки тела с неподвижным городом и машинами */
export function createWorldCollider({
  environment,
  addContact,
  kinematicBoxes,
}: {
  environment: PhysicsEnvironment;
  addContact: AddContact;
  kinematicBoxes: CountedList<KinematicVehicle>;
}) {
  const collideWithGround = (body: RigidBody, x: number, y: number, z: number, radius: number) => {
    const bodyType = body.bodyType;
    let groundHeight = body.groundHeight;
    if (body.curbDistance < 8 && x * body.curbNormalX + z * body.curbNormalZ - body.curbOffset > 0) {
      groundHeight = body.sidewalkHeight;
    }
    const penetration = y - radius - groundHeight;
    if (penetration < 0 && penetration > -1.2 && !body.isOverWater) {
      addContact(
        body,
        null,
        0,
        1,
        0,
        x,
        y - radius,
        z,
        penetration,
        0,
        0,
        0,
        bodyType.restitution,
        bodyType.friction * environment.frictionScale,
      );
    }
  };
  const collideWithWalls = (body: RigidBody, x: number, y: number, z: number, radius: number) => {
    const bodyType = body.bodyType;
    for (let i = 0, walls = body.w; i < body.wallCount * 4; i += 4) {
      const dx = walls[i + 2] - walls[i];
      const dz = walls[i + 3] - walls[i + 1];
      const wallLength = Math.sqrt(dx * dx + dz * dz);
      if (wallLength < 0.02) {
        continue;
      }
      let nx = -dz / wallLength;
      let nz = dx / wallLength;
      const along = ((x - walls[i]) * dx + (z - walls[i + 1]) * dz) / wallLength;
      if (along < 0 || along > wallLength) {
        continue;
      }
      const side = (body.x - walls[i]) * nx + (body.z - walls[i + 1]) * nz < 0 ? -1 : 1;
      nx *= side;
      nz *= side;
      const penetration = (x - walls[i]) * nx + (z - walls[i + 1]) * nz - radius;
      if (penetration < 0 && penetration > -1) {
        addContact(
          body,
          null,
          nx,
          0,
          nz,
          x - nx * radius,
          y,
          z - nz * radius,
          penetration,
          0,
          0,
          0,
          bodyType.restitution * 0.85,
          bodyType.friction * 0.7,
        );
      }
    }
  };
  const collideWithParapets = (body: RigidBody, x: number, y: number, z: number, radius: number) => {
    const bodyType = body.bodyType;
    for (let i = 0, parapets = body.parapets; i < body.parapetCount * 6; i += 6) {
      if (y - radius > parapets[i + 5] || (body.isOverWater && y < 0)) {
        continue;
      }
      const dx = parapets[i + 2] - parapets[i];
      const dz = parapets[i + 3] - parapets[i + 1];
      const parapetLength = Math.sqrt(dx * dx + dz * dz);
      const ux = dx / parapetLength;
      const uz = dz / parapetLength;
      const along = (x - parapets[i]) * ux + (z - parapets[i + 1]) * uz;
      if (along < 0 || along > parapetLength) {
        continue;
      }
      const nx = -uz;
      const nz = ux;
      const across = (x - parapets[i]) * nx + (z - parapets[i + 1]) * nz;
      const halfThickness = parapets[i + 4] / 2;
      const sideDepth = Math.abs(across) - halfThickness - radius;
      const topDepth = y - radius - parapets[i + 5];
      if (!(sideDepth > 0)) {
        if (topDepth > sideDepth && topDepth > -0.35) {
          addContact(body, null, 0, 1, 0, x, y - radius, z, topDepth, 0, 0, 0, bodyType.restitution, bodyType.friction);
        } else {
          const side = across < 0 ? -1 : 1;
          addContact(
            body,
            null,
            nx * side,
            0,
            nz * side,
            x - nx * side * radius,
            y,
            z - nz * side * radius,
            sideDepth,
            0,
            0,
            0,
            bodyType.restitution,
            bodyType.friction * 0.7,
          );
        }
      }
    }
  };
  const collideWithVehicles = (body: RigidBody, x: number, y: number, z: number, radius: number) => {
    const bodyType = body.bodyType;
    for (let i = 0; i < kinematicBoxes.count; i++) {
      const box = kinematicBoxes[i];
      const dx = x - box.x;
      const dz = z - box.z;
      if (dx * dx + dz * dz > box.reachSq) {
        continue;
      }
      const localU = dx * box.sinYaw - dz * box.cosYaw;
      const localV = dx * box.cosYaw + dz * box.sinYaw;
      const topY = box.y + (localU < box.cabinFront && localU > box.cabinRear ? box.cabinHeight : box.bodyHeight);
      if (y - radius > topY || (y + radius < box.y + 0.12 && !box.big)) {
        continue;
      }
      const depthU = Math.abs(localU) - box.halfLength - radius;
      const depthV = Math.abs(localV) - box.halfWidth - radius;
      const topDepth = y - radius - topY;
      if (depthU > 0 || depthV > 0) {
        continue;
      }
      const boxVx = box.vx;
      const boxVz = box.vz;
      if (topDepth > depthU && topDepth > depthV) {
        addContact(body, null, 0, 1, 0, x, y - radius, z, topDepth, boxVx, 0, boxVz, bodyType.restitution, bodyType.friction * 0.6);
      } else if (depthU > depthV) {
        const side = localU < 0 ? -1 : 1;
        addContact(
          body,
          null,
          box.sinYaw * side,
          0.08,
          -box.cosYaw * side,
          x - box.sinYaw * side * radius,
          y,
          z + box.cosYaw * side * radius,
          depthU,
          boxVx,
          0,
          boxVz,
          bodyType.restitution + 0.1,
          0.35,
        );
      } else {
        const side = localV < 0 ? -1 : 1;
        addContact(
          body,
          null,
          box.cosYaw * side,
          0,
          box.sinYaw * side,
          x - box.cosYaw * side * radius,
          y,
          z - box.sinYaw * side * radius,
          depthV,
          boxVx,
          0,
          boxVz,
          bodyType.restitution,
          0.35,
        );
      }
    }
  };
  const collidePointWithWorld = (body: RigidBody, x: number, y: number, z: number, radius: number) => {
    collideWithGround(body, x, y, z, radius);
    collideWithWalls(body, x, y, z, radius);
    collideWithParapets(body, x, y, z, radius);
    collideWithVehicles(body, x, y, z, radius);
  };
  return collidePointWithWorld;
}
