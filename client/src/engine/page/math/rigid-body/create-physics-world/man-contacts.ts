import { clamp } from '../../../../shared/math/scalar.ts';
import type { RigidBody } from '../rigid-body.ts';
import type { KinematicPerson } from '../create-physics-world.ts';
import type { AddContact } from './contacts.ts';

/** касания тела с человеком: мяч игрок подбивает вверх, остальное отодвигает */
export function createManCollider(addContact: AddContact) {
  const collideBallWithMan = (body: RigidBody, man: KinematicPerson, dx: number, dz: number, manSpeed: number) => {
    const bodyType = body.bodyType;
    const nearY = clamp(body.y, man.y + 0.12, man.y + man.height - man.r);
    let nx = dx;
    let ny = body.y - nearY;
    let nz = dz;
    const distance = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    const penetration = distance - man.r - bodyType.boundingRadius;
    if (penetration >= 0) {
      return;
    }
    nx /= distance;
    ny /= distance;
    nz /= distance;
    if (man.isPlayer && !body.isShattered) {
      const kickLift = bodyType.mass > 3 ? 0.04 : Math.min(0.55, 0.1 + manSpeed * 0.05);
      ny = Math.max(ny, kickLift);
      const scale = Math.sqrt((1 - ny * ny) / (nx * nx + nz * nz + 1e-9));
      nx *= scale;
      nz *= scale;
    }
    addContact(
      body,
      null,
      nx,
      ny,
      nz,
      body.x - nx * bodyType.boundingRadius,
      body.y - ny * bodyType.boundingRadius,
      body.z - nz * bodyType.boundingRadius,
      penetration,
      man.vx * 1.15,
      0,
      man.vz * 1.15,
      bodyType.restitution,
      0.3,
    );
    if (manSpeed > 1 && man.touch) {
      man.touch(body, manSpeed);
    }
  };
  const collideBoxesWithMan = (body: RigidBody, man: KinematicPerson, dx: number, dz: number, manSpeed: number) => {
    const bodyType = body.bodyType;
    const rotation = body.rotation;
    let deepest = 0;
    let contactX = 0;
    let contactY = 0;
    let contactZ = 0;
    const boxes = bodyType.box;
    for (let heightStep = man.r; heightStep <= man.height - 0.1; heightStep += 0.36) {
      const dx = man.x - body.x;
      const dy = man.y + heightStep - body.y;
      const dz = man.z - body.z;
      const localX = rotation[0] * dx + rotation[3] * dy + rotation[6] * dz;
      const localY = rotation[1] * dx + rotation[4] * dy + rotation[7] * dz;
      const localZ = rotation[2] * dx + rotation[5] * dy + rotation[8] * dz;
      for (let i = 0; i < boxes.length; i += 6) {
        const nearX = clamp(localX, boxes[i] - boxes[i + 3], boxes[i] + boxes[i + 3]);
        const nearY = clamp(localY, boxes[i + 1] - boxes[i + 4], boxes[i + 1] + boxes[i + 4]);
        const nearZ = clamp(localZ, boxes[i + 2] - boxes[i + 5], boxes[i + 2] + boxes[i + 5]);
        const outX = nearX - localX;
        const outY = nearY - localY;
        const outZ = nearZ - localZ;
        const distance = Math.sqrt(outX * outX + outY * outY + outZ * outZ);
        const penetration = distance - man.r;
        if (penetration < deepest) {
          deepest = penetration;
          contactX = body.x + rotation[0] * nearX + rotation[1] * nearY + rotation[2] * nearZ;
          contactY = body.y + rotation[3] * nearX + rotation[4] * nearY + rotation[5] * nearZ;
          contactZ = body.z + rotation[6] * nearX + rotation[7] * nearY + rotation[8] * nearZ;
        }
      }
    }
    if (deepest < 0) {
      let nx = contactX - man.x;
      let nz = contactZ - man.z;
      let magnitude = Math.sqrt(nx * nx + nz * nz);
      if (magnitude < 0.05) {
        nx = dx;
        nz = dz;
        magnitude = Math.sqrt(nx * nx + nz * nz) || 1;
      }
      nx /= magnitude;
      nz /= magnitude;
      const lift = bodyType.mass < 3 ? 0.25 : 0.04;
      const scale = 1 / Math.sqrt(1 + lift * lift);
      addContact(body, null, nx * scale, lift * scale, nz * scale, contactX, contactY, contactZ, deepest, man.vx, 0, man.vz, 0.05, 0.25);
      if (man.touch) {
        man.touch(body, manSpeed);
      }
    }
  };
  const collideBodyWithMan = (body: RigidBody, man: KinematicPerson) => {
    const dx = body.x - man.x;
    const dz = body.z - man.z;
    const reach = body.bodyType.boundingRadius + man.r;
    if (
      dx * dx + dz * dz > reach * reach ||
      body.y - body.bodyType.boundingRadius > man.y + man.height ||
      body.y + body.bodyType.boundingRadius < man.y
    ) {
      return;
    }
    const manSpeed = Math.sqrt(man.vx * man.vx + man.vz * man.vz);
    if (body.bodyType.ball) {
      collideBallWithMan(body, man, dx, dz, manSpeed);
    } else {
      collideBoxesWithMan(body, man, dx, dz, manSpeed);
    }
  };
  return collideBodyWithMan;
}
