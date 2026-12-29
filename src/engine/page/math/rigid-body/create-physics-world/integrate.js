import { physicsTimeStep } from './constants.js';

const rotateBody = (body) => {
  const halfWx = ((body.wx + body.ox) * physicsTimeStep) / 2;
  const halfWy = ((body.wy + body.oy) * physicsTimeStep) / 2;
  const halfWz = ((body.wz + body.oz) * physicsTimeStep) / 2;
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
  body.rot();
};

/** двигает тела на подшаг: быстрые не пролетают сквозь стены, плавающие не выходят на берег */
export function createIntegrator(environment) {
  const integrateBody = (body) => {
    const bodyType = body.T;
    let x = body.x + (body.vx + body.px) * physicsTimeStep;
    const y = body.y + (body.vy + body.py) * physicsTimeStep;
    let z = body.z + (body.vz + body.pz) * physicsTimeStep;
    for (let i = 0, walls = body.w; i < body.nw * 4; i += 4) {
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
      const margin = Math.min(0.12, bodyType.R * 0.5);
      x = body.x + (x - body.x) * t + nx * side * margin;
      z = body.z + (z - body.z) * t + nz * side * margin;
      if (normalSpeed < 0) {
        if (environment.hit) {
          environment.hit(body, null, x - nx * side * margin, y, z - nz * side * margin, nx * side, 0, nz * side, -normalSpeed);
        }
        const bounce = -(1 + bodyType.re) * normalSpeed * side;
        body.vx += nx * bounce;
        body.vz += nz * bounce;
      }
    }
    if (body.wa && !environment.isW(x, z) && y < 0.02) {
      x = body.x;
      z = body.z;
      body.vx *= -0.35;
      body.vz *= -0.35;
    }
    body.x = x;
    body.y = y;
    body.z = z;
    rotateBody(body);
    body.px = body.py = body.pz = body.ox = body.oy = body.oz = 0;
  };
  return integrateBody;
}
