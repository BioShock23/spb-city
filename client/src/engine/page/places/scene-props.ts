import { DEGREE, addSphereShape, addTubePath, ellipseRing, linearColor } from './scene-kit.ts';
import type { PersonSpec, Stage } from './scene-engine/stage.ts';
import type { Placement } from './scene-engine/mesh-buffers.ts';
import type { PropShape } from '../../shared/geometry/prop-shape.ts';
import type { Scene } from './scene-engine.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { ColorLike } from '../people/pose.ts';

/** место зверя: масштаб один на все оси */
export interface BeastPlace extends Placement {
  scale?: number;
}

/** кошка сидя или стоя: тело, голова, хвост */
export const createCat = (
  kit: Stage,
  placement: BeastPlace,
  furColor: ColorLike = '#c8702a',
  { stand: isStanding, belly: bellyColor = '#efe2cc' }: { stand?: Flag; belly?: ColorLike } = {},
) => {
  const fur = linearColor(furColor);
  const belly = linearColor(bellyColor);
  const black = [0.02, 0.02, 0.02, 0.1];
  const eyeColor = [0.55, 0.7, 0.08, 0.1];
  const body = kit.bone(placement);
  const head = kit.bone();
  const tail = kit.bone();
  if (isStanding) {
    kit.mesh(
      {
        bone: body,
      },
      (bodyShape: PropShape) => {
        bodyShape.loft(
          [
            [-0.3, 0.1],
            [-0.27, 0.14],
            [0, 0.13],
            [0.2, 0.13],
            [0.27, 0.09],
          ].map(([z, radius], ringIndex) => {
            const ring = [];
            for (let i = 0; i < 10; i++) {
              const angle = (i / 10) * 2 * Math.PI;
              ring.push([Math.cos(angle) * radius, 0.36 + Math.sin(angle) * radius * (ringIndex == 0 ? 0.7 : 1), z]);
            }
            return ring;
          }),
          fur,
          1,
        );
        addSphereShape(bodyShape, 0, 0.44, 0.25, 0.1, fur, 8);
        for (const legX of [-0.07, 0.07]) {
          for (const legZ of [-0.21, 0.17]) {
            bodyShape.cylinder(
              legX,
              0,
              legZ,
              [
                [0.035, 0],
                [0.03, 0.06],
                [0.035, 0.32],
              ],
              fur,
              6,
            );
          }
        }
      },
    );
  } else {
    kit.mesh(
      {
        bone: body,
      },
      (sitShape: PropShape) => {
        sitShape.cylinder(
          0,
          0,
          -0.04,
          [
            [0.17, 0],
            [0.2, 0.08],
            [0.185, 0.22],
            [0.14, 0.4],
            [0.09, 0.52],
            [0, 0.56],
          ],
          fur,
          12,
          0.95,
          1.15,
        );
        addSphereShape(sitShape, 0, 0.27, 0.09, 0.1, belly, 8, 1.5);
        for (const side of [-1, 1]) {
          sitShape.cylinder(
            side * 0.07,
            0,
            0.17,
            [
              [0.035, 0],
              [0.034, 0.3],
            ],
            fur,
            6,
          );
          addSphereShape(sitShape, side * 0.07, 0.03, 0.2, 0.045, belly, 6);
        }
      },
    );
  }
  kit.mesh(
    {
      bone: head,
    },
    (headShape: PropShape) => {
      addSphereShape(headShape, 0, 0.1, 0, 0.125, fur, 10, 0.92, 1.08);
      addSphereShape(headShape, 0, 0.06, 0.1, 0.05, belly, 6, 0.8, 1.3);
      for (const side2 of [-1, 1]) {
        headShape.cylinder(
          side2 * 0.075,
          0.18,
          0,
          [
            [0.05, 0],
            [0, 0.11],
          ],
          fur,
          4,
        );
        addSphereShape(headShape, side2 * 0.05, 0.12, 0.1, 0.027, eyeColor, 6);
        addSphereShape(headShape, side2 * 0.05, 0.12, 0.122, 0.012, black, 5);
      }
      headShape.box(0, 0.075, 0.145, 0.02, 0.015, 0.012, [0.5, 0.12, 0.12, 0]);
    },
  );
  kit.mesh(
    {
      bone: tail,
    },
    (tailShape: PropShape) =>
      addTubePath(
        tailShape,
        [
          [0, 0, 0],
          [0, 0.05, -0.12],
          [0, 0.16, -0.2],
          [0, 0.3, -0.2],
          [0, 0.4, -0.14],
        ],
        [0.04, 0.04, 0.038, 0.035, 0.02],
        fur,
      ),
  );
  const cat = {
    b: body,
    headBone: head,
    tailBone: tail,
    placement: {
      ...placement,
    } as BeastPlace,
    stand: isStanding,
    set(nextPlacement: BeastPlace = {}, headTurn = 0, tailTurn = 0, headPitch = 0) {
      Object.assign(cat.placement, nextPlacement);
      const { x = 0, y = 0, z: z2 = 0, a: yaw = 0, scale = 1 } = cat.placement;
      const yawRadians = yaw * DEGREE;
      const localPoint = (px: number, py: number, pz: number) => ({
        x: x + (px * Math.cos(yawRadians) + pz * Math.sin(yawRadians) * 1) * scale,
        y: y + py * scale,
        z: z2 + (pz * Math.cos(yawRadians) - px * Math.sin(yawRadians)) * scale,
        scale,
      });
      body.set({
        x,
        y,
        z: z2,
        a: -yaw,
        scale,
      });
      head.set({
        ...localPoint(0, isStanding ? 0.42 : 0.48, isStanding ? 0.3 : 0.04),
        a: -yaw - headTurn,
        pitch: -headPitch,
      });
      tail.set({
        ...localPoint(0, isStanding ? 0.4 : 0.05, isStanding ? -0.27 : -0.2),
        a: -yaw - tailTurn,
      });
      return cat;
    },
  };
  return cat.set();
};

export const addCapWithHair = (builder: PropShape, hairColor = '#6b4a30') => {
  const hair = linearColor(hairColor);
  const cap = linearColor('#2c2a2a');
  builder.loft(
    [ellipseRing(1.72, 0, 0, 0.1, 0.118), ellipseRing(1.8, 0, 0, 0.108, 0.125), ellipseRing(1.88, 0, -0.01, 0.08, 0.095)],
    cap,
    1,
  );
  builder.box(0, 1.74, 0.115, 0.17, 0.09, 0.03, hair);
  for (const side of [-1, 1]) {
    builder.box(side * 0.108, 1.6, 0, 0.035, 0.2, 0.09, hair);
  }
};

export const addBroom = (builder: PropShape, baseY = 0) => {
  builder.cylinder(
    0,
    baseY,
    0,
    [
      [0.016, 0],
      [0.016, 1.35],
    ],
    linearColor('#8a6a42'),
    6,
  );
  builder.cylinder(
    0,
    baseY - 0.4,
    0,
    [
      [0.13, 0],
      [0.05, 0.36],
      [0.02, 0.45],
    ],
    linearColor('#a98a3c'),
    8,
  );
};

export const addChair = (builder: PropShape, woodColor = '#5a3a22', x = 0, z = 0) => {
  const wood = linearColor(woodColor);
  builder.box(x, 0.42, z, 0.42, 0.04, 0.42, wood);
  for (const sideX of [-1, 1]) {
    for (const sideZ of [-1, 1]) {
      builder.box(x + sideX * 0.18, 0, z + sideZ * 0.18, 0.035, 0.42, 0.035, wood);
    }
  }
  for (const postSide of [-1, 1]) {
    builder.box(x + postSide * 0.18, 0.46, z - 0.19, 0.035, 0.5, 0.03, wood);
  }
  builder.box(x, 0.78, z - 0.19, 0.36, 0.14, 0.025, wood);
};

/** гитара с грифом */
export const addGuitar = (builder: PropShape, woodColor = '#b5712c') => {
  const wood = linearColor(woodColor, 0.1);
  const dark = linearColor('#2a1a10');
  builder.loft(
    [[-0.03], [0.03]].map(([z]) => {
      const ring = [];
      for (let i = 0; i < 16; i++) {
        const angle = (i / 16) * 2 * Math.PI;
        const radius = 0.19 + 0.03 * Math.cos(2 * angle) * 1 - (Math.abs(Math.cos(angle)) < 0.4 ? 0.045 : 0);
        ring.push([Math.cos(angle) * radius * 1.25, Math.sin(angle) * radius * (Math.cos(angle) > 0 ? 0.88 : 1.08), z]);
      }
      return ring;
    }),
    wood,
    1,
  );
  builder.box(0, -0.05, 0.033, 0.1, 0.1, 0.004, dark);
  builder.box(0.5, -0.025, 0.01, 0.62, 0.05, 0.03, dark);
  builder.box(0.85, -0.04, 0.01, 0.16, 0.08, 0.03, wood);
  builder.box(-0.13, -0.05, 0.035, 0.02, 0.1, 0.01, dark);
};

/** готовит сценки: мужчинам флаг, считает точку камеры */
export const prepareScenes = (scenes: Scene[]) =>
  scenes.map((scene) => {
    const originalBuild = scene.build;
    scene.build = (kit: Stage) =>
      originalBuild(
        Object.create(kit, {
          man: {
            value: (manOptions: PersonSpec) =>
              kit.man({
                ...manOptions,
                yawSign: -1,
              }),
          },
        }),
      );
    if (!scene.cameraView) {
      return scene;
    }
    const yaw = (scene.yaw || 0) * DEGREE;
    const cosYaw = -Math.cos(yaw);
    const sinYaw = Math.sin(yaw);
    const toWorld = (localX: number, localZ: number) => [scene.x + localX * cosYaw + localZ * sinYaw, scene.y + localX * sinYaw - localZ * cosYaw];
    const [camX, camZ, lookX = 0, lookZ = -1, camHeight = 2] = scene.cameraView;
    const camPoint = toWorld(camX, camZ);
    const lookPoint = toWorld(lookX, lookZ);
    scene.from = [camPoint[0], camPoint[1], Math.atan2(lookPoint[0] - camPoint[0], lookPoint[1] - camPoint[1]) / DEGREE, camHeight];
    return scene;
  });

/** лошадь с гривой, шеей и ногами, умеет вздыбиться */
export const createHorse = (kit: Stage, placement: BeastPlace, coatColor = '#6a4630', maneColor = '#1c1512', material = 0) => {
  const coat = linearColor(coatColor, material);
  const mane = linearColor(maneColor, material);
  const body = kit.bone(placement);
  const neck = kit.bone();
  const legs = [0, 1, 2, 3].map(() => kit.bone());
  const bodyRing = (z: number, y: number, radiusX: number, radiusY: number) => {
    const ring = [];
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * 2 * Math.PI;
      ring.push([Math.cos(angle) * radiusX, y + Math.sin(angle) * radiusY, z]);
    }
    return ring;
  };
  kit.mesh(
    {
      bone: body,
    },
    (bodyShape: PropShape) => {
      bodyShape.loft(
        [
          bodyRing(-0.88, 1.27, 0.07, 0.1),
          bodyRing(-0.78, 1.27, 0.2, 0.22),
          bodyRing(-0.56, 1.27, 0.26, 0.27),
          bodyRing(-0.28, 1.27, 0.235, 0.235),
          bodyRing(0.02, 1.23, 0.235, 0.25),
          bodyRing(0.32, 1.2, 0.245, 0.3),
          bodyRing(0.55, 1.24, 0.22, 0.31),
          bodyRing(0.72, 1.33, 0.14, 0.2),
        ],
        coat,
        1,
      );
      addTubePath(
        bodyShape,
        [
          [0, 1.44, -0.82],
          [0, 1.42, -0.98],
          [0, 1.18, -1.1],
          [0.02, 0.85, -1.12],
          [0.05, 0.55, -1.04],
        ],
        [0.04, 0.07, 0.1, 0.085, 0.015],
        mane,
        7,
      );
    },
  );
  kit.mesh(
    {
      bone: neck,
    },
    (neckShape: PropShape) => {
      addTubePath(
        neckShape,
        [
          [0, -0.16, -0.14],
          [0, 0.1, 0.02],
          [0, 0.38, 0.16],
          [0, 0.62, 0.26],
          [0, 0.7, 0.34],
        ],
        [0.21, 0.165, 0.125, 0.105, 0.09],
        coat,
        10,
      );
      addTubePath(
        neckShape,
        [
          [0, 0.7, 0.24],
          [0, 0.68, 0.36],
          [0, 0.58, 0.52],
          [0, 0.47, 0.7],
          [0, 0.42, 0.82],
        ],
        [0.08, 0.125, 0.095, 0.065, 0.06],
        coat,
        10,
      );
      for (const side of [-1, 1]) {
        neckShape.cylinder(
          side * 0.06,
          0.74,
          0.26,
          [
            [0.04, 0],
            [0, 0.14],
          ],
          coat,
          5,
        );
        addSphereShape(neckShape, side * 0.12, 0.64, 0.44, 0.028, [0.01, 0.01, 0.01, 0.1], 6);
        addSphereShape(neckShape, side * 0.05, 0.45, 0.88, 0.02, mane, 5);
      }
      addTubePath(
        neckShape,
        [
          [0, 0, -0.24],
          [0, 0.3, -0.02],
          [0, 0.58, 0.13],
          [0, 0.78, 0.24],
          [0, 0.8, 0.36],
          [0.02, 0.68, 0.47],
        ],
        [0.03, 0.05, 0.055, 0.05, 0.045, 0.015],
        mane,
        6,
      );
      for (let tuft = 0; tuft < 7; tuft++) {
        const share = tuft / 6;
        const tuftY = 0.06 + share * 0.68;
        const tuftZ = -0.2 + share * 0.4;
        addTubePath(
          neckShape,
          [
            [0.02, tuftY + 0.05, tuftZ],
            [0.13 - 0.03 * share, tuftY - 0.06, tuftZ + 0.04],
            [0.17 - 0.05 * share, tuftY - 0.24, tuftZ + 0.03 + 0.03 * (tuft % 2)],
          ],
          [0.045, 0.05, 0.01],
          mane,
          5,
        );
      }
    },
  );
  legs.forEach((legBone, legIndex) =>
    kit.mesh(
      {
        bone: legBone,
      },
      (legShape: PropShape) => {
        if (legIndex < 2) {
          addTubePath(
            legShape,
            [
              [0, 0.16, -0.02],
              [0, -0.08, -0.01],
              [0, -0.4, 0.015],
              [0, -0.47, 0.02],
              [0, -0.54, 0.01],
              [0, -0.84, 0],
              [0, -0.9, 0.015],
            ],
            [0.12, 0.088, 0.05, 0.056, 0.037, 0.033, 0.045],
            coat,
            8,
          );
        } else {
          addTubePath(
            legShape,
            [
              [0, 0.2, 0.02],
              [0, -0.02, 0.07],
              [0, -0.24, 0],
              [0, -0.43, -0.1],
              [0, -0.52, -0.1],
              [0, -0.84, -0.03],
              [0, -0.9, -0.01],
            ],
            [0.17, 0.135, 0.075, 0.055, 0.042, 0.035, 0.045],
            coat,
            8,
          );
        }
        legShape.cylinder(
          0,
          -1,
          legIndex < 2 ? 0.02 : 0,
          [
            [0.075, 0],
            [0.055, 0.1],
            [0.045, 0.13],
          ],
          mane,
          8,
        );
      },
    ),
  );
  return {
    b: body,
    neckBone: neck,
    legBones: legs,
    placement: {
      ...placement,
    } as BeastPlace,
    set(nextPlacement: BeastPlace = {}, neckPitch = 0, gaitPhase: number | null = null, rearAngle = 0) {
      Object.assign(this.placement, nextPlacement);
      const { x = 0, y: y2 = 0, z: z2 = 0, a: yaw = 0, scale = 1 } = this.placement;
      const yawRadians = yaw * DEGREE;
      const rearRadians = rearAngle * DEGREE;
      const localPoint = (px: number, py: number, pz: number) => {
        const rearedY = 1 + (py - 1) * Math.cos(rearRadians) + (pz + 0.6) * Math.sin(rearRadians);
        const rearedZ = -0.6 + (pz + 0.6) * Math.cos(rearRadians) - (py - 1) * Math.sin(rearRadians);
        return {
          x: x + (px * Math.cos(yawRadians) + rearedZ * Math.sin(yawRadians)) * scale,
          y: y2 + rearedY * scale,
          z: z2 + (rearedZ * Math.cos(yawRadians) - px * Math.sin(yawRadians)) * scale,
          a: -yaw,
          scale,
        };
      };
      body.set({
        ...localPoint(0, 0, 0),
        pitch: -rearAngle,
      });
      neck.set({
        ...localPoint(0, 1.38, 0.62),
        pitch: neckPitch - rearAngle * 0.6,
      });
      legs.forEach((leg, legNumber) => {
        const isFront = legNumber < 2;
        leg.set({
          ...localPoint(legNumber % 2 ? 0.16 : -0.16, 1.02, isFront ? 0.5 : -0.55),
          pitch:
            gaitPhase === null
              ? isFront
                ? -rearAngle * 1.4
                : 0
              : Math.sin((gaitPhase + (legNumber == 0 || legNumber == 3 ? 0 : 0.5)) * 2 * Math.PI) * 24,
        });
      });
    },
  };
};
