import { bodyColorSlot, bodyMaterial, makeSuperellipseRing } from '../mesh-builder.ts';
import { clothThickness } from '../body/cloth.ts';
import { getTorsoEllipse } from '../body/torso-shape.ts';
import { torsoBones, rightHandBones, getChestSurfaceZ } from './shared.ts';
import type { BodyOptions } from '../body/outfit.ts';
import type { SkinMeshBuilder } from '../mesh-builder.ts';

/** портфель в руке */
function addBriefcase(builder: SkinMeshBuilder, isLowDetail: boolean) {
  builder.skin(
    [
      [0.49, 0.03, 0.17],
      [0.5, 0.04, 0.185],
      [0.75, 0.04, 0.185],
      [0.765, 0.03, 0.17],
    ].map(([y, radiusX, radiusZ]) => makeSuperellipseRing(y, -0.21, 0.018, radiusX, radiusZ, isLowDetail ? 6 : 10, 5)),
    bodyColorSlot.accessory,
    bodyMaterial.leather,
    rightHandBones,
    {
      capStart: 1,
      capEnd: 1,
    },
  );
  builder.tube(
    [
      [-0.207, 0.76, -0.052, 0.007],
      [-0.206, 0.808, -0.042, 0.008],
      [-0.206, 0.815, -0.02, 0.0085],
      [-0.206, 0.815, 0.056, 0.0085],
      [-0.206, 0.808, 0.078, 0.008],
      [-0.207, 0.76, 0.088, 0.007],
    ],
    bodyColorSlot.accessory,
    bodyMaterial.leather,
    rightHandBones,
    isLowDetail ? 4 : 6,
  );
}

/** ремень через грудь */
function addCrossBodyStrap(builder: SkinMeshBuilder, person: BodyOptions, bagX: number) {
  const thickness = clothThickness[person.wear || 'zip'];
  const chestZ = 0.135 + thickness;
  const getStrapZ = (y: number, x: number, minZ: number) => {
    const [halfWidth, halfDepth, centerZ] = getTorsoEllipse(person, y);
    return Math.max(minZ, centerZ + halfDepth * Math.sqrt(Math.max(0, 1 - (x / halfWidth) ** 2)) + thickness + 0.012);
  };
  builder.tube(
    [
      [bagX + 0.02, 1.02, 0.07, 0.007],
      [-0.13, 1.12, getStrapZ(1.12, -0.13, chestZ), 0.007],
      [-0.06, 1.21, getStrapZ(1.21, -0.06, chestZ), 0.007],
      [0, 1.28, getStrapZ(1.28, 0, chestZ + 0.012), 0.007],
      [0.055, 1.36, getStrapZ(1.36, 0.055, chestZ - 0.015), 0.007],
      [0.1, 1.43, getStrapZ(1.43, 0.1, chestZ - 0.045), 0.007],
      [0.115, 1.485 + thickness * 0.4, -0.01, 0.007],
      [0.09, 1.42, -0.125 - thickness * 0.7, 0.007],
      [-0.04, 1.22, -0.128 - thickness, 0.007],
      [bagX + 0.03, 1.02, -0.07, 0.007],
    ],
    bodyColorSlot.accessory,
    bodyMaterial.leather,
    torsoBones,
    4,
  );
}

/** ремень на плече */
function addShoulderStrap(builder: SkinMeshBuilder, person: BodyOptions, bagX: number) {
  const thickness = clothThickness[person.wear || 'zip'];
  builder.tube(
    [
      [bagX - 0.01, 0.95, -0.08, 0.009],
      [-0.2, 1.2, -0.09, 0.009],
      [-0.135, 1.42, -0.1, 0.01],
      [-0.13, 1.492 + thickness * 0.4, -0.015, 0.01],
      [-0.135, 1.4, getChestSurfaceZ(person, -0.135, 1.4), 0.01],
      [-0.15, 1.3, getChestSurfaceZ(person, -0.15, 1.3), 0.01],
      [-0.18, 1.14, getChestSurfaceZ(person, -0.18, 1.14, 0.002), 0.009],
      [bagX - 0.01, 0.95, 0.09, 0.009],
    ],
    bodyColorSlot.accessory,
    bodyMaterial.tee,
    torsoBones,
    4,
  );
}

/** сумка: 1 через плечо, 2 большая на плече, 3 портфель */
export function addBag(builder: SkinMeshBuilder, person: BodyOptions, isLowDetail: boolean, bagKind: number) {
  if (bagKind == 3) {
    addBriefcase(builder, isLowDetail);
    return;
  }
  const thickness = clothThickness[person.wear || 'zip'];
  const bagX = -0.235 - thickness;
  const bagZ = bagKind == 2 ? 0.02 : 0;
  const bagBottomY = bagKind == 2 ? 0.72 : 0.8;
  const halfDepth = bagKind == 2 ? 0.17 : 0.13;
  builder.skin(
    [
      [bagBottomY, 0.03, halfDepth * 0.8],
      [bagBottomY + 0.015, 0.05, halfDepth],
      [bagBottomY + 0.17, 0.045, halfDepth * 0.95],
      [bagBottomY + 0.24, 0.02, halfDepth * 0.7],
    ].map(([y, radiusX, radiusZ]) => makeSuperellipseRing(y, bagX - 0.02, bagZ, radiusX, radiusZ, isLowDetail ? 6 : 12, 3.5)),
    bodyColorSlot.accessory,
    bagKind == 2 ? bodyMaterial.tee : bodyMaterial.leather,
    (point) => [0, 1, 0],
    {
      capStart: 1,
      capEnd: 1,
    },
  );
  if (bagKind == 1) {
    addCrossBodyStrap(builder, person, bagX);
  } else {
    addShoulderStrap(builder, person, bagX);
  }
}
