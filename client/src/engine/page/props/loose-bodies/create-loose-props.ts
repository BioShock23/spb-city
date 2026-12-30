import { groupIndexByKind } from './kit.ts';
import { createPhysicsWorld } from '../../math/rigid-body/create-physics-world.ts';
import { createBirdFlocks } from '../../places/birds.ts';
import { createClothSim } from '../cloth.ts';
import { createBodyPoser } from './create-loose-props/body-pose.ts';
import { createBowling } from './create-loose-props/bowling.ts';
import { createGoal } from './create-loose-props/goal.ts';
import { createImpactResolver } from './create-loose-props/resolve-impacts.ts';
import { createObstacles } from './create-loose-props/obstacles.ts';
import { createEnvironment, createImpactHandlers, createImpactSound } from './create-loose-props/physics-environment.ts';
import { createPlacement } from './create-loose-props/placement.ts';
import { createUnitRefresh } from './create-loose-props/refresh-units.ts';
import { createSlotGeometry } from './create-loose-props/slot-geometry.ts';
import { createSlotMesh } from './create-loose-props/slot-mesh.ts';
import { createSurroundings } from './create-loose-props/surroundings.ts';
import { createPushOut, createWaking } from './create-loose-props/touches.ts';
import { createUnits } from './create-loose-props/units.ts';
import { createUrnSpill } from './create-loose-props/urns.ts';
import { createVehicleAlarms } from './create-loose-props/vehicle-alarms.ts';
import { createWallGrids } from './create-loose-props/wall-grids.ts';
import { createWind } from './create-loose-props/wind.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { RigidBody } from '../../math/rigid-body/rigid-body.ts';
import type { WorldContext } from '../../player/on-foot.ts';
import type { DetailTile } from '../../tiles/tile-assembly/kit.ts';
import type { ImpactQueue } from './create-loose-props/physics-environment.ts';

const PHYSICS_STEP = 1 / 60;

export type LooseProps = ReturnType<typeof createLooseProps>;

/** свободные предметы: расстановка, физика, кегли, ворота */
export function createLooseProps(context: WorldContext) {
  const { player, segs: getWallSegments, tileOf, getConditions, mode: getMode } = context;
  const isWinter = () => getConditions().win > 0.5;
  const getRichness = () => (context.qualityLevel() ? 1 : 0);
  const impacts: ImpactQueue = [];
  const activity = { hasActiveBodies: 0 };

  const { collectWalls, pumpWallGrids } = createWallGrids(context);
  const { collectSurroundings, isOnRoad } = createSurroundings({ context, collectWalls, isWinter });
  const environment = createEnvironment({ context, collectSurroundings });
  const physics = createPhysicsWorld(environment);
  const playImpact = createImpactSound({ context, physics });
  const { disturbVehicle, updateAlarms } = createVehicleAlarms({ context, physics });
  Object.assign(environment, createImpactHandlers({ context, physics, impacts, disturbVehicle, playImpact }));

  const slotGeometry = createSlotGeometry();
  const { groupPools, bodies } = createUnits({ context, physics, slotGeometry });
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

  const resolveImpacts = createImpactResolver({ context, impacts, releaseUnit, playImpact });

  const collectObstacles = createObstacles({ context, physics, playImpact, activity });
  const wakeTouched = createWaking({ physics, bodies });
  const spillUrns = createUrnSpill({ urnUnits: groupPools[0], spawnBody, getRichness });
  const { bowling, updateBowling } = createBowling({ context, groupPools, collectSurroundings, poseBody });
  const updateGoal = createGoal({ context, groupPools, bodies });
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
    flap: (body: RigidBody, strength: number) => playImpact('flap', strength * 9, body.x, body.z),
  });
  const isMeshReady = () => {
    const userData = mesh.userData;
    return !!((userData.liteMaterial && userData.liteMaterial.ok_.r) || userData.mainMaterial.userData.ok.isReady);
  };
  let physicsAccumulator = 0;
  const simulate = (dt: number, isRich: number) => {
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
  const poseBodies = (alpha: number) => {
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
    home: (tile: DetailTile, spotIndex: number) => {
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
    bone: setSlotTransform,
    hide: hideSlot,
    birds,
    slotMesh: mesh,
    off: releaseUnit,
    place: placeUnit,
    spawn: spawnBody,
    boat: context.boatAt!,
    get up() {
      return physics.awakeCount;
    },
    walls: (x: number, y: number) => getWallSegments(tileOf(x, y)),
    push: createPushOut(bodies),
    step(dt: number, isIntroAllowed?: Flag) {
      if (!(getMode() != 'sub' && (isIntroAllowed || getMode() != 'intro') && player.eyeHeight < 90)) {
        mesh.userData.on = false;
        return;
      }
      mesh.userData.on = view.triangleCount > 0;
      moveOriginTo(player);
      if (getMode() != 'boat') {
        hideSlot(context.boatAt!);
      }
      geometry.boundingSphere!.center.set(player.x, 4, -player.y);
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
      updateGoal();
      updateAlarms(dt);
      if ((activity.hasActiveBodies || bowling.announced < 0) && Math.abs(player.x - 64) < 40 && Math.abs(player.y + 41) < 40) {
        updateBowling(dt);
      }
      poseBodies(physicsAccumulator * 60);
      birds.step(dt);
      cloth.step(dt, context.time());
      uploadChanges();
    },
    mesh,
    get tris() {
      return getSizes();
    },
  };
  return looseProps;
}
