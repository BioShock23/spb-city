import { looseGroups, mannequinParts } from '../kit.ts';
import type { RigidBody } from '../../../math/rigid-body/rigid-body.ts';
import type { WorldContext } from '../../../player/on-foot.ts';
import type { PoseBody } from './body-pose.ts';
import type { HideSlot } from './slot-mesh.ts';
import type { LooseUnit } from './units.ts';

/** высота центра стоящего предмета над опорой по виду */
export const restHeights: Record<number, number> = {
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

interface PlacementParts {
  context: WorldContext;
  groupPools: LooseUnit[][];
  hideSlot: HideSlot;
  poseBody: PoseBody;
  collectSurroundings: (body: RigidBody) => void;
  isOnRoad: (x: number, y: number) => boolean;
  /** 1: предметов полный набор, 0: только для слабых устройств */
  getRichness: () => number;
}

/** ставит предметы на места, убирает их и выдаёт свободные */
export function createPlacement({ context, groupPools, hideSlot, poseBody, collectSurroundings, isOnRoad, getRichness }: PlacementParts) {
  const { ground: groundAt } = context;
  const releaseUnit = (unit: LooseUnit) => {
    if (unit.on) {
      unit.on = false;
      for (const body of unit.b) {
        body.on = body.up = false;
        hideSlot(body.slot);
      }
      for (const joint of unit.joints) {
        joint.on = false;
      }
      if (unit.tile && unit.tile.spotUnits) {
        unit.tile.spotUnits[unit.spotIndex] = -1;
      }
      unit.tile = null;
    }
  };
  const placeUnit = (unit: LooseUnit, x: number, y: number, angle: number, unusedExtra?: number, lift?: number) => {
    const ground = groundAt(x, y, 1);
    if (ground === null) {
      return false;
    }
    const def = unit.group;
    unit.on = true;
    unit.open = 0;
    const baseY = isOnRoad(x, y) ? 0.03 : ground;
    if (def.kind == 9) {
      unit.b[0].yaw(Math.PI - angle).put(x, baseY + 0.4, -y);
      unit.b[1].yaw(Math.PI - angle).put(x, baseY + 1.05, -y);
      unit.b[2].yaw(Math.PI - angle).put(x, baseY + 1.51, -y);
    } else if (def.kind == 8) {
      const cosA = Math.cos(Math.PI - angle);
      const sinA = Math.sin(Math.PI - angle);
      mannequinParts.forEach((part, i) => {
        const origin = part[3];
        unit.b[i]
          .yaw(Math.PI - angle)
          .put(x + origin[0] * cosA + origin[2] * sinA, baseY + origin[1] + 0.02, -y - origin[0] * sinA + origin[2] * cosA);
      });
    } else {
      unit.b[0].yaw(Math.PI - angle, 0, 0).put(x, baseY + restHeights[def.kind] + (lift || 0), -y);
    }
    for (const body of unit.b) {
      body.on = true;
      body.up = false;
      body.scale = 1;
      body.isShattered = false;
      body.homeX = body.x;
      body.homeZ = body.z;
      collectSurroundings(body);
      body.collisionGroup = def.kind == 8 ? unit.variant + 1 : 0;
      poseBody(body, 1);
    }
    for (const joint of unit.joints) {
      joint.on = true;
    }
    return true;
  };
  const borrowUnit = (groupIndex: number) => {
    const pool = groupPools[groupIndex];
    let oldest: LooseUnit | null = null;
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
    releaseUnit(oldest!);
    return oldest!;
  };
  const groupIndexOf = (kind: number) => looseGroups.findIndex((groupDef) => groupDef.kind == kind);
  const spawnBody = (kind: number, x: number, y: number, z: number, vx: number, vy: number, vz: number) => {
    const unit = borrowUnit(groupIndexOf(kind));
    const body = unit.b[0];
    unit.on = true;
    unit.open = 0;
    body.yaw(Math.random() * 6).put(x, y, z);
    body.on = true;
    body.scale = 1;
    body.isShattered = false;
    body.wake();
    body.vx = vx;
    body.vy = vy;
    body.vz = vz;
    return body;
  };
  return { releaseUnit, placeUnit, spawnBody };
}
