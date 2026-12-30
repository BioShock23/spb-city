import { physicsTimeStep } from './constants.ts';
import type { RigidBody } from '../rigid-body.ts';
import type { PhysicsEnvironment } from '../create-physics-world.ts';

const rotateBody = (body: RigidBody) => {
  const halfWx = ((body.spinX + body.pushSpinX) * physicsTimeStep) / 2;
  const halfWy = ((body.spinY + body.pushSpinY) * physicsTimeStep) / 2;
  const halfWz = ((body.spinZ + body.pushSpinZ) * physicsTimeStep) / 2;
  const { qx, qy, qz, qw } = body;
  body.qx = qx + halfWx * qw + halfWy * qz - halfWz * qy;
  body.qy = qy + halfWy * qw + halfWz * qx - halfWx * qz;
  body.qz = qz + halfWz * qw + halfWx * qy - halfWy * qx;
  body.qw = qw - halfWx * qx - halfWy * qy - halfWz * qz;
  const inverseNorm = 1 / Math.sqrt(body.qx * body.qx + body.qy * body.qy + body.qz * body.qz + body.qw * body.qw);
  body.qx *= inverseNorm;
  body.qy *= inverseNorm;
  body.qz *= inverseNorm;
  body.qw *= inverseNorm;
  body.updateRotation();
};

/** двигает тела на подшаг: быстрые не пролетают сквозь стены, плавающие не выходят на берег */
export function createIntegrator(environment: PhysicsEnvironment) {
  const integrateBody = (body: RigidBody) => {
    const bodyType = body.bodyType;
    let x = body.x + (body.vx + body.pushVx) * physicsTimeStep;
    const y = body.y + (body.vy + body.pushVy) * physicsTimeStep;
    let z = body.z + (body.vz + body.pushVz) * physicsTimeStep;
    for (let i = 0, walls = body.w; i < body.wallCount * 4; i += 4) {
      const dx = walls[i + 2] - walls[i];
      const dz = walls[i + 3] - walls[i + 1];
      const wallLength = Math.sqrt(dx * dx + dz * dz);
      if (wallLength < 0.02) {
        continue;
      }
      const nx = -dz / wallLength;
      const nz = dx / wallLength;
      const sideBefore = (body.x - walls[i]) * nx + (body.z - walls[i + 1]) * nz;
      const sideAfter = (x - walls[i]) * nx + (z - walls[i + 1]) * nz;
      if (sideBefore * sideAfter >= 0) {
        continue;
      }
      const t = sideBefore / (sideBefore - sideAfter);
      const along = ((body.x + (x - body.x) * t - walls[i]) * dx + (body.z + (z - body.z) * t - walls[i + 1]) * dz) / wallLength;
      if (along < 0 || along > wallLength) {
        continue;
      }
      const side = sideBefore < 0 ? -1 : 1;
      const normalSpeed = (body.vx * nx + body.vz * nz) * side;
      const margin = Math.min(0.12, bodyType.boundingRadius * 0.5);
      x = body.x + (x - body.x) * t + nx * side * margin;
      z = body.z + (z - body.z) * t + nz * side * margin;
      if (normalSpeed < 0) {
        if (environment.hit) {
          environment.hit(body, null, x - nx * side * margin, y, z - nz * side * margin, nx * side, 0, nz * side, -normalSpeed);
        }
        const bounce = -(1 + bodyType.restitution) * normalSpeed * side;
        body.vx += nx * bounce;
        body.vz += nz * bounce;
      }
    }
    if (body.isOverWater && !environment.isWater(x, z) && y < 0.02) {
      x = body.x;
      z = body.z;
      body.vx *= -0.35;
      body.vz *= -0.35;
    }
    body.x = x;
    body.y = y;
    body.z = z;
    rotateBody(body);
    body.pushVx = body.pushVy = body.pushVz = body.pushSpinX = body.pushSpinY = body.pushSpinZ = 0;
  };
  return integrateBody;
}
