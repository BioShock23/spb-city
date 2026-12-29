/** касания точки тела с неподвижным городом и машинами */
export function createWorldCollider({ environment, addContact, kinematicBoxes }) {
  const collideWithGround = (body, x, y, z, radius) => {
    const bodyType = body.T;
    let groundHeight = body.gh;
    if (body.gd < 8 && x * body.gx + z * body.gz - body.gd2 > 0) {
      groundHeight = body.g2;
    }
    const penetration = y - radius - groundHeight;
    if (penetration < 0 && penetration > -1.2 && !body.wa) {
      addContact(body, null, 0, 1, 0, x, y - radius, z, penetration, 0, 0, 0, bodyType.re, bodyType.fr * environment.fr);
    }
  };
  const collideWithWalls = (body, x, y, z, radius) => {
    const bodyType = body.T;
    for (let i = 0, walls = body.w; i < body.nw * 4; i += 4) {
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
        addContact(body, null, nx, 0, nz, x - nx * radius, y, z - nz * radius, penetration, 0, 0, 0, bodyType.re * 0.85, bodyType.fr * 0.7);
      }
    }
  };
  const collideWithParapets = (body, x, y, z, radius) => {
    const bodyType = body.T;
    for (let i = 0, parapets = body.p; i < body.np * 6; i += 6) {
      if (y - radius > parapets[i + 5] || (body.wa && y < 0)) {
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
          addContact(body, null, 0, 1, 0, x, y - radius, z, topDepth, 0, 0, 0, bodyType.re, bodyType.fr);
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
            bodyType.re,
            bodyType.fr * 0.7,
          );
        }
      }
    }
  };
  const collideWithVehicles = (body, x, y, z, radius) => {
    const bodyType = body.T;
    for (let i = 0; i < kinematicBoxes.n; i++) {
      const box = kinematicBoxes[i];
      const dx = x - box.x;
      const dz = z - box.z;
      if (dx * dx + dz * dz > box.R) {
        continue;
      }
      const localU = dx * box.s - dz * box.c;
      const localV = dx * box.c + dz * box.s;
      const topY = box.y + (localU < box.u1 && localU > box.u0 ? box.h1 : box.h0);
      if (y - radius > topY || (y + radius < box.y + 0.12 && !box.big)) {
        continue;
      }
      const depthU = Math.abs(localU) - box.hu - radius;
      const depthV = Math.abs(localV) - box.hv - radius;
      const topDepth = y - radius - topY;
      if (depthU > 0 || depthV > 0) {
        continue;
      }
      const boxVx = box.vx;
      const boxVz = box.vz;
      if (topDepth > depthU && topDepth > depthV) {
        addContact(body, null, 0, 1, 0, x, y - radius, z, topDepth, boxVx, 0, boxVz, bodyType.re, bodyType.fr * 0.6);
      } else if (depthU > depthV) {
        const side = localU < 0 ? -1 : 1;
        addContact(
          body,
          null,
          box.s * side,
          0.08,
          -box.c * side,
          x - box.s * side * radius,
          y,
          z + box.c * side * radius,
          depthU,
          boxVx,
          0,
          boxVz,
          bodyType.re + 0.1,
          0.35,
        );
      } else {
        const side = localV < 0 ? -1 : 1;
        addContact(
          body,
          null,
          box.c * side,
          0,
          box.s * side,
          x - box.c * side * radius,
          y,
          z - box.s * side * radius,
          depthV,
          boxVx,
          0,
          boxVz,
          bodyType.re,
          0.35,
        );
      }
    }
  };
  const collidePointWithWorld = (body, x, y, z, radius) => {
    collideWithGround(body, x, y, z, radius);
    collideWithWalls(body, x, y, z, radius);
    collideWithParapets(body, x, y, z, radius);
    collideWithVehicles(body, x, y, z, radius);
  };
  return collidePointWithWorld;
}
