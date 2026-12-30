import type { buildPropGeometry } from '../props/prop-geometries.ts';
import type { addDynamicInstances } from '../boot/startup/instanced-meshes.ts';
import { BufferAttribute, BufferGeometry } from 'three';
import { gs } from '../ui/graphics-settings.ts';
import { createBowWave } from './spray/bow-wave.ts';
import { createDebris } from './spray/debris.ts';
import { createDrops } from './spray/drops.ts';
import { createFountains } from './spray/fountains.ts';
import { createPointsAdder } from './spray/points.ts';
import { seaMistVertex } from './spray/shaders.ts';
import seaMistFragment from './spray/shaders/sea-mist.frag.glsl';
import { createSurf } from './spray/surf.ts';
import { sea } from './waves.ts';
import type { CreateMaterial } from '../render/materials.ts';
import type { Fountain } from '../../shared/city/fountains.ts';
import type { Player } from '../player/placement.ts';
import type { Scene } from 'three';
import type { SharedUniforms } from '../render/shared-uniforms.ts';
import type { WaterEffects } from './surface-effects.ts';

/** фонтаны, пар, буруны катера, прибой, мусор при наводнении */
export type WaterSpray = ReturnType<typeof createWaterSpray>;

interface WaterSprayParts {
  fountains: Fountain[];
  jets: (fountain: Fountain) => number[][];
  extraJets: number[][];
  createMaterial: CreateMaterial;
  scene: Scene;
  addDynamicInstances: typeof addDynamicInstances;
  proto: typeof buildPropGeometry;
  player: Player;
  sharedUniforms: SharedUniforms;
  waterEffects: WaterEffects;
  /** стены домов плитки */
  segs: (tileIndex: number) => number[][];
  tileOf: (x: number, y: number) => number;
  isInsideBuilding: (x: number, y: number) => unknown;
  isNavigable: (x: number, y: number) => boolean;
}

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
}: WaterSprayParts) {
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
  const stepFlood = (dt: number, waterLevel: number) => {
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
    step(dt: number, waterLevel: number, mode: string, boatSpeed: number) {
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
