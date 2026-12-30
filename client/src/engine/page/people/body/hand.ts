import { bodyColorSlot, bodyMaterial, makeSuperellipseRing } from '../mesh-builder.ts';
import type { BodyOptions } from './outfit.ts';
import type { SkinMeshBuilder } from '../mesh-builder.ts';

const handPoses = [
  {
    a: [
      [16, 26, 20],
      [20, 30, 22],
      [24, 34, 24],
      [30, 38, 26],
    ],
    thumb: [
      [0.02, 0.026],
      [0.027, 0.05],
      [0.03, 0.08],
      [0.026, 0.104],
    ],
  },
  {
    a: [
      [62, 88, 46],
      [66, 90, 48],
      [68, 92, 48],
      [70, 94, 48],
    ],
    thumb: [
      [0.02, 0.024],
      [0.034, 0.04],
      [0.05, 0.036],
      [0.058, 0.02],
    ],
  },
  {
    a: [
      [7, 15, 20],
      [5, 12, 24],
      [4, 14, 34],
      [5, 22, 46],
    ],
    thumb: [
      [0.022, 0.028],
      [0.032, 0.044],
      [0.04, 0.058],
      [0.04, 0.08],
    ],
  },
  {
    a: [
      [3, 5, 4],
      [60, 92, 50],
      [66, 94, 50],
      [70, 94, 48],
    ],
    thumb: [
      [0.02, 0.024],
      [0.034, 0.04],
      [0.05, 0.036],
      [0.056, 0.018],
    ],
  },
];

export const handOptionIds = {
  R0: 18,
  R1: 19,
  R2: 20,
  L0: 21,
  L1: 22,
  R3: 23,
};

/** общее для частей кисти: где она, чем покрыта, к какой кости привязана */
const describeHand = (side: number, person: BodyOptions) => {
  const handBone = side > 0 ? 20 : 21;
  const bones = [handBone, handBone, 0];
  const colorSlot = person.glove ? bodyColorSlot.glove : bodyColorSlot.skin;
  const material = person.glove ? bodyMaterial.knit : bodyMaterial.skin;
  const x = side * 0.232;
  const handScale = (person.isFemale ? 0.86 : 0.97) * (person.glove ? 1.14 : 1);
  return { side, bones, colorSlot, material, x, handScale };
};

type Hand = ReturnType<typeof describeHand>;

/** кисть издалека: сжатая или раскрытая, без пальцев */
function addSimpleHand(builder: SkinMeshBuilder, side: number, person: BodyOptions) {
  const { bones, colorSlot, material, x } = describeHand(side, person);
  if (person[side > 0 ? 'leftHandPose' : 'rightHandPose'] == 1) {
    builder.skin(
      [
        makeSuperellipseRing(0.93, x, 0.007, 0.021, 0.026, 5),
        makeSuperellipseRing(0.86, x, 0.013, 0.018, 0.041, 5),
        makeSuperellipseRing(0.81, x - side * 0.014, 0.016, 0.026, 0.04, 5),
        makeSuperellipseRing(0.775, x - side * 0.026, 0.018, 0.02, 0.034, 5),
      ],
      colorSlot,
      material,
      bones,
      {
        capEnd: 1,
      },
    );
    return;
  }
  builder.skin(
    [
      makeSuperellipseRing(0.93, x, 0.007, 0.021, 0.026, 5),
      makeSuperellipseRing(0.86, x, 0.013, 0.017, 0.04, 5),
      makeSuperellipseRing(0.8, x - side * 0.004, 0.016, 0.013, 0.038, 5),
      makeSuperellipseRing(0.735, x - side * 0.03, 0.018, 0.008, 0.026, 5),
    ],
    colorSlot,
    material,
    bones,
    {
      capEnd: 1,
    },
  );
}

function addPalm(builder: SkinMeshBuilder, hand: Hand) {
  const { side, bones, colorSlot, material, x, handScale } = hand;
  builder.skin(
    [
      makeSuperellipseRing(0.945, side * 0.231, 0.005, 0.0225 * handScale, 0.0265 * handScale, 10),
      makeSuperellipseRing(0.915, side * 0.231, 0.006, 0.0205 * handScale, 0.0265 * handScale, 10),
      makeSuperellipseRing(0.888, x, 0.01, 0.0205 * handScale, 0.032 * handScale, 10),
      makeSuperellipseRing(0.86, x, 0.014, 0.0185 * handScale, 0.0395 * handScale, 10),
      makeSuperellipseRing(0.835, x, 0.015, 0.016 * handScale, 0.042 * handScale, 10),
      makeSuperellipseRing(0.818, x - side * 0.001, 0.016, 0.0125 * handScale, 0.041 * handScale, 10),
    ],
    colorSlot,
    material,
    bones,
    {
      capEnd: 1,
    },
  );
  builder.blob(
    x - side * 0.012 * handScale,
    0.868,
    0.034 * handScale,
    0.0115 * handScale,
    0.027 * handScale,
    0.0165 * handScale,
    colorSlot,
    material,
    bones,
    7,
    4,
  );
}

/** пальцы в одной из поз handPoses; option помечает вершины, чтобы толпа выбирала позу без новой сетки */
function addPosedHand(builder: SkinMeshBuilder, hand: Hand, poseIndex: number, option: number) {
  const { side, bones, colorSlot, material, x, handScale } = hand;
  const previousOption = builder.optionId;
  builder.optionId = option;
  const pose = handPoses[poseIndex];
  [
    [0.0455, 0.073, 0.0092, 0.829],
    [0.0245, 0.081, 0.0095, 0.826],
    [0.004, 0.075, 0.0091, 0.828],
    [-0.015, 0.06, 0.008, 0.834],
  ].forEach(([z, fingerLength, radius, y], fingerIndex) => {
    const bends = pose.a[fingerIndex];
    const path = [[x, y + 0.012, z, radius * handScale]];
    let x2 = x;
    let y2 = y - 0.004;
    let angle = 0;
    path.push([x2, y2, z, radius * 1.04 * handScale]);
    [0.46, 0.3, 0.24].forEach((segmentShare, joint) => {
      angle += (bends[joint] * Math.PI) / 180;
      const steps = joint == 2 ? 1 : 2;
      for (let k = 1; k <= steps; k++) {
        x2 -= (side * Math.sin(angle) * fingerLength * segmentShare * handScale) / steps;
        y2 -= (Math.cos(angle) * fingerLength * segmentShare * handScale) / steps;
        path.push([
          x2,
          y2,
          z + (poseIndex == 0 ? ((0.012 - z) * 0.1 * (joint + 1)) / 3 : 0),
          radius * [0.97, 0.9, 0.74][joint] * handScale,
        ]);
      }
    });
    path.push([x2 - side * Math.sin(angle) * 0.004, y2 - Math.cos(angle) * 0.004, path[path.length - 1][2], radius * 0.4 * handScale]);
    builder.tube(path, colorSlot, material, bones, 6);
  });
  const thumb = pose.thumb;
  builder.tube(
    [
      [x - side * 0.004, 0.886, 0.026, 0.0105 * handScale],
      [x - side * thumb[0][0] * 0.7, 0.866, 0.022 + thumb[0][1], 0.0122 * handScale],
      [x - side * thumb[1][0], 0.846 - (poseIndex == 2 ? -0.004 : 0), 0.022 + thumb[1][1] * 0.9, 0.0108 * handScale],
      [
        x - side * thumb[2][0],
        poseIndex == 1 ? 0.822 : poseIndex == 3 ? 0.828 : poseIndex == 2 ? 0.842 : 0.822,
        poseIndex == 0 ? 0.066 : poseIndex == 2 ? 0.046 : thumb[2][1] + 0.012,
        0.0094 * handScale,
      ],
      [
        x - side * thumb[3][0],
        poseIndex == 1 ? 0.806 : poseIndex == 3 ? 0.812 : poseIndex == 2 ? 0.826 : 0.802,
        poseIndex == 0 ? 0.068 : poseIndex == 2 ? 0.03 : thumb[3][1],
        0.005 * handScale,
      ],
    ],
    colorSlot,
    material,
    bones,
    6,
  );
  builder.optionId = previousOption;
}

/** кисть или варежка с пальцами в нужной позе */
export function addHand(builder: SkinMeshBuilder, side: number, person: BodyOptions, isLowDetail: boolean) {
  if (isLowDetail) {
    addSimpleHand(builder, side, person);
    return;
  }
  const hand = describeHand(side, person);
  addPalm(builder, hand);
  const sideLetter = side > 0 ? 'L' : 'R';
  if (person.opts) {
    addPosedHand(builder, hand, 0, handOptionIds[(sideLetter + 0) as 'R0']);
    addPosedHand(builder, hand, 1, handOptionIds[(sideLetter + 1) as 'R1']);
    if (side < 0) {
      addPosedHand(builder, hand, 2, handOptionIds.R2);
      addPosedHand(builder, hand, 3, handOptionIds.R3);
    }
  } else {
    addPosedHand(
      builder,
      hand,
      person[side > 0 ? 'leftHandPose' : 'rightHandPose'] ??
        (side < 0
          ? person.phone
            ? 2
            : person.stick || person.umbrella || person.rod || person.bag == 3 || person.dog
              ? 1
              : 0
          : person.cart || person.pram
            ? 1
            : 0),
      0,
    );
  }
}
