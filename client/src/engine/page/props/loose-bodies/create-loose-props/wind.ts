import { groupIndexByKind } from '../kit.ts';
import type { PhysicsWorld } from '../../../math/rigid-body/create-physics-world.ts';
import type { RigidBody } from '../../../math/rigid-body/rigid-body.ts';
import type { WorldContext } from '../../../player/on-foot.ts';
import type { LooseUnit } from './units.ts';

interface WindParts {
  context: WorldContext;
  groupPools: LooseUnit[][];
  bodies: RigidBody[];
  physics: PhysicsWorld;
  isWinter: () => boolean;
  getRichness: () => number;
}

/** ветер: толкает лёгкие предметы и носит по улице пакеты */
export function createWind({ context, groupPools, bodies, physics, isWinter, getRichness }: WindParts) {
  const { player, getConditions, mode: getMode, ground: groundAt, isInsideBuilding: isInBuilding, water: isWater } = context;
  const getBagUnits = () => groupPools[groupIndexByKind[14]];
  let bagTimer = 0;
  const launchBag = () => {
    for (const unit of getBagUnits()) {
      if (!unit.on && (getRichness() || unit.lite)) {
        const wind = context.windSample;
        const windSpeed = wind.speed || 1;
        const sideOffset = (Math.random() - 0.5) * 16;
        const x = player.x - (wind.x / windSpeed) * 17 - (wind.y / windSpeed) * sideOffset;
        const y = player.y - (wind.y / windSpeed) * 17 + (wind.x / windSpeed) * sideOffset;
        if (groundAt(x, y, 1) === null || isInBuilding(x, y) || isWater(x, y)) {
          return;
        }
        unit.on = true;
        const bag = unit.b[0];
        bag.yaw(sideOffset).put(x, 0.5, -y);
        bag.on = true;
        bag.scale = 1;
        bag.wake();
        return;
      }
    }
  };
  const launchBags = () => {
    if ((bagTimer -= 1 / 60) < 0 && !isWinter() && getMode() == 'walk') {
      bagTimer = 4;
      let activeBags = 0;
      for (const unit of getBagUnits()) {
        if (unit.on) {
          activeBags++;
        }
      }
      context.wind(player.x, player.y);
      if (activeBags < (getConditions().wet > 0.5 ? 3 : 1)) {
        launchBag();
      }
    }
  };
  const driftBags = () => {
    for (const unit of getBagUnits()) {
      const bag = unit.b[0];
      if (!unit.on || !bag.on) {
        continue;
      }
      if (!bag.up) {
        bag.wake();
      }
      context.wind(bag.x, -bag.z);
      const wind = context.windSample;
      const time = physics.time;
      const gustSq = wind.gust * wind.gust;
      bag.vx += (wind.x * 1.05 + Math.sin(time * 1.9 + unit.variant * 3) * 1.1 - bag.vx) * 0.034;
      bag.vz += (-wind.y * 1.05 + Math.cos(time * 1.6 + unit.variant * 5) * 1.1 - bag.vz) * 0.034;
      bag.vy +=
        (8.2 +
          gustSq * 4.6 +
          Math.sin(time * 0.9 + unit.variant * 4) * 1.6 -
          Math.max(0, bag.y - 0.9) * 7 +
          Math.sin(time * 2.7 + unit.variant) * 2.2 -
          bag.vy * 1.3 -
          (1 - wind.gust) * 2.3) /
        60;
      bag.spinX += (Math.sin(time * 2.1 + unit.variant) * 1.5 - bag.rotation[7] * 5 - bag.spinX) * 0.06;
      bag.spinY += (Math.cos(time * 1.3) * 2 - bag.spinY) * 0.05;
      bag.spinZ += (Math.sin(time * 1.7 + 2) * 1.5 + bag.rotation[1] * 5 - bag.spinZ) * 0.06;
    }
  };
  const applyWindForces = () => {
    launchBags();
    driftBags();
    for (const body of bodies) {
      if (!body.on || !body.up || !body.bodyType.isWindblown) {
        continue;
      }
      context.wind(body.x, -body.z);
      const wind = context.windSample;
      const gain = (0.55 / 60) * (body.y < 0.4 ? 0.5 : 1);
      body.vx += (wind.x - body.vx) * gain * (wind.gust + 0.15);
      body.vz += (-wind.y - body.vz) * gain * (wind.gust + 0.15);
    }
  };
  return applyWindForces;
}
