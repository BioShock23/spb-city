import { looseGroups, mannequinParts } from '../kit.js';

/** высота центра стоящего предмета над опорой по виду */
export const restHeights = {
  0: 0.385,
  1: 0.42,
  2: 0.21,
  3: 0.442,
  4: 0.367,
  5: 0.115,
  6: 0.2,
  7: 0.13,
  13: 0.1,
  15: 0.622,
  16: 0.2,
  17: 0.302,
};

/** ставит предметы на места, убирает их и выдаёт свободные для бросков */
export function createPlacement({ context, groupPools, hideSlot, poseBody, collectSurroundings, isOnRoad, getRichness }) {
  const { ground: groundAt } = context;
  const releaseUnit = (unit) => {
    if (unit.on) {
      unit.on = false;
      for (const body of unit.b) {
        body.on = body.up = false;
        hideSlot(body.u);
      }
      for (const joint of unit.J) {
        joint.on = false;
      }
      if (unit.e && unit.e.lu) {
        unit.e.lu[unit.i] = -1;
      }
      unit.e = null;
    }
  };
  const placeUnit = (unit, x, y, angle, unusedExtra, lift) => {
    const ground = groundAt(x, y, 1);
    if (ground === null) {
      return false;
    }
    const def = unit.d;
    unit.on = true;
    unit.open = 0;
    const baseY = isOnRoad(x, y) ? 0.03 : ground;
    if (def.k == 9) {
      unit.b[0].yaw(Math.PI - angle).put(x, baseY + 0.4, -y);
      unit.b[1].yaw(Math.PI - angle).put(x, baseY + 1.05, -y);
      unit.b[2].yaw(Math.PI - angle).put(x, baseY + 1.51, -y);
    } else if (def.k == 8) {
      const cosA = Math.cos(Math.PI - angle);
      const sinA = Math.sin(Math.PI - angle);
      mannequinParts.forEach((part, i) => {
        const origin = part[3];
        unit.b[i]
          .yaw(Math.PI - angle)
          .put(x + origin[0] * cosA + origin[2] * sinA, baseY + origin[1] + 0.02, -y - origin[0] * sinA + origin[2] * cosA);
      });
    } else {
      unit.b[0].yaw(Math.PI - angle, 0, 0).put(x, baseY + restHeights[def.k] + (lift || 0), -y);
    }
    for (const body of unit.b) {
      body.on = true;
      body.up = false;
      body.s = 1;
      body.wt = 0;
      body.hx = body.x;
      body.hz = body.z;
      collectSurroundings(body);
      body.grp = def.k == 8 ? unit.q + 1 : 0;
      poseBody(body, 1);
    }
    for (const joint of unit.J) {
      joint.on = true;
    }
    return true;
  };
  const borrowUnit = (groupIndex) => {
    const pool = groupPools[groupIndex];
    let oldest = null;
    let oldestAge = -1;
    for (const unit of pool) {
      if (!(!getRichness() && !unit.lite)) {
        if (!unit.on) {
          return unit;
        }
        if (unit.b[0].age > oldestAge) {
          oldestAge = unit.b[0].age;
          oldest = unit;
        }
      }
    }
    releaseUnit(oldest);
    return oldest;
  };
  const groupIndexOf = (kind) => looseGroups.findIndex((groupDef) => groupDef.k == kind);
  const spawnBody = (kind, x, y, z, vx, vy, vz, throwState = 0) => {
    const unit = borrowUnit(groupIndexOf(kind));
    const body = unit.b[0];
    unit.on = true;
    unit.open = 0;
    body.yaw(Math.random() * 6).put(x, y, z);
    body.on = true;
    body.s = 1;
    body.wt = throwState;
    body.wake();
    body.vx = vx;
    body.vy = vy;
    body.vz = vz;
    return body;
  };
  return { releaseUnit, placeUnit, spawnBody };
}
