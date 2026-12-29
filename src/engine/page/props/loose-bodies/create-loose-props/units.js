import { buildBirdProtos } from '../../../places/birds.js';
import { looseGroups, mannequinParts } from '../kit.js';
import { looseBodyTypes } from '../loose-body-types.js';
import { MELON_SPLAT_COUNT, SNOW_SPLAT_COUNT, buildSplatShape } from './splat-shapes.js';

const mannequinJoints = [
  [1, 0, 0, 1.05, 0, 0.45],
  [2, 1, 0, 1.56, 0, 0.55],
  [3, 1, 0.2, 1.46, 0, -0.9],
  [4, 3, 0.225, 1.18, 0.01, -0.75],
  [5, 1, -0.2, 1.46, 0, -0.9],
  [6, 5, -0.225, 1.18, 0.01, -0.75],
  [7, 0, 0.09, 0.89, 0, -0.25],
  [8, 7, 0.09, 0.465, 0, -0.55],
  [9, 0, -0.09, 0.89, 0, -0.25],
  [10, 9, -0.09, 0.465, 0, -0.55],
];

const MANNEQUIN_KIND = 8;

/** заводит тела и слоты всех предметов: сначала набор для слабых устройств, затем остальные */
export function createUnits({ context, physics, slotGeometry }) {
  const { proto: prepareProto, propGeometries: protos } = context;
  const { appendSlot } = slotGeometry;
  const groupPools = looseGroups.map((group) => []);
  const bodies = [];
  const createUnit = (groupDef, variant, isLite) => {
    const types = groupDef.b.map((typeName) => looseBodyTypes[typeName]);
    const unit = {
      group: groupDef,
      variant,
      on: false,
      tile: null,
      spotIndex: 0,
      b: types.map(([type, build], i) => {
        const body = physics.add(type);
        body.unit = null;
        body.slot = appendSlot(prepareProto((builder) => build(builder, variant)));
        bodies.push(body);
        return body;
      }),
      joints: [],
      lite: isLite,
      open: 0,
    };
    for (const body of unit.b) {
      body.unit = unit;
    }
    return unit;
  };
  const joinMannequin = (unit) => {
    for (const [partA, partB, x, y, z, limit] of mannequinJoints) {
      const originA = mannequinParts[partA][3];
      const originB = mannequinParts[partB][3];
      const joint = {
        a: unit.b[partA],
        b: unit.b[partB],
        anchorAx: x - originA[0],
        anchorAy: y - originA[1],
        anchorAz: z - originA[2],
        anchorBx: x - originB[0],
        anchorBy: y - originB[1],
        anchorBz: z - originB[2],
        minAlignment: limit,
        on: false,
      };
      physics.joints.push(joint);
      unit.joints.push(joint);
    }
  };
  const appendSplats = () => {
    for (let i = 0; i < SNOW_SPLAT_COUNT + MELON_SPLAT_COUNT; i++) {
      appendSlot(prepareProto((builder) => buildSplatShape(builder, i)));
    }
  };
  const appendBirds = (isLite) => {
    const firstSlot = slotGeometry.slotCount;
    for (const proto of buildBirdProtos(prepareProto, isLite)) {
      appendSlot(proto);
    }
    return firstSlot;
  };
  for (const isLite of [1, 0]) {
    looseGroups.forEach((groupDef, groupIndex) => {
      for (let i = isLite ? 0 : groupDef.unitCounts[0]; i < groupDef.unitCounts[isLite ? 0 : 1]; i++) {
        const unit = createUnit(groupDef, i, isLite);
        groupPools[groupIndex].push(unit);
        if (groupDef.kind == MANNEQUIN_KIND) {
          joinMannequin(unit);
        }
      }
    });
    if (isLite) {
      appendSplats();
      context.birdAt = appendBirds(isLite);
      context.boatAt = appendSlot(protos.boat);
    } else {
      context.birdAt2 = appendBirds(isLite);
    }
  }
  const firstSnowSplatSlot = 1 + looseGroups.reduce((sum, groupDef) => sum + groupDef.unitCounts[0] * groupDef.b.length, 0);
  const firstMelonSplatSlot = firstSnowSplatSlot + SNOW_SPLAT_COUNT;
  return { groupPools, bodies, firstSnowSplatSlot, firstMelonSplatSlot };
}
