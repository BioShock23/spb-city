import { RigidBody } from './rigid-body.js';
import { clamp } from '../../../shared/math/scalar.js';

const physicsTimeStep = 0.008333333333333333;

const physicsGravity = 9.81;

const solverIterations = 8;

class Contact {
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

/** мир физики: контакты, соединения, сон тел, плавучесть */
export function createPhysicsWorld(environment) {
  const contactPool = Array.from(
    {
      length: 1400,
    },
    () => new Contact(),
  );
  const bodies = [];
  const joints = [];
  const kinematicBoxes = [];
  const kinematicMen = [];
  let contactCount = 0;
  let awakeCount = 0;
  let simulationTime = 0;
  const addContact = (bodyA, bodyB, nx, ny, nz, x, y, z, penetration, surfaceVx, surfaceVy, surfaceVz, restitution, friction) => {
    if (contactCount >= 1400) {
      return;
    }
    const contact = contactPool[contactCount];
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
    let tx = relativeVx - nx * normalSpeed;
    let ty = relativeVy - ny * normalSpeed;
    let tz = relativeVz - nz * normalSpeed;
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
    contact.mn = getEffectiveMass(contact, nx, ny, nz);
    contact.m1 = getEffectiveMass(contact, tx, ty, tz);
    contact.m2 = getEffectiveMass(contact, contact.t2x, contact.t2y, contact.t2z);
    contact.jn = contact.j1 = contact.j2 = contact.jp = 0;
    contact.tv = normalSpeed < -0.5 ? -restitution * normalSpeed : 0;
    contact.bias = penetration < -0.004 ? Math.min(2.2, ((-penetration - 0.004) * 0.22) / physicsTimeStep) : 0;
    contact.fr = friction;
    contactCount++;
    if (normalSpeed < -0.7 && environment.hit) {
      environment.hit(bodyA, contact.b, x, y, z, nx, ny, nz, -normalSpeed);
    }
  };
  const getEffectiveMass = (contact, x, y, z) => {
    const bodyA = contact.a;
    let inverseMass = bodyA.im;
    let crossX = contact.ay * z - contact.az * y;
    let crossY = contact.az * x - contact.ax * z;
    let crossZ = contact.ax * y - contact.ay * x;
    let inertia = bodyA.J;
    inverseMass +=
      crossX * (inertia[0] * crossX + inertia[1] * crossY + inertia[2] * crossZ) +
      crossY * (inertia[1] * crossX + inertia[3] * crossY + inertia[4] * crossZ) +
      crossZ * (inertia[2] * crossX + inertia[4] * crossY + inertia[5] * crossZ);
    const bodyB = contact.b;
    if (bodyB) {
      inertia = bodyB.J;
      crossX = contact.by * z - contact.bz * y;
      crossY = contact.bz * x - contact.bx * z;
      crossZ = contact.bx * y - contact.by * x;
      inverseMass +=
        bodyB.im +
        crossX * (inertia[0] * crossX + inertia[1] * crossY + inertia[2] * crossZ) +
        crossY * (inertia[1] * crossX + inertia[3] * crossY + inertia[4] * crossZ) +
        crossZ * (inertia[2] * crossX + inertia[4] * crossY + inertia[5] * crossZ);
    }
    return 1 / inverseMass;
  };
  const applyImpulse = (body, magnitude, x, y, z, rx, ry, rz) => {
    body.vx += x * body.im * magnitude;
    body.vy += y * body.im * magnitude;
    body.vz += z * body.im * magnitude;
    const torqueX = (ry * z - rz * y) * magnitude;
    const torqueY = (rz * x - rx * z) * magnitude;
    const torqueZ = (rx * y - ry * x) * magnitude;
    const inertia = body.J;
    body.wx += inertia[0] * torqueX + inertia[1] * torqueY + inertia[2] * torqueZ;
    body.wy += inertia[1] * torqueX + inertia[3] * torqueY + inertia[4] * torqueZ;
    body.wz += inertia[2] * torqueX + inertia[4] * torqueY + inertia[5] * torqueZ;
  };
  const applyPushImpulse = (body, magnitude, x, y, z, rx, ry, rz) => {
    body.px += x * body.im * magnitude;
    body.py += y * body.im * magnitude;
    body.pz += z * body.im * magnitude;
    const torqueX = (ry * z - rz * y) * magnitude;
    const torqueY = (rz * x - rx * z) * magnitude;
    const torqueZ = (rx * y - ry * x) * magnitude;
    const inertia = body.J;
    body.ox += inertia[0] * torqueX + inertia[1] * torqueY + inertia[2] * torqueZ;
    body.oy += inertia[1] * torqueX + inertia[3] * torqueY + inertia[4] * torqueZ;
    body.oz += inertia[2] * torqueX + inertia[4] * torqueY + inertia[5] * torqueZ;
  };
  const getRelativeSpeed = (contact, x, y, z) => {
    const bodyA = contact.a;
    const bodyB = contact.b;
    let relativeVx = bodyA.vx + bodyA.wy * contact.az - bodyA.wz * contact.ay - contact.kx;
    let relativeVy = bodyA.vy + bodyA.wz * contact.ax - bodyA.wx * contact.az - contact.ky;
    let relativeVz = bodyA.vz + bodyA.wx * contact.ay - bodyA.wy * contact.ax - contact.kz;
    if (bodyB) {
      relativeVx -= bodyB.vx + bodyB.wy * contact.bz - bodyB.wz * contact.by;
      relativeVy -= bodyB.vy + bodyB.wz * contact.bx - bodyB.wx * contact.bz;
      relativeVz -= bodyB.vz + bodyB.wx * contact.by - bodyB.wy * contact.bx;
    }
    return relativeVx * x + relativeVy * y + relativeVz * z;
  };
  const collidePointWithWorld = (body, x, y, z, radius) => {
    const bodyType = body.T;
    {
      let groundHeight = body.gh;
      if (body.gd < 8 && x * body.gx + z * body.gz - body.gd2 > 0) {
        groundHeight = body.g2;
      }
      const penetration = y - radius - groundHeight;
      if (penetration < 0 && penetration > -1.2 && !body.wa) {
        addContact(body, null, 0, 1, 0, x, y - radius, z, penetration, 0, 0, 0, bodyType.re, bodyType.fr * environment.fr);
      }
    }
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
  const forEachBodyPoint = (body, collide, other) => {
    const points = body.T.pts;
    const rotation = body.R;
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
        other,
      );
    }
    const cylinderPoints = body.T.cyl;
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
            other,
          );
        }
      }
    }
  };
  const collidePointWithBody = (body, x, y, z, radius, other) => {
    const rotation = other.R;
    const boxes = other.T.box;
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
        Math.max(body.T.re, other.T.re),
        Math.sqrt(body.T.fr * other.T.fr),
      );
    }
  };
  const collideBodyWithMan = (body, man) => {
    const dx = body.x - man.x;
    const dz = body.z - man.z;
    const reach = body.T.R + man.r;
    if (dx * dx + dz * dz > reach * reach || body.y - body.T.R > man.y + man.h || body.y + body.T.R < man.y) {
      return;
    }
    const bodyType = body.T;
    const rotation = body.R;
    const manSpeed = Math.sqrt(man.vx * man.vx + man.vz * man.vz);
    if (bodyType.ball) {
      const nearY = clamp(body.y, man.y + 0.12, man.y + man.h - man.r);
      let nx = dx;
      let ny = body.y - nearY;
      let nz = dz;
      const distance = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      const penetration = distance - man.r - bodyType.R;
      if (penetration >= 0) {
        return;
      }
      nx /= distance;
      ny /= distance;
      nz /= distance;
      if (man.me && !body.wt) {
        const kickLift = bodyType.m > 3 ? 0.04 : Math.min(0.55, 0.1 + manSpeed * 0.05);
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
        body.x - nx * bodyType.R,
        body.y - ny * bodyType.R,
        body.z - nz * bodyType.R,
        penetration,
        man.vx * 1.15,
        0,
        man.vz * 1.15,
        bodyType.re,
        0.3,
      );
      if (manSpeed > 1 && man.touch) {
        man.touch(body, manSpeed);
      }
      return;
    }
    let deepest = 0;
    let contactX = 0;
    let contactY = 0;
    let contactZ = 0;
    const unusedX = 0;
    const unusedY = 0;
    const unusedZ = 0;
    const boxes = bodyType.box;
    for (let heightStep = man.r; heightStep <= man.h - 0.1; heightStep += 0.36) {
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
      const lift = bodyType.m < 3 ? 0.25 : 0.04;
      const scale = 1 / Math.sqrt(1 + lift * lift);
      addContact(body, null, nx * scale, lift * scale, nz * scale, contactX, contactY, contactZ, deepest, man.vx, 0, man.vz, 0.05, 0.25);
      if (man.touch) {
        man.touch(body, manSpeed);
      }
    }
  };
  const findContacts = () => {
    contactCount = 0;
    for (const body of bodies) {
      if (body.on && body.up) {
        forEachBodyPoint(body, collidePointWithWorld);
        for (let i = 0; i < kinematicMen.n; i++) {
          collideBodyWithMan(body, kinematicMen[i]);
        }
      }
    }
    for (let i = 0; i < bodies.length; i++) {
      const bodyA = bodies[i];
      if (bodyA.on) {
        for (let j = i + 1; j < bodies.length; j++) {
          const bodyB = bodies[j];
          if (!bodyB.on || (!bodyA.up && !bodyB.up) || (bodyA.grp && bodyA.grp == bodyB.grp)) {
            continue;
          }
          const dx = bodyA.x - bodyB.x;
          const reach = bodyA.T.R + bodyB.T.R;
          if (dx > reach || dx < -reach) {
            continue;
          }
          const dy = bodyA.y - bodyB.y;
          const dz = bodyA.z - bodyB.z;
          if (!(dx * dx + dy * dy + dz * dz > reach * reach)) {
            if (bodyA.T.ball && bodyB.T.ball) {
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
                moving.x - nx * moving.T.R,
                moving.y - ny * moving.T.R,
                moving.z - nz * moving.T.R,
                distance - reach,
                0,
                0,
                0,
                Math.min(bodyA.T.re, bodyB.T.re),
                0.3,
              );
              continue;
            }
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
          }
        }
      }
    }
  };
  const collidePointReversed = (body, x, y, z, radius, other) => {
    const firstContact = contactCount;
    const wasAwake = body.up;
    body.up = true;
    collidePointWithBody(body, x, y, z, radius, other);
    body.up = wasAwake;
    const endContact = contactCount;
    contactCount = firstContact;
    for (let i = firstContact; i < endContact; i++) {
      const contact = contactPool[i];
      const nx = -contact.nx;
      const ny = -contact.ny;
      const nz = -contact.nz;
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
        Math.max(body.T.re, other.T.re),
        Math.sqrt(body.T.fr * other.T.fr),
      );
    }
  };
  const solveContacts = () => {
    for (let iteration = 0; iteration < solverIterations; iteration++) {
      for (const joint of joints) {
        if (joint.on) {
          solveJoint(joint);
        }
      }
      for (let i = 0; i < contactCount; i++) {
        const contact = contactPool[i];
        const bodyA = contact.a;
        const bodyB = contact.b;
        {
          let lambda = (contact.tv - getRelativeSpeed(contact, contact.nx, contact.ny, contact.nz)) * contact.mn;
          const previous = contact.jn;
          contact.jn = Math.max(0, previous + lambda);
          lambda = contact.jn - previous;
          applyImpulse(bodyA, lambda, contact.nx, contact.ny, contact.nz, contact.ax, contact.ay, contact.az);
          if (bodyB) {
            applyImpulse(bodyB, -lambda, contact.nx, contact.ny, contact.nz, contact.bx, contact.by, contact.bz);
          }
        }
        const maxFriction = contact.fr * contact.jn;
        {
          let lambda = -getRelativeSpeed(contact, contact.t1x, contact.t1y, contact.t1z) * contact.m1;
          const previous = contact.j1;
          contact.j1 = clamp(previous + lambda, -maxFriction, maxFriction);
          lambda = contact.j1 - previous;
          applyImpulse(bodyA, lambda, contact.t1x, contact.t1y, contact.t1z, contact.ax, contact.ay, contact.az);
          if (bodyB) {
            applyImpulse(bodyB, -lambda, contact.t1x, contact.t1y, contact.t1z, contact.bx, contact.by, contact.bz);
          }
        }
        {
          let lambda = -getRelativeSpeed(contact, contact.t2x, contact.t2y, contact.t2z) * contact.m2;
          const previous = contact.j2;
          contact.j2 = clamp(previous + lambda, -maxFriction, maxFriction);
          lambda = contact.j2 - previous;
          applyImpulse(bodyA, lambda, contact.t2x, contact.t2y, contact.t2z, contact.ax, contact.ay, contact.az);
          if (bodyB) {
            applyImpulse(bodyB, -lambda, contact.t2x, contact.t2y, contact.t2z, contact.bx, contact.by, contact.bz);
          }
        }
        if (contact.bias > 0) {
          let pushSpeed =
            (bodyA.px + bodyA.oy * contact.az - bodyA.oz * contact.ay) * contact.nx +
            (bodyA.py + bodyA.oz * contact.ax - bodyA.ox * contact.az) * contact.ny +
            (bodyA.pz + bodyA.ox * contact.ay - bodyA.oy * contact.ax) * contact.nz;
          if (bodyB) {
            pushSpeed -=
              (bodyB.px + bodyB.oy * contact.bz - bodyB.oz * contact.by) * contact.nx +
              (bodyB.py + bodyB.oz * contact.bx - bodyB.ox * contact.bz) * contact.ny +
              (bodyB.pz + bodyB.ox * contact.by - bodyB.oy * contact.bx) * contact.nz;
          }
          let lambda = (contact.bias - pushSpeed) * contact.mn;
          const previous = contact.jp;
          contact.jp = Math.max(0, previous + lambda);
          lambda = contact.jp - previous;
          applyPushImpulse(bodyA, lambda, contact.nx, contact.ny, contact.nz, contact.ax, contact.ay, contact.az);
          if (bodyB) {
            applyPushImpulse(bodyB, -lambda, contact.nx, contact.ny, contact.nz, contact.bx, contact.by, contact.bz);
          }
        }
      }
    }
  };
  const jointScratch = new Contact();
  const solveJoint = (joint) => {
    const { a: bodyA, b: bodyB } = joint;
    if (!bodyA.up && !bodyB.up) {
      return;
    }
    const rotationA = bodyA.R;
    const rotationB = bodyB.R;
    const scratch = jointScratch;
    scratch.a = bodyA;
    scratch.b = bodyB;
    scratch.kx = scratch.ky = scratch.kz = 0;
    scratch.ax = rotationA[0] * joint.ax + rotationA[1] * joint.ay + rotationA[2] * joint.az;
    scratch.ay = rotationA[3] * joint.ax + rotationA[4] * joint.ay + rotationA[5] * joint.az;
    scratch.az = rotationA[6] * joint.ax + rotationA[7] * joint.ay + rotationA[8] * joint.az;
    scratch.bx = rotationB[0] * joint.bx + rotationB[1] * joint.by + rotationB[2] * joint.bz;
    scratch.by = rotationB[3] * joint.bx + rotationB[4] * joint.by + rotationB[5] * joint.bz;
    scratch.bz = rotationB[6] * joint.bx + rotationB[7] * joint.by + rotationB[8] * joint.bz;
    const errorX = bodyA.x + scratch.ax - bodyB.x - scratch.bx;
    const errorY = bodyA.y + scratch.ay - bodyB.y - scratch.by;
    const errorZ = bodyA.z + scratch.az - bodyB.z - scratch.bz;
    const correctionRate = 0.2 / physicsTimeStep;
    const errorSquared = errorX * errorX + errorY * errorY + errorZ * errorZ;
    if (joint.brk && errorSquared > joint.brk * joint.brk) {
      joint.on = false;
      bodyA.grp = bodyB.grp = 0;
      return;
    }
    for (let axis = 0; axis < 3; axis++) {
      const x = axis == 0 ? 1 : 0;
      const y = axis == 1 ? 1 : 0;
      const z = axis == 2 ? 1 : 0;
      const error = axis == 0 ? errorX : axis == 1 ? errorY : errorZ;
      const impulse = (-getRelativeSpeed(scratch, x, y, z) - error * correctionRate) * getEffectiveMass(scratch, x, y, z);
      applyImpulse(bodyA, impulse, x, y, z, scratch.ax, scratch.ay, scratch.az);
      applyImpulse(bodyB, -impulse, x, y, z, scratch.bx, scratch.by, scratch.bz);
    }
    if (joint.lim !== undefined) {
      const alignment = rotationA[1] * rotationB[1] + rotationA[4] * rotationB[4] + rotationA[7] * rotationB[7];
      if (alignment < joint.lim) {
        const axisX = rotationA[4] * rotationB[7] - rotationA[7] * rotationB[4];
        const axisY = rotationA[7] * rotationB[1] - rotationA[1] * rotationB[7];
        const axisZ = rotationA[1] * rotationB[4] - rotationA[4] * rotationB[1];
        const correction = (joint.lim - alignment) * 1.6;
        bodyA.wx += axisX * correction;
        bodyA.wy += axisY * correction;
        bodyA.wz += axisZ * correction;
        bodyB.wx -= axisX * correction;
        bodyB.wy -= axisY * correction;
        bodyB.wz -= axisZ * correction;
      }
    }
  };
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
    body.px = body.py = body.pz = body.ox = body.oy = body.oz = 0;
  };
  const applyBuoyancy = (body) => {
    const bodyType = body.T;
    const points = bodyType.pts;
    const rotation = body.R;
    const waterLevel = environment.water(body.x, body.z);
    if (body.y - bodyType.R > waterLevel) {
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
    const draft = bodyType.dr || bodyType.R * 0.8;
    let submerged = 0;
    const pointForce = (bodyType.m * physicsGravity * bodyType.bu) / pointCount;
    for (let i = 0; i < points.length; i += 4) {
      const rx = rotation[0] * points[i] + rotation[1] * points[i + 1] + rotation[2] * points[i + 2];
      const ry = rotation[3] * points[i] + rotation[4] * points[i + 1] + rotation[5] * points[i + 2];
      const rz = rotation[6] * points[i] + rotation[7] * points[i + 1] + rotation[8] * points[i + 2];
      const depthFraction = clamp((waterLevel - (body.y + ry - points[i + 3])) / (points[i + 3] * 2 + draft), 0, 1);
      if (depthFraction > 0) {
        submerged += depthFraction / pointCount;
        body.imp(0, pointForce * depthFraction * physicsTimeStep, 0, rx, ry, rz);
      }
    }
    environment.flow(body.x, body.z);
    const flowBlend = 1 - Math.exp(-physicsTimeStep * 2.4 * submerged);
    const heaveDamping = 1 - Math.exp(-physicsTimeStep * 3.4 * submerged);
    body.vx += (environment.fx - body.vx) * flowBlend;
    body.vz += (environment.fz - body.vz) * flowBlend;
    body.vy -= body.vy * heaveDamping;
    const spinDamping = Math.exp(-physicsTimeStep * 2.2 * submerged);
    body.wx *= spinDamping;
    body.wy *= spinDamping;
    body.wz *= spinDamping;
    body.sl = 0;
  };
  const world = {
    B: bodies,
    joints,
    kin: kinematicBoxes,
    men: kinematicMen,
    get nc() {
      return contactCount;
    },
    get nup() {
      return awakeCount;
    },
    get t() {
      return simulationTime;
    },
    add(bodyType) {
      const body = new RigidBody(bodyType);
      bodies.push(body);
      return body;
    },
    step(maxAwake) {
      simulationTime += 1 / 60;
      awakeCount = 0;
      for (const body of bodies) {
        if (body.on && body.up) {
          awakeCount++;
          body.lx = body.x;
          body.ly = body.y;
          body.lz = body.z;
          body.lqx = body.qx;
          body.lqy = body.qy;
          body.lqz = body.qz;
          body.lqw = body.qw;
          const dx = body.x - body.nx;
          const dz = body.z - body.nz;
          if (dx * dx + dz * dz > 0.09) {
            body.nx = body.x;
            body.nz = body.z;
            environment.stat(body);
          }
          environment.ground(body);
          body.age += 1 / 60;
        }
      }
      if (awakeCount) {
        for (let substep = 0; substep < 2; substep++) {
          for (const body of bodies) {
            if (body.on && body.up) {
              body.vy -= physicsGravity * physicsTimeStep;
              const drag = body.T.ball ? 0.12 : 0.08;
              const linearDamping = Math.exp(-physicsTimeStep * drag);
              const angularDamping = Math.exp(-physicsTimeStep * body.T.ad);
              body.vx *= linearDamping;
              body.vz *= linearDamping;
              body.wx *= angularDamping;
              body.wy *= angularDamping;
              body.wz *= angularDamping;
              if (body.wa) {
                applyBuoyancy(body);
              }
            }
          }
          findContacts();
          solveContacts();
          for (const body of bodies) {
            if (body.on && body.up) {
              integrateBody(body);
            }
          }
        }
        for (const body of bodies) {
          if (body.on && body.up) {
            const motion =
              body.vx * body.vx +
              body.vy * body.vy +
              body.vz * body.vz +
              (body.wx * body.wx + body.wy * body.wy + body.wz * body.wz) * body.T.R * body.T.R;
            if (motion < 0.012 || (awakeCount > maxAwake && motion < 0.2)) {
              body.sl += 1 / 60;
              if (body.sl > 0.55) {
                body.up = false;
                body.vx = body.vy = body.vz = body.wx = body.wy = body.wz = 0;
                body.lx = body.x;
                body.ly = body.y;
                body.lz = body.z;
                body.lqx = body.qx;
                body.lqy = body.qy;
                body.lqz = body.qz;
                body.lqw = body.qw;
              }
            } else {
              body.sl = 0;
            }
            if (body.y < -12 || !(body.y < 400)) {
              body.on = false;
              body.up = false;
            }
          }
        }
      }
    },
  };
  kinematicBoxes.n = 0;
  kinematicMen.n = 0;
  return world;
}
