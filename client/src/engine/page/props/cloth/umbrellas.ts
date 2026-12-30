import { clamp } from '../../../shared/math/scalar.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { RigidBody } from '../../math/rigid-body/rigid-body.ts';
import type { ClothContext } from '../cloth.ts';
import type { ClothView } from './cloth-mesh.ts';
import type { Umbrella } from './parts.ts';

const domeDrop = [0, -0.09, -0.23, -0.44];
const invertedRise = [0, 0.06, 0.24, 0.52];
const domeRadii = [0, 0.42, 0.84, 1.22];
const invertedRadii = [0, 0.42, 0.8, 1.06];

/** зонты прохожих: порыв выворачивает купол, потом он встаёт обратно */
export function createUmbrellaUpdate({ context, umbrellas, view }: { context: ClothContext; umbrellas: Umbrella[]; view: ClothView }) {
  const { getConditions, windSample: wind, units: walkers } = context;
  const sampleWind = context.wind;
  const { positions, normals } = view;
  const swingUmbrella = (umbrella: Umbrella, carrier: RigidBody, dt: number) => {
    const isUpright = carrier.rotation[4] > 0.7;
    umbrella.flipCooldown -= dt;
    if (isUpright) {
      const windSpeed = wind.gust * wind.speed;
      if (
        umbrella.openness > 0.4 &&
        windSpeed > 5.6 &&
        umbrella.flipCooldown < 0 &&
        Math.random() < dt * (0.35 + getConditions().wet * 1.2)
      ) {
        umbrella.opennessSpeed = -9;
        umbrella.flipCooldown = 5 + Math.random() * 5;
        context.flap(carrier, 1);
      } else if (umbrella.openness < -0.4 && umbrella.flipCooldown < 0 && windSpeed < 4.5) {
        umbrella.opennessSpeed = 9;
        umbrella.flipCooldown = 6;
        context.flap(carrier, 0.7);
      }
    } else {
      umbrella.openness += 0;
    }
    umbrella.opennessSpeed +=
      (34 * (umbrella.openness - umbrella.openness * umbrella.openness * umbrella.openness) - umbrella.opennessSpeed * 4.5) * dt;
    umbrella.openness = clamp(umbrella.openness + umbrella.opennessSpeed * dt, -1.35, 1.35);
    const tiltTargetX = isUpright ? -wind.x * 0.016 * (1 + wind.gust) : 0;
    const tiltTargetZ = isUpright ? wind.y * 0.016 * (1 + wind.gust) : 0;
    umbrella.tiltSpeedX += ((tiltTargetX - umbrella.tiltX) * 60 - umbrella.tiltSpeedX * 5) * dt;
    umbrella.tiltX += umbrella.tiltSpeedX * dt;
    umbrella.tiltZ += (tiltTargetZ - umbrella.tiltZ) * Math.min(1, dt * 4);
  };
  const writeUmbrella = (umbrella: Umbrella, carrier: RigidBody, time: number) => {
    const rotation = carrier.rotation;
    const openness = umbrella.openness * 0.5 + 0.5;
    const shaftHeight = 2.09;
    let offset = umbrella.firstVertex * 3;
    const writeVertex = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => {
      const bentX = x + umbrella.tiltX * (y - 1.1) * -1;
      const bentZ = z + umbrella.tiltZ * (y - 1.1) * -1;
      positions[offset] = rotation[0] * bentX + rotation[1] * y + rotation[2] * bentZ + carrier.x - view.originX;
      positions[offset + 1] = rotation[3] * bentX + rotation[4] * y + rotation[5] * bentZ + carrier.y;
      positions[offset + 2] = rotation[6] * bentX + rotation[7] * y + rotation[8] * bentZ + carrier.z - view.originZ;
      normals[offset] = rotation[0] * nx + rotation[1] * ny + rotation[2] * nz;
      normals[offset + 1] = rotation[3] * nx + rotation[4] * ny + rotation[5] * nz;
      normals[offset + 2] = rotation[6] * nx + rotation[7] * ny + rotation[8] * nz;
      offset += 3;
    };
    const normalTilt = (invertedRise[2] + (domeDrop[2] - invertedRise[2]) * openness) / 0.8;
    for (let sector = 0; sector < 8; sector++) {
      const sectorAngle = (sector * Math.PI) / 4;
      writeVertex(0, shaftHeight, 0, 0, 1, 0);
      for (let ring = 1; ring < 4; ring++) {
        for (let k = 0; k < 3; k++) {
          const angle = sectorAngle + (k * Math.PI) / 8;
          const cosA = Math.cos(angle);
          const sinA = Math.sin(angle);
          const isMidPanel = k == 1;
          const flutter = Math.sin(time * (9 + wind.gust * 6) + sector * 2.3 + ring) * 0.012 * ring * (0.3 + wind.gust);
          const radius = (invertedRadii[ring] + (domeRadii[ring] - invertedRadii[ring]) * openness) * (isMidPanel ? 0.955 : 1);
          const height =
            shaftHeight +
            invertedRise[ring] +
            (domeDrop[ring] - invertedRise[ring]) * openness +
            (isMidPanel ? -0.02 * ring * umbrella.openness + flutter : 0);
          writeVertex(cosA * radius, height, sinA * radius, -cosA * normalTilt, 1, -sinA * normalTilt);
        }
      }
    }
  };
  const animateUmbrella = (umbrella: Umbrella, carrier: RigidBody, dt: number, time: number) => {
    sampleWind(carrier.x, -carrier.z, time);
    swingUmbrella(umbrella, carrier, dt);
    writeUmbrella(umbrella, carrier, time);
  };
  const updateUmbrellas = (dt: number, time: number, isRich: Flag) => {
    let isAnyVisible = false;
    let umbrellaIndex = 0;
    for (const walker of walkers) {
      const handBone = walker.b[0];
      for (; umbrellaIndex < umbrellas.length && !isRich && !umbrellas[umbrellaIndex].lite;) {
        umbrellaIndex++;
      }
      const umbrella = walker.on && umbrellaIndex < umbrellas.length ? umbrellas[walker.variant % umbrellas.length] : null;
      if (umbrella && (isRich || umbrella.lite) && !umbrella.busy) {
        umbrella.busy = 1;
        if (!umbrella.on) {
          umbrella.on = true;
          view.needsReindex = true;
        }
        animateUmbrella(umbrella, handBone, Math.min(dt, 0.033), time);
        isAnyVisible = true;
      }
    }
    for (const umbrella of umbrellas) {
      if (!umbrella.busy && umbrella.on) {
        umbrella.on = false;
        view.needsReindex = true;
      }
      umbrella.busy = 0;
    }
    return isAnyVisible;
  };
  return updateUmbrellas;
}
