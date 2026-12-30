import { lerp } from '../../../shared/math/scalar.ts';
import { bodyColorSlot, bodyMaterial } from '../mesh-builder.ts';
import { collarBones } from './torso-shape.ts';
import type { Outfit } from './outfit.ts';
import type { SkinMeshBuilder } from '../mesh-builder.ts';
import type { TorsoSurface } from './torso-surface.ts';

interface CollarShape {
  baseY?: number;
  height?: number;
  /** ширина сзади */
  w?: number;
  frontWidth?: number;
  tipDrop?: number;
  gap?: number;
  standOff?: number;
  downDrop?: number;
  tipSweep?: number;
}

/** отложной воротник полосой вокруг шеи */
function addCollar(
  builder: SkinMeshBuilder,
  outfit: Outfit,
  surface: TorsoSurface,
  colorSlot: number,
  material: number,
  {
    baseY = 1.505,
    height: collarHeight = 0.036,
    w: backWidth = 0.01,
    frontWidth = backWidth,
    tipDrop = 0.03,
    gap: frontGap = 0.3,
    standOff = 0.004,
    downDrop = 0.01,
    tipSweep = 0.42,
  }: CollarShape,
) {
  const { person } = outfit;
  const { getSurfacePoint } = surface;
  const femaleShift = person.isFemale ? -0.01 : 0;
  builder.skin(
    Array.from(
      {
        length: 4,
      },
      (unused, row) =>
        Array.from(
          {
            length: 17,
          },
          (unused, j) => {
            const fromBack = (j / 16 - 0.5) * 2 * (Math.PI - frontGap);
            const frontness = (1 - Math.cos(fromBack)) / 2;
            const angle = Math.PI + fromBack;
            const topY = baseY + collarHeight - 0.016 * frontness * frontness + femaleShift;
            return row == 0
              ? getSurfacePoint(baseY - 0.02 * frontness * frontness + femaleShift, angle, standOff, 0.6)
              : row == 1
                ? getSurfacePoint(topY, angle, standOff + 0.004, 0.95)
                : row == 2
                  ? getSurfacePoint(topY - 0.003, angle, standOff + 0.01)
                  : getSurfacePoint(
                      baseY - downDrop - tipDrop * frontness ** 6 - 0.01 * frontness + femaleShift,
                      angle - Math.sign(fromBack) * tipSweep * frontness ** 6,
                      lerp(backWidth, frontWidth, frontness ** 3),
                      0.92,
                    );
          },
        ),
    ),
    colorSlot,
    material,
    collarBones,
    {
      open: 1,
    },
  );
}

/** ворот издалека */
export function addSimpleCollar(builder: SkinMeshBuilder, outfit: Outfit, surface: TorsoSurface) {
  const { wear, topSlot } = outfit;
  const { makeTorsoRing } = surface;
  if (wear != 'tee' && wear != 'skin') {
    builder.skin(
      [1.49, 1.545].map((y) => makeTorsoRing(y, 0.012, 0)),
      wear == 'suit' ? bodyColorSlot.light : topSlot,
      bodyMaterial.plain,
      collarBones,
    );
  }
}

/** круглый вырез футболки и свитера */
export function addRoundNeck(builder: SkinMeshBuilder, outfit: Outfit, surface: TorsoSurface) {
  const { sides, wear, thickness, topMaterial, topSlot } = outfit;
  const { getRingAngle, getCollarY, getSurfacePoint } = surface;
  const isKnit = wear == 'knit';
  const thickness2 = isKnit ? 0.006 : 0.002;
  builder.skin(
    [
      [isKnit ? -0.018 : -0.01, thickness * 0.7 + thickness2 * 0.4],
      [-0.003, thickness * 0.6 + thickness2 + 0.0005],
      [0.003, thickness * 0.6 + thickness2 * 0.6],
      [0.003, 0.0005],
      [-0.012, -0.001],
    ].map(([dy, offset], row) =>
      Array.from(
        {
          length: sides,
        },
        (unused, j) => getSurfacePoint(getCollarY(getRingAngle(j)) + dy, getRingAngle(j), offset, row > 2 ? 0.7 : 1),
      ),
    ),
    topSlot,
    isKnit ? bodyMaterial.rib : topMaterial,
    collarBones,
  );
}

/** воротник рубашки, поверх него воротник пиджака и узел у горла */
function addShirtAndJacketCollars(builder: SkinMeshBuilder, outfit: Outfit, surface: TorsoSurface) {
  const { wear, thickness, topSlot } = outfit;
  const { getFrontPoint } = surface;
  addCollar(builder, outfit, surface, bodyColorSlot.light, bodyMaterial.plain, {
    baseY: 1.505,
    height: 0.036,
    w: 0.01,
    frontWidth: 0.0125,
    tipDrop: 0.02,
    gap: 0.16,
    standOff: 0.003,
    downDrop: -0.006,
    tipSweep: 0.1,
  });
  addCollar(builder, outfit, surface, topSlot, bodyMaterial.plain, {
    baseY: 1.496,
    height: 0.037,
    w: thickness + 0.008,
    frontWidth: thickness + 0.012,
    tipDrop: 0.004,
    gap: 0.46,
    standOff: 0.013,
    downDrop: 0.026,
    tipSweep: 0.1,
  });
  if (wear == 'suit') {
    const buttonOffset = thickness * 0.6 + 0.004;
    builder.blob(
      0,
      1.487,
      getFrontPoint(0, 1.487, buttonOffset)[2] - 0.004,
      0.0125,
      0.014,
      0.009,
      topSlot,
      bodyMaterial.suit,
      collarBones,
      6,
      3,
    );
  }
}

/** отложные воротники рубашки, пиджака и пальто */
export function addFoldedCollars(builder: SkinMeshBuilder, outfit: Outfit, surface: TorsoSurface) {
  const { person, wear, thickness, topSlot, coatKind } = outfit;
  if (wear == 'plaid') {
    addCollar(builder, outfit, surface, topSlot, bodyMaterial.plaid, {
      gap: 0.3,
      standOff: 0.006,
      w: thickness + 0.004,
      frontWidth: thickness + 0.008,
    });
  }
  if (wear != 'puff') {
    if (wear == 'suit' || (wear == 'coat' && coatKind < 1 && !person.vest)) {
      addShirtAndJacketCollars(builder, outfit, surface);
    } else if (coatKind) {
      addCollar(builder, outfit, surface, topSlot, bodyMaterial.plain, {
        baseY: 1.494,
        height: 0.046,
        w: thickness + 0.008,
        frontWidth: thickness + 0.011,
        tipDrop: 0,
        gap: 0.74,
        standOff: 0.014,
        downDrop: 0.034,
      });
    }
  }
}

/** воротник-стойка куртки и пуховика */
export function addStandCollar(builder: SkinMeshBuilder, outfit: Outfit, surface: TorsoSurface) {
  const { person, sides, wear, thickness, topSlot } = outfit;
  const { getRingAngle, getSurfacePoint } = surface;
  const isPuffer = wear == 'puff';
  const collarHeight = isPuffer ? 0.056 : 0.04;
  builder.skin(
    [
      [1.494, thickness * 0.75],
      [1.51, isPuffer ? 0.024 : 0.014],
      [1.512 + collarHeight * 0.55, isPuffer ? 0.028 : 0.013],
      [1.512 + collarHeight, isPuffer ? 0.022 : 0.013],
      [1.511 + collarHeight, isPuffer ? 0.01 : 0.008],
      [1.505, 0.004],
    ].map(([y, offset], row) =>
      Array.from(
        {
          length: sides,
        },
        (unused, j) => {
          const frontness = Math.max(0, Math.cos(getRingAngle(j)));
          return getSurfacePoint(
            y - (row > 1 && row < 5 ? 0.014 * frontness * frontness : 0) - (person.isFemale ? 0.008 : 0),
            getRingAngle(j),
            offset,
            row > 3 ? 0.6 : 1,
          );
        },
      ),
    ),
    topSlot,
    isPuffer ? bodyMaterial.puff : bodyMaterial.rib,
    collarBones,
  );
}
