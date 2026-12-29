// @ts-nocheck
import { Vector4 } from 'three';
import { gs } from '../../ui/graphics-settings.ts';
import { buildNightLightData } from './build-night-light-data.ts';
import { createCarPoints, createLampPoints } from './create-night-lights/city-lights.ts';
import { createLampMap } from './create-night-lights/lamp-map.ts';
import { createLightMeshAdder, uniformOf } from './create-night-lights/light-mesh.ts';
import { createNearLamps } from './create-night-lights/near-lamps.ts';
import { createSearchlights } from './create-night-lights/searchlights.ts';
import { createTowerLights } from './create-night-lights/tower-lights.ts';
import { createWallSigns } from './create-night-lights/wall-signs.ts';
import { createWaterGlints } from './create-night-lights/water-glints.ts';

export { lightDotFragment } from './create-night-lights/shaders.ts';

/** столько миллисекунд за кадр можно тратить на расстановку огней */
const BUILD_BUDGET = 5;

/** все ночные огни города: фонари, отражения, вывески, лучи */
export function createNightLights({
  city,
  sharedUniforms,
  createMaterial: createShader,
  scene,
  renderer,
  wet: isNearWater,
  near: nearUnused,
  weak: isWeakGpu,
}) {
  const lightMeshes = [];
  const lightCounts = {
    lamps: 0,
    cars: 0,
  };
  const addLightMesh = createLightMeshAdder(scene, lightMeshes);
  const nearRange = uniformOf(new Vector4(0, 0, 0, 1));
  const carDensity = uniformOf(1);
  const lampMap = createLampMap({ renderer, sharedUniforms });
  const setSigns = createWallSigns({ createShader, scene });
  const stepBeams = createSearchlights({ createShader, scene });
  let isInstalled = false;
  let buildJob = null;
  let pendingNear = null;
  let waterGlints;
  let carPoints;
  let nearLamps;
  const installData = (built) => {
    isInstalled = true;
    lightCounts.lamps = built.lampPositions.length / 2;
    lightCounts.cars = built.carPaths.length / 4;
    const lampPoints = createLampPoints(built, { createShader, addLightMesh, nearRange });
    waterGlints = createWaterGlints(built, { createShader, addLightMesh, isWeakGpu });
    lightCounts.wet = waterGlints.waterCount;
    carPoints = createCarPoints(built, { createShader, addLightMesh, carDensity });
    nearLamps = createNearLamps({ createShader, addLightMesh, nearRange });
    lampMap.fill(lampPoints.geometry);
    built.lampPositions = built.lampAttributes = built.carPaths = built.carParams = null;
  };
  const stepBuild = () => {
    buildJob ||= buildNightLightData(city, isNearWater);
    const startTime = performance.now();
    for (; performance.now() - startTime < BUILD_BUDGET;) {
      const step = buildJob.next();
      if (step.done) {
        installData(step.value);
        buildJob = null;
        if (pendingNear) {
          api.near(...pendingNear);
          pendingNear = null;
        }
        break;
      }
    }
  };
  const api = {
    lightCounts,
    addTowerLights(landmarks) {
      lightCounts.leaf = createTowerLights(landmarks, { createShader, addLightMesh });
      lightCounts.leaf();
    },
    neon: setSigns,
    beams: stepBeams,
    near(lamps, lampCount, x, y, radius) {
      if (!isInstalled) {
        pendingNear = [lamps, lampCount, x, y, radius];
        return;
      }
      nearLamps.place(lamps, lampCount, x, y, radius);
    },
    step(x: number, y: number, altitude: number, night: number) {
      if (!isInstalled) {
        if (night < 0.05) {
          return;
        }
        stepBuild();
        return;
      }
      const isNight = night > 0.05;
      const lightsLevel = gs.lights;
      for (const mesh of lightMeshes) {
        mesh.visible = isNight;
      }
      if (isNight) {
        waterGlints.step(x, y);
        carPoints.visible = lightsLevel > 0 || altitude > 25;
        nearLamps.lampBeams.visible = lightsLevel > 0 && altitude < 40;
        carDensity.value = (lightsLevel > 0 ? 1 : 0.6) * gs.crowd;
        lampMap.step(x, y);
      }
    },
  };
  return api;
}
