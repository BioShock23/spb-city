import { waves } from '../../../water/waves.js';
import { looseBodyTypes } from '../loose-body-types.js';

/** что мир физики спрашивает у города: опора, вода, течение */
export const createEnvironment = ({ context, collectSurroundings }) => {
  const { water: isWater } = context;
  const flowResult = [0, 0];
  const environment = {
    fr: 1,
    fx: 0,
    fz: 0,
    ground(body) {},
    stat: collectSurroundings,
    water(x, z) {
      return context.wl() + waves.waveH(x, -z);
    },
    flow(x, z) {
      waves.flowAt(x, -z, flowResult);
      environment.fx = flowResult[0] * 0.55;
      environment.fz = -flowResult[1] * 0.55;
    },
    isW(x, z) {
      return context.wl() > -0.2 || isWater(x, -z);
    },
  };
  return environment;
};

/** звук удара: тише с расстоянием, не чаще раза в 30 мс */
export const createImpactSound = ({ context, physics }) => {
  const { pl: player, SN: sound } = context;
  let lastSoundTime = 0;
  const playImpact = (kind, speed, x, z) => {
    if (!kind || !sound.hit) {
      return;
    }
    const dx = x - player.x;
    const dz = -z - player.y;
    const distanceSq = dx * dx + dz * dz;
    if (!(distanceSq > 2500 || physics.t - lastSoundTime < 0.03)) {
      lastSoundTime = physics.t;
      sound.hit(kind, Math.min(1, speed / 9) / (1 + distanceSq / 90), context.pan(x, -z));
    }
  };
  return playImpact;
};

/** что происходит при ударе и всплеске: осколки уходят в очередь impacts и разбираются после шага */
export const createImpactHandlers = ({ context, physics, impacts, disturbVehicle, playImpact }) => {
  const { fx: particles } = context;
  const isPersonAt = (x, z) => {
    for (let i = 0; i < physics.men.n; i++) {
      const person = physics.men[i];
      const dx = person.x - x;
      const dz = person.z - z;
      if (dx * dx + dz * dz < 0.2) {
        return true;
      }
    }
    return false;
  };
  return {
    splash(body, surfaceY, speed) {
      particles.splash(body.x, surfaceY, body.z, Math.min(1, 0.15 + speed * 0.12) * Math.min(1, 0.3 + body.T.R));
      if (speed > 1) {
        playImpact('splash', speed, body.x, body.z);
      }
    },
    hit(body, other, x, y, z, nx, ny, nz, impactSpeed) {
      const type = body.T;
      if (!other && impactSpeed > 3 && type.m > 0.3 && y < 1.6) {
        disturbVehicle(x, z, body.wt == 1);
      }
      if (type === looseBodyTypes.snow[0] || (other && other.T === looseBodyTypes.snow[0])) {
        const snowball = type === looseBodyTypes.snow[0] ? body : other;
        if (snowball.wt && impactSpeed > 1.4) {
          impacts.push(snowball, x, y, z, nx, ny, nz, other || isPersonAt(x, z) ? 0 : 1);
          snowball.wt = 0;
        }
        return;
      }
      if (type === looseBodyTypes.mel[0] && impactSpeed > 5.5 && body.wt != 3 && (!other || other.T.m > 9)) {
        impacts.push(body, x, y, z, nx, ny, nz, 2);
        body.wt = 3;
        return;
      }
      if (type === looseBodyTypes.clod[0] && impactSpeed > 3.4 && body.wt != 3) {
        body.wt = 3;
        impacts.push(body, x, y, z, nx, ny, nz, 0);
      }
      if (type.s == 'snow' && type.m > 1 && impactSpeed > 1.2) {
        particles.emit(Math.min(14, (3 + impactSpeed * 3) | 0), x, y, z, nx, 1, nz, 1.3, 0.05, 0.6, 7, 0.86, 0.89, 0.95, 1);
      }
      if (body.age > 0.15 && impactSpeed > 1 && (body.hitT || 0) < physics.t - 0.09) {
        body.hitT = physics.t;
        playImpact(type.s, impactSpeed, body.x, body.z);
        if (impactSpeed > 4 && type.s == 'metal') {
          particles.emit(4, x, y, z, nx * 1.5, 1.2, nz * 1.5, 1.4, 0.018, 0.28, 9, 2.6, 1.5, 0.5, 1);
        }
      }
    },
  };
};
