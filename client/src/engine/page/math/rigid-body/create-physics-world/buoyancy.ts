import { clamp } from '../../../../shared/math/scalar.ts';
import { physicsGravity, physicsTimeStep } from './constants.ts';
import type { RigidBody } from '../rigid-body.ts';
import type { PhysicsEnvironment } from '../create-physics-world.ts';

/** вода выталкивает погружённые точки тела, тормозит его и несёт по течению */
export function createBuoyancy(environment: PhysicsEnvironment) {
  const applyBuoyancy = (body: RigidBody) => {
    const bodyType = body.bodyType;
    const points = bodyType.contactPoints;
    const rotation = body.rotation;
    const waterLevel = environment.water(body.x, body.z);
    if (body.y - bodyType.boundingRadius > waterLevel) {
      body.wet = 0;
      return;
    }
    if (!body.wet) {
      body.wet = 1;
      if (environment.splash) {
        environment.splash(body, waterLevel, Math.max(0, -body.vy));
      }
    }
    const pointCount = points.length / 4;
    const draft = bodyType.draft || bodyType.boundingRadius * 0.8;
    let submerged = 0;
    const pointForce = (bodyType.mass * physicsGravity * bodyType.buoyancy) / pointCount;
    for (let i = 0; i < points.length; i += 4) {
      const rx = rotation[0] * points[i] + rotation[1] * points[i + 1] + rotation[2] * points[i + 2];
      const ry = rotation[3] * points[i] + rotation[4] * points[i + 1] + rotation[5] * points[i + 2];
      const rz = rotation[6] * points[i] + rotation[7] * points[i + 1] + rotation[8] * points[i + 2];
      const depthFraction = clamp((waterLevel - (body.y + ry - points[i + 3])) / (points[i + 3] * 2 + draft), 0, 1);
      if (depthFraction > 0) {
        submerged += depthFraction / pointCount;
        body.applyImpulse(0, pointForce * depthFraction * physicsTimeStep, 0, rx, ry, rz);
      }
    }
    environment.flow(body.x, body.z);
    const flowBlend = 1 - Math.exp(-physicsTimeStep * 2.4 * submerged);
    const heaveDamping = 1 - Math.exp(-physicsTimeStep * 3.4 * submerged);
    body.vx += (environment.flowX - body.vx) * flowBlend;
    body.vz += (environment.flowZ - body.vz) * flowBlend;
    body.vy -= body.vy * heaveDamping;
    const spinDamping = Math.exp(-physicsTimeStep * 2.2 * submerged);
    body.spinX *= spinDamping;
    body.spinY *= spinDamping;
    body.spinZ *= spinDamping;
    body.stillTime = 0;
  };
  return applyBuoyancy;
}
