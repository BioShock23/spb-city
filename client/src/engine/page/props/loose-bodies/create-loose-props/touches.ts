import type { PhysicsWorld } from '../../../math/rigid-body/create-physics-world.ts';
import type { RigidBody } from '../../../math/rigid-body/rigid-body.ts';

/** спящие предметы просыпаются, когда их задевает идущий человек или едущая машина */
export const createWaking = ({ physics, bodies }: { physics: PhysicsWorld; bodies: RigidBody[] }) => {
  const isTouchedByPerson = (body: RigidBody) => {
    const radius = body.bodyType.boundingRadius;
    for (let i = 0; i < physics.people.count; i++) {
      const person = physics.people[i];
      const dx = person.x - body.x;
      const dz = person.z - body.z;
      const reach = radius * 0.8 + person.r;
      if (
        dx * dx + dz * dz < reach * reach &&
        person.vx * person.vx + person.vz * person.vz > 0.04 &&
        person.y < body.y + radius &&
        (person.isPlayer || body.bodyType.mass < 7)
      ) {
        return true;
      }
    }
    return false;
  };
  const isTouchedByVehicle = (body: RigidBody) => {
    const radius = body.bodyType.boundingRadius;
    for (let i = 0; i < physics.vehicles.count; i++) {
      const vehicle = physics.vehicles[i];
      if (vehicle.vx * vehicle.vx + vehicle.vz * vehicle.vz < 0.2) {
        continue;
      }
      const dx = body.x - vehicle.x;
      const dz = body.z - vehicle.z;
      const lateral = dx * vehicle.sinYaw - dz * vehicle.cosYaw;
      const along = dx * vehicle.cosYaw + dz * vehicle.sinYaw;
      if (Math.abs(lateral) < vehicle.halfLength + radius + 0.1 && Math.abs(along) < vehicle.halfWidth + radius * 0.7) {
        return true;
      }
    }
    return false;
  };
  const wakeTouched = () => {
    for (const body of bodies) {
      if (body.on && !body.up && (isTouchedByPerson(body) || isTouchedByVehicle(body))) {
        body.wake();
      }
    }
  };
  return wakeTouched;
};

/** тяжёлые предметы не пускают игрока сквозь себя: возвращает поправленное место */
export const createPushOut = (bodies: RigidBody[]) => {
  const pushResult = [0, 0];
  const pushOut = (x: number, y: number, feetY: number) => {
    for (const body of bodies) {
      if (
        !body.on ||
        body.bodyType.mass < 8 ||
        body.y - body.bodyType.boundingRadius > feetY + 1.2 ||
        body.y + body.bodyType.boundingRadius < feetY
      ) {
        continue;
      }
      const dx = x - body.x;
      const dy = y + body.z;
      const reach = 0.3 + Math.min(0.36, body.bodyType.boundingRadius * 0.55);
      const distanceSq = dx * dx + dy * dy;
      if (distanceSq < reach * reach && distanceSq > 0.000001) {
        const distance = Math.sqrt(distanceSq);
        const pushScale = ((reach - distance) * (body.bodyType.mass > 15 ? 0.55 : 0.3)) / distance;
        x += dx * pushScale;
        y += dy * pushScale;
      }
    }
    pushResult[0] = x;
    pushResult[1] = y;
    return pushResult;
  };
  return pushOut;
};
