import { bodyColorSlot, bodyMaterial, makeSuperellipseRing, smoothStep } from './mesh-builder.ts';
import { addHairShell, headBone, makeProfile, shortHairlineHeight, torsoBone } from './head.ts';
import { lerp } from '../../shared/math/scalar.ts';
import type { BodyOptions } from './body/outfit.ts';
import type { FaceTraits } from './head.ts';
import type { SkinMeshBuilder } from './mesh-builder.ts';

function addCapVisor(builder: SkinMeshBuilder, y: number, visorLength: number, halfAngle: number, colorSlot: number, material: number, thickness = 0.012, frontZ = 0.07) {
  const rings: number[][][] = [[], []];
  for (let i = 0; i < 9; i++) {
    const angle = (i / 8 - 0.5) * 2 * halfAngle;
    const x = Math.sin(angle) * 0.086;
    const z = frontZ + Math.cos(angle) * 0.03;
    for (const [row, drop] of [
      [0, 0],
      [1, -0.006],
    ]) {
      rings[row][i] = [x, y + drop - 0.006 * angle * angle, z];
      rings[row][17 - i] = [x * 1.02, y + drop - thickness - 0.012 * angle * angle, z + visorLength * Math.cos(angle * 0.82)];
    }
  }
  builder.skin(rings, colorSlot, material, headBone, {
    capStart: 1,
    capEnd: 1,
  });
}

/** головной убор по виду: шапка, кепка, платок, капюшон и другие */
export function addHat(builder: SkinMeshBuilder, person: BodyOptions, isLowDetail: boolean, face: FaceTraits) {
  const hatKind = person.hat;
  const sides = isLowDetail ? 9 : 20;
  const rows = isLowDetail ? 3 : 6;
  const hatSlot = bodyColorSlot.hat;
  if (hatKind == 'beanie' || hatKind == 'pom') {
    addHairShell(builder, face, hatSlot, bodyMaterial.knit, {
      sides,
      r: rows,
      top: 1.838,
      hairlineAt: makeProfile([
        [0, 1.742],
        [60, 1.735],
        [85, 1.7],
        [120, 1.69],
        [180, 1.675],
      ]),
      thicknessAt: (degrees, t: number, angle) => 0.012 + (t < 0.5 ? 0.006 : 0),
    });
    if (!isLowDetail) {
      addHairShell(builder, face, hatSlot, bodyMaterial.knit, {
        sides,
        r: 2,
        top: 1.775,
        hairlineAt: makeProfile([
          [0, 1.738],
          [60, 1.731],
          [85, 1.695],
          [120, 1.685],
          [180, 1.67],
        ]),
        thicknessAt: (degrees, t: number) => (t < 0.1 ? 0.012 : 0.019),
      });
    }
    if (hatKind == 'pom') {
      builder.blob(
        0,
        1.878,
        -0.01,
        0.032,
        0.03,
        0.032,
        bodyColorSlot.light,
        bodyMaterial.fur,
        headBone,
        isLowDetail ? 5 : 9,
        isLowDetail ? 2 : 5,
      );
    }
  } else if (hatKind == 'cap') {
    addHairShell(builder, face, hatSlot, bodyMaterial.plain, {
      sides,
      r: rows,
      top: 1.834,
      hairlineAt: makeProfile([
        [0, 1.752],
        [90, 1.74],
        [180, 1.72],
      ]),
      thicknessAt: (degrees, t: number) => 0.01 + 0.004 * Math.sin(t * Math.PI),
    });
    addCapVisor(builder, 1.752, 0.075, 1.15, hatSlot, bodyMaterial.plain);
  } else if (hatKind == 'kepka') {
    builder.skin(
      [
        makeSuperellipseRing(1.742, 0, -0.004, 0.083, 0.101, sides),
        makeSuperellipseRing(1.752, 0, 0.004, 0.092, 0.112, sides),
        makeSuperellipseRing(1.772, 0, 0.01, 0.102, 0.126, sides),
        makeSuperellipseRing(1.795, 0, 0.004, 0.096, 0.118, sides),
        makeSuperellipseRing(1.814, 0, -0.006, 0.07, 0.085, sides),
        makeSuperellipseRing(1.822, 0, -0.01, 0.03, 0.04, sides),
      ],
      hatSlot,
      bodyMaterial.coat,
      headBone,
      {
        capEnd: 1,
      },
    );
    addCapVisor(builder, 1.752, 0.052, 1, hatSlot, bodyMaterial.coat, 0.012, 0.076);
  } else if (hatKind == 'ushanka') {
    addHairShell(builder, face, hatSlot, bodyMaterial.leather, {
      sides,
      r: rows,
      top: 1.858,
      hairlineAt: () => 1.75,
      thicknessAt: (degrees, t: number) => 0.02 + 0.006 * Math.sin(t * Math.PI),
    });
    addHairShell(builder, face, bodyColorSlot.accessory, bodyMaterial.fur, {
      sides,
      r: 3,
      top: 1.8,
      hairlineAt: makeProfile([
        [0, 1.745],
        [55, 1.74],
        [72, 1.64],
        [118, 1.63],
        [135, 1.68],
        [180, 1.68],
      ]),
      thicknessAt: (degrees, t: number) => 0.024 + 0.006 * Math.sin(t * Math.PI),
    });
  } else if (hatKind == 'platok') {
    addHairShell(builder, face, hatSlot, bodyMaterial.silk, {
      sides,
      r: isLowDetail ? 5 : 10,
      top: 1.832,
      shadeAt: isLowDetail ? 0 : (degrees, t: number, angle: number) => 0.82 + 0.18 * Math.sin(angle * 9 + t * 7),
      hairlineAt: makeProfile([
        [0, 1.776],
        [22, 1.768],
        [40, 1.722],
        [54, 1.652],
        [66, 1.588],
        [80, 1.53],
        [120, 1.45],
        [180, 1.4],
      ]),
      thicknessAt: (degrees, t: number, angle: number) => 0.013 + (isLowDetail ? 0 : 0.003 * Math.sin(angle * 9 + t * 7) * t),
      reshape: (point, y: number, angle: number, degrees: number) => {
        const fallBlend = smoothStep(1.62, 1.46, y);
        const cosAngle = Math.cos(angle);
        const sinAngle = Math.sin(angle);
        return [
          lerp(point[0], sinAngle * (0.078 + 0.055 * smoothStep(90, 180, degrees)), fallBlend),
          point[1],
          lerp(point[2], cosAngle > 0 ? cosAngle * 0.085 + 0.01 : cosAngle * 0.15, fallBlend),
        ];
      },
    });
    if (!isLowDetail) {
      builder.skin(
        [
          [1.572, 0.066, 0.052, 0.012],
          [1.56, 0.07, 0.06, 0.012],
          [1.545, 0.058, 0.052, 0.014],
          [1.535, 0.03, 0.03, 0.03],
        ].map(([y, radiusX, radiusZ, centerZ]) => makeSuperellipseRing(y, 0, centerZ, radiusX, radiusZ, 12)),
        hatSlot,
        bodyMaterial.silk,
        headBone,
        {
          ao: 0.85,
        },
      );
      builder.blob(0, 1.532, 0.066 + 0.012, 0.017, 0.014, 0.013, hatSlot, bodyMaterial.silk, headBone, 7, 4);
      for (const side of [-1, 1]) {
        builder.skin(
          [
            [1.532, 0.008, 0.005, 0.066 + 0.014],
            [1.5, 0.02, 0.005, 0.066 + 0.022],
            [1.462, 0.026, 0.004, 0.066 + 0.045],
            [1.44, 0.006, 0.003, 0.066 + 0.052],
          ].map(([y, radiusX, radiusZ, centerZ], i) => makeSuperellipseRing(y, side * (0.012 + i * 0.012), centerZ, radiusX, radiusZ, 6)),
          hatSlot,
          bodyMaterial.silk,
          torsoBone,
          {
            capEnd: 1,
          },
        );
      }
    }
  } else if (hatKind == 'hood') {
    if (!isLowDetail) {
      addHairShell(builder, face, bodyColorSlot.hair, bodyMaterial.hair, {
        sides: 18,
        r: 4,
        top: 1.823,
        hairlineAt: (degrees: number, angle: number) => shortHairlineHeight(degrees) - 0.004 + 0.005 * Math.sin(angle * 19),
        thicknessAt: (degrees, t: number) => 0.007 * (1 - t * 0.5),
      });
    }
    addHairShell(builder, face, person.hatc ? hatSlot : bodyColorSlot.top, bodyMaterial.tee, {
      sides,
      r: isLowDetail ? 5 : 9,
      top: 1.852,
      hairlineAt: makeProfile([
        [0, 1.8],
        [24, 1.79],
        [40, 1.74],
        [52, 1.66],
        [64, 1.58],
        [76, 1.52],
        [180, 1.44],
      ]),
      thicknessAt: (degrees, t: number, angle: number) => 0.025 + 0.008 * (t > 0.9 ? 1 : 0) + (isLowDetail ? 0 : 0.004 * Math.sin(angle * 5 + t * 8) * t),
      reshape: (point, y: number, angle: number, degrees) => {
        const fallBlend = smoothStep(1.64, 1.47, y);
        const cosAngle = Math.cos(angle);
        const sinAngle = Math.sin(angle);
        return [
          lerp(point[0], sinAngle * 0.105, fallBlend),
          point[1],
          lerp(point[2], cosAngle > 0 ? cosAngle * 0.08 : cosAngle * 0.115, fallBlend),
        ];
      },
    });
  } else if (hatKind == 'beret') {
    builder.skin(
      [
        makeSuperellipseRing(1.762, 0, -0.006, 0.079, 0.094, sides),
        makeSuperellipseRing(1.775, 0.004, -0.006, 0.092, 0.108, sides),
        makeSuperellipseRing(1.8, 0.014, -0.012, 0.116, 0.124, sides),
        makeSuperellipseRing(1.822, 0.018, -0.014, 0.1, 0.108, sides),
        makeSuperellipseRing(1.836, 0.016, -0.014, 0.05, 0.055, sides),
      ],
      hatSlot,
      bodyMaterial.coat,
      headBone,
      {
        capEnd: 1,
      },
    );
  } else if (hatKind == 'panama') {
    builder.skin(
      [
        makeSuperellipseRing(1.755, 0, 0, 0.142, 0.158, sides),
        makeSuperellipseRing(1.768, 0, 0, 0.083, 0.1, sides),
        makeSuperellipseRing(1.8, 0, 0, 0.08, 0.096, sides),
        makeSuperellipseRing(1.838, 0, 0, 0.072, 0.086, sides),
        makeSuperellipseRing(1.845, 0, 0, 0.05, 0.06, sides),
      ],
      hatSlot,
      bodyMaterial.plain,
      headBone,
      {
        capEnd: 1,
      },
    );
  } else if (hatKind == 'brim') {
    builder.skin(
      [
        makeSuperellipseRing(1.756, 0, 0, 0.158, 0.175, sides),
        makeSuperellipseRing(1.762, 0, 0, 0.155, 0.172, sides),
        makeSuperellipseRing(1.768, 0, 0, 0.082, 0.1, sides),
        makeSuperellipseRing(1.8, 0, 0, 0.08, 0.098, sides),
        makeSuperellipseRing(1.85, 0, 0, 0.07, 0.088, sides),
        makeSuperellipseRing(1.862, 0, 0, 0.045, 0.065, sides),
      ],
      hatSlot,
      bodyMaterial.coat,
      headBone,
      {
        capEnd: 1,
      },
    );
    builder.skin(
      [makeSuperellipseRing(1.768, 0, 0, 0.085, 0.103, sides), makeSuperellipseRing(1.788, 0, 0, 0.084, 0.102, sides)],
      bodyColorSlot.accessory,
      bodyMaterial.silk,
      headBone,
    );
  } else if (hatKind == 'police') {
    builder.skin(
      [
        makeSuperellipseRing(1.738, 0, 0, 0.081, 0.1, sides),
        makeSuperellipseRing(1.772, 0, 0, 0.084, 0.102, sides),
        makeSuperellipseRing(1.802, 0, 0.008, 0.124, 0.134, sides),
        makeSuperellipseRing(1.826, 0, 0.004, 0.102, 0.112, sides),
        makeSuperellipseRing(1.836, 0, 0, 0.04, 0.04, sides),
      ],
      hatSlot,
      bodyMaterial.coat,
      headBone,
      {
        capEnd: 1,
      },
    );
    builder.skin(
      [makeSuperellipseRing(1.741, 0, 0, 0.0845, 0.1035, sides), makeSuperellipseRing(1.77, 0, 0, 0.0865, 0.1045, sides)],
      bodyColorSlot.band,
      bodyMaterial.plain,
      headBone,
    );
    addCapVisor(builder, 1.742, 0.05, 1.05, bodyColorSlot.dark, bodyMaterial.gloss, 0.022, 0.074);
    builder.box(0, 1.775, 0.112, 0.024, 0.028, 0.008, bodyColorSlot.stripe, bodyMaterial.gloss, headBone);
  } else if (hatKind == 'top') {
    builder.skin(
      [
        makeSuperellipseRing(1.752, 0, 0, 0.148, 0.16, sides),
        makeSuperellipseRing(1.758, 0, 0, 0.148, 0.16, sides),
        makeSuperellipseRing(1.762, 0, 0, 0.083, 0.1, sides),
        makeSuperellipseRing(1.86, 0, 0, 0.084, 0.1, sides),
        makeSuperellipseRing(1.965, 0, 0, 0.095, 0.11, sides),
        makeSuperellipseRing(1.968, 0, 0, 0.05, 0.05, sides),
      ],
      hatSlot,
      bodyMaterial.plain,
      headBone,
      {
        capEnd: 1,
      },
    );
  } else if (hatKind == 'helmet') {
    addHairShell(builder, face, hatSlot, bodyMaterial.gloss, {
      sides,
      r: rows,
      top: 1.86,
      hairlineAt: makeProfile([
        [0, 1.765],
        [90, 1.72],
        [180, 1.71],
      ]),
      thicknessAt: () => 0.022,
    });
  }
}
