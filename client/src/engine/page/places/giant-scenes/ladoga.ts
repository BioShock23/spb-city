import {
  addPaintedBone,
  addTaperedTube,
  attachToHand,
  createFishingLine,
  createOnceTrigger,
  createSpeechSign,
  ellipseRing,
  gripOnShaft,
  hashBySeed,
  lerpColor,
  loftRings,
  poseMatrix,
  stretchLine,
  twoHandGrip,
  viewpointToward,
} from '../giant-scene-kit.ts';
import { addSignPanel, addSphereShape, addTubePath, linearColor, rampUpDown } from '../scene-kit.ts';
import { namedPoses } from '../../people/pose-library.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { Vector3 } from 'three';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PosedPerson } from '../../people/figure.ts';
import type { DrawProp, PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { Bone, PersonSpec } from '../scene-engine/stage.ts';
import type { Pose, PoseName } from '../../people/pose-library.ts';
import type { Grip } from '../../people/pose-library.ts';
import type { HatKind } from '../../people/body/outfit.ts';

/** пассажир льдины: место и курс на ней */
interface Passenger {
  man: PosedPerson;
  floeIndex: number;
  x: number;
  z: number;
  a: number;
  pose: PoseName | Pose;
  liftHeight: number;
}

interface FloeState {
  x: number;
  z: number;
  edgeFade: number;
  bob: number;
  roll: number;
  pitch: number;
  a: number;
}

export const ladogaScene: Scene = {
  id: 'ladoga',
  title: 'Ладожский лёд с мебелью',
  words: 'лёд ледоход ладога апрель льдина диван телевизор рыбаки пианино остановка',
  x: 2890,
  y: 1290,
  yaw: 180,
  z: -2.2,
  see: 850,
  near: 380,
  r: 190,
  size: 115,
  lastShadowCascade: 0,
  refl: 1,
  from: viewpointToward(2890, 1256, 2890, 1290, 0),
  note: 'Ладожский лёд идёт по Неве в апреле, когда все уже убрали пуховики. С собой берёт что найдёт',
  build(scene) {
    const once = createOnceTrigger();
    const iceColor = [0.8, 0.88, 0.93];
    const iceEdgeColor = [0.32, 0.6, 0.72];
    const woodColor = linearColor('#8a5a30');
    const FLOE_COUNT = 9;
    const RIVER_SPAN = 212;
    const floes = [...Array(FLOE_COUNT)].map((unusedFloe, floeIndex) => {
      const floeBone = scene.bone();
      const floeRadius = [10, 8, 11, 8.5, 9, 12, 8, 9.5, 8][floeIndex];
      const floeDepth = floeRadius * 0.68;
      scene.mesh(
        {
          bone: floeBone,
        },
        (floeBuilder) => {
          const floeRing = (ringY: number, ringScale: number) => {
            const ring = [];
            for (let i = 0; i < 18; i++) {
              const angle = (i / 18) * 2 * Math.PI;
              const jag = (1 + 0.12 * Math.sin(i * 2.3 + floeIndex) + 0.09 * Math.sin(i * 4.1 + floeIndex * 3)) * ringScale;
              ring.push([Math.cos(angle) * floeRadius * jag, ringY, Math.sin(angle) * floeDepth * jag]);
            }
            return ring;
          };
          loftRings(floeBuilder, [floeRing(-0.9, 0.86), floeRing(-0.1, 1.02), floeRing(0.75, 1)], (share: number) => [
            ...lerpColor(iceEdgeColor, iceColor, share * 0.8),
            0.12,
          ]);
          floeBuilder.loft([floeRing(0.75, 1), floeRing(0.95, 0.97), floeRing(1, 0.8)], [...iceColor, 0.06], 1);
          for (let hummockIndex = 0; hummockIndex < 5; hummockIndex++) {
            const hummockAngle = hummockIndex * 1.9 + floeIndex;
            const hummockX = Math.cos(hummockAngle) * floeRadius * 0.82;
            const hummockZ = Math.sin(hummockAngle) * floeDepth * 0.8;
            floeBuilder.loft(
              [
                ellipseRing([hummockX, 0.9, hummockZ], [0.9, 0, 0], [0, 0, 0.6], 5),
                ellipseRing([hummockX + 0.3, 1.5 + hashBySeed(hummockIndex, floeIndex), hummockZ], [0.3, 0, 0], [0, 0, 0.2], 5),
              ],
              [...iceEdgeColor.map((channel) => channel * 1.5), 0.12],
              1,
            );
          }
        },
      );
      return {
        b: floeBone,
        radius: floeRadius,
        depth: floeDepth,
      };
    });
    const onFloe = (floeNumber: number, draw: DrawProp) =>
      scene.mesh(
        {
          bone: floes[floeNumber].b,
          y: 1,
        },
        draw,
      );
    const passengers: Passenger[] = [];
    const addPassenger = (floeNumber: number, localX: number, localZ: number, yaw: number, pose: PoseName | Pose, look: PersonSpec, lift = 0) => {
      const figure = scene.man({
        lite: look.lite ?? 1,
        height: 2.5,
        solid: false,
        ...look,
      });
      passengers.push({
        man: figure,
        floeIndex: floeNumber,
        x: localX,
        z: localZ,
        a: yaw,
        pose,
        liftHeight: lift,
      });
      return passengers.at(-1)!;
    };
    const buildSofa = (builder: PropShape, color: string, sofaWidth = 5) => {
      const sofaColor = linearColor(color);
      builder.box(0, 0.35, 0, sofaWidth, 0.75, 2, sofaColor);
      builder.box(0, 0.9, -0.85, sofaWidth, 1.35, 0.5, sofaColor);
      for (const armSide of [-1, 1]) {
        builder.box(armSide * (sofaWidth / 2 + 0.1), 0.35, 0, 0.55, 1.25, 2.1, sofaColor);
      }
      for (const legSide of [-1, 1]) {
        for (const legZ of [-0.7, 0.7]) {
          builder.box(legSide * (sofaWidth / 2 - 0.3), 0, legZ, 0.2, 0.36, 0.2, woodColor);
        }
      }
    };
    onFloe(0, (sofaBuilder) => {
      buildSofa(sofaBuilder, '#a33b2c', 6.4);
      sofaBuilder.box(4.9, 0, 2.6, 1.9, 0.9, 1.1, woodColor);
      sofaBuilder.box(4.9, 0.9, 2.6, 1.8, 1.5, 1.1, linearColor('#23262e', 0.1));
      sofaBuilder.cylinder(
        4.6,
        2.4,
        2.4,
        [
          [0.04, 0],
          [0.02, 1.3],
        ],
        linearColor('#c9ced3', 0.1),
        4,
      );
    });
    scene.panel(
      {
        bone: floes[0].b,
        x: 4.2,
        y: 2.05,
        z: 2,
        a: 128,
        glow: 0.95,
      },
      1.4,
      1.1,
      scene.paintTexture(120, 94, (context, canvasWidth: number, canvasHeight: number) => {
        context.fillStyle = '#2f8a3a';
        context.fillRect(0, 0, canvasWidth, canvasHeight);
        context.strokeStyle = '#fff';
        context.lineWidth = 4;
        context.strokeRect(8, 8, canvasWidth - 16, canvasHeight - 16);
        context.beginPath();
        context.arc(canvasWidth / 2, canvasHeight / 2, 16, 0, 7);
        context.stroke();
        context.fillStyle = '#fff';
        context.beginPath();
        context.arc(canvasWidth * 0.7, canvasHeight * 0.4, 6, 0, 7);
        context.fill();
      }),
    );
    const seatedPose = {
      ...namedPoses.sit,
      dy: -0.18,
    };
    for (const [fisherX, coatColor, hatStyle] of [
      [-1.9, '#5a6b3a', 'beanie'],
      [0, '#33507a', 'cap'],
      [1.9, '#c96a1f', 'hood'],
    ] as [number, string, HatKind][]) {
      addPassenger(
        0,
        fisherX,
        0.45,
        0,
        composePose(seatedPose, ...twoHandGrip([-0.12, 1.05, 0.26], [0.05, 0.55, 0.83], 0.3)),
        {
          top: coatColor,
          hat: hatStyle,
          hatc: coatColor == '#33507a' ? '#c4121a' : '#23262e',
          fat: 0.6,
          beard: coatColor == '#5a6b3a' ? 1 : 0,
          lite: 1,
        },
        1,
      );
    }
    const fishingRods = [0, 1, 2].map(() => [
      addPaintedBone(scene, (rodBuilder) =>
        rodBuilder.cylinder(
          0,
          -0.45,
          0,
          [
            [0.032, 0],
            [0.028, 1.2],
            [0.012, 5],
          ],
          linearColor('#e8b62c'),
          5,
        ),
      ),
      createFishingLine(scene),
    ]);
    onFloe(1, (fridgeBuilder: PropShape) => {
      fridgeBuilder.box(-1.2, 0, -0.5, 2.3, 4.6, 2, linearColor('#f1f2f0', 0.12));
      fridgeBuilder.box(-1.2, 3.1, 0.52, 2.2, 0.06, 0.06, linearColor('#555a60'));
      fridgeBuilder.box(-0.3, 3.4, 0.55, 0.12, 0.7, 0.12, linearColor('#8a9096', 0.15));
      fridgeBuilder.box(-0.3, 1.7, 0.55, 0.12, 1.1, 0.12, linearColor('#8a9096', 0.15));
      addSphereShape(fridgeBuilder, 2.6, 0.9, 0.6, 1.15, [0.9, 0.93, 0.97, 0], 12);
      addSphereShape(fridgeBuilder, 2.6, 2.35, 0.6, 0.85, [0.9, 0.93, 0.97, 0], 12);
      addSphereShape(fridgeBuilder, 2.6, 3.5, 0.6, 0.6, [0.9, 0.93, 0.97, 0], 12);
      fridgeBuilder.cylinder(
        2.6,
        3.9,
        0.6,
        [
          [0.55, 0],
          [0.42, 0.75],
        ],
        linearColor('#7a8086', 0.1),
        10,
      );
      addTubePath(
        fridgeBuilder,
        [
          [2.5, 3.5, 1.1],
          [2.3, 3.45, 1.9],
        ],
        [0.13, 0.02],
        linearColor('#e8701a'),
        6,
      );
    });
    onFloe(2, (tableBuilder: PropShape) => {
      tableBuilder.box(0, 1.45, 0, 4.4, 0.16, 2.4, woodColor);
      for (const tableLegX of [-1, 1]) {
        for (const tableLegZ of [-1, 1]) {
          tableBuilder.box(tableLegX * 1.9, 0, tableLegZ * 0.95, 0.18, 1.5, 0.18, woodColor);
        }
      }
      tableBuilder.box(0, 1.6, 0, 4.5, 0.03, 2.5, linearColor('#e8e4d8'));
      tableBuilder.cylinder(
        0,
        1.65,
        0,
        [
          [0.35, 0],
          [0.3, 0.2],
          [0.55, 0.5],
          [0.6, 1],
          [0.4, 1.4],
          [0.2, 1.5],
          [0.25, 1.7],
          [0.04, 1.95],
        ],
        linearColor('#d9a52a', 0.15),
        12,
      );
      for (const cupX of [-1.5, 1.4]) {
        tableBuilder.cylinder(
          cupX,
          1.65,
          0.6,
          [
            [0.16, 0],
            [0.22, 0.3],
          ],
          linearColor('#4a7bd0'),
          8,
        );
      }
      tableBuilder.box(-4.8, 0, -1.6, 2.4, 2.2, 1.6, linearColor('#dfe3e4', 0.1));
      tableBuilder.box(-4.8, 2.2, -1.6, 2.5, 0.12, 1.7, linearColor('#55595f'));
      addTubePath(
        tableBuilder,
        [
          [-4.8, 2.2, -2],
          [-4.8, 3.4, -2],
          [-4.8, 3.6, -1.3],
          [-4.8, 3.2, -1.2],
        ],
        0.08,
        linearColor('#c9ced3', 0.15),
        6,
      );
      for (const chairX of [-2.9, 2.9]) {
        tableBuilder.box(chairX, 0.7, 0, 1, 0.14, 1, woodColor);
        for (const chairLegX of [-1, 1]) {
          for (const chairLegZ of [-1, 1]) {
            tableBuilder.box(chairX + chairLegX * 0.4, 0, chairLegZ * 0.4, 0.1, 0.75, 0.1, woodColor);
          }
        }
        tableBuilder.box(chairX + Math.sign(chairX) * 0.45, 0.8, 0, 0.1, 1.3, 1, woodColor);
      }
    });
    const giveCup = (figure: PosedPerson) =>
      handPoses.attachToHand(
        scene,
        figure,
        0,
        {
          pitch: 90,
        },
        (cupBuilder) => {
          cupBuilder.cylinder(
            0,
            -0.05,
            0,
            [
              [0.034, 0],
              [0.045, 0.02],
              [0.05, 0.11],
              [0.044, 0.11],
              [0.03, 0.03],
            ],
            linearColor('#f4f2ea', 0.1),
            10,
          );
          cupBuilder.cylinder(
            0,
            0.045,
            0,
            [
              [0.044, 0],
              [0, 0.004],
            ],
            linearColor('#7a3f16'),
            8,
          );
        },
      );
    const cupGrip = gripOnShaft(0, [-0.1, 1.32, 0.25], [0.05, 1, 0.1], [0.95, 0, 0.3]);
    for (const drinker of [
      addPassenger(
        2,
        -2.9,
        0,
        -90,
        composePose(seatedPose, cupGrip),
        {
          top: '#8b3fb0',
          isFemale: 1,
          skirt: 2,
          skirtc: '#5a2f7a',
          fat: 0.5,
          hat: 'beanie',
          hatc: '#e8e0d0',
        },
        0.75,
      ),
      addPassenger(
        2,
        2.9,
        0,
        90,
        composePose(seatedPose, {
          ...cupGrip,
          handPoint: [-0.13, 1.22, 0.29],
        }),
        {
          top: '#e8e4da',
          pants: '#3a4a6a',
          fat: 0.4,
          bald: 1,
        },
        0.75,
      ),
    ]) {
      giveCup(drinker.man);
    }
    onFloe(3, (shelterBuilder) => {
      for (const postSide of [-1, 1]) {
        shelterBuilder.box(postSide * 2.4, 0, -1, 0.18, 4, 0.18, linearColor('#4a5560'));
      }
      shelterBuilder.box(0, 4, -0.4, 5.6, 0.22, 2.6, linearColor('#2f5bb7'));
      shelterBuilder.box(0, 0.3, -1.05, 4.8, 3.4, 0.06, [0.05, 0.09, 0.11, 0.3]);
      shelterBuilder.box(0, 0.95, -0.5, 4, 0.16, 0.8, woodColor);
      shelterBuilder.box(3.8, 0, 1, 0.14, 4.6, 0.14, linearColor('#4a5560'));
    });
    addSignPanel(
      scene,
      {
        bone: floes[3].b,
        x: 3.8,
        y: 4.7,
        z: 1.1,
      },
      1.9,
      1.3,
      `\u041A-7
\u043F\u043E \u043B\u044C\u0434\u0443`,
      {
        background: '#f2c21c',
        textColor: '#17181a',
        pixelsPerMeter: 70,
      },
    );
    addSignPanel(
      scene,
      {
        bone: floes[3].b,
        x: 0,
        y: 5.25,
        z: 0.92,
      },
      4.6,
      0.75,
      'ОСТАНОВКА «СМОЛЬНЫЙ»',
      {
        background: '#2f5bb7',
        textColor: '#fff',
        pixelsPerMeter: 70,
      },
    );
    const grandma = addPassenger(
      3,
      0.8,
      0.9,
      0,
      'relax',
      {
        top: '#7a4a5a',
        coat: 2,
        isFemale: 1,
        fat: 0.8,
        hat: 'beanie',
        hatc: '#d9c9a4',
        lite: 0,
      },
      1,
    );
    scene.mesh(
      {
        man: grandma.man,
        hold: 'R',
      },
      (bagBuilder) => {
        bagBuilder.box(0, -0.75, 0.1, 0.42, 0.6, 0.26, linearColor('#2f6f6a'));
        bagBuilder.box(0, -0.18, 0, 0.03, 0.24, 0.03, linearColor('#888888'));
      },
    );
    onFloe(5, (busBuilder: PropShape) => {
      busBuilder.loft(
        [
          [-5.2, 0.9, 3.9],
          [-4.8, 0.7, 4.1],
          [2.6, 0.7, 4.1],
          [4.2, 0.7, 2.8],
          [5.6, 0.7, 2.2],
          [5.9, 0.9, 1.5],
        ].map(([hullX, hullBottom, hullTop]) => [
          [hullX, hullBottom, -1.75],
          [hullX, hullTop - 0.5, -1.75],
          [hullX, hullTop, -1.4],
          [hullX, hullTop, 1.4],
          [hullX, hullTop - 0.5, 1.75],
          [hullX, hullBottom, 1.75],
        ]),
        linearColor('#f2c21c', 0.13),
        1,
      );
      for (const side of [-1, 1]) {
        for (let windowIndex = 0; windowIndex < 4; windowIndex++) {
          busBuilder.box(-4 + windowIndex * 1.75, 2.3, side * 1.72, 1.45, 1.15, 0.1, [0.03, 0.05, 0.06, 0.3]);
        }
        busBuilder.box(-1, 1.35, side * 1.77, 9, 0.25, 0.05, linearColor('#17181a'));
        for (const wheelX of [-3.4, 3.9]) {
          addTaperedTube(
            busBuilder,
            [
              [wheelX, 0.75, side * 1.5],
              [wheelX, 0.75, side * 1.88],
            ],
            [0.78, 0.78],
            () => [0.04, 0.04, 0.045, 0.1],
            12,
          );
        }
        busBuilder.box(5.85, 1.5, side * 1.2, 0.12, 0.35, 0.5, [1, 0.95, 0.75, 0.95]);
      }
      busBuilder.loft(
        [
          [2.75, 3.95],
          [4.15, 2.85],
        ].map(([glassX, glassY]) => [
          [glassX, glassY, -1.3],
          [glassX + 0.05, glassY + 0.06, -1.3],
          [glassX + 0.05, glassY + 0.06, 1.3],
          [glassX, glassY, 1.3],
        ]),
        [0.03, 0.05, 0.06, 0.3],
        1,
      );
    });
    for (const signSide of [1, -1]) {
      addSignPanel(
        scene,
        {
          bone: floes[5].b,
          x: -1.2,
          y: 5.1,
          z: signSide * 0.1,
          a: signSide > 0 ? 0 : 180,
        },
        4.4,
        1.1,
        'К-7 СМОЛЬНЫЙ',
        {
          background: '#17181a',
          textColor: '#ffcf3a',
          pixelsPerMeter: 70,
        },
      );
    }
    onFloe(4, (pianoBuilder) => {
      pianoBuilder.box(0, 0, -1.2, 4.6, 3.6, 1.4, linearColor('#1a1412', 0.15));
      pianoBuilder.box(0, 1.75, -0.1, 4.4, 0.2, 1, linearColor('#1a1412', 0.15));
      pianoBuilder.box(0, 1.96, -0.05, 4, 0.06, 0.7, [0.92, 0.92, 0.88, 0.1]);
      for (let keyIndex = 0; keyIndex < 14; keyIndex++) {
        pianoBuilder.box(-1.85 + keyIndex * 0.285, 2.02, -0.22, 0.13, 0.07, 0.38, [0.02, 0.02, 0.02, 0.1]);
      }
      pianoBuilder.cylinder(
        0,
        0,
        0.72,
        [
          [0.35, 0],
          [0.12, 0.15],
          [0.12, 0.85],
          [0.6, 0.95],
          [0.6, 1.05],
        ],
        linearColor('#1a1412', 0.1),
        10,
      );
    });
    const pianist = addPassenger(
      4,
      0,
      0.72,
      180,
      seatedPose,
      {
        top: '#17181a',
        coat: 1,
        pants: '#17181a',
        long: 1,
        isFemale: 0,
        lite: 1,
      },
      1,
    );
    onFloe(6, (firBuilder: PropShape) => {
      for (let tierIndex = 0; tierIndex < 4; tierIndex++) {
        firBuilder.cylinder(
          0,
          1 + tierIndex * 1.7,
          0,
          [
            [2.6 - tierIndex * 0.6, 0],
            [0.5, 2.3],
          ],
          linearColor('#1f5c34'),
          10,
        );
      }
      firBuilder.cylinder(
        0,
        0,
        0,
        [
          [0.25, 0],
          [0.25, 1.2],
        ],
        woodColor,
        6,
      );
      for (let baubleIndex = 0; baubleIndex < 16; baubleIndex++) {
        const baubleAngle = baubleIndex * 2.4;
        const baubleY = 1.2 + baubleIndex * 0.38;
        const baubleRadius = 2.35 - baubleIndex * 0.135;
        addSphereShape(
          firBuilder,
          Math.cos(baubleAngle) * baubleRadius,
          baubleY,
          Math.sin(baubleAngle) * baubleRadius,
          0.24,
          [
            [0.8, 0.08, 0.1, 0.7],
            [0.95, 0.7, 0.1, 0.7],
            [0.1, 0.4, 0.9, 0.7],
          ][baubleIndex % 3],
          7,
        );
      }
      firBuilder.box(-3.4, 0, 1.6, 1.1, 0.9, 1.1, linearColor('#c4121a'));
      firBuilder.box(-3.4, 0.3, 1.6, 1.14, 0.2, 1.14, linearColor('#f2c21c'));
    });
    onFloe(7, (tentBuilder) => {
      tentBuilder.loft(
        [
          [
            [-4.2, 0, -2.4],
            [-0.6, 0, -2.4],
            [-0.6, 0, 1],
            [-4.2, 0, 1],
          ],
          [
            [-2.6, 3.4, -0.9],
            [-2.2, 3.4, -0.9],
            [-2.2, 3.4, -0.6],
            [-2.6, 3.4, -0.6],
          ],
        ],
        linearColor('#d9621a'),
        1,
      );
      tentBuilder.box(1.2, 0, 0.4, 1, 0.9, 0.8, linearColor('#c4121a'));
      tentBuilder.box(3.6, 0, -0.2, 1, 0.9, 0.8, linearColor('#2f5bb7'));
      for (const holeX of [1.6, 4]) {
        tentBuilder.cylinder(
          holeX,
          0.02,
          2.6,
          [
            [0.55, 0],
            [0, 0.02],
          ],
          [0.02, 0.09, 0.12, 0.12],
          12,
        );
      }
    });
    const iceFishers = ([
      [1.2, 0.8, '#4b5a3a'],
      [3.6, 0.2, '#7a5a2a'],
    ] as [number, number, string][]).map(([fisherX, fisherZ, coatColor], fisherIndex): [Bone, Bone, Passenger, number[]] => [
      addPaintedBone(scene, (rodBuilder) =>
        rodBuilder.cylinder(
          0,
          -0.3,
          0,
          [
            [0.03, 0],
            [0.01, fisherIndex ? 2.05 : 1.55],
          ],
          linearColor('#e8b62c'),
          5,
        ),
      ),
      createFishingLine(scene),
      addPassenger(
        7,
        fisherX,
        fisherZ,
        0,
        composePose(
          seatedPose,
          gripOnShaft(0, [-0.1, 1.08, 0.3], [0.1, 0.3, 0.95], [0.9, -0.3, 0]),
          handPoses.toLeftHand({
            ...namedPoses.sit.rightGrip,
          } as Grip),
          {
            head: [24, 0, 0],
          },
        ),
        {
          top: coatColor,
          hat: 'hood',
          hatc: coatColor,
          fat: 1,
        },
        0.9,
      ),
      [0, 0, 0],
    ]);
    onFloe(8, (carBuilder: PropShape) => {
      const carColor = linearColor('#7a1f1f', 0.13);
      carBuilder.loft(
        [
          [-4, 0.8, 1.7],
          [-3.7, 0.7, 1.9],
          [-1.9, 0.7, 2],
          [-1.7, 0.7, 2],
          [1.9, 0.7, 1.95],
          [3.9, 0.7, 1.65],
          [4.1, 0.9, 1.4],
        ].map(([bodyX, bodyBottom, bodyTop]) => [
          [bodyX, bodyBottom, -1.5],
          [bodyX, bodyTop, -1.5],
          [bodyX, bodyTop, 1.5],
          [bodyX, bodyBottom, 1.5],
        ]),
        carColor,
        1,
      );
      carBuilder.loft(
        [
          [-2.6, 2],
          [-2, 3.05],
          [0.7, 3.05],
          [1.7, 2],
        ].map(([cabinX, cabinY]) => [
          [cabinX, 1.8, -1.35],
          [cabinX, cabinY, -1.15],
          [cabinX, cabinY, 1.15],
          [cabinX, 1.8, 1.35],
        ]),
        [0.04, 0.05, 0.06, 0.3],
        1,
      );
      carBuilder.box(-0.65, 3.02, 0, 2.7, 0.1, 2.3, carColor);
      for (const side of [-1, 1]) {
        for (const wheelX of [-2.6, 2.6]) {
          addTaperedTube(
            carBuilder,
            [
              [wheelX, 0.72, side * 1.2],
              [wheelX, 0.72, side * 1.56],
            ],
            [0.7, 0.7],
            () => [0.04, 0.04, 0.045, 0.1],
            12,
          );
        }
        addSphereShape(carBuilder, 4.05, 1.3, side * 1.05, 0.3, [1, 0.95, 0.8, 0.95], 8, 1, 0.4);
      }
      for (let luggageIndex = 0; luggageIndex < 5; luggageIndex++) {
        carBuilder.box(
          -0.7,
          3.2 + luggageIndex * 0.42,
          (luggageIndex % 2) * 0.2 - 0.1,
          3.2 - luggageIndex * 0.3,
          0.4,
          1.7,
          linearColor(['#8a6a42', '#4a7bd0', '#c4121a', '#e8e4da', '#5a6b3a'][luggageIndex]),
        );
      }
    });
    const stopSign = createSpeechSign(
      scene,
      `\u041D\u0410 \u0421\u041C\u041E\u041B\u042C\u041D\u041E\u041C
\u041E\u0421\u0422\u0410\u041D\u041E\u0412\u0418\u0422\u0415`,
      9,
      3.6,
    );
    const quietSign = createSpeechSign(
      scene,
      `\u041D\u0415 \u0420\u0410\u0421\u041A\u0410\u0427\u0418\u0412\u0410\u0419,
\u041A\u041B\u042E\u0401\u0422`,
      9,
      3.6,
    );
    const waltzSign = createSpeechSign(
      scene,
      `\u0412\u0410\u041B\u042C\u0421 \xAB\u041D\u0415\u0412\u0410\xBB,
\u0418\u0421\u041F\u041E\u041B\u041D\u042F\u0415\u0422\u0421\u042F \u041D\u0410 \u0425\u041E\u0414\u0423`,
      10,
      3.2,
    );
    const smallIce = [...Array(16)].map((unusedIce, iceIndex) =>
      addPaintedBone(scene, (iceBuilder) => {
        const iceSize = 1.4 + 2 * hashBySeed(iceIndex);
        loftRings(
          iceBuilder,
          [
            ellipseRing([0, -0.3, 0], [iceSize, 0, 0], [0, 0, iceSize * 0.7], 6),
            ellipseRing([0, 0.35, 0], [iceSize * 1.05, 0, 0.2], [0.2, 0, iceSize * 0.75], 6),
            ellipseRing([0, 0.5, 0], [0.05, 0, 0], [0, 0, 0.05], 6),
          ],
          () => [...iceColor, 0.08],
        );
      }),
    );
    const floeOrder = [0, 2, 3, 5, 4, 6, 1, 7, 8];
    const floeLanes = [0, -19, 2, 2, -20, 3, -22, 1, -21];
    const DRIFT_SPEED = 4.6;
    return {
      loop: 1,
      tick(time: number) {
        const clock = time < 0 ? 0 : time;
        const driftPeriod = RIVER_SPAN / DRIFT_SPEED;
        const unusedCycle = clock % driftPeriod;
        const floeStates: FloeState[] = [];
        floeOrder.forEach((floeNumber, slot) => {
          let floeX = (((slot * RIVER_SPAN) / FLOE_COUNT - 70 - clock * DRIFT_SPEED + RIVER_SPAN * 50) % RIVER_SPAN) - RIVER_SPAN / 2 + 0;
          let floeZ = floeLanes[slot];
          const floe = floes[floeNumber];
          if (floeNumber == 5) {
            const busSlotX = (((2 * RIVER_SPAN) / FLOE_COUNT - 70 - clock * DRIFT_SPEED + RIVER_SPAN * 50) % RIVER_SPAN) - RIVER_SPAN / 2;
            const approach = smoothStepPose(busSlotX, 34, 4);
            const departure = smoothStepPose(busSlotX, -26, -52);
            floeX = busSlotX + lerp(24, 18.6, approach) + 0 * departure;
            floeZ = 2 + lerp(3, -0.2, approach);
          }
          const edgeFade = Math.min(clampUnit((RIVER_SPAN / 2 - Math.abs(floeX)) / 16), 1);
          const bob = 0.22 * Math.sin(clock * 0.9 + floeNumber * 1.3);
          floeStates[floeNumber] = {
            x: floeX,
            z: floeZ,
            edgeFade,
            bob,
            roll: 1.5 * Math.sin(clock * 0.7 + floeNumber),
            pitch: 1.2 * Math.sin(clock * 0.6 + floeNumber * 2),
            a: 6 * Math.sin(clock * 0.21 + floeNumber * 2),
          };
          floe.b.set({
            x: floeX,
            z: floeZ,
            y: bob - 4.5 * (1 - edgeFade),
            roll: floeStates[floeNumber].roll,
            pitch: floeStates[floeNumber].pitch,
            a: floeStates[floeNumber].a,
          });
        });
        const shelterX = floeStates[3].x;
        const unusedShare = smoothStepPose(shelterX, -8, -13);
        const isBoarding = shelterX < -8 && shelterX > -RIVER_SPAN / 2;
        for (const passenger of passengers) {
          const floeState = floeStates[passenger.floeIndex];
          let localX = passenger.x;
          let localZ = passenger.z;
          let hop = 0;
          let yaw = passenger.a;
          let pose = passenger.pose;
          if (passenger === grandma && isBoarding) {
            const jumpShare = clampUnit((-8 - shelterX) / 5);
            const jumpFromX = floeStates[3].x + 0.8;
            const jumpToX = floeStates[5].x - 4.2;
            const jumpToZ = floeStates[5].z + 2.4;
            localX = lerp(jumpFromX, jumpToX, jumpShare) - floeState.x;
            localZ = lerp(floeState.z + 0.9, jumpToZ, jumpShare) - floeState.z;
            hop = 2.6 * 4 * jumpShare * (1 - jumpShare);
            yaw = jumpShare < 1 ? -90 : 0;
            pose =
              jumpShare > 0 && jumpShare < 1
                ? {
                    ...namedPoses.relax,
                    leftLeg: [52, 4],
                    rightLeg: [-34, 4],
                    leftKnee: 30,
                    rightKnee: 20,
                    leftArm: [60, 30, 0],
                    rightArm: [-30, 20, 0],
                  }
                : composePose('relax', 0, {
                    ...handPoses.toLeftHand(handPoses.waveHand),
                    handPoint: [0.36 + 0.07 * Math.sin(clock * 6), 1.7, 0.2],
                  });
          } else if (passenger === grandma) {
            pose = composePose('relax', 0, shelterX < 30 ? handPoses.toLeftHand(handPoses.shadeEyes) : 0, {
              head: [0, shelterX < 30 ? -50 : 0, 0],
            });
          }
          const floeMatrix = poseMatrix({
            x: floeState.x,
            z: floeState.z,
            y: floeState.bob - 4.5 * (1 - floeState.edgeFade),
            roll: floeState.roll,
            pitch: floeState.pitch,
            a: floeState.a,
          });
          const worldPoint = new Vector3(
            localX,
            1 +
              (passenger.liftHeight || 0) * (passenger === grandma || passenger === pianist ? (passenger === pianist ? 1.05 : 0) : 1) +
              hop,
            localZ,
          ).applyMatrix4(floeMatrix);
          passenger.man.at(worldPoint.x, worldPoint.z, yaw - 0, worldPoint.y);
          if (passenger === pianist) {
            const keyHand = (keyX: number, phase: number) => {
              const keyPoint = new Vector3(keyX, 3.14 + 0.1 * Math.max(0, Math.sin(phase)), 0.1).applyMatrix4(floeMatrix);
              return [keyPoint.x, keyPoint.y, keyPoint.z];
            };
            pose = {
              ...(pose as Pose),
              rightGrip: handPoses.to(
                passenger.man,
                keyHand(0.45 + 0.35 * Math.sin(clock * 1.7), clock * 7 + 2),
                [0, -0.35, 1],
                [0, -1, -0.35],
                [-0.9, -0.5, -0.3],
              ),
              leftGrip: handPoses.to(
                passenger.man,
                keyHand(-0.45 + 0.35 * Math.sin(clock * 2.1), clock * 7),
                [0, -0.35, 1],
                [0, -1, -0.35],
                [0.9, -0.5, -0.3],
              ),
              torso: [10 + 4 * Math.sin(clock * 1.4), 0, 4 * Math.sin(clock * 1.4)],
            };
          }
          passenger.man.pose(pose);
          if (passenger.floeIndex == 7) {
            const fisherNumber = passenger === iceFishers[0][2] ? 0 : 1;
            const holePoint = new Vector3(fisherNumber ? 4 : 1.6, 1.05, 2.6).applyMatrix4(floeMatrix);
            const lineTarget = iceFishers[fisherNumber][3];
            lineTarget[0] = holePoint.x;
            lineTarget[1] = holePoint.y;
            lineTarget[2] = holePoint.z;
          }
        }
        fishingRods.forEach((rodPair, rodIndex) => stretchLine(rodPair[1], attachToHand(rodPair[0], passengers[rodIndex].man), 4.55, -0.2));
        iceFishers.forEach((iceFisher, fisherNumber) =>
          stretchLine(
            iceFisher[1],
            attachToHand(iceFisher[0], iceFishers[fisherNumber][2].man),
            fisherNumber ? 1.75 : 1.25,
            0,
            iceFishers[fisherNumber][3],
          ),
        );
        smallIce.forEach((iceChunk, chunkIndex) => {
          const chunkX =
            ((hashBySeed(chunkIndex, 5) * RIVER_SPAN - clock * DRIFT_SPEED * 1.12 + RIVER_SPAN * 50) % RIVER_SPAN) - RIVER_SPAN / 2;
          const chunkZ = -36 + hashBySeed(chunkIndex, 6) * 44;
          iceChunk.set({
            x: chunkX,
            y: 0.1 * Math.sin(clock + chunkIndex),
            z: chunkZ > -6 ? chunkZ - 24 : chunkZ,
            a: chunkIndex * 40 + clock * 3,
            scale: clampUnit((RIVER_SPAN / 2 - Math.abs(chunkX)) / 12) || 0.01,
          });
        });
        const grandmaHead = grandma.man.head();
        stopSign.show(
          grandmaHead.x,
          grandmaHead.y + 0.6,
          grandmaHead.z,
          shelterX < -13 && shelterX > -62 ? Math.min(1, (-13 - shelterX) * 0.5) : 0,
        );
        const fisherHead = passengers[1].man.head();
        quietSign.show(fisherHead.x, fisherHead.y + 0.9, fisherHead.z, rampUpDown(floeStates[0].x, -48, -44, -14, -10));
        const pianistHead = passengers[pianist ? passengers.indexOf(pianist) : 0].man.head();
        waltzSign.show(pianistHead.x, pianistHead.y + 2, pianistHead.z, rampUpDown(floeStates[4].x, -20, -16, 24, 28));
      },
    };
  },
};
