import {
  DEGREE,
  HIDDEN_PLACE,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  ellipseRing,
  linearColor,
  loopTime,
  rampUpDown,
} from '../scene-kit.ts';
import {
  PAINT_WHITE,
  STEEL_GREY,
  addPropSet,
  addSceneProp,
  addStretchRod,
  cityScenesState,
  hashNoise,
  rightGripAt,
} from '../city-scenes/kit.ts';
import { makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { clampUnit, fract, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { Pose } from '../../people/pose-library.ts';

export const greblyaScene: Scene = {
  id: 'greblya',
  title: 'Гребут изо всех сил',
  words: ['гребля', 'гребной канал', 'лодка', 'верёвка', 'рулевой', 'мегафон', 'весло'],
  x: -5414.4,
  y: 4139.9,
  z: 0.01,
  yaw: 188.5,
  cameraView: [0.3, 7.6, -1.5, -1, -7],
  clear: 7,
  near: 48,
  size: 44,
  note: 'Гребной канал. До рекорда не хватило мелочи: отвязаться.',
  build(stage) {
    const boatRed = linearColor('#d8302a', 0.1);
    const boatBone = stage.bone();
    const rowerCount = 4;
    const seatXs = [2.1, 0.8, -0.5, -1.8];
    stage.mesh(
      {
        bone: boatBone,
      },
      (boat) => {
        boat.loft(
          [
            [-5.6, 0.03, 0.34],
            [-4.6, 0.22, 0.14],
            [-2.8, 0.36, 0.03],
            [0, 0.42, 0],
            [2.8, 0.36, 0.03],
            [4.6, 0.22, 0.14],
            [5.8, 0.03, 0.36],
          ].map(([x, halfWidth, keelY]) =>
            [
              [x, 0.44, -halfWidth],
              [x, keelY + 0.08, -halfWidth * 0.8],
              [x, keelY - 0.08, 0],
              [x, keelY + 0.08, halfWidth * 0.8],
              [x, 0.44, halfWidth],
              [x, 0.36, 0],
            ].map((point) => point),
          ),
          boatRed,
          1,
        );
        for (const seatX of seatXs) {
          boat.box(seatX, 0.34, 0, 0.3, 0.06, 0.36, linearColor('#c08a4c'));
        }
        boat.box(-3.4, 0.36, 0, 0.3, 0.06, 0.36, linearColor('#c08a4c'));
        for (const [i, seatX] of seatXs.entries()) {
          addTubePath(
            boat,
            [
              [seatX - 0.55, 0.4, 0],
              [seatX - 0.55, 0.55, (i % 2 ? -1 : 1) * 0.85],
            ],
            0.025,
            STEEL_GREY,
            5,
          );
        }
        addSphereShape(boat, 5.82, 0.44, 0, 0.08, PAINT_WHITE, 8);
      },
    );
    const rowers = seatXs.map((seatX, i) =>
      stage.man({
        x: 0,
        z: 0,
        rightHandPose: 1,
        leftHandPose: 1,
        top: '#ffffff',
        sleeve: 0,
        pants: '#d8302a',
        hair: ['#3a2414', '#d8a83a', '#1c1412', '#8a4a2a'][i],
        hat: i % 2 ? 'cap' : undefined,
        hatc: '#d8302a',
        height: 1.86,
        solid: false,
      }),
    );
    const coxswain = stage.man({
      x: 0,
      z: 0,
      isFemale: 1,
      height: 1.5,
      top: '#f2c21a',
      pants: '#33405a',
      hat: 'cap',
      hatc: '#f2c21a',
      hair: '#3a2414',
      long: 1,
      solid: false,
    });
    const megaphone = addSceneProp(stage, (cone) =>
      cone.cylinder(
        0,
        0,
        0,
        [
          [0.04, 0],
          [0.05, 0.1],
          [0.15, 0.34],
          [0.17, 0.36],
        ],
        linearColor('#ffffff', 0.1),
        12,
      ),
    );
    const oars = rowers.map(() =>
      addSceneProp(stage, (oar) => {
        oar.cylinder(
          0,
          -1,
          0,
          [
            [0.028, 0],
            [0.022, 3.3],
          ],
          linearColor('#e8d8b0'),
          6,
        );
        oar.loft(
          [
            [2.2, 0.03],
            [2.35, 0.13],
            [2.8, 0.14],
            [2.86, 0.09],
          ].map(([y, halfWidth]) => [
            [-halfWidth, y, -0.014],
            [halfWidth, y, -0.014],
            [halfWidth, y, 0.014],
            [-halfWidth, y, 0.014],
          ]),
          linearColor('#d8302a'),
          1,
        );
      }),
    );
    stage.mesh(
      {
        x: -7.6,
        z: -0.8,
      },
      (pier) => {
        const plankBrown = linearColor('#8a6238');
        for (let i = 0; i < 17; i++) {
          pier.box(0, -1.75, -3.2 + i * 0.62, 2.6, 0.09, 0.56, i % 2 ? plankBrown : linearColor('#9a7040'));
        }
        for (const sideX of [-1.1, 1.1]) {
          for (const pileZ of [-3.2, 1.6, 5]) {
            pier.cylinder(
              sideX,
              -4,
              pileZ,
              [
                [0.11, 0],
                [0.11, 2.6],
              ],
              plankBrown,
              7,
            );
          }
        }
        pier.cylinder(
          0.95,
          -1.7,
          -3.1,
          [
            [0.13, 0],
            [0.13, 0.75],
            [0.17, 0.78],
            [0.17, 0.9],
            [0, 0.95],
          ],
          linearColor('#33363c'),
          9,
        );
      },
    );
    const bollardZ = -3.9;
    const bollardX = -6.65;
    const fisherman = stage.man({
      x: -7.7,
      z: -2.6,
      a: 60,
      top: '#5a6a3a',
      coat: 1,
      pants: '#33363c',
      beard: 1,
      hair: '#d8d4cc',
      hat: 'cap',
      hatc: '#5a6a3a',
      fat: 0.4,
      y: -1.66,
    });
    const ropeSegments = [0, 1, 2, 3].map(() => addStretchRod(stage, linearColor('#f2e8c8'), 0.035, 6));
    const waterDrops = addPropSet(stage, 60, (drop) => addSphereShape(drop, 0, 0, 0, 0.09, linearColor('#e4f2f7', 0.1), 5));
    const ripples = addPropSet(stage, 10, (ripple) =>
      ripple.loft(
        [ellipseRing(0, 0, 0, 0.94, 0.94, 18), ellipseRing(0, 0.03, 0, 1, 1, 18), ellipseRing(0, 0, 0, 1.07, 1.07, 18)],
        linearColor('#dcecf2', 0.1),
      ),
    );
    const strokeBubble = createThoughtSign(stage, 'И — раз! И — раз!', 2.8);
    const fasterBubble = createThoughtSign(stage, 'Быстрее!!!', 2.2);
    const tiedBubble = createThoughtSign(
      stage,
      `\u0412\u044B \u044D\u0442\u043E\u2026
\u043F\u0440\u0438\u0432\u044F\u0437\u0430\u043D\u044B`,
      2.4,
    );
    const countOneBubble = createThoughtSign(stage, 'И — …', 1.4);
    const countTwoBubble = createThoughtSign(stage, '…два', 1.4);
    const recordBubble = createThoughtSign(stage, 'Рекорд!', 1.8);
    const releaseTime = 11.6;
    const startX = 0.4;
    return {
      tick(clock: number, dt: number) {
        cityScenesState.sceneFrameDt = dt || 0.016;
        clock = loopTime(clock, 28);
        const time = Math.max(0, clock);
        const sinceRelease = time - releaseTime;
        const strokeRate = time < 5 ? 3.6 : time < releaseTime ? 6.2 : time < 17 ? 8 : 3;
        const strokePhase =
          time < 5 ? time * 3.6 : time < releaseTime ? 18 + (time - 5) * 6.2 : 18 + (releaseTime - 5) * 6.2 + sinceRelease * 8;
        const stroke = Math.sin(strokePhase);
        const pull = Math.max(0, Math.cos(strokePhase));
        let boatX = startX + 0.16 * stroke;
        if (sinceRelease > 0) {
          boatX = startX + 0.5 * 9 * sinceRelease * sinceRelease;
        }
        if (boatX > 34 || time > 16) {
          boatX = 60;
        }
        if (time > 20) {
          const returnT = clampUnit((time - 20) / 5.4);
          boatX = lerp(-24, startX, 1 - (1 - returnT) * (1 - returnT));
        }
        const isBoatShown = boatX < 40 && boatX > -33;
        const boatY = -2.33 + 0.02 * Math.sin(time * 3);
        boatBone.set(
          isBoatShown
            ? {
                x: boatX,
                y: boatY,
                z: -4.2,
                roll: sinceRelease > 0 && sinceRelease < 2 ? 5 : 0.8 * stroke,
              }
            : HIDDEN_PLACE,
        );
        const isRowing = time < 16 || (time > 20 && time < 24.2);
        const isCheering = time > 24.2;
        rowers.forEach((rower, i) => {
          if (!isBoatShown) {
            rower.at(0, -80, 0);
            rower.y = -20;
            rower.pose('stand');
            oars[i].set(HIDDEN_PLACE);
            return;
          }
          const rowerX = boatX + seatXs[i] + 0.2 * stroke * (isRowing ? 1 : 0);
          const swing = isRowing ? stroke : 0;
          const side = i % 2 ? -1 : 1;
          rower.at(rowerX, -4.2, -90);
          rower.y = boatY + 0.38;
          rower.pose({
            ...namedPoses.sit,
            free: 1,
            dy: -0.78,
            torso: [isRowing ? 16 - 30 * swing * -1 * -1 + -14 * swing * 0 : 0, 0, 0],
            leftArm: [78 - 14 * swing, -10, 0],
            rightArm: [78 - 14 * swing, -10, 0],
            leftElbow: isRowing ? 20 + 40 * Math.max(0, swing) : 40,
            rightElbow: isRowing ? 20 + 40 * Math.max(0, swing) : 40,
            leftLeg: [78, 5],
            rightLeg: [78, 5],
            leftKnee: isRowing ? 34 - 28 * swing : 40,
            rightKnee: isRowing ? 34 - 28 * swing : 40,
            head: [isCheering ? -10 : 4, 0, 0],
            ...(isCheering
              ? {
                  leftArm: [164, 20, 0],
                  rightArm: [164, 20, 0],
                  leftElbow: 6,
                  rightElbow: 6,
                }
              : {}),
          });
          const oarX = boatX + seatXs[i] - 0.55;
          const oarY = boatY + 0.62;
          const oarZ = -4.2 + side * 0.86;
          const sweep = (isRowing ? stroke : 0) * 22;
          const dip = isRowing ? 10 + 7 * clampUnit(Math.cos(strokePhase) * 2.5, -1, 1) : -2;
          oars[i].set({
            x: oarX,
            y: oarY,
            z: oarZ,
            a: side > 0 ? sweep : 180 - sweep,
            pitch: 90 + dip,
          });
          if (!isCheering) {
            const yawRad = -(side > 0 ? sweep : 180 - sweep) * DEGREE;
            const pitchRad = (90 + dip) * DEGREE;
            const oarAxis = [Math.sin(pitchRad) * Math.sin(yawRad), Math.cos(pitchRad), Math.sin(pitchRad) * Math.cos(yawRad)];
            const gripAt = (along: number) =>
              handPoses.to(
                rower,
                [oarX - oarAxis[0] * along, oarY - oarAxis[1] * along, oarZ - oarAxis[2] * along],
                [0, -0.25, 1],
                [0, -1, -0.25],
              );
            rower.pose({
              ...rower.currentPose,
              [side > 0 ? 'leftGrip' : 'rightGrip']: gripAt(0.64),
              [side > 0 ? 'rightGrip' : 'leftGrip']: gripAt(0.92),
            });
          }
        });
        let coxX = boatX - 3.4;
        let coxY = boatY + 0.4;
        const coxZ = -4.2;
        let coxPose: Pose = {
          ...namedPoses.sit,
          free: 1,
          dy: -0.78,
          leftLeg: [78, 8],
          rightLeg: [78, 8],
          leftKnee: 40,
          rightKnee: 40,
          rightGrip: rightGripAt(-0.03, 1.545, 0.24),
          leftArm: [100 + 30 * Math.sin(strokePhase), 20, 0],
          leftElbow: 20,
        };
        let coxHeading = 90;
        let isCoxShown: Flag = isBoatShown;
        const overboardX = startX - 3.4;
        if (sinceRelease > 0 && time < 25.4) {
          isCoxShown = 1;
          coxX = overboardX;
          coxHeading = 90;
          if (sinceRelease < 1.3) {
            coxY = -2.33 + 0.42 + 0.03 * Math.sin(sinceRelease * 30);
            coxPose = {
              ...coxPose,
              leftArm: sinceRelease > 0.7 ? [20, 34, 0] : coxPose.leftArm,
              leftElbow: sinceRelease > 0.7 ? 80 : 20,
              head: [sinceRelease > 0.7 ? 30 : 0, sinceRelease > 0.35 && sinceRelease < 0.7 ? 50 : 0, 0],
            };
          } else if (sinceRelease < 1.75) {
            const fallTime = sinceRelease - 1.3;
            coxY = -2.33 + 0.42 - 4.9 * fallTime * fallTime * 2;
            coxPose = {
              ...namedPoses.stand,
              free: 1,
              leftArm: [170, 14, 0],
              rightArm: [170, 14, 0],
            };
          } else if (sinceRelease < 3) {
            isCoxShown = 0;
          } else {
            const surfacing = smoothStepPose(sinceRelease, 3, 3.5) * (1 - smoothStepPose(time, 24.6, 25.4) * 0);
            coxY = -2.33 - 0.8 - 0.4 * (1 - surfacing) + 0.05 * Math.sin(time * 3) + 0;
            coxX = overboardX;
            coxHeading = 30;
            coxPose = {
              ...namedPoses.stand,
              free: 1,
              rightGrip: rightGripAt(-0.03, 1.545, 0.24),
              leftArm: [70, 60 + 14 * Math.sin(time * 5), 0],
              leftElbow: 20,
              head: [-8, 0, 0],
            };
            if (time > 24.4) {
              const climbBack = smoothStepPose(time, 24.4, 25.4);
              coxY = lerp(coxY, boatY + 0.4, climbBack) + 0.8 * Math.sin(climbBack * Math.PI);
              coxX = lerp(overboardX, boatX - 3.4, climbBack);
              if (climbBack > 0.5) {
                coxPose = {
                  ...namedPoses.sit,
                  free: 1,
                  dy: -0.78,
                  leftLeg: [78, 8],
                  rightLeg: [78, 8],
                  leftKnee: 40,
                  rightKnee: 40,
                  leftArm: [160, 10, 0],
                  rightGrip: rightGripAt(-0.03, 1.545, 0.24),
                };
                coxHeading = 90;
              }
            }
          }
        }
        if (isCoxShown) {
          coxswain.at(coxX, coxZ, coxHeading);
          coxswain.y = coxY;
          coxswain.pose(coxPose);
          const hand = coxswain.hand('R');
          const headingRad = coxHeading * DEGREE;
          megaphone.set({
            x: hand.x - Math.sin(headingRad) * 0.1,
            y: hand.y + 0.035,
            z: hand.z - Math.cos(headingRad) * 0.1,
            a: -coxHeading,
            pitch: 84,
          });
        } else {
          coxswain.at(0, -80, 0);
          coxswain.y = -20;
          megaphone.set(
            sinceRelease > 0
              ? {
                  x: overboardX + 0.4,
                  y: -2.33 + 0.05,
                  z: -4.2 + 0.3,
                  roll: 84,
                }
              : HIDDEN_PLACE,
          );
        }
        const isMoored = time < releaseTime || time > 25.8;
        const mooringPoint = [bollardX, -1, bollardZ];
        const sternPoint = [boatX - 5.5, boatY + 0.4, -4.2];
        const shudder = isMoored ? 0.03 * Math.sin(time * 60) * pull : 0;
        if (isMoored) {
          let from = mooringPoint;
          ropeSegments.forEach((segment, i) => {
            const t = (i + 1) / 4;
            const to = [
              lerp(mooringPoint[0], sternPoint[0], t),
              lerp(mooringPoint[1], sternPoint[1], t) + shudder * Math.sin(t * Math.PI) * 3 - (1 - pull) * 0.22 * Math.sin(t * Math.PI),
              lerp(mooringPoint[2], sternPoint[2], t),
            ];
            segment.set(from, to);
            from = to;
          });
        } else {
          const hand = fisherman.hand('R');
          ropeSegments[0].set(sinceRelease < 9 ? [hand.x, hand.y, hand.z] : null, [hand.x + 0.12, hand.y - 0.7, hand.z]);
          ropeSegments[1].set(sinceRelease < 9 ? [hand.x + 0.12, hand.y - 0.7, hand.z] : null, [hand.x + 0.7, -1.62, hand.z - 0.3]);
          ropeSegments[2].set(null);
          ropeSegments[3].set(null);
        }
        const approach = smoothStepPose(time, 9.6, 10.6) * (1 - smoothStepPose(time, 25.6, 26.6));
        fisherman.at(lerp(-8.1, -7, approach), lerp(-1.6, -3.2, approach), lerp(70, 150, approach));
        fisherman.y = -1.66;
        fisherman.pose(
          (time > 9.6 && time < 10.6) || (time > 25.6 && time < 26.6)
            ? makeWalkPose(time * 1.4, 0.7)
            : approach > 0.9 && time < releaseTime
              ? {
                  ...namedPoses.relax,
                  torso: [36, 0, 0],
                  leftArm: [70 + 8 * Math.sin(time * 9), -6, 0],
                  rightArm: [70 - 8 * Math.sin(time * 9), -6, 0],
                  leftElbow: 20,
                  rightElbow: 20,
                }
              : sinceRelease > 0 && sinceRelease < 9
                ? {
                    ...namedPoses.relax,
                    rightArm: [80, 0, 0],
                    rightElbow: 30,
                    leftArm: [20, 30, 0],
                    leftElbow: 86,
                    head: [0, -40, 0],
                  }
                : time > 5.6 && time < 9.6
                  ? composePose('relax', handPoses.showHand, handPoses.toLeftHand(handPoses.handOnHip))
                  : namedPoses.pockets,
        );
        waterDrops.forEach((drop, i) => {
          if (sinceRelease > 1.7 && sinceRelease < 3.4) {
            const age = sinceRelease - 1.72;
            const upSpeed = 1.5 + hashNoise(i, 7) * 7;
            const angle = hashNoise(i, 2) * 6.28;
            const height = upSpeed * age - 4.9 * age * age;
            drop.set(
              height > 0
                ? {
                    x: overboardX + Math.cos(angle) * age * (0.3 + 2.4 * hashNoise(i, 5)),
                    y: -2.33 + height,
                    z: -4.2 + Math.sin(angle) * age * (0.3 + 2.4 * hashNoise(i, 5)),
                    scale: 1.4,
                  }
                : HIDDEN_PLACE,
            );
            return;
          }
          if (isBoatShown && isRowing) {
            const seatIndex = i % 4;
            const cycle = fract(time * 1.6 + hashNoise(i));
            const upSpeed = 1.6 + hashNoise(i, 2) * (time > 5 ? 3 : 1.8);
            const height = upSpeed * cycle * 0.7 - 2.4 * cycle * cycle;
            drop.set(
              height > 0
                ? {
                    x: boatX + seatXs[seatIndex] - 0.8 - cycle * (1 + hashNoise(i, 3) * 2),
                    y: -2.33 + height,
                    z: -4.2 + (seatIndex % 2 ? -1 : 1) * (2.4 + hashNoise(i, 4) * 0.7),
                    scale: 1.2,
                  }
                : HIDDEN_PLACE,
            );
          } else {
            drop.set(HIDDEN_PLACE);
          }
        });
        ripples.forEach((ripple, i) => {
          const phase = fract(time * 0.7 + i / 10);
          if (sinceRelease > 1.7 && sinceRelease < 6 && i < 4) {
            const splashPhase = fract((sinceRelease - 1.7) * 0.5 + i / 4);
            ripple.set({
              x: overboardX,
              y: -2.33 + 0.02,
              z: -4.2,
              scale: [0.4 + splashPhase * 2.6, 1, 0.4 + splashPhase * 2.6],
            });
            return;
          }
          ripple.set(
            isBoatShown
              ? {
                  x: boatX - 1 - phase * (sinceRelease > 0 && sinceRelease < 4 ? 16 : 5) - (i % 4) * 0.8,
                  y: -2.33 + 0.02,
                  z: -4.2 + (i % 2 ? -2.6 : 2.6) * (sinceRelease > 0 && sinceRelease < 4 ? 0.3 : 1),
                  scale: [0.3 + phase * 0.9, 1, 0.2 + phase * 0.5],
                }
              : HIDDEN_PLACE,
          );
        });
        strokeBubble.show(boatX - 3.2, boatY + 2, -4.2 + 0.4, 1.5 * rampUpDown(time, 0.6, 0.9, 4.4, 4.7));
        fasterBubble.show(boatX - 3.2, boatY + 2, -4.2 + 0.4, 1.6 * rampUpDown(time, 5.2, 5.5, 8, 8.3));
        tiedBubble.show(-7.4, 0.45, -2.2, 1.4 * rampUpDown(time, 7.2, 7.5, 10.8, 11.1));
        countOneBubble.show(
          overboardX,
          -2.33 + 2.2,
          -4.2 + 0.3,
          1.6 * rampUpDown(time, releaseTime + 0.45, releaseTime + 0.6, releaseTime + 1.4, releaseTime + 1.5),
        );
        countTwoBubble.show(
          overboardX,
          -2.33 + 1,
          -4.2 + 0.3,
          1.6 * rampUpDown(time, releaseTime + 4, releaseTime + 4.3, releaseTime + 6.6, releaseTime + 6.9),
        );
        recordBubble.show(boatX + 0.5, boatY + 2.2, -4.2 + 0.4, 1.6 * rampUpDown(time, 24.6, 24.9, 27.2, 27.5) * (isBoatShown ? 1 : 0));
      },
    };
  },
};
