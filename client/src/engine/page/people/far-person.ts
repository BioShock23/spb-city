import { SkinMeshBuilder, bodyColorSlot, bodyMaterial, makeSuperellipseRing, smoothStep } from './mesh-builder.ts';
import { headBone } from './head.ts';
import { getTorsoBones } from './body.ts';
import { accessoryOptionIds, addAccessories } from './accessories.ts';
import { clampUnit } from '../../shared/math/scalar.ts';

/** грубая сетка человека для дальних расстояний со всеми вещами */
export function buildFarPersonMesh() {
  const builder = new SkinMeshBuilder();
  const slots = bodyColorSlot;
  const plainMaterial = bodyMaterial.plain;
  const torsoBones = [1, 1, 0];
  const rootBones = [0, 0, 0];
  builder.optionId = 0;
  builder.skin(
    [
      makeSuperellipseRing(0.8, 0, 0, 0.172, 0.125, 6),
      makeSuperellipseRing(1.06, 0, 0.004, 0.158, 0.118, 6),
      makeSuperellipseRing(1.34, 0, 0.002, 0.188, 0.132, 6),
      makeSuperellipseRing(1.475, 0, -0.012, 0.125, 0.078, 6),
    ],
    slots.top,
    plainMaterial,
    getTorsoBones,
    {
      capEnd: 1,
    },
  );
  builder.tube(
    [
      [0, 1.46, -0.012, 0.056],
      [0, 1.6, 0.002, 0.05],
    ],
    slots.skin,
    bodyMaterial.skin,
    torsoBones,
    4,
    0.7,
  );
  builder.blob(0, 1.697, 0.006, 0.081, 0.118, 0.095, slots.skin, bodyMaterial.skin, headBone, 6, 4);
  builder.blob(0, 1.755, -0.024, 0.094, 0.098, 0.108, slots.hair, bodyMaterial.hair, headBone, 6, 3);
  for (const side of [1, -1]) {
    const upperArmBone = side > 0 ? 3 : 5;
    const thighBone = side > 0 ? 7 : 9;
    const getArmBones = (point: number[]) =>
      point[1] > 1.23
        ? [1, upperArmBone, clampUnit(1 - (point[1] - 1.4) / 0.085)]
        : [upperArmBone, upperArmBone + 1, smoothStep(1.21, 1.09, point[1])];
    builder.tube(
      [
        [side * 0.14, 1.4, -0.006, 0.03],
        [side * 0.181, 1.38, -0.004, 0.048],
        [side * 0.216, 1.15, -0.002, 0.05],
        [side * 0.231, 0.92, 0.004, 0.04],
      ],
      slots.top,
      plainMaterial,
      getArmBones,
      4,
    );
    builder.tube(
      [
        [side * 0.232, 0.89, 0, 0.03],
        [side * 0.234, 0.74, 0.01, 0.03],
      ],
      slots.skin,
      bodyMaterial.skin,
      [upperArmBone + 1, upperArmBone + 1, 0],
      3,
    );
    builder.skin(
      [
        makeSuperellipseRing(0.94, side * 0.076, 0, 0.082, 0.1, 5),
        makeSuperellipseRing(0.5, side * 0.095, 0, 0.066, 0.074, 5),
        makeSuperellipseRing(0.07, side * 0.097, -0.01, 0.05, 0.06, 5),
      ],
      slots.pants,
      plainMaterial,
      (point: number[]) =>
        point[1] > 0.64
          ? [0, thighBone, clampUnit((0.965 - point[1]) / 0.14)]
          : point[1] > 0.12
            ? [thighBone, thighBone + 1, smoothStep(0.575, 0.43, point[1])]
            : [thighBone + 1, side > 0 ? 11 : 12, smoothStep(0.12, 0.05, point[1])],
    );
    builder.box(side * 0.098, 0, 0.04, 0.075, 0.075, 0.25, slots.shoes, plainMaterial, [side > 0 ? 11 : 12, side > 0 ? 11 : 12, 0]);
  }
  builder.optionId = accessoryOptionIds.coat;
  builder.skin(
    [makeSuperellipseRing(0.6, 0, 0, 0.215, 0.18, 6), makeSuperellipseRing(0.98, 0, 0, 0.18, 0.135, 6)],
    slots.top,
    plainMaterial,
    getTorsoBones,
  );
  builder.optionId = accessoryOptionIds.longh;
  builder.skin(
    [makeSuperellipseRing(1.4, 0, -0.065, 0.1, 0.045, 5), makeSuperellipseRing(1.72, 0, -0.03, 0.085, 0.075, 5)],
    slots.hair,
    bodyMaterial.hair,
    headBone,
    {
      capStart: 1,
    },
  );
  builder.optionId = accessoryOptionIds.hat;
  builder.blob(0, 1.772, 0, 0.095, 0.082, 0.112, slots.hat, plainMaterial, headBone, 5, 2);
  builder.optionId = accessoryOptionIds.pack;
  builder.box(0, 1.02, -0.2, 0.28, 0.4, 0.15, slots.accessory, plainMaterial, torsoBones);
  builder.optionId = accessoryOptionIds.box;
  builder.box(0, 1.02, -0.36, 0.42, 0.45, 0.38, slots.accessory, plainMaterial, torsoBones);
  builder.optionId = accessoryOptionIds.scarf;
  builder.tube(
    [
      [0, 1.475, 0.004, 0.108],
      [0, 1.56, 0.008, 0.082],
    ],
    slots.accessory,
    plainMaterial,
    torsoBones,
    5,
    0.9,
  );
  builder.box(0.03, 1.08, 0.135, 0.1, 0.38, 0.03, slots.accessory, plainMaterial, torsoBones);
  builder.optionId = accessoryOptionIds.bag;
  builder.box(-0.26, 0.8, 0, 0.09, 0.24, 0.25, slots.accessory, plainMaterial, [0, 1, 0]);
  builder.optionId = accessoryOptionIds.pram;
  builder.box(0, 0.44, 0.93, 0.38, 0.32, 0.7, slots.accessory, plainMaterial, [13, 13, 0]);
  builder.box(0, 0.72, 0.78, 0.38, 0.26, 0.34, slots.accessory, plainMaterial, [13, 13, 0]);
  builder.optionId = accessoryOptionIds.cart;
  builder.box(0.22, 0.14, -0.44, 0.3, 0.46, 0.21, slots.accessory, bodyMaterial.plaid, [13, 13, 0]);
  builder.optionId = accessoryOptionIds.dog;
  builder.box(-0.62, 0.31, 0.42, 0.16, 0.17, 0.56, slots.hat, bodyMaterial.fur, [14, 14, 0]);
  builder.box(-0.62, 0.48, 0.76, 0.11, 0.12, 0.22, slots.hat, bodyMaterial.fur, [15, 15, 0]);
  for (const dogLegZ of [0.23, -0.23]) {
    builder.box(-0.62, 0, 0.42 + dogLegZ, 0.1, 0.32, 0.045, slots.hat, bodyMaterial.fur, [14, 14, 0]);
  }
  builder.optionId = 0;
  builder.dry = builder.indices.length;
  addAccessories(
    builder,
    {
      opts: 1,
      umbrella: 1,
    },
    1 as unknown as boolean,
  );
  return builder;
}
