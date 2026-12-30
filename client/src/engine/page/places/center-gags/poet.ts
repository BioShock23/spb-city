import {
  DEGREE,
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  attachMeshToHand,
  createThoughtSign,
  ellipseRing,
  linearColor,
  loopTime,
  mirrorHandPose,
  rampUpDown,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { Stage } from '../scene-engine/stage.ts';

interface PigeonMotion {
  /** время взмаха, null: сидит */
  flapTime?: number | null;
  nod?: number;
  gaitPhase?: number;
  headYaw?: number;
}

export type Pigeon = ReturnType<typeof createPigeon>;

/** анимируемый голубь: тело, голова, крылья */
export const createPigeon = (stage: Stage, scale = 1, bodyColor = '#77808e') => {
  const plumage = linearColor(bodyColor);
  const bodyBone = stage.bone(HIDDEN_PLACE);
  const headBone = stage.bone(HIDDEN_PLACE);
  const wingBones = [stage.bone(HIDDEN_PLACE), stage.bone(HIDDEN_PLACE)];
  stage.mesh(
    {
      bone: bodyBone,
    },
    (body: PropShape) => {
      addSphereShape(body, 0, 0.17, 0, 0.12, plumage, 9, 0.85, 0.85, 1.45);
      body.box(0, 0.15, -0.23, 0.1, 0.025, 0.16, linearColor('#3f4654'));
      for (const legSide of [-1, 1]) {
        body.cylinder(
          legSide * 0.04,
          0,
          0.01,
          [
            [0.012, 0],
            [0.012, 0.1],
          ],
          linearColor('#d8604a'),
          5,
        );
      }
    },
  );
  stage.mesh(
    {
      bone: headBone,
    },
    (head: PropShape) => {
      addSphereShape(head, 0, 0, 0, 0.065, linearColor('#2f6b5c', 0.1), 8, 1.3);
      addSphereShape(head, 0, 0.08, 0.02, 0.055, plumage, 8);
      head.box(0, 0.07, 0.075, 0.02, 0.018, 0.05, linearColor('#e8b060'));
      for (const eyeSide of [-1, 1]) {
        addSphereShape(head, eyeSide * 0.045, 0.09, 0.035, 0.014, linearColor('#ff8a1f'), 5);
      }
    },
  );
  wingBones.forEach((wingBone, wingIndex) =>
    stage.mesh(
      {
        bone: wingBone,
      },
      (wing) => {
        const side = wingIndex ? 1 : -1;
        wing.loft(
          [
            [0, 0.17],
            [0.18, 0.15],
            [0.38, 0.05],
          ].map(([span, chord]) => [
            [side * span, 0.012, -chord],
            [side * span, 0.012, chord * 0.7],
            [side * span, -0.004, chord * 0.7],
            [side * span, -0.004, -chord],
          ]),
          linearColor(wingIndex ? '#8f98a6' : '#8a93a1'),
          1,
        );
      },
    ),
  );
  return {
    set(x: number | null, y?: number, z?: number, heading?: number, motion: PigeonMotion = {}) {
      if (x === null) {
        for (const bone of [bodyBone, headBone, ...wingBones]) {
          bone.set(HIDDEN_PLACE);
        }
        return;
      }
      const { flapTime = null, nod = 0, gaitPhase: phase = 0 } = motion;
      const headingRad = heading! * DEGREE;
      const toBodyPoint = (localX: number, localY: number, localZ: number) => ({
        x: x + (localX * Math.cos(headingRad) + localZ * Math.sin(headingRad)) * scale,
        y: y! + localY * scale,
        z: z! + (localZ * Math.cos(headingRad) - localX * Math.sin(headingRad)) * scale,
        scale,
      });
      bodyBone.set({
        x,
        y,
        z,
        a: -heading!,
        scale,
        pitch: flapTime === null ? 0 : -12,
      });
      headBone.set({
        ...toBodyPoint(0, 0.27, 0.13 + 0.04 * nod),
        a: -heading! + (motion.headYaw || 0),
      });
      wingBones.forEach((wing, i) =>
        wing.set({
          ...toBodyPoint((i ? 1 : -1) * 0.08, 0.22, -0.02),
          a: -heading!,
          roll: (i ? 1 : -1) * (flapTime === null ? -82 : 55 * Math.sin(flapTime * 30)),
        }),
      );
    },
  };
};

export const poetScene: Scene = {
  id: 'poet',
  title: 'Поэт читает стихи голубям',
  words: ['поэт', 'голуби', 'стихи', 'пушкин', 'площадь искусств', 'вечер поэзии'],
  x: 877,
  y: -209,
  yaw: 194,
  cameraView: [0.4, 6.7, 0.1, -1, 0],
  clear: 8,
  note: 'Творческий вечер на площади Искусств. Критики собрались быстро и разлетелись ещё быстрее.',
  build(stage) {
    stage.mesh(
      {
        x: 0,
        z: -1.7,
      },
      (crate) => {
        crate.box(0, 0, 0, 0.95, 0.5, 0.7, linearColor('#8a5a30'));
        for (const slatY of [0.08, 0.3]) {
          crate.box(0, slatY, 0.355, 0.9, 0.13, 0.02, linearColor('#a87444'));
        }
      },
    );
    addSignPanel(
      stage,
      {
        x: 2.1,
        y: 0.85,
        z: -1.5,
        a: -8,
      },
      1.7,
      1.05,
      `\u0412\u0415\u0427\u0415\u0420 \u041F\u041E\u042D\u0417\u0418\u0418
\u0432\u0445\u043E\u0434 \u0441\u0432\u043E\u0431\u043E\u0434\u043D\u044B\u0439
\u0432\u044B\u0445\u043E\u0434 \u0442\u043E\u0436\u0435`,
      {
        background: '#f6f1e2',
        edge: '#7a1f2a',
      },
    );
    stage.mesh(
      {
        x: 2.1,
        z: -1.55,
        a: -8,
      },
      (posts) => {
        for (const side of [-1, 1]) {
          posts.box(side * 0.7, 0, 0, 0.06, 1.95, 0.05, linearColor('#6a4a30'));
        }
      },
    );
    const poet = stage.man({
      x: 0,
      z: -1.7,
      y: 0.5,
      a: 0,
      top: '#1c1d22',
      coat: 1,
      pants: '#2a2c33',
      hair: '#5a3418',
      long: 1,
      beard: 1,
      height: 1.84,
      leftHandPose: 1,
    });
    stage.mesh(
      {
        man: poet,
        hold: 'head',
      },
      (beret) => {
        beret.cylinder(
          0.03,
          0.05,
          -0.01,
          [
            [0.1, 0],
            [0.17, 0.04],
            [0.15, 0.09],
            [0, 0.11],
          ],
          linearColor('#7a1f2a'),
          14,
        );
      },
    );
    stage.mesh(
      {
        man: poet,
        hold: 'back',
      },
      (scarf) => {
        scarf.loft([ellipseRing(0.13, 0, 0.13, 0.115, 0.105), ellipseRing(0.24, 0, 0.135, 0.1, 0.09)], linearColor('#c8202c'));
        scarf.box(0.1, -0.35, 0.28, 0.12, 0.5, 0.03, linearColor('#c8202c'));
      },
    );
    attachMeshToHand(stage, poet, 'L', (sheet) => sheet.box(0, -0.05, 0.05, 0.008, 0.32, 0.24, linearColor('#f4f1e6')));
    const sheetArmPose = mirrorHandPose(makeHandPose('R', [-0.13, 1.2, 0.36], [0.05, 1, 0.12], [0.25, 0.1, -1]));
    const droppingBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: droppingBone,
      },
      (dropping) => {
        addSphereShape(dropping, 0, 0, 0, 0.075, linearColor('#ffffff'), 8, 0.5);
        dropping.box(0.05, -0.12, 0.09, 0.035, 0.14, 0.02, linearColor('#ffffff'));
      },
    );
    const pigeonCount = 12;
    const getPigeonSpot = (spotIndex: number) => [-1.35 + (spotIndex % 4) * 0.9, 0.35 + ((spotIndex / 4) | 0) * 0.95];
    const pigeons: Pigeon[] = [];
    for (let i = 0; i < pigeonCount; i++) {
      const [x, z] = getPigeonSpot(i);
      stage.mesh(
        {
          x,
          z,
        },
        (chair) => {
          const chairRed = linearColor('#a8202c');
          chair.box(0, 0.2, 0, 0.36, 0.05, 0.32, chairRed);
          chair.box(0, 0.25, 0.16, 0.36, 0.34, 0.04, chairRed);
          for (const sideX of [-1, 1]) {
            for (const sideZ of [-1, 1]) {
              chair.box(sideX * 0.15, 0, sideZ * 0.13, 0.03, 0.2, 0.03, linearColor('#3a2416'));
            }
          }
        },
      );
      pigeons.push(createPigeon(stage, 1.55, ['#77808e', '#8a8f99', '#5f6876', '#a0a4ab'][i % 4]));
    }
    const listenBubble = createThoughtSign(
      stage,
      `\u041E \u0441\u0438\u0437\u0430\u0440\u0438!
\u0412\u043D\u0435\u043C\u043B\u0438\u0442\u0435 \u043C\u043D\u0435!`,
      2.9,
    );
    const whereBubble = createThoughtSign(stage, 'Куда же вы…', 2.2);
    const bunBubble = createThoughtSign(
      stage,
      `\u0410 \u0431\u0443\u043B\u043A\u0430
\u0431\u0443\u0434\u0435\u0442?`,
      2,
    );
    const loyalPigeonIndex = 5;
    return {
      tick(clock: number) {
        clock = loopTime(clock, 26);
        const time = Math.max(0, clock);
        const dejection = smoothStepPose(time, 11.2, 12) * (1 - smoothStepPose(time, 24.4, 25.6));
        const kneeling = smoothStepPose(time, 13, 14) * (1 - smoothStepPose(time, 20.6, 21.6));
        const gesture = Math.sin(time * 2.3);
        poet.at(0, lerp(-1.7, -0.75, kneeling), 0, 0.5 * (1 - kneeling)).pose(
          blendPoses(
            blendPoses(
              {
                leftGrip: sheetArmPose,
                rightArm: [110 + 34 * gesture, 34 + 14 * Math.sin(time * 1.7), 0],
                rightElbow: 22,
                torso: [-6 + 5 * gesture, 14 * Math.sin(time * 1.2), 0],
                head: [-14 + 8 * gesture, 10 * Math.sin(time * 1.4), 0],
                leftLeg: [14, 6],
                rightLeg: [-10, 5],
                leftKnee: 12,
              },
              {
                ...namedPoses.relax,
                head: [24, 0, 0],
                torso: [10, 0, 0],
              },
              dejection,
            ),
            {
              ...namedPoses.kneel,
              rightGrip: handPoses.giveHand,
              head: [14, 0, 0],
            },
            kneeling,
          ),
        );
        pigeons.forEach((pigeon, i) => {
          const [x, z] = getPigeonSpot(i);
          const takeoffTime = i == loyalPigeonIndex ? 21.4 : i < 2 ? 6.4 + i * 0.6 : 8.6 + ((i * 7) % 10) * 0.13;
          const side = i % 2 ? 1 : -1;
          const flight = clampUnit((time - takeoffTime) / 2.6);
          const landing = clampUnit((time - 23.6 - 0.05 * i) / 2.2);
          if (i == loyalPigeonIndex && time < 21.4) {
            const lookUp = smoothStepPose(time, 14, 14.6);
            return pigeon.set(x, 0.25, z, 180 + 20 * Math.sin(time * 0.8), {
              nod: Math.max(0, Math.sin(time * 7)) * (time > 14 ? 1.6 : 0.6),
            });
          }
          if (flight >= 1 && landing <= 0) {
            return pigeon.set(null);
          }
          if (landing > 0 && i != loyalPigeonIndex) {
            const remaining = 1 - landing;
            return landing >= 1
              ? pigeon.set(x, 0.25, z, 180)
              : pigeon.set(
                  x + side * (2 + i * 0.4) * remaining,
                  0.25 + (3 + 0.3 * i) * remaining,
                  z - 5 * remaining * remaining,
                  180 + side * 40 * remaining,
                  {
                    flapTime: time + i,
                  },
                );
          }
          if (flight <= 0 || (i == loyalPigeonIndex && time > 24.6)) {
            return pigeon.set(x, 0.25, z, 180 + (time > 5 ? (i % 3 ? 0 : 50) : 0) + 14 * Math.sin(time * 0.9 + i * 2), {
              nod: Math.max(0, Math.sin(time * 6 + i)),
            });
          }
          pigeon.set(
            x + side * (1 + i * 0.5) * flight * flight * 3,
            0.25 + 5.2 * Math.pow(flight, 1.25) + 0.1 * Math.sin(time * 20),
            z - 2 * flight + 2.2 * flight * flight,
            180 + side * (70 + 8 * i) * Math.min(1, flight * 2),
            {
              flapTime: time + i * 0.3,
            },
          );
        });
        const headPos = poet.head();
        droppingBone.set(
          time > 22 && time < 25.6
            ? {
                x: headPos.x + 0.02,
                y: headPos.y + 0.16,
                z: headPos.z + 0.02,
                scale: smoothStepPose(time, 22, 22.2),
              }
            : HIDDEN_PLACE,
        );
        listenBubble.show(-0.4, 2.75, -1.3, rampUpDown(time, 1, 1.4, 7.4, 7.8));
        whereBubble.show(-0.3, 2.7, -1.3, rampUpDown(time, 10.4, 10.8, 13, 13.3));
        bunBubble.show(
          getPigeonSpot(loyalPigeonIndex)[0] - 0.75,
          1,
          getPigeonSpot(loyalPigeonIndex)[1],
          rampUpDown(time, 15.6, 16, 20.8, 21.2),
        );
      },
    };
  },
};
