import { load } from './load.js';

await load('src/engine/page/props/loose-bodies.js');
const { createPhysicsWorld } = await load('src/engine/page/math/rigid-body/create-physics-world.js');
const { looseBodyTypes } = await load('src/engine/page/props/loose-bodies/loose-body-types.js');

const WALLS = [
  [-6, -5, 6, -5],
  [6, -5, 6, 5],
];
const PARAPET = [-6, 4, 6, 4, 0.4, 0.9];
const CURB_X = 2;

const stateOf = (body) => [
  body.on,
  body.up,
  ...[body.x, body.y, body.z, body.qx, body.qy, body.qz, body.qw, body.vx, body.vy, body.vz, body.wx, body.wy, body.wz],
  ...[body.sl, body.age, body.lx, body.ly, body.lz],
];

/** Двор для проверки мира физики: пол с поребриком, две стены, парапет и, если нужно, вода. */
export const createPhysicsYard = ({ water = null } = {}) => {
  const events = [];
  const environment = {
    fr: 1,
    fx: 0,
    fz: 0,
    ground() {},
    stat(body) {
      WALLS.flat().forEach((value, index) => (body.w[index] = value));
      body.nw = WALLS.length;
      PARAPET.forEach((value, index) => (body.p[index] = value));
      body.np = 1;
      body.wa = water !== null;
      body.gh = water === null ? 0 : -9;
      body.gd = water === null ? 1 : 9;
      body.gx = 1;
      body.gz = 0;
      body.gd2 = CURB_X;
      body.g2 = 0.15;
    },
    water: (x, z) => water + Math.sin(x * 0.7 + z * 0.4) * 0.1,
    flow(x, z) {
      environment.fx = 0.5 + z * 0.02;
      environment.fz = -0.3 + x * 0.02;
    },
    isW: (x) => x < 3,
    splash: (body, level, speed) => events.push(['splash', world.B.indexOf(body), level, speed]),
    hit: (body, other, x, y, z, nx, ny, nz, speed) =>
      events.push(['hit', world.B.indexOf(body), other ? world.B.indexOf(other) : -1, x, y, z, nx, ny, nz, speed]),
  };
  const world = createPhysicsWorld(environment);
  return {
    world,
    environment,
    events,
    put(kind, x, y, z, [heading, pitch, roll] = [0, 0, 0]) {
      const body = world.add(looseBodyTypes[kind][0]).yaw(heading, pitch, roll).put(x, y, z);
      body.on = true;
      body.wake();
      return body;
    },
    join(a, b, options) {
      const joint = { a, b, ax: 0, ay: 0, az: 0, bx: 0, by: 0, bz: 0, on: true, ...options };
      world.joints.push(joint);
      return joint;
    },
    run(steps, { maxAwake = 120, every = 40, before = () => {} } = {}) {
      const samples = [];
      for (let step = 1; step <= steps; step++) {
        before(step);
        world.step(maxAwake);
        if (step % every === 0) samples.push({ step, contacts: world.nc, awake: world.nup, bodies: world.B.map(stateOf) });
      }
      return { time: world.t, samples, joints: world.joints.map((joint) => joint.on), events };
    },
  };
};
