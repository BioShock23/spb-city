import { bodyColorSlot, bodyMaterial, makeSuperellipseRing } from '../mesh-builder.ts';
import { clothThickness } from '../body/cloth.ts';
import { torsoBones, getChestSurfaceZ } from './shared.ts';
import type { BodyOptions } from '../body/outfit.ts';
import type { SkinMeshBuilder } from '../mesh-builder.ts';

function addBackpackStrap(builder: SkinMeshBuilder, person: BodyOptions, x: number, thickness: number, colorSlot: number, material: number) {
  const strapNode = (spread: number, y: number, radius: number) => [x * spread, y, getChestSurfaceZ(person, x * spread, y), radius];
  builder.tube(
    [
      [x * 0.75, 1.485 + thickness * 0.4, -0.035, 0.012],
      [x * 0.86, 1.482 + thickness * 0.4, 0.012, 0.012],
      strapNode(0.92, 1.44, 0.012),
      strapNode(0.98, 1.36, 0.012),
      strapNode(1.04, 1.28, 0.012),
      strapNode(1.12, 1.2, 0.011),
      [x * 1.3, 1.1, getChestSurfaceZ(person, x * 1.3, 1.1, 0.002) - 0.03, 0.01],
    ],
    colorSlot,
    material,
    [1, 1, 0],
    4,
  );
}
/** рюкзак */
export function addBackpack(builder: SkinMeshBuilder, person: BodyOptions, isLowDetail: boolean) {
  const thickness = clothThickness[person.wear || 'zip'];
  const backZ = -0.205 - thickness;
  const sides = isLowDetail ? 6 : 14;
  const squareness = 3.2;
  builder.skin(
    [
      [1, 0.1, 0.05],
      [1.015, 0.135, 0.075],
      [1.1, 0.148, 0.088],
      [1.28, 0.145, 0.086],
      [1.38, 0.125, 0.07],
      [1.425, 0.08, 0.045],
    ].map(([y, radiusX, radiusZ]) => makeSuperellipseRing(y, 0, backZ, radiusX, radiusZ, sides, squareness)),
    bodyColorSlot.accessory,
    bodyMaterial.tee,
    torsoBones,
    {
      capStart: 1,
      capEnd: 1,
    },
  );
  if (!isLowDetail) {
    builder.skin(
      [
        [1.04, 0.09, 0.02],
        [1.055, 0.108, 0.03],
        [1.17, 0.108, 0.03],
        [1.185, 0.09, 0.02],
      ].map(([y, radiusX, radiusZ]) => makeSuperellipseRing(y, 0, backZ - 0.085, radiusX, radiusZ, sides, squareness)),
      bodyColorSlot.accessory,
      bodyMaterial.zip,
      torsoBones,
      {
        capStart: 1,
        capEnd: 1,
      },
    );
    builder.tube(
      [
        [-0.03, 1.42, backZ, 0.006],
        [0, 1.455, backZ, 0.006],
        [0.03, 1.42, backZ, 0.006],
      ],
      bodyColorSlot.dark,
      bodyMaterial.tee,
      torsoBones,
      4,
    );
    for (const side of [-1, 1]) {
      addBackpackStrap(builder, person, side * 0.125, thickness, bodyColorSlot.accessory, bodyMaterial.tee);
    }
  }
}

/** короб курьера */
export function addDeliveryBox(builder: SkinMeshBuilder, person: BodyOptions, isLowDetail: boolean) {
  const thickness = clothThickness[person.wear || 'zip'];
  const boxZ = -0.36 - thickness;
  builder.box(0, 1, boxZ, 0.44, 0.46, 0.4, bodyColorSlot.accessory, bodyMaterial.gloss, torsoBones);
  builder.box(0, 1.03, boxZ - 0.2, 0.36, 0.05, 0.012, bodyColorSlot.light, bodyMaterial.refl, torsoBones);
  builder.box(0, 1.455, boxZ, 0.45, 0.03, 0.41, bodyColorSlot.dark, bodyMaterial.tee, torsoBones);
  if (!isLowDetail) {
    for (const side of [-1, 1]) {
      addBackpackStrap(builder, person, side * 0.13, thickness, bodyColorSlot.dark, bodyMaterial.tee);
    }
  }
}
