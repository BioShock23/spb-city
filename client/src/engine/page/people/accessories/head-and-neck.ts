import { bodyColorSlot, bodyMaterial, makeSuperellipseRing, smoothStep } from '../mesh-builder.ts';
import { headBone } from '../head.ts';
import { clothThickness } from '../body/cloth.ts';
import { torsoBones } from './shared.ts';
import type { BodyOptions } from '../body/outfit.ts';
import type { SkinMeshBuilder } from '../mesh-builder.ts';

/** очки */
export function addGlasses(builder: SkinMeshBuilder, person: BodyOptions, isLowDetail: boolean, glassesKind: number) {
  const glassesMaterial = glassesKind == 2 ? bodyMaterial.lens : bodyMaterial.gloss;
  for (const side of [-1, 1]) {
    const sides = isLowDetail ? 6 : 12;
    const makeRim = (radius: number) =>
      Array.from(
        {
          length: sides,
        },
        (unused, j) => {
          const angle = (j / sides) * 2 * Math.PI;
          return [
            side * 0.0315 + Math.cos(angle) * radius * 1.12,
            1.6965 + Math.sin(angle) * radius,
            0.099 - 0.004 * Math.cos(angle) * side * Math.cos(angle),
          ];
        },
      );
    const outerRim = makeRim(0.019);
    const innerRim = makeRim(0.0165);
    const shiftRing = (ring: number[][], dz: number) => ring.map((point: number[]) => [point[0], point[1], point[2] + dz]);
    builder.skin(
      [shiftRing(innerRim, -0.0015), shiftRing(outerRim, -0.0015), shiftRing(outerRim, 0.002), shiftRing(innerRim, 0.002)],
      bodyColorSlot.dark,
      bodyMaterial.gloss,
      headBone,
    );
    if (glassesKind == 2) {
      builder.skin([shiftRing(innerRim, 0), shiftRing(makeRim(0.004), 0.001)], bodyColorSlot.dark, bodyMaterial.lens, headBone, {
        capEnd: 1,
      });
    }
    builder.tube(
      [
        [side * 0.051, 1.7, 0.096, 0.002],
        [side * 0.074, 1.7, 0.07, 0.0022],
        [side * 0.079, 1.699, -0.01, 0.0022],
      ],
      bodyColorSlot.dark,
      bodyMaterial.gloss,
      headBone,
      3,
    );
  }
  builder.tube(
    [
      [-0.012, 1.7, 0.1005, 0.0018],
      [0.012, 1.7, 0.1005, 0.0018],
    ],
    bodyColorSlot.dark,
    bodyMaterial.gloss,
    headBone,
    3,
  );
}

/** шарф, второй вид без свисающего конца */
export function addScarf(builder: SkinMeshBuilder, person: BodyOptions, isLowDetail: boolean, scarfKind: number) {
  const thickness = clothThickness[person.wear || 'zip'];
  const pufferShift = thickness > 0.03 ? 0.02 : 0;
  const sides = isLowDetail ? 6 : 14;
  builder.skin(
    [
      [1.478, 0.105, 0.098, -0.004],
      [1.5, 0.112, 0.108, 0],
      [1.525, 0.104, 0.104, 0.004],
      [1.552, 0.094, 0.099, 0.008],
      [1.572, 0.08, 0.088, 0.008],
      [1.565, 0.066, 0.07, 0.006],
    ].map(([y, radiusX, radiusZ, centerZ]) => makeSuperellipseRing(y, 0, centerZ, radiusX, radiusZ, sides)),
    bodyColorSlot.accessory,
    bodyMaterial.knit,
    (point: number[]) => [1, 2, smoothStep(1.5, 1.6, point[1]) * 0.5],
    {
      ao: 0.9,
    },
  );
  if (scarfKind != 2) {
    builder.skin(
      [
        [1.51, 0.045, 0.02, 0.11 + pufferShift],
        [1.4, 0.05, 0.017, 0.155 + pufferShift],
        [1.28, 0.052, 0.014, 0.17 + pufferShift],
        [1.17, 0.054, 0.013, 0.166 + pufferShift],
        [1.14, 0.054, 0.012, 0.16 + pufferShift],
      ].map(([y, radiusX, radiusZ, centerZ]) => makeSuperellipseRing(y, 0.045, centerZ, radiusX, radiusZ, isLowDetail ? 4 : 8, 3)),
      bodyColorSlot.accessory,
      bodyMaterial.knit,
      torsoBones,
      {
        capStart: 1,
        capEnd: 1,
      },
    );
  }
}

/** наушники */
export function addHeadphones(builder: SkinMeshBuilder, person: BodyOptions, isLowDetail: boolean) {
  const nodeCount = isLowDetail ? 6 : 11;
  builder.tube(
    Array.from(
      {
        length: nodeCount,
      },
      (unused, i) => {
        const angle = (i / (nodeCount - 1) - 0.5) * Math.PI * 1.04;
        return [Math.sin(angle) * 0.091, 1.7 + Math.cos(angle) * 0.148, -0.004, 0.0065];
      },
    ),
    bodyColorSlot.accessory,
    bodyMaterial.gloss,
    headBone,
    4,
  );
  for (const side of [-1, 1]) {
    builder.skin(
      [0.068, 0.076, 0.096, 0.102].map((x, i) => {
        const radius = [0.03, 0.036, 0.036, 0.026][i];
        return Array.from(
          {
            length: isLowDetail ? 6 : 10,
          },
          (unused, j) => {
            const angle = (j / (isLowDetail ? 6 : 10)) * 2 * Math.PI;
            return [side * x, 1.692 + Math.cos(angle) * radius, -0.006 + Math.sin(angle) * radius * 0.85];
          },
        );
      }),
      bodyColorSlot.accessory,
      bodyMaterial.gloss,
      headBone,
      {
        capEnd: 1,
      },
    );
  }
}
