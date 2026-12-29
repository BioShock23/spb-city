// @ts-nocheck
import { load } from './load.ts';

await load('src/engine/page/props/loose-bodies.ts');
const { createPhysicsWorld } = await load('src/engine/page/math/rigid-body/create-physics-world.ts');
const { looseBodyTypes } = await load('src/engine/page/props/loose-bodies/loose-body-types.ts');

const WALLS = [
  [-6, -5, 6, -5],
  [6, -5, 6, 5],
];
const PARAPET = [-6, 4, 6, 4, 0.4, 0.9];
const CURB_X = 2;

const stateOf = (body) => [
  body.on,
  body.up,
  ...[body.x, body.y, body.z, body.qx, body.qy, body.qz, body.qw, body.vx, body.vy, body.vz, body.spinX, body.spinY, body.spinZ],
  ...[body.stillTime, body.age, body.previousX, body.previousY, body.previousZ],
];

/** Двор для проверки мира физики: пол с поребриком, две стены, парапет и, если нужно, вода. */
export const createPhysicsYard = ({ water = null } = {}) => {
  const events = [];
  const environment = {
    frictionScale: 1,
    flowX: 0,
    flowZ: 0,
    ground() {},
    stat(body) {
      WALLS.flat().forEach((value, index) => (body.w[index] = value));
      body.wallCount = WALLS.length;
      PARAPET.forEach((value, index) => (body.parapets[index] = value));
      body.parapetCount = 1;
      body.isOverWater = water !== null;
      body.groundHeight = water === null ? 0 : -9;
      body.curbDistance = water === null ? 1 : 9;
      body.curbNormalX = 1;
      body.curbNormalZ = 0;
      body.curbOffset = CURB_X;
      body.sidewalkHeight = 0.15;
    },
    water: (x: number, z: number) => water + Math.sin(x * 0.7 + z * 0.4) * 0.1,
    flow(x: number, z: number) {
      environment.flowX = 0.5 + z * 0.02;
      environment.flowZ = -0.3 + x * 0.02;
    },
    isWater: (x: number) => x < 3,
    splash: (body, level, speed) => events.push(['splash', world.bodies.indexOf(body), level, speed]),
    hit: (body, other, x, y, z, nx, ny, nz, speed) =>
      events.push(['hit', world.bodies.indexOf(body), other ? world.bodies.indexOf(other) : -1, x, y, z, nx, ny, nz, speed]),
  };
  const world = createPhysicsWorld(environment);
  return {
    world,
    environment,
    events,
    put(kind: string, x: number, y: number, z: number, [heading, pitch, roll] = [0, 0, 0]) {
      const body = world.add(looseBodyTypes[kind][0]).yaw(heading, pitch, roll).put(x, y, z);
      body.on = true;
      body.wake();
      return body;
    },
    join(a, b, options) {
      const joint = { a, b, anchorAx: 0, anchorAy: 0, anchorAz: 0, anchorBx: 0, anchorBy: 0, anchorBz: 0, on: true, ...options };
      world.joints.push(joint);
      return joint;
    },
    run(steps: number, { maxAwake = 120, every = 40, before = () => {} } = {}) {
      const samples = [];
      for (let step = 1; step <= steps; step++) {
        before(step);
        world.step(maxAwake);
        if (step % every === 0)
          samples.push({ step, contacts: world.contactCount, awake: world.awakeCount, bodies: world.bodies.map(stateOf) });
      }
      return { time: world.time, samples, joints: world.joints.map((joint) => joint.on), events };
    },
  };
};
