import { bodyColorSlot, bodyMaterial, gaussianBump, makeSuperellipseRing, smoothStep } from '../mesh-builder.ts';
import type { BodyOptions } from './outfit.ts';
import type { SkinMeshBuilder } from '../mesh-builder.ts';

const shoeProfiles = {
  sneak: [
    [-0.084, 0.014, 0.05],
    [-0.078, 0.028, 0.068],
    [-0.052, 0.0365, 0.086],
    [-0.01, 0.038, 0.094],
    [0.035, 0.0395, 0.088],
    [0.07, 0.043, 0.07],
    [0.11, 0.0475, 0.052],
    [0.145, 0.0455, 0.043],
    [0.17, 0.036, 0.034],
    [0.184, 0.018, 0.02],
  ],
  shoe: [
    [-0.084, 0.013, 0.05],
    [-0.078, 0.026, 0.066],
    [-0.052, 0.034, 0.082],
    [-0.01, 0.035, 0.088],
    [0.035, 0.037, 0.08],
    [0.07, 0.041, 0.058],
    [0.112, 0.045, 0.043],
    [0.152, 0.0395, 0.034],
    [0.18, 0.0275, 0.027],
    [0.196, 0.011, 0.016],
  ],
};

/** обувь: кроссовки, туфли, каблуки, сапоги */
export function addShoe(builder: SkinMeshBuilder, side: number, person: BodyOptions, isLowDetail: boolean) {
  const shoeKind = person.shoe || 'sneak';
  const bones = [side > 0 ? 11 : 12, side > 0 ? 11 : 12, 0];
  const footX = side * 0.098;
  const isBoot = shoeKind == 'boot' || shoeKind == 'high' || shoeKind == 'kir';
  const widthScale = (person.isFemale ? 0.9 : 1) * (person.kid ? 1.06 : 1);
  const lengthScale = person.isFemale ? 0.94 : person.kid ? 0.92 : 1;
  const profile = shoeProfiles[shoeKind == 'sneak' || isBoot ? 'sneak' : 'shoe'];
  const sections = isLowDetail ? [0, 2, 4, 6, 7, 9].map((i) => profile[i]) : profile;
  const soleHeight = shoeKind == 'heel' ? 0.007 : isBoot ? 0.026 : shoeKind == 'shoe' ? 0.014 : 0.024;
  const getHeelLift = (z: number) => (shoeKind == 'heel' ? 0.048 * smoothStep(0.085, -0.015, z) : 0);
  const getFootX = (z: number) => footX + side * 0.005 * smoothStep(0.03, 0.15, z);
  const sides = isLowDetail ? 6 : 9;
  const isSneaker = shoeKind == 'sneak';
  builder.skin(
    sections.map(([z, halfWidth, upperHeight]) =>
      Array.from(
        {
          length: sides,
        },
        (unused, j) => {
          const angle = (j / sides) * 2 * Math.PI;
          const sinAngle = Math.sin(angle);
          const upness = -Math.cos(angle);
          const exponent = upness < 0 ? 0.55 : 0.95;
          return [
            getFootX(z) + Math.sign(sinAngle) * Math.abs(sinAngle) ** exponent * halfWidth * widthScale,
            soleHeight - 0.003 + getHeelLift(z) + ((upperHeight + (isBoot ? 0.01 : 0)) * (1 + upness)) / 2,
            z * lengthScale,
            0.72 + 0.28 * smoothStep(0, 0.04, ((1 + upness) * upperHeight) / 2),
          ];
        },
      ),
    ),
    bodyColorSlot.shoes,
    isSneaker ? bodyMaterial.tee : bodyMaterial.leather,
    bones,
    {
      capStart: 1,
      capEnd: 1,
    },
  );
  const outline = sections.map(([z, halfWidth]) => [halfWidth * widthScale + 0.0025, z * (1 + 0.018) * lengthScale]);
  const soleLoop = [
    ...outline.map(([x, z]) => [x, z]),
    ...outline
      .slice()
      .reverse()
      .map(([x, z]) => [-x, z]),
  ];
  const makeSoleRing = (y: number, widthFactor: number) =>
    soleLoop.map(([x, z]) => [getFootX(z) + x * widthFactor, y + getHeelLift(z) * (shoeKind == 'heel' ? 1 : 0), z]);
  builder.skin(
    [makeSoleRing(0, 0.93), makeSoleRing(0.004, 1), makeSoleRing(soleHeight * 0.85, 1), makeSoleRing(soleHeight + 0.003, 0.93)],
    isSneaker ? bodyColorSlot.light : bodyColorSlot.dark,
    bodyMaterial.rubber,
    bones,
    {
      capStart: 1,
      ao: 0.85,
    },
  );
  if (shoeKind == 'heel') {
    builder.skin(
      [
        [0, 0.01],
        [0.03, 0.011],
        [0.056, 0.022],
      ].map(([y, radius]) => makeSuperellipseRing(y, footX, -0.056 + y * 0.12, radius, radius, isLowDetail ? 4 : 7)),
      bodyColorSlot.dark,
      bodyMaterial.gloss,
      bones,
      {
        capStart: 1,
      },
    );
  }
  if (isBoot) {
    const bootTopY =
      shoeKind == 'boot' ? (!person.skirt && !person.shorts && /reg|wide|sport/.test(person.legFit || 'reg') ? 0.13 : 0.23) : 0.42;
    const heights =
      bootTopY > 0.3
        ? [0.085, 0.12, 0.155, 0.2, 0.27, 0.34, 0.39, bootTopY]
        : bootTopY < 0.2
          ? [0.085, 0.11, bootTopY]
          : [0.085, 0.12, 0.155, 0.195, bootTopY];
    builder.skin(
      heights
        .map((y, i) => {
          const crease = isLowDetail ? 0 : 0.004 * smoothStep(0.3, 0.12, y) * (i % 2 ? 1 : -1);
          return makeSuperellipseRing(
            y,
            side * 0.097,
            -0.01 - 0.012 * gaussianBump(y - 0.34, 0.12),
            0.047 + 0.018 * smoothStep(0.12, 0.34, y) + crease,
            0.058 + 0.016 * smoothStep(0.12, 0.34, y) + crease,
            isLowDetail ? 6 : 11,
          );
        })
        .concat([
          makeSuperellipseRing(
            bootTopY + 0.001,
            side * 0.097,
            -0.012,
            0.05 + 0.012 * smoothStep(0.2, 0.4, bootTopY),
            0.058 + 0.01 * smoothStep(0.2, 0.4, bootTopY),
            isLowDetail ? 6 : 11,
          ),
          makeSuperellipseRing(bootTopY - 0.02, side * 0.097, -0.012, 0.044, 0.05, isLowDetail ? 6 : 11),
        ]),
      bodyColorSlot.shoes,
      bodyMaterial.leather,
      (point: number[]) => [side > 0 ? 8 : 10, side > 0 ? 11 : 12, smoothStep(0.17, 0.09, point[1])],
    );
  }
  if (!isLowDetail && (isSneaker || shoeKind == 'boot')) {
    for (let laceIndex = 0; laceIndex < 3; laceIndex++) {
      const z = 0.048 + laceIndex * 0.02;
      const y = soleHeight - 0.003 + [0.0835, 0.074, 0.0645][laceIndex] + (isBoot ? 0.009 : 0);
      builder.tube(
        [
          [footX - 0.019 * widthScale, y - 0.006, z, 0.0022],
          [footX + (laceIndex % 2 ? 0.004 : -0.004), y + 0.002, z + 0.002, 0.0026],
          [footX + 0.019 * widthScale, y - 0.006, z, 0.0022],
        ],
        isSneaker ? bodyColorSlot.light : bodyColorSlot.dark,
        bodyMaterial.plain,
        bones,
        3,
      );
    }
  }
}
