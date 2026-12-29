import { groupIndexByKind } from '../kit.js';

/** ветер: толкает лёгкие предметы и носит по улице пакеты */
export function createWind({ context, groupPools, bodies, physics, isWinter, getRichness }) {
  const { pl: player, cur: getConditions, mode: getMode, ground: groundAt, inB: isInBuilding, water: isWater } = context;
  const getBagUnits = () => groupPools[groupIndexByKind[14]];
  let bagTimer = 0;
  const launchBag = () => {
    for (const unit of getBagUnits()) {
      if (!unit.on && (getRichness() || unit.lite)) {
        const wind = context.W;
        const windSpeed = wind.sp || 1;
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
        bag.s = 1;
        bag.wt = 0;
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
      const wind = context.W;
      const time = physics.t;
      const gustSq = wind.k * wind.k;
      bag.vx += (wind.x * 1.05 + Math.sin(time * 1.9 + unit.q * 3) * 1.1 - bag.vx) * 0.034;
      bag.vz += (-wind.y * 1.05 + Math.cos(time * 1.6 + unit.q * 5) * 1.1 - bag.vz) * 0.034;
      bag.vy +=
        (8.2 +
          gustSq * 4.6 +
          Math.sin(time * 0.9 + unit.q * 4) * 1.6 -
          Math.max(0, bag.y - 0.9) * 7 +
          Math.sin(time * 2.7 + unit.q) * 2.2 -
          bag.vy * 1.3 -
          (1 - wind.k) * 2.3) /
        60;
      bag.wx += (Math.sin(time * 2.1 + unit.q) * 1.5 - bag.R[7] * 5 - bag.wx) * 0.06;
      bag.wy += (Math.cos(time * 1.3) * 2 - bag.wy) * 0.05;
      bag.wz += (Math.sin(time * 1.7 + 2) * 1.5 + bag.R[1] * 5 - bag.wz) * 0.06;
    }
  };
  const applyWindForces = () => {
    launchBags();
    driftBags();
    for (const body of bodies) {
      if (!body.on || !body.up || !body.T.lt) {
        continue;
      }
      context.wind(body.x, -body.z);
      const wind = context.W;
      const gain = (0.55 / 60) * (body.y < 0.4 ? 0.5 : 1);
      body.vx += (wind.x - body.vx) * gain * (wind.k + 0.15);
      body.vz += (-wind.y - body.vz) * gain * (wind.k + 0.15);
    }
  };
  return applyWindForces;
}
