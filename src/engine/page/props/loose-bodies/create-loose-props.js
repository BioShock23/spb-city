import { groupIndexByKind } from './kit.js';
import { createPhysicsWorld } from '../../math/rigid-body/create-physics-world.js';
import { createBirdFlocks } from '../../places/birds.js';
import { createClothSim } from '../cloth.js';
import { createBodyPoser } from './create-loose-props/body-pose.js';
import { createBowling } from './create-loose-props/bowling.js';
import { createGoal } from './create-loose-props/goal.js';
import { createImpactResolver } from './create-loose-props/resolve-impacts.js';
import { createMelonSplats } from './create-loose-props/melon-splats.js';
import { createObstacles } from './create-loose-props/obstacles.js';
import { createPeopleHits } from './create-loose-props/people-hits.js';
import { createEnvironment, createImpactHandlers, createImpactSound } from './create-loose-props/physics-environment.js';
import { createPlacement } from './create-loose-props/placement.js';
import { createUnitRefresh } from './create-loose-props/refresh-units.js';
import { createSlotGeometry } from './create-loose-props/slot-geometry.js';
import { createSlotMesh } from './create-loose-props/slot-mesh.js';
import { createSnowFight } from './create-loose-props/snow-fight.js';
import { createSnowSplats } from './create-loose-props/snow-splats.js';
import { createSurroundings } from './create-loose-props/surroundings.js';
import { createThrowing } from './create-loose-props/throwing.js';
import { createPushOut, createWaking } from './create-loose-props/touches.js';
import { createUnits } from './create-loose-props/units.js';
import { createUrnSpill } from './create-loose-props/urns.js';
import { createVehicleAlarms } from './create-loose-props/vehicle-alarms.js';
import { createWallGrids } from './create-loose-props/wall-grids.js';
import { createWind } from './create-loose-props/wind.js';

const PHYSICS_STEP = 1 / 60;

/** свободные предметы: расстановка, физика, броски, кегли, ворота */
export function createLooseProps(context) {
  const { player, segs: getWallSegments, tileOf, getConditions, mode: getMode } = context;
  const isWinter = () => getConditions().win > 0.5;
  const getRichness = () => (context.qualityLevel() ? 1 : 0);
  const impacts = [];
  const retaliations = [];
  const activity = { hasActiveBodies: 0 };

  const { collectWalls, pumpWallGrids } = createWallGrids(context);
  const { collectSurroundings, isOnRoad } = createSurroundings({ context, collectWalls, isWinter });
  const environment = createEnvironment({ context, collectSurroundings });
  const physics = createPhysicsWorld(environment);
  const playImpact = createImpactSound({ context, physics });
  const { findVehicleAt, disturbVehicle, updateAlarms } = createVehicleAlarms({ context, physics });
  Object.assign(environment, createImpactHandlers({ context, physics, impacts, disturbVehicle, playImpact }));

  const slotGeometry = createSlotGeometry();
  const { groupPools, bodies, firstSnowSplatSlot, firstMelonSplatSlot } = createUnits({ context, physics, slotGeometry });
  const { mesh, geometry, view, setSlotTransform, hideSlot, moveOriginTo, uploadChanges, getSizes } = createSlotMesh(
    slotGeometry,
    context.add,
  );
  const poseBody = createBodyPoser({ setSlotTransform, hideSlot });
  const { releaseUnit, placeUnit, spawnBody } = createPlacement({
    context,
    groupPools,
    hideSlot,
    poseBody,
    collectSurroundings,
    isOnRoad,
    getRichness,
  });
  const refreshUnits = createUnitRefresh({ context, groupPools, releaseUnit, placeUnit, isWinter, getRichness });

  const { throwing, throwItem } = createThrowing({ context, isWinter, spawnBody });
  const { addSnowSplat, updateSnowSplats } = createSnowSplats({ isWinter, firstSnowSplatSlot, setSlotTransform, hideSlot });
  const { addMelonSplat, updateMelonSplats } = createMelonSplats({
    context,
    findVehicleAt,
    firstMelonSplatSlot,
    setSlotTransform,
    hideSlot,
  });
  const resolveImpacts = createImpactResolver({ context, impacts, releaseUnit, spawnBody, playImpact, addMelonSplat, addSnowSplat });

  const collectObstacles = createObstacles({ context, physics, playImpact, activity });
  const wakeTouched = createWaking({ physics, bodies });
  const spillUrns = createUrnSpill({ urnUnits: groupPools[0], spawnBody, getRichness });
  const { hitPeople, updateJolts } = createPeopleHits({ context, bodies, retaliations, isWinter });
  const { bowling, updateBowling } = createBowling({ context, groupPools, collectSurroundings, poseBody });
  const updateGoal = createGoal({ context, groupPools, bodies });
  const updateSnowFight = createSnowFight({ context, groupPools, retaliations, releaseUnit, spawnBody });
  const applyWindForces = createWind({ context, groupPools, bodies, physics, isWinter, getRichness });

  const birds = createBirdFlocks({
    ...context,
    bone: setSlotTransform,
    hide: hideSlot,
    physics,
    bods: bodies,
    onRoad: isOnRoad,
    at: [context.birdAt, context.birdAt2],
    playImpact,
  });
  const cloth = createClothSim({
    ...context,
    physics,
    bods: bodies,
    units: groupPools[4],
    windSample: context.windSample,
    flap: (body, strength) => playImpact('flap', strength * 9, body.x, body.z),
  });
  const isMeshReady = () => {
    const userData = mesh.userData;
    return !!((userData.liteMaterial && userData.liteMaterial.ok_.r) || userData.mainMaterial.userData.ok.isReady);
  };
  let physicsAccumulator = 0;
  const simulate = (dt, isRich) => {
    physicsAccumulator = Math.min(physicsAccumulator + dt, 0.07);
    let stepCount = 0;
    for (; physicsAccumulator >= PHYSICS_STEP;) {
      physicsAccumulator -= PHYSICS_STEP;
      if (stepCount++ < 4) {
        applyWindForces();
        physics.step(isRich ? 120 : 60);
        if (impacts.length) {
          resolveImpacts();
        }
      }
    }
  };
  const poseBodies = (alpha) => {
    for (const body of bodies) {
      if (body.up || body.wasAwake) {
        body.wasAwake = body.up;
        poseBody(body, body.up ? alpha : 1);
      } else if (!body.on && body.isVisible) {
        hideSlot(body.slot);
      }
    }
  };
  const looseProps = {
    physics,
    seen: isMeshReady,
    home: (tile, spotIndex) => {
      if (!isMeshReady() || (tile.spotUnits ? tile.spotUnits[spotIndex] : -1) < 0) {
        return false;
      }
      const unit = groupPools[groupIndexByKind[tile.loose[spotIndex * 5]]].find(
        (unit) => unit.on && unit.tile === tile && unit.spotIndex === spotIndex,
      );
      const body = unit && unit.b[0];
      return !!body && Math.abs(body.x - tile.loose[spotIndex * 5 + 1]) + Math.abs(body.z + tile.loose[spotIndex * 5 + 2]) < 0.12;
    },
    cloth,
    units: groupPools,
    toss() {
      const isThrown = throwItem();
      if (isThrown) {
        looseProps.told = 1;
      }
      return isThrown;
    },
    bone: setSlotTransform,
    hide: hideSlot,
    birds,
    slotMesh: mesh,
    off: releaseUnit,
    place: placeUnit,
    spawn: spawnBody,
    boat: context.boatAt,
    get up() {
      return physics.awakeCount;
    },
    walls: (x, y) => getWallSegments(tileOf(x, y)),
    push: createPushOut(bodies),
    step(dt, isIntroAllowed) {
      if (!(getMode() != 'sub' && (isIntroAllowed || getMode() != 'intro') && player.eyeHeight < 90)) {
        mesh.userData.on = false;
        return;
      }
      mesh.userData.on = view.triangleCount > 0;
      throwing.cooldown -= dt;
      moveOriginTo(player);
      if (getMode() != 'boat') {
        hideSlot(context.boatAt);
      }
      geometry.boundingSphere.center.set(player.x, 4, -player.y);
      const isRich = getRichness();
      mesh.userData.lastShadowCascade = isRich ? 1 : 0;
      environment.frictionScale = (isWinter() ? 0.55 : 1) * (1 - 0.3 * getConditions().wet);
      pumpWallGrids();
      refreshUnits();
      collectObstacles();
      wakeTouched();
      activity.hasActiveBodies = physics.awakeCount;
      for (const body of bodies) {
        if (body.up) {
          activity.hasActiveBodies = 1;
          break;
        }
      }
      simulate(dt, isRich);
      spillUrns();
      hitPeople();
      updateGoal();
      updateSnowFight(dt);
      updateAlarms(dt);
      if ((activity.hasActiveBodies || bowling.announced < 0) && Math.abs(player.x - 64) < 40 && Math.abs(player.y + 41) < 40) {
        updateBowling(dt);
      }
      poseBodies(physicsAccumulator * 60);
      updateSnowSplats(dt);
      updateMelonSplats(dt);
      birds.step(dt);
      cloth.step(dt, context.time());
      updateJolts(dt);
      uploadChanges();
    },
    mesh,
    get tris() {
      return getSizes();
    },
  };
  return looseProps;
}
