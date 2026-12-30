import { waves } from '../../../water/waves.ts';
import { looseBodyTypes } from '../loose-body-types.ts';
import type { PhysicsEnvironment, PhysicsWorld } from '../../../math/rigid-body/create-physics-world.ts';
import type { RigidBody } from '../../../math/rigid-body/rigid-body.ts';
import type { WorldContext } from '../../../player/on-foot.ts';

type CollectSurroundings = (body: RigidBody) => void;

/** что мир физики спрашивает у города: опора, вода, течение */
export const createEnvironment = ({ context, collectSurroundings }: { context: WorldContext; collectSurroundings: CollectSurroundings }) => {
  const { water: isWater } = context;
  const flowResult = [0, 0];
  const environment: PhysicsEnvironment = {
    frictionScale: 1,
    flowX: 0,
    flowZ: 0,
    ground(body) {},
    stat: collectSurroundings,
    water(x: number, z: number) {
      return context.waterLevel() + waves.waveH(x, -z);
    },
    flow(x: number, z: number) {
      waves.flowAt(x, -z, flowResult);
      environment.flowX = flowResult[0] * 0.55;
      environment.flowZ = -flowResult[1] * 0.55;
    },
    isWater(x: number, z: number) {
      return context.waterLevel() > -0.2 || isWater(x, -z);
    },
  };
  return environment;
};

export type PlayImpact = ReturnType<typeof createImpactSound>;

/** звук удара: тише с расстоянием, не чаще раза в 30 мс */
export const createImpactSound = ({ context, physics }: { context: WorldContext; physics: PhysicsWorld }) => {
  const { player, citySound: sound } = context;
  let lastSoundTime = 0;
  const playImpact = (kind: string | undefined, speed: number, x: number, z: number) => {
    if (!kind || !sound.hit) {
      return;
    }
    const dx = x - player.x;
    const dz = -z - player.y;
    const distanceSq = dx * dx + dz * dz;
    if (!(distanceSq > 2500 || physics.time - lastSoundTime < 0.03)) {
      lastSoundTime = physics.time;
      sound.hit(kind, Math.min(1, speed / 9) / (1 + distanceSq / 90), context.pan(x, -z));
    }
  };
  return playImpact;
};

/** Рассыпавшиеся тела подряд по семь: тело, точка удара x, y, z и нормаль. */
export type ImpactQueue = (RigidBody | number)[];

interface ImpactHandlerParts {
  context: WorldContext;
  physics: PhysicsWorld;
  impacts: ImpactQueue;
  disturbVehicle: (x: number, z: number) => void;
  playImpact: PlayImpact;
}

/** что происходит при ударе и всплеске: рассыпавшееся уходит в очередь impacts и разбирается после шага */
export const createImpactHandlers = ({ context, physics, impacts, disturbVehicle, playImpact }: ImpactHandlerParts): Pick<PhysicsEnvironment, 'splash' | 'hit'> => {
  const { particles } = context;
  return {
    splash(body, surfaceY, speed) {
      particles.splash(body.x, surfaceY, body.z, Math.min(1, 0.15 + speed * 0.12) * Math.min(1, 0.3 + body.bodyType.boundingRadius));
      if (speed > 1) {
        playImpact('splash', speed, body.x, body.z);
      }
    },
    hit(body, other, x, y, z, nx, ny, nz, impactSpeed) {
      const type = body.bodyType;
      if (!other && impactSpeed > 3 && type.mass > 0.3 && y < 1.6) {
        disturbVehicle(x, z);
      }
      if (type === looseBodyTypes.clod[0] && impactSpeed > 3.4 && !body.isShattered) {
        body.isShattered = true;
        impacts.push(body, x, y, z, nx, ny, nz);
      }
      if (type.impactSound == 'snow' && type.mass > 1 && impactSpeed > 1.2) {
        particles.emit(Math.min(14, (3 + impactSpeed * 3) | 0), x, y, z, nx, 1, nz, 1.3, 0.05, 0.6, 7, 0.86, 0.89, 0.95, 1);
      }
      if (body.age > 0.15 && impactSpeed > 1 && (body.hitT || 0) < physics.time - 0.09) {
        body.hitT = physics.time;
        playImpact(type.impactSound, impactSpeed, body.x, body.z);
        if (impactSpeed > 4 && type.impactSound == 'metal') {
          particles.emit(4, x, y, z, nx * 1.5, 1.2, nz * 1.5, 1.4, 0.018, 0.28, 9, 2.6, 1.5, 0.5, 1);
        }
      }
    },
  };
};
