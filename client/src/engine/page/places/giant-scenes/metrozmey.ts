import {
  addAirBone,
  addPaintedBone,
  addTaperedTube,
  attachToHand,
  createBigSplash,
  createFoamRing,
  createOnceTrigger,
  createSpeechSign,
  floatOnWaves,
  gripOnShaft,
  headingDegrees,
  playSceneSound,
  poseMatrix,
  setBoneFade,
  splashAt,
  viewpointToward,
} from '../giant-scene-kit.ts';
import { DEGREE, HIDDEN_PLACE, addSignPanel, addSphereShape, linearColor, rampUpDown } from '../scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { Vector3 } from 'three';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import type { Scene } from '../scene-engine.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';

export const metrozmeyScene: Scene = {
  id: 'metrozmey',
  win: 0,
  title: 'Поезд метро плывёт по Неве',
  words: 'метро поезд змей нева размыв лох-несс финляндский литейный мост вагон',
  x: 1400,
  y: 1192,
  yaw: 182,
  z: -2.2,
  see: 950,
  near: 480,
  r: 210,
  size: 90,
  lastShadowCascade: 1,
  refl: 1,
  from: viewpointToward(1397, 1101, 1400, 1192, 5),
  note: 'Тоннель под Невой самый глубокий в городе. Машинист уверяет, что поверху быстрее и вид лучше',
  build(scene) {
    const once = createOnceTrigger();
    const CAR_COUNT = 12;
    const CAR_LENGTH = 14.6;
    const TRACK_RADIUS = 50;
    const LOOP_LENGTH = 2 * Math.PI * TRACK_RADIUS;
    const HUMPS = 5;
    const HUMP_HEIGHT = 8.6;
    const WAVE_BASE = -1.6;
    const carBlue = linearColor('#1d5fae', 0.13);
    const darkBlue = linearColor('#0f3a78', 0.13);
    const whiteTrim = linearColor('#eef0ee', 0.12);
    const warmWindow = [1, 0.86, 0.55, 0.7];
    const darkGlass = [0.02, 0.025, 0.03, 0.3];
    const CAR_SCALE = 1.5;
    const trackPoint = (distance: number) => {
      const angle = distance / TRACK_RADIUS;
      return [Math.cos(angle) * TRACK_RADIUS, WAVE_BASE + HUMP_HEIGHT * Math.sin(HUMPS * angle), Math.sin(angle) * TRACK_RADIUS];
    };
    const buildCar = (builder: PropShape, isEndCar: boolean, isRearCar: boolean) => {
      const halfWidth = 1.55 * CAR_SCALE;
      const halfLength = CAR_LENGTH / 2 - 0.35;
      const crossSection = (sectionZ: number, widthScale = 1, liftY = 0) =>
        [
          [-halfWidth * widthScale, 0.5 * CAR_SCALE],
          [-halfWidth * 1.04 * widthScale, 1.5 * CAR_SCALE],
          [-halfWidth * widthScale, 2.7 * CAR_SCALE],
          [-halfWidth * 0.72 * widthScale, 3.35 * CAR_SCALE],
          [halfWidth * 0.72 * widthScale, 3.35 * CAR_SCALE],
          [halfWidth * widthScale, 2.7 * CAR_SCALE],
          [halfWidth * 1.04 * widthScale, 1.5 * CAR_SCALE],
          [halfWidth * widthScale, 0.5 * CAR_SCALE],
        ].map(([sectionX, sectionY]) => [sectionX, sectionY + liftY, sectionZ]);
      builder.loft(
        isEndCar
          ? [
              crossSection(-halfLength),
              crossSection(halfLength - 1.2),
              crossSection(halfLength - 0.2, 0.96),
              crossSection(halfLength + 0.35, 0.86),
            ]
          : [crossSection(-halfLength), crossSection(halfLength)],
        carBlue,
        1,
      );
      for (const side of [-1, 1]) {
        builder.box(side * halfWidth * 1.045, 1.02 * CAR_SCALE, 0, 0.05, 0.2 * CAR_SCALE, CAR_LENGTH - 0.9, whiteTrim);
        builder.box(side * halfWidth * 1.05, 0.62 * CAR_SCALE, 0, 0.05, 0.1 * CAR_SCALE, CAR_LENGTH - 0.9, linearColor('#c4121a', 0.1));
        for (let doorIndex = 0; doorIndex < 4; doorIndex++) {
          const doorZ = -CAR_LENGTH * 0.36 + doorIndex * CAR_LENGTH * 0.24;
          builder.box(
            side * halfWidth * 1.02,
            1.45 * CAR_SCALE,
            doorZ - 0.95,
            0.09,
            1.05 * CAR_SCALE,
            1.25,
            doorIndex % 2 ? warmWindow : [1, 0.8, 0.45, 0.7],
          );
          builder.box(side * halfWidth * 1.05, 0.6 * CAR_SCALE, doorZ + 0.72, 0.06, 2.05 * CAR_SCALE, 1.5, darkBlue);
          for (const paneOffset of [-0.36, 0.36]) {
            builder.box(side * halfWidth * 1.07, 1.5 * CAR_SCALE, doorZ + 0.72 + paneOffset, 0.05, 0.95 * CAR_SCALE, 0.5, warmWindow);
          }
          builder.box(side * halfWidth * 1.06, 1.45 * CAR_SCALE, doorZ - 1.2, 0.05, 0.55 * CAR_SCALE, 0.34, [0.04, 0.04, 0.05, 0]);
          addSphereShape(builder, side * halfWidth * 1.04, 2.12 * CAR_SCALE, doorZ - 1.2, 0.2, [0.04, 0.04, 0.05, 0], 6);
        }
      }
      for (let wheelIndex = 0; wheelIndex < 4; wheelIndex++) {
        for (const wheelSide of [-1, 1]) {
          addTaperedTube(
            builder,
            [
              [wheelSide * halfWidth * 0.7 - 0.2, 0.42 * CAR_SCALE, -CAR_LENGTH * 0.37 + wheelIndex * CAR_LENGTH * 0.245],
              [wheelSide * halfWidth * 0.7 + 0.2, 0.42 * CAR_SCALE, -CAR_LENGTH * 0.37 + wheelIndex * CAR_LENGTH * 0.245],
            ],
            [0.62, 0.62],
            () => [0.05, 0.05, 0.055, 0.1],
            10,
          );
        }
      }
      builder.box(0, 0.25 * CAR_SCALE, 0, halfWidth * 1.3, 0.4 * CAR_SCALE, CAR_LENGTH - 2, [0.06, 0.06, 0.065, 0]);
      if (isEndCar) {
        const faceZ = halfLength + 0.36;
        builder.box(0, 1.75 * CAR_SCALE, faceZ - 0.08, halfWidth * 1.35, 1.1 * CAR_SCALE, 0.12, darkGlass);
        builder.box(0, 1.1 * CAR_SCALE, faceZ, halfWidth * 1.6, 0.18 * CAR_SCALE, 0.08, whiteTrim);
        for (const lampSide of [-1, 1]) {
          builder.cylinder(
            lampSide * halfWidth * 0.62,
            0.72 * CAR_SCALE,
            faceZ + 0.02,
            [
              [0.42, 0],
              [0.42, 0.02],
            ],
            [1, 0.95, 0.75, 0.95],
            10,
          );
        }
        builder.box(0, 3 * CAR_SCALE, faceZ - 0.35, halfWidth * 1, 0.34 * CAR_SCALE, 0.12, [0.02, 0.02, 0.02, 0.1]);
      }
    };
    const cars = [...Array(CAR_COUNT)].map((unusedSlot, carIndex) =>
      addPaintedBone(scene, (carBuilder) => buildCar(carBuilder, carIndex == 0 || carIndex == CAR_COUNT - 1, carIndex == CAR_COUNT - 1)),
    );
    addSignPanel(
      scene,
      {
        bone: cars[0],
        x: 0,
        y: 3.02 * CAR_SCALE,
        z: CAR_LENGTH / 2 - 0.18,
      },
      2.2,
      0.44,
      'НЕВА',
      {
        background: '#111',
        textColor: '#ffb52e',
        pixelsPerMeter: 80,
      },
    );
    for (const signSide of [-1, 1]) {
      addSignPanel(
        scene,
        {
          bone: cars[2],
          x: signSide * 1.72 * CAR_SCALE,
          y: 0.62 * CAR_SCALE,
          z: 0,
          a: signSide > 0 ? -90 : 90,
        },
        4,
        0.5,
        'ДЕВЯТКИНО — ЗАЛИВ',
        {
          background: '#eef0ee',
          textColor: '#1d5fae',
          pixelsPerMeter: 90,
        },
      );
    }
    const headlightBeam = addAirBone(scene, (beamBuilder) => {
      for (const beamSide of [-1, 1]) {
        addTaperedTube(
          beamBuilder,
          [
            [beamSide * 1.45, 1.1, CAR_LENGTH / 2 + 0.2],
            [beamSide * 2.2, 0.2, CAR_LENGTH / 2 + 16],
          ],
          [0.5, 3.2],
          (share: number) => [1, 0.9, 0.6, 1.2 - 0.19 * share],
          12,
        );
      }
    });
    const foamRings = [...Array(HUMPS * 2)].map(() => createFoamRing(scene, 5.2));
    const leadSplash = createBigSplash(scene, 9, 11);
    const secondSplash = createBigSplash(scene, 7, 7);
    const waterCrossings: number[] = [];
    for (let humpIndex = 0; humpIndex < HUMPS; humpIndex++) {
      const crossingAngle = Math.asin(-WAVE_BASE / HUMP_HEIGHT);
      waterCrossings.push(
        ((crossingAngle + 2 * Math.PI * humpIndex) / HUMPS) * TRACK_RADIUS,
        ((Math.PI - crossingAngle + 2 * Math.PI * humpIndex) / HUMPS) * TRACK_RADIUS,
      );
    }
    waterCrossings.sort((a, b) => a - b);
    const boatBone = scene.bone();
    scene.mesh(
      {
        bone: boatBone,
      },
      (boatBuilder) => {
        boatBuilder.loft(
          [
            [-3, 0.7, 0.9],
            [-2.4, 1, 0.75],
            [0, 1.15, 0.7],
            [2, 0.8, 0.8],
            [3.2, 0.08, 1.15],
          ].map(([hullZ, hullHalfWidth, deckHeight]) => [
            [-hullHalfWidth * 0.5, -0.2, hullZ],
            [-hullHalfWidth, deckHeight, hullZ],
            [hullHalfWidth, deckHeight, hullZ],
            [hullHalfWidth * 0.5, -0.2, hullZ],
          ]),
          linearColor('#8a5a30'),
          1,
        );
        boatBuilder.box(0, 0.35, -0.6, 1.9, 0.1, 0.4, linearColor('#5a3a20'));
      },
    );
    const rower = scene.man({
      top: '#e8701a',
      vest: '#ffd21c',
      stripe: '#e8e8e8',
      hat: 'cap',
      hatc: '#c4121a',
      height: 2.6,
      solid: false,
    });
    const flagBone = addPaintedBone(scene, (flagBuilder) => {
      flagBuilder.cylinder(
        0,
        -0.2,
        0,
        [
          [0.04, 0],
          [0.04, 1.7],
        ],
        linearColor('#e8e0c8'),
        6,
      );
      flagBuilder.box(0.55, 0.95, 0, 1.05, 0.7, 0.04, linearColor('#f2be2c'));
    });
    const nextStopSign = createSpeechSign(
      scene,
      `\u0421\u041B\u0415\u0414\u0423\u042E\u0429\u0410\u042F \u2014
\u041F\u041B\u041E\u0429\u0410\u0414\u042C \u041B\u0415\u041D\u0418\u041D\u0410.
\u0412\u041F\u041B\u0410\u0412\u042C`,
      15,
      6.3,
    );
    const onTimeSign = createSpeechSign(scene, 'ПО РАСПИСАНИЮ!', 8, 2.4);
    const TRAIN_SPEED = 15.5;
    const trainLength = CAR_COUNT * CAR_LENGTH;
    const runLength = LOOP_LENGTH + trainLength + 40;
    const runPeriod = runLength / TRAIN_SPEED;
    return {
      tick(time: number, deltaTime) {
        const clock = time < 0 ? 0 : time;
        const cycle = time < 0 ? -1 : time % runPeriod;
        const headDistance = cycle < 0 ? -1 : cycle * TRAIN_SPEED;
        const startDistance = waterCrossings[3] - 26;
        cars.forEach((car, carIndex) => {
          const carDistance = headDistance - carIndex * CAR_LENGTH - CAR_LENGTH / 2;
          if (headDistance < 0 || carDistance < -CAR_LENGTH || carDistance > LOOP_LENGTH + CAR_LENGTH * 1.4) {
            car.set(HIDDEN_PLACE);
            return;
          }
          const trackDistance = startDistance + carDistance;
          const sinkDepth =
            carDistance > LOOP_LENGTH - 6 ? (carDistance - LOOP_LENGTH + 6) * 0.55 : carDistance < 14 ? (14 - carDistance) * 0.6 : 0;
          const position = trackPoint(trackDistance);
          const aheadPoint = trackPoint(trackDistance + 4);
          const behindPoint = trackPoint(trackDistance - 4);
          const dx = aheadPoint[0] - behindPoint[0];
          const dy = aheadPoint[1] - behindPoint[1] - (carDistance > LOOP_LENGTH - 6 ? 4 : carDistance < 14 ? -4 : 0);
          const dz = aheadPoint[2] - behindPoint[2];
          car.set({
            x: position[0],
            y: position[1] - sinkDepth - 1.8,
            z: position[2],
            a: headingDegrees(dx, dz),
            pitch: -Math.atan2(dy, vectorLength(dx, dz)) / DEGREE,
            roll: 2.5 * Math.sin(clock * 2 - carIndex),
          });
        });
        if (headDistance > 0 && headDistance < LOOP_LENGTH) {
          headlightBeam.set(scene.mats[cars[0].boneIndex].clone());
        } else {
          headlightBeam.set(HIDDEN_PLACE);
        }
        setBoneFade(scene, headlightBeam, 0.75);
        foamRings.forEach((foamRing, crossingIndex) => {
          const crossing = waterCrossings[crossingIndex];
          const crossingDistance = (((crossing - startDistance) % LOOP_LENGTH) + LOOP_LENGTH) % LOOP_LENGTH;
          const foamStrength =
            headDistance < 0
              ? 0
              : smoothStepPose(headDistance, crossingDistance - 4, crossingDistance + 4) *
                (1 - smoothStepPose(headDistance, crossingDistance + trainLength, crossingDistance + trainLength + 34));
          foamRing.at(Math.cos(crossing / TRACK_RADIUS) * TRACK_RADIUS, Math.sin(crossing / TRACK_RADIUS) * TRACK_RADIUS, foamStrength);
        });
        waterCrossings.forEach((splashCrossing, splashIndex) => {
          const splashDistance = (((splashCrossing - startDistance) % LOOP_LENGTH) + LOOP_LENGTH) % LOOP_LENGTH;
          once(headDistance < 0 ? -1 : headDistance / TRAIN_SPEED, 'x' + splashIndex, splashDistance / TRAIN_SPEED, () =>
            splashAt(
              scene,
              Math.cos(splashCrossing / TRACK_RADIUS) * TRACK_RADIUS,
              Math.sin(splashCrossing / TRACK_RADIUS) * TRACK_RADIUS,
              splashIndex % 2 ? 3 : 6,
              3,
              splashIndex % 2 ? 0.5 : 1.2,
              3,
            ),
          );
        });
        let lastCross = null;
        let previousCross = null;
        for (let i = 0; i < waterCrossings.length; i++) {
          const passDistance = (((waterCrossings[i] - startDistance) % LOOP_LENGTH) + LOOP_LENGTH) % LOOP_LENGTH;
          const sinceCross = (headDistance - passDistance) / TRAIN_SPEED;
          if (headDistance > 0 && sinceCross > 0 && (!lastCross || sinceCross < lastCross[0])) {
            previousCross = lastCross;
            lastCross = [sinceCross, waterCrossings[i]];
          } else if (headDistance > 0 && sinceCross > 0 && (!previousCross || sinceCross < previousCross[0])) {
            previousCross = [sinceCross, waterCrossings[i]];
          }
        }
        for (const [bigSplash, cross] of ([
          [leadSplash, lastCross],
          [secondSplash, previousCross],
        ] as [NonNullable<typeof leadSplash>, number[] | null][])) {
          if (cross) {
            bigSplash.at(Math.cos(cross[1] / TRACK_RADIUS) * TRACK_RADIUS, Math.sin(cross[1] / TRACK_RADIUS) * TRACK_RADIUS, cross[0]);
          } else {
            bigSplash.at(0, 0, -1);
          }
        }
        once(cycle, 'a', 1.2, () => playSceneSound(scene, 420, (sounds) => sounds.boom(70)));
        once(cycle, 'b', 2.8, () => playSceneSound(scene, 420, (chimeSounds) => chimeSounds.sub1('chime')));
        const boatMatrix = floatOnWaves(scene, 4, TRACK_RADIUS + 15, 170, 3, 1.6).multiply(
          poseMatrix({
            a: -90,
          }),
        );
        const seatPoint = new Vector3(0, 0.45, 0).applyMatrix4(boatMatrix);
        boatBone.set(boatMatrix);
        rower
          .at(seatPoint.x, seatPoint.z, -160, seatPoint.y)
          .pose(
            composePose(
              'relax',
              gripOnShaft(
                0,
                [-0.34 - 0.07 * Math.sin(clock * 6), 1.7, 0.2],
                [-0.5 * Math.sin(clock * 6), 1, 0.1],
                [1, 0, 0.2],
                [-1, -0.6, -0.1],
              ),
              handPoses.toLeftHand(handPoses.handOnHip),
            ),
          );
        attachToHand(flagBone, rower);
        const headPos = rower.head();
        onTimeSign.show(headPos.x, headPos.y + 0.6, headPos.z, rampUpDown(cycle, 7, 7.4, 10, 10.5));
        const frontPoint = headDistance > 0 ? trackPoint(startDistance + headDistance - CAR_LENGTH / 2) : [0, 0, 0];
        nextStopSign.show(frontPoint[0], Math.max(3, frontPoint[1]) + 7, frontPoint[2], rampUpDown(cycle, 2.6, 3, 6.4, 6.9));
      },
    };
  },
};
