// @ts-nocheck
import { RigidBody } from './rigid-body.ts';
import { createBodyCollider, forEachBodyPoint } from './create-physics-world/body-contacts.ts';
import { createBuoyancy } from './create-physics-world/buoyancy.ts';
import { physicsGravity, physicsTimeStep } from './create-physics-world/constants.ts';
import { createContacts } from './create-physics-world/contacts.ts';
import { createIntegrator } from './create-physics-world/integrate.ts';
import { createManCollider } from './create-physics-world/man-contacts.ts';
import { rememberPose, settleBody } from './create-physics-world/sleep.ts';
import { solveContacts } from './create-physics-world/solve.ts';
import { createWorldCollider } from './create-physics-world/world-contacts.ts';

/** мир физики: контакты, соединения, сон тел, плавучесть */
export function createPhysicsWorld(environment) {
  const bodies: RigidBody[] = [];
  const joints = [];
  const kinematicBoxes = [];
  const kinematicMen = [];
  let awakeCount = 0;
  let simulationTime = 0;
  const { contacts, addContact } = createContacts(environment);
  const collidePointWithWorld = createWorldCollider({ environment, addContact, kinematicBoxes });
  const collideBodyWithMan = createManCollider(addContact);
  const findBodyContacts = createBodyCollider({ contacts, addContact });
  const applyBuoyancy = createBuoyancy(environment);
  const integrateBody = createIntegrator(environment);
  const beginStep = () => {
    awakeCount = 0;
    for (const body of bodies) {
      if (body.on && body.up) {
        awakeCount++;
        rememberPose(body);
        const dx = body.x - body.surveyedX;
        const dz = body.z - body.surveyedZ;
        if (dx * dx + dz * dz > 0.09) {
          body.surveyedX = body.x;
          body.surveyedZ = body.z;
          environment.stat(body);
        }
        environment.ground(body);
        body.age += 1 / 60;
      }
    }
  };
  const applyForces = () => {
    for (const body of bodies) {
      if (body.on && body.up) {
        body.vy -= physicsGravity * physicsTimeStep;
        const drag = body.bodyType.ball ? 0.12 : 0.08;
        const linearDamping = Math.exp(-physicsTimeStep * drag);
        const angularDamping = Math.exp(-physicsTimeStep * body.bodyType.angularDamping);
        body.vx *= linearDamping;
        body.vz *= linearDamping;
        body.spinX *= angularDamping;
        body.spinY *= angularDamping;
        body.spinZ *= angularDamping;
        if (body.isOverWater) {
          applyBuoyancy(body);
        }
      }
    }
  };
  const findContacts = () => {
    contacts.count = 0;
    for (const body of bodies) {
      if (body.on && body.up) {
        forEachBodyPoint(body, collidePointWithWorld);
        for (let i = 0; i < kinematicMen.count; i++) {
          collideBodyWithMan(body, kinematicMen[i]);
        }
      }
    }
    findBodyContacts(bodies);
  };
  const world = {
    bodies,
    joints,
    vehicles: kinematicBoxes,
    people: kinematicMen,
    get contactCount() {
      return contacts.count;
    },
    get awakeCount() {
      return awakeCount;
    },
    get time() {
      return simulationTime;
    },
    add(bodyType) {
      const body = new RigidBody(bodyType);
      bodies.push(body);
      return body;
    },
    step(maxAwake: number) {
      simulationTime += 1 / 60;
      beginStep();
      if (awakeCount) {
        for (let substep = 0; substep < 2; substep++) {
          applyForces();
          findContacts();
          solveContacts(contacts, joints);
          for (const body of bodies) {
            if (body.on && body.up) {
              integrateBody(body);
            }
          }
        }
        for (const body of bodies) {
          if (body.on && body.up) {
            settleBody(body, awakeCount > maxAwake);
          }
        }
      }
    },
  };
  kinematicBoxes.count = 0;
  kinematicMen.count = 0;
  return world;
}
