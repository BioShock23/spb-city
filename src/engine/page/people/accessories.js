import { bodyColorSlot, bodyMaterial, makeSuperellipseRing, smoothStep } from './mesh-builder.js';
import { headBone } from './head.js';
import { clothThickness, getTorsoEllipse } from './body.js';
import { clampUnit } from '../../shared/math/scalar.js';

export const accessoryOptionIds = {
  glasses: 1,
  scarf: 2,
  phones: 3,
  umbrella: 4,
  phone: 5,
  pack: 6,
  bag: 7,
  camera: 8,
  box: 9,
  cart: 10,
  pram: 11,
  dog: 12,
  hat: 13,
  longh: 14,
  coat: 15,
  stick: 16,
  rod: 17,
};

function getChestSurfaceZ(person, x, y, margin = 0.006) {
  const [halfWidth, halfDepth, centerZ] = getTorsoEllipse(person, y);
  const thickness = clothThickness[person.wear || 'zip'];
  const ratio = Math.min(0.94, Math.abs(x) / (halfWidth + thickness));
  return halfDepth + (centerZ + thickness) * Math.sqrt(1 - ratio * ratio) + margin;
}

function addBackpackStrap(builder, person, x, thickness, colorSlot, material) {
  const strapNode = (spread, y, radius) => [x * spread, y, getChestSurfaceZ(person, x * spread, y), radius];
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

const addAccessory = (builder, person, isLowDetail, key, build) => {
  if (person[key]) {
    builder.optionId = (person.opts && accessoryOptionIds[key]) || 0;
    build(person[key]);
    builder.optionId = 0;
  }
};

/** очки, шарф, сумки, зонт, тележка, коляска, собака, удочка */
export function addAccessories(builder, person, isLowDetail) {
  const torsoBones = [1, 1, 0];
  const rightHandBones = [21, 21, 0];
  const rollingBones = [13, 13, 0];
  const slots = bodyColorSlot;
  const materials = bodyMaterial;
  const thickness = clothThickness[person.wear || 'zip'];
  const pufferShift = thickness > 0.03 ? 0.02 : 0;
  addAccessory(builder, person, isLowDetail, 'glasses', (glassesKind) => {
    const glassesMaterial = glassesKind == 2 ? materials.lens : materials.gloss;
    for (const side of [-1, 1]) {
      const sides = isLowDetail ? 6 : 12;
      const makeRim = (radius) =>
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
      const shiftRing = (ring, dz) => ring.map((point) => [point[0], point[1], point[2] + dz]);
      builder.skin(
        [shiftRing(innerRim, -0.0015), shiftRing(outerRim, -0.0015), shiftRing(outerRim, 0.002), shiftRing(innerRim, 0.002)],
        slots.dark,
        materials.gloss,
        headBone,
      );
      if (glassesKind == 2) {
        builder.skin([shiftRing(innerRim, 0), shiftRing(makeRim(0.004), 0.001)], slots.dark, materials.lens, headBone, {
          capEnd: 1,
        });
      }
      builder.tube(
        [
          [side * 0.051, 1.7, 0.096, 0.002],
          [side * 0.074, 1.7, 0.07, 0.0022],
          [side * 0.079, 1.699, -0.01, 0.0022],
        ],
        slots.dark,
        materials.gloss,
        headBone,
        3,
      );
    }
    builder.tube(
      [
        [-0.012, 1.7, 0.1005, 0.0018],
        [0.012, 1.7, 0.1005, 0.0018],
      ],
      slots.dark,
      materials.gloss,
      headBone,
      3,
    );
  });
  addAccessory(builder, person, isLowDetail, 'scarf', (scarfKind) => {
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
      slots.accessory,
      materials.knit,
      (point) => [1, 2, smoothStep(1.5, 1.6, point[1]) * 0.5],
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
        slots.accessory,
        materials.knit,
        torsoBones,
        {
          capStart: 1,
          capEnd: 1,
        },
      );
    }
  });
  addAccessory(builder, person, isLowDetail, 'phones', () => {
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
      slots.accessory,
      materials.gloss,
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
        slots.accessory,
        materials.gloss,
        headBone,
        {
          capEnd: 1,
        },
      );
    }
  });
  addAccessory(builder, person, isLowDetail, 'pack', () => {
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
      slots.accessory,
      materials.tee,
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
        slots.accessory,
        materials.zip,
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
        slots.dark,
        materials.tee,
        torsoBones,
        4,
      );
      for (const side of [-1, 1]) {
        addBackpackStrap(builder, person, side * 0.125, thickness, slots.accessory, materials.tee);
      }
    }
  });
  addAccessory(builder, person, isLowDetail, 'box', () => {
    const boxZ = -0.36 - thickness;
    builder.box(0, 1, boxZ, 0.44, 0.46, 0.4, slots.accessory, materials.gloss, torsoBones);
    builder.box(0, 1.03, boxZ - 0.2, 0.36, 0.05, 0.012, slots.light, materials.refl, torsoBones);
    builder.box(0, 1.455, boxZ, 0.45, 0.03, 0.41, slots.dark, materials.tee, torsoBones);
    if (!isLowDetail) {
      for (const side of [-1, 1]) {
        addBackpackStrap(builder, person, side * 0.13, thickness, slots.dark, materials.tee);
      }
    }
  });
  addAccessory(builder, person, isLowDetail, 'bag', (bagKind) => {
    const bagX = -0.235 - thickness;
    const bagZ = bagKind == 2 ? 0.02 : 0;
    if (bagKind == 3) {
      builder.skin(
        [
          [0.49, 0.03, 0.17],
          [0.5, 0.04, 0.185],
          [0.75, 0.04, 0.185],
          [0.765, 0.03, 0.17],
        ].map(([y, radiusX, radiusZ]) => makeSuperellipseRing(y, -0.21, 0.018, radiusX, radiusZ, isLowDetail ? 6 : 10, 5)),
        slots.accessory,
        materials.leather,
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
        slots.accessory,
        materials.leather,
        rightHandBones,
        isLowDetail ? 4 : 6,
      );
      return;
    }
    const bagBottomY = bagKind == 2 ? 0.72 : 0.8;
    const halfDepth = bagKind == 2 ? 0.17 : 0.13;
    builder.skin(
      [
        [bagBottomY, 0.03, halfDepth * 0.8],
        [bagBottomY + 0.015, 0.05, halfDepth],
        [bagBottomY + 0.17, 0.045, halfDepth * 0.95],
        [bagBottomY + 0.24, 0.02, halfDepth * 0.7],
      ].map(([y, radiusX, radiusZ]) => makeSuperellipseRing(y, bagX - 0.02, bagZ, radiusX, radiusZ, isLowDetail ? 6 : 12, 3.5)),
      slots.accessory,
      bagKind == 2 ? materials.tee : materials.leather,
      (point) => [0, 1, 0],
      {
        capStart: 1,
        capEnd: 1,
      },
    );
    if (bagKind == 1) {
      const chestZ = 0.135 + thickness;
      const getStrapZ = (y, x, minZ) => {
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
        slots.accessory,
        materials.leather,
        torsoBones,
        4,
      );
    } else {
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
        slots.accessory,
        materials.tee,
        torsoBones,
        4,
      );
    }
  });
  addAccessory(builder, person, isLowDetail, 'camera', (cameraKind) => {
    const cameraZ = getChestSurfaceZ(person, 0, 1.16, 0.026);
    const cameraY = 1.12;
    builder.box(0, cameraY, cameraZ, 0.13, 0.08, 0.05, slots.dark, materials.gloss, torsoBones);
    builder.box(0, cameraY + 0.08, cameraZ, 0.05, 0.022, 0.045, slots.dark, materials.gloss, torsoBones);
    if (!isLowDetail) {
      builder.skin(
        [0.02, 0.035, 0.075, 0.08].map((depth, i) => {
          const radius = [0.03, 0.033, 0.033, 0.026][i];
          return Array.from(
            {
              length: 10,
            },
            (unused, j) => {
              const angle = (j / 10) * 2 * Math.PI;
              return [Math.cos(angle) * radius, cameraY + 0.04 + Math.sin(angle) * radius, cameraZ + depth];
            },
          );
        }),
        slots.dark,
        materials.lens,
        torsoBones,
        {
          capEnd: 1,
        },
      );
      for (const side of [-1, 1]) {
        builder.tube(
          [
            [side * 0.062, cameraY + 0.06, cameraZ, 0.005],
            [side * 0.092, 1.24, getChestSurfaceZ(person, 0.092, 1.24), 0.006],
            [side * 0.094, 1.36, getChestSurfaceZ(person, 0.094, 1.36), 0.006],
            [side * 0.085, 1.455, getChestSurfaceZ(person, 0.085, 1.455), 0.006],
            [side * 0.06, 1.5, -0.03, 0.006],
          ],
          slots.dark,
          materials.tee,
          torsoBones,
          4,
        );
      }
    }
  });
  addAccessory(builder, person, isLowDetail, 'phone', () => {
    const diagonal = Math.SQRT1_2;
    const makePhoneRing = (x, halfLength, halfWidth, pointCount) => {
      const ring = [];
      for (let i = 0; i < pointCount; i++) {
        const angle = ((i + 0.5) / pointCount) * 2 * Math.PI;
        const cosAngle = Math.cos(angle);
        const sinAngle = Math.sin(angle);
        const along = Math.sign(cosAngle) * Math.abs(cosAngle) ** 0.22 * halfLength;
        const across = Math.sign(sinAngle) * Math.abs(sinAngle) ** 0.22 * halfWidth;
        ring.push([x, 0.812 + (across - along) * diagonal, 0.024 + (along + across) * diagonal]);
      }
      return ring;
    };
    const pointCount = isLowDetail ? 4 : 16;
    const phoneX = -0.2015;
    builder.skin(
      isLowDetail
        ? [makePhoneRing(phoneX - 0.005, 0.092, 0.046, 4), makePhoneRing(phoneX + 0.005, 0.092, 0.046, 4)]
        : [
            makePhoneRing(phoneX - 0.0045, 0.074, 0.0345, pointCount),
            makePhoneRing(phoneX - 0.0035, 0.0765, 0.037, pointCount),
            makePhoneRing(phoneX + 0.0035, 0.0765, 0.037, pointCount),
            makePhoneRing(phoneX + 0.0045, 0.075, 0.0355, pointCount),
          ],
      slots.dark,
      materials.plain,
      rightHandBones,
      {
        capStart: 1,
        capEnd: 1,
      },
    );
    builder.skin(
      [makePhoneRing(phoneX + 0.0046, 0.0725, 0.033, pointCount), makePhoneRing(phoneX + 0.0052, 0.072, 0.0325, pointCount)],
      slots.light,
      materials.screen,
      rightHandBones,
      {
        capEnd: 1,
      },
    );
  });
  addAccessory(builder, person, isLowDetail, 'umbrella', () => {
    const sides = isLowDetail ? 8 : 16;
    const getUmbrellaPoint = (radius, z, angle) => [-0.206 + Math.cos(angle) * radius, 0.815 + Math.sin(angle) * radius, 0.02 + z];
    builder.tube(
      [
        [-0.206, 0.815 + 0.028, -0.105, 0.01],
        [-0.206, 0.815 + 0.01, -0.122, 0.011],
        [-0.206, 0.815, -0.1, 0.0115],
        [-0.206, 0.815, 0.075, 0.0115],
        [-0.206, 0.815, 0.09, 0.006],
        [-0.206, 0.815, 1.05, 0.005],
      ],
      slots.dark,
      materials.gloss,
      rightHandBones,
      isLowDetail ? 4 : 6,
    );
    const makeCanopyRing = (radius, z) =>
      Array.from(
        {
          length: sides,
        },
        (unused, j) =>
          getUmbrellaPoint(radius * (isLowDetail || j % 2 ? 1 : 0.975), z - (j % 2 && !isLowDetail ? 0 : 0.012), (j / sides) * 2 * Math.PI),
      );
    builder.skin(
      [
        makeCanopyRing(0.55, 0.8),
        makeCanopyRing(0.5, 0.885),
        makeCanopyRing(0.36, 0.965),
        makeCanopyRing(0.18, 1.005),
        makeCanopyRing(0.02, 1.02),
      ],
      slots.hat,
      materials.umbrella,
      rightHandBones,
    );
  });
  addAccessory(builder, person, isLowDetail, 'stick', () =>
    builder.tube(
      [
        [-0.206, 0.808, -0.052, 0.01],
        [-0.206, 0.816, -0.03, 0.0115],
        [-0.206, 0.816, 0.05, 0.0115],
        [-0.206, 0.8, 0.074, 0.011],
        [-0.206, 0.77, 0.082, 0.0095],
        [-0.206, 0.02, 0.085, 0.009],
      ],
      slots.accessory,
      materials.leather,
      rightHandBones,
      isLowDetail ? 3 : 6,
    ),
  );
  addAccessory(builder, person, isLowDetail, 'cart', () => {
    builder.skin(
      [
        [0.16, 0.15, 0.1],
        [0.18, 0.17, 0.12],
        [0.55, 0.18, 0.125],
        [0.62, 0.16, 0.11],
        [0.645, 0.1, 0.06],
      ].map(([y, radiusX, radiusZ]) =>
        makeSuperellipseRing(y, 0.22, -0.47 + (y - 0.16) * 0.12, radiusX, radiusZ, isLowDetail ? 6 : 12, 3.4),
      ),
      slots.accessory,
      materials.plaid,
      rollingBones,
      {
        capStart: 1,
        capEnd: 1,
      },
    );
    for (const side of [-1, 1]) {
      builder.wheel(
        0.22 + side * 0.19,
        0.085,
        -0.47 - 0.06,
        0.085,
        0.028,
        slots.dark,
        materials.rubber,
        rollingBones,
        isLowDetail ? 6 : 12,
      );
      if (!isLowDetail) {
        builder.tube(
          [
            [0.22 + side * 0.13, 0.12, -0.47 - 0.13, 0.009],
            [0.22 + side * 0.12, 0.74, -0.47 - 0.05, 0.009],
            [0.22 + side * 0.06, 0.885, -0.47 + 0.31, 0.009],
          ],
          slots.light,
          materials.gloss,
          rollingBones,
          4,
        );
      }
    }
    builder.tube(
      [
        [0.22 - 0.08, 0.885, -0.47 + 0.32, 0.011],
        [0.22 + 0.08, 0.885, -0.47 + 0.32, 0.011],
      ],
      slots.dark,
      materials.rubber,
      rollingBones,
      4,
    );
  });
  addAccessory(builder, person, isLowDetail, 'pram', () => {
    const sides = isLowDetail ? 6 : 12;
    builder.skin(
      [
        [0.44, 0.12, 0.27],
        [0.47, 0.17, 0.34],
        [0.62, 0.2, 0.38],
        [0.7, 0.205, 0.39],
      ].map(([y, radiusX, radiusZ]) => makeSuperellipseRing(y, 0, 0.93, radiusX, radiusZ, sides, 3)),
      slots.accessory,
      materials.tee,
      rollingBones,
      {
        capStart: 1,
      },
    );
    builder.skin(
      [
        [0.7, 0.2, 0.36, 0],
        [0.71, 0.19, 0.35, 0],
        [0.735, 0.12, 0.26, 0],
      ].map(([y, radiusX, radiusZ]) => makeSuperellipseRing(y, 0, 0.93, radiusX, radiusZ, sides, 3)),
      slots.light,
      materials.knit,
      rollingBones,
      {
        capEnd: 1,
      },
    );
    {
      const hoodRings = [];
      for (let i = 0; i <= (isLowDetail ? 2 : 5); i++) {
        const tilt = (i / (isLowDetail ? 2 : 5)) * 1.5;
        const ring = [];
        for (let j = 0; j < (isLowDetail ? 5 : 9); j++) {
          const angle = (j / ((isLowDetail ? 5 : 9) - 1) - 0.5) * Math.PI;
          ring.push([
            Math.sin(angle) * 0.207,
            0.7 + Math.cos(angle) * 0.27 * Math.cos(tilt * 0.5 + 0.1) + 0,
            0.93 + 0.1 + tilt * 0.2 * Math.cos(angle) + 0.02,
          ]);
        }
        for (let j = ring.length - 2; j > 0; j--) {
          ring.push([ring[j][0] * 0.93, ring[j][1] - 0.012, ring[j][2]]);
        }
        hoodRings.push(ring);
      }
      builder.skin(hoodRings, slots.accessory, materials.tee, rollingBones, {
        capEnd: 1,
      });
    }
    for (const side of [-1, 1]) {
      for (const z of [-0.27, 0.27]) {
        builder.wheel(side * 0.21, 0.115, 0.93 + z, 0.115, 0.035, slots.dark, materials.rubber, rollingBones, isLowDetail ? 6 : 12);
      }
      if (!isLowDetail) {
        builder.tube(
          [
            [side * 0.19, 0.14, 0.93 + 0.27, 0.01],
            [side * 0.17, 0.46, 0.93 - 0.1, 0.01],
            [side * 0.17, 1, 0.93 - 0.55, 0.011],
          ],
          slots.light,
          materials.gloss,
          rollingBones,
          4,
        );
        builder.tube(
          [
            [side * 0.19, 0.14, 0.93 - 0.27, 0.01],
            [side * 0.17, 0.46, 0.93 + 0.1, 0.01],
          ],
          slots.light,
          materials.gloss,
          rollingBones,
          4,
        );
      }
    }
    builder.tube(
      [
        [-0.17, 1, 0.93 - 0.55, 0.014],
        [0.17, 1, 0.93 - 0.55, 0.014],
      ],
      slots.dark,
      materials.rubber,
      rollingBones,
      5,
    );
  });
  addAccessory(builder, person, isLowDetail, 'dog', (dogKind) => addDog(builder, -0.62, 0.42, isLowDetail, dogKind));
  addAccessory(builder, person, isLowDetail, 'rod', () => {
    builder.tube(
      [
        [-0.206, 0.815, -0.25, 0.012],
        [-0.206, 0.815, 0.25, 0.011],
        [-0.206, 0.885, 1.6, 0.006],
        [-0.206, 0.965, 3.2, 0.0025],
      ],
      slots.dark,
      materials.gloss,
      rightHandBones,
      4,
    );
    builder.wheel(-0.206, 0.775, 0.12, 0.03, 0.03, slots.light, materials.gloss, rightHandBones, 8);
  });
}

/** собака на поводке рядом с человеком */
function addDog(builder, x, z, isLowDetail, dogKind) {
  const coatSlot = bodyColorSlot.hat;
  const sides = isLowDetail ? 5 : 9;
  const bodyBones = [14, 14, 0];
  const headBones = [15, 15, 0];
  const furMaterial = bodyMaterial.fur;
  const isSmall = dogKind == 2;
  const bodyHeight = isSmall ? 0.21 : 0.4;
  const halfLength = 0.27;
  const girth = isSmall ? 0.075 : 0.1;
  const makeRing = (dz, y, radiusX, radiusY) =>
    Array.from(
      {
        length: sides,
      },
      (unused, j) => {
        const angle = (j / sides) * 2 * Math.PI;
        return [x + Math.cos(angle) * radiusX, y + Math.sin(angle) * radiusY, z + dz];
      },
    );
  builder.skin(
    [
      makeRing(-halfLength - 0.06, bodyHeight + 0.01, girth * 0.4, girth * 0.45),
      makeRing(-halfLength, bodyHeight, girth * 0.85, girth * 0.9),
      makeRing(-0.05, bodyHeight, girth * 0.95, girth * 0.95),
      makeRing(halfLength * 0.6, bodyHeight - 0.01, girth * 1.05, girth * 1.2),
      makeRing(halfLength, bodyHeight + 0.02, girth * 0.8, girth * 0.95),
      makeRing(halfLength + 0.07, bodyHeight + 0.06, girth * 0.55, girth * 0.65),
    ],
    coatSlot,
    furMaterial,
    bodyBones,
    {
      capStart: 1,
      capEnd: 1,
    },
  );
  builder.skin(
    [
      makeRing(halfLength + 0.02, bodyHeight + 0.09, girth * 0.55, girth * 0.6),
      makeRing(halfLength + 0.08, bodyHeight + 0.17, girth * 0.6, girth * 0.65),
      makeRing(halfLength + 0.15, bodyHeight + 0.19, girth * 0.62, girth * 0.62),
      makeRing(halfLength + 0.2, bodyHeight + 0.17, girth * 0.4, girth * 0.4),
      makeRing(halfLength + 0.29, bodyHeight + 0.15, girth * 0.28, girth * 0.27),
      makeRing(halfLength + 0.31, bodyHeight + 0.15, girth * 0.12, girth * 0.12),
    ],
    coatSlot,
    furMaterial,
    headBones,
    {
      capStart: 1,
      capEnd: 1,
    },
  );
  builder.blob(x, bodyHeight + 0.165, z + halfLength + 0.312, 0.014, 0.012, 0.01, bodyColorSlot.dark, bodyMaterial.gloss, headBones, 5, 3);
  for (const side of [-1, 1]) {
    builder.blob(
      x + side * girth * 0.55,
      bodyHeight + 0.2,
      z + halfLength + 0.12,
      0.012,
      0.05,
      0.028,
      coatSlot,
      furMaterial,
      headBones,
      5,
      3,
      0.8,
    );
    if (!isLowDetail) {
      builder.blob(
        x + side * girth * 0.32,
        bodyHeight + 0.2,
        z + halfLength + 0.2,
        0.008,
        0.008,
        0.006,
        bodyColorSlot.dark,
        bodyMaterial.gloss,
        headBones,
        5,
        3,
      );
    }
    for (const [legZ, legBone] of [
      [halfLength * 0.72, side > 0 ? 16 : 17],
      [-halfLength * 0.85, side > 0 ? 18 : 19],
    ]) {
      builder.tube(
        [
          [x + side * girth * 0.6, bodyHeight - 0.02, z + legZ, 0.036],
          [x + side * girth * 0.6, bodyHeight * 0.5, z + legZ - (legZ < 0 ? 0.02 : 0), 0.022],
          [x + side * girth * 0.6, 0.03, z + legZ, 0.017],
          [x + side * girth * 0.6, 0.012, z + legZ + 0.03, 0.018],
        ],
        coatSlot,
        furMaterial,
        [14, legBone, 1],
        isLowDetail ? 3 : 6,
      );
    }
  }
  builder.tube(
    [
      [x, bodyHeight + 0.05, z - halfLength - 0.04, 0.022],
      [x, bodyHeight + 0.14, z - halfLength - 0.12, 0.026],
      [x, bodyHeight + 0.24, z - halfLength - 0.13, 0.022],
      [x, bodyHeight + 0.29, z - halfLength - 0.09, 0.006],
    ],
    coatSlot,
    furMaterial,
    bodyBones,
    isLowDetail ? 3 : 6,
  );
  builder.tube(
    [
      [x, bodyHeight + 0.12, z + halfLength + 0.02, 0.052],
      [x, bodyHeight + 0.15, z + halfLength + 0.04, 0.052],
    ],
    bodyColorSlot.accessory,
    bodyMaterial.leather,
    headBones,
    8,
  );
  builder.tube(
    [
      [x, bodyHeight + 0.18, z + halfLength + 0, 0.004],
      [x + 0.1, 0.58, z - 0.02, 0.004],
      [-0.206, 0.815, 0.03, 0.004],
    ],
    bodyColorSlot.accessory,
    bodyMaterial.leather,
    (point) => [14, 21, clampUnit((point[0] - x) / 0.36)],
    3,
  );
}
