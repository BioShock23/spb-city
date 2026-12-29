import { BufferAttribute, BufferGeometry } from 'three';
import { gs } from '../ui/graphics-settings.js';
import { createBowWave } from './spray/bow-wave.js';
import { createDebris } from './spray/debris.js';
import { createDrops } from './spray/drops.js';
import { createFountains } from './spray/fountains.js';
import { createPointsAdder } from './spray/points.js';
import { seaMistFragment, seaMistVertex } from './spray/shaders.js';
import { createSurf } from './spray/surf.js';
import { sea } from './waves.js';

/** фонтаны, пар, буруны катера, прибой, мусор при наводнении */
export function createWaterSpray({
  fountains,
  jets: getFountainJets,
  extraJets,
  createMaterial: makeShader,
  scene,
  addDynamicInstances: addInstanced,
  proto: prepareProto,
  player,
  sharedUniforms: globalUniforms,
  waterEffects,
  segs: getWallSegments,
  tileOf,
  isInsideBuilding: isInBuilding,
  isNavigable: isFloatable,
}) {
  const addPoints = createPointsAdder({ makeShader, scene });
  const { drops, addDrop, burst, areFlying, upload } = createDrops({ addPoints });
  const mistGeometry = new BufferGeometry().setAttribute(
    'position',
    new BufferAttribute(
      new Float32Array(270).map(() => Math.random()),
      3,
    ),
  );
  const seaMist = addPoints(mistGeometry, seaMistVertex, seaMistFragment, 3);
  const { fountainPoints, pools, refreshFountains } = createFountains({
    fountains,
    getFountainJets,
    extraJets,
    addPoints,
    makeShader,
    scene,
    player,
  });
  const { bowWave, sail, rest } = createBowWave({ makeShader, scene, player, addDrop });
  const debris = createDebris({ prepareProto, addInstanced, player, isFloatable });
  const surf = createSurf({ player, globalUniforms, waterEffects, getWallSegments, tileOf, isInBuilding, addDrop, burst });
  let floodFrame = 0;
  const stepFlood = (dt, waterLevel) => {
    floodFrame++;
    debris.step(dt, waterLevel, floodFrame);
    if (floodFrame % 40 == 1) {
      surf.findWalls();
    }
    surf.splashWalls(dt, waterLevel);
  };
  return {
    burst,
    show() {
      drops.visible = !!drops.on;
      seaMist.visible = !!seaMist.on;
      fountainPoints.visible = pools.visible = !!fountainPoints.on;
      bowWave.visible = !!bowWave.on;
    },
    step(dt, waterLevel, mode, boatSpeed) {
      drops.visible = seaMist.visible = fountainPoints.visible = pools.visible = bowWave.visible = false;
      fountainPoints.on = false;
      if (globalUniforms.uWinter.value < 0.6 && sea.floodAmount < 0.5 && player.eyeHeight < 200) {
        refreshFountains();
        fountainPoints.on = fountainPoints.any;
      }
      const isFlood = sea.floodAmount > 0.75 && player.eyeHeight < 60;
      seaMist.on = globalUniforms.uWinter.value > 0.4 && player.eyeHeight < 70;
      mistGeometry.setDrawRange(0, gs.water > 0 ? 90 : 48);
      drops.on = areFlying();
      if (isFlood) {
        stepFlood(dt, waterLevel);
      } else {
        debris.hide();
      }
      const isSailing = mode == 'boat' && boatSpeed > 2.5 && sea.waveStrength > 0.3;
      bowWave.on = isSailing;
      if (isSailing) {
        sail(dt, waterLevel, boatSpeed);
      } else {
        rest();
      }
      if (!isFlood) {
        surf.splashPiers(dt, waterLevel);
      }
      upload();
    },
  };
}
