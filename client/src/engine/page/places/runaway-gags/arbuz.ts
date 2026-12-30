import {
  DEGREE,
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  linearColor,
  loopTime,
  mirrorHandPose,
  rampUpDown,
  setBoneToHand,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { cheerPose, makeRunPose, makeTwoHandGrip, runawayPhase } from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';
import type { HatKind } from '../../people/body/outfit.ts';
import type { PosedPerson } from '../../people/figure.ts';

interface Chaser extends PosedPerson {
  spoonBone?: Bone;
}

const getFootbridgeHeight = (x: number) => {
  const rise = Math.max(0, Math.abs(x) - 4.6);
  return rise * rise * 0.2;
};

export const arbuzScene: Scene = {
  id: 'arbuz',
  title: 'Арбуз сбежал с прилавка',
  words: ['арбуз', 'владимирская', 'кузнечный рынок', 'насос', 'бахча', 'сладкий'],
  x: 1784.2,
  y: -1180,
  yaw: 91,
  cameraView: [0.3, 11.5, 0.1, -1, 2],
  clear: 10,
  size: 40,
  near: 80,
  r: 45,
  len: 32,
  note: 'Владимирская площадь, до Кузнечного рынка минута пешком. Арбузу хватило сорока секунд.',
  build(stage) {
    const rindGreen = linearColor('#4f9a3a', 0.1);
    const stripeGreen = linearColor('#1d4a22', 0.1);
    const melonBone = stage.bone();
    const halfBones = [stage.bone(HIDDEN_PLACE), stage.bone(HIDDEN_PLACE)];
    const fleshBones = [stage.bone(HIDDEN_PLACE), stage.bone(HIDDEN_PLACE)];
    stage.mesh(
      {
        bone: melonBone,
        roll: 90,
      },
      (melon) => {
        addSphereShape(melon, 0, 0, 0, 1.5, rindGreen, 22);
        for (let stripeIndex = 0; stripeIndex < 9; stripeIndex++) {
          const stripe = [];
          const meridian = (stripeIndex / 9) * 2 * Math.PI;
          for (let i = 1; i < 10; i++) {
            const latitude = -Math.PI / 2 + (Math.PI * i) / 10;
            const longitude = meridian + 0.09 * (i % 2 ? 1 : -1);
            stripe.push([
              Math.cos(latitude) * Math.cos(longitude) * (1.5 - 0.05),
              Math.sin(latitude) * (1.5 - 0.05),
              Math.cos(latitude) * Math.sin(longitude) * (1.5 - 0.05),
            ]);
          }
          addTubePath(
            melon,
            stripe,
            stripe.map((point, i) => 0.07 + 0.09 * Math.sin(((i + 1) / 10) * Math.PI)),
            stripeGreen,
            5,
          );
        }
        addTubePath(
          melon,
          [
            [0, 1.5 - 0.05, 0],
            [0.05, 1.5 + 0.2, 0],
            [0.2, 1.5 + 0.28, 0],
          ],
          0.05,
          linearColor('#6a5a2a'),
          5,
        );
      },
    );
    halfBones.forEach((bone) =>
      stage.mesh(
        {
          bone,
        },
        (half) => {
          const profile = [];
          for (let i = 0; i <= 8; i++) {
            const latitude = -Math.PI / 2 + ((Math.PI / 2) * i) / 8;
            profile.push([Math.cos(latitude) * 1.5, Math.sin(latitude) * 1.5]);
          }
          half.cylinder(0, 0, 0, profile, rindGreen, 20);
          const rimProfile = [];
          for (let i = 0; i <= 7; i++) {
            const latitude = ((-Math.PI / 2) * i) / 7;
            rimProfile.push([Math.cos(latitude) * 1.5 * 0.92, Math.sin(latitude) * 1.5 * 0.92]);
          }
          half.cylinder(0, 0, 0, [[1.5, 0], ...rimProfile], linearColor('#d8ecb8'), 20);
          for (let stripeIndex = 0; stripeIndex < 9; stripeIndex++) {
            const stripe = [];
            for (let i = 1; i <= 6; i++) {
              const latitude = ((-Math.PI / 2) * i) / 6.3;
              const longitude = (stripeIndex / 9) * 2 * Math.PI + 0.08 * (i % 2 ? 1 : -1);
              stripe.push([
                Math.cos(latitude) * Math.cos(longitude) * (1.5 - 0.04),
                Math.sin(latitude) * (1.5 - 0.04),
                Math.cos(latitude) * Math.sin(longitude) * (1.5 - 0.04),
              ]);
            }
            addTubePath(half, stripe, 0.09, stripeGreen, 4);
          }
        },
      ),
    );
    fleshBones.forEach((bone) =>
      stage.mesh(
        {
          bone,
        },
        (flesh) => {
          const profile = [];
          for (let i = 0; i <= 7; i++) {
            const latitude = -Math.PI / 2 + ((Math.PI / 2) * i) / 7;
            profile.push([Math.cos(latitude) * 1.5 * 0.9, Math.sin(latitude) * 1.5 * 0.9]);
          }
          flesh.cylinder(0, 0, 0, [...profile, [0, 0.03]], linearColor('#e8303a'), 20);
          for (let seedIndex = 0; seedIndex < 20; seedIndex++) {
            const angle = seedIndex * 2.4;
            const radius = 1.5 * 0.78 * Math.sqrt((seedIndex + 1) / 21);
            addSphereShape(flesh, Math.cos(angle) * radius, 0.02, Math.sin(angle) * radius, 0.055, linearColor('#17120e', 0.1), 5, 0.5);
          }
        },
      ),
    );
    for (const side of [-1, 1]) {
      stage.mesh({}, (ramp) => {
        for (let i = 0; i < 9; i++) {
          const nearX = 4.6 + i * 0.36;
          const farX = nearX + 0.36;
          const nearY = getFootbridgeHeight(nearX);
          const farY = getFootbridgeHeight(farX);
          const plank = [
            [side * nearX, nearY, -1.1],
            [side * farX, farY, -1.1],
            [side * farX, farY, 1.1],
            [side * nearX, nearY, 1.1],
          ].map((point) => [...point]);
          if (side < 0) {
            plank.reverse();
          }
          ramp.loft(
            [plank.map((point) => [point[0], Math.max(0, point[1] - 0.07), point[2]]), plank],
            linearColor(i % 2 ? '#b8864a' : '#a87440'),
            1,
          );
        }
        for (const side2 of [-1, 1]) {
          ramp.box(side * 7.7, 0, side2, 0.12, getFootbridgeHeight(7.7), 0.12, linearColor('#6a4a2c'));
        }
      });
    }
    stage.mesh(
      {
        x: -4.9,
        z: -2.3,
      },
      (stall) => {
        stall.box(0, 0, 0, 3.4, 0.9, 1, linearColor('#8a5a30'));
        for (let i = 0; i < 7; i++) {
          addSphereShape(stall, -1.4 + i * 0.47, 1.08, 0.1 - 0.3 * (i % 2), 0.22, linearColor(i % 2 ? '#3f8f3a' : '#58a848', 0.1), 9);
        }
        for (const side of [-1, 1]) {
          stall.box(side * 1.6, 0.9, -0.35, 0.07, 2, 0.07, linearColor('#d8d8d4'));
        }
        for (let i = 0; i < 8; i++) {
          stall.box(-1.575 + i * 0.45, 2.9, 0, 0.45, 0.06, 1.7, linearColor(i % 2 ? '#ffffff' : '#2fae4e'));
        }
      },
    );
    addSignPanel(
      stage,
      {
        x: -4.9,
        y: 2.95,
        z: 0.6,
      },
      3.2,
      0.72,
      'АРБУЗЫ • САМИ РАСТУТ',
      {
        background: '#c8281e',
        textColor: '#ffffff',
        edge: '#ffffff',
      },
    );
    const seller = stage.man({
      x: -6.6,
      z: 1.5,
      a: 90,
      top: '#f4f0e6',
      vest: '#2f5f3a',
      pants: '#23262e',
      beard: 1,
      fat: 0.5,
      hat: 'cap',
      hatc: '#5a5a52',
      hair: '#17120e',
      rightHandPose: 1,
      leftHandPose: 1,
      height: 1.74,
    });
    const pumpBone = stage.bone();
    const handleBone = stage.bone();
    const hoseBone = stage.bone(HIDDEN_PLACE);
    stage.mesh(
      {
        bone: pumpBone,
      },
      (pump) => {
        pump.box(0, 0, 0, 0.4, 0.04, 0.16, linearColor('#17181a'));
        pump.cylinder(
          0,
          0.04,
          0,
          [
            [0.05, 0],
            [0.05, 0.6],
          ],
          linearColor('#c8281e', 0.1),
          8,
        );
      },
    );
    stage.mesh(
      {
        bone: handleBone,
      },
      (handle) => {
        handle.cylinder(
          0,
          -0.4,
          0,
          [
            [0.015, 0],
            [0.015, 0.42],
          ],
          linearColor('#c8ccd0', 0.1),
          6,
        );
        handle.box(0, 0, 0, 0.42, 0.05, 0.05, linearColor('#17181a'));
      },
    );
    stage.mesh(
      {
        bone: hoseBone,
      },
      (hose) =>
        addTubePath(
          hose,
          [
            [0, 0, 0],
            [0.35, 0.02, -0.1],
            [0.75, 0.04, -0.5],
            [0.9, 0.4, -1],
          ],
          0.03,
          linearColor('#17181a'),
          6,
        ),
    );
    const chasers = ([
      ['#e0402a', 0, 'none'],
      ['#2f7fd0', 1, 'none'],
      ['#8a4fd0', 0, 'cap'],
      ['#f2c21a', 1, 'beanie'],
      ['#2fae6e', 0, 'beanie'],
    ] as [string, number, HatKind][]).map(([topColor, isFemale, hat], i) => {
      const chaser: Chaser = stage.man({
        x: -1.5,
        z: 0,
        isFemale,
        rightHandPose: 1,
        top: topColor,
        coat: i % 2,
        long: isFemale,
        pants: '#2b3040',
        hat,
        hatc: '#c8281e',
        hair: ['#3a2416', '#c8a050', '#17120e'][i % 3],
        height: 1.66 + 0.04 * (i % 4),
      });
      const spoonBone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone: spoonBone,
        },
        (spoon) => {
          spoon.box(0, -0.06, 0, 0.014, 0.26, 0.018, linearColor('#d8dce0', 0.1));
          addSphereShape(spoon, 0, 0.24, 0, 0.05, linearColor('#d8dce0', 0.1), 8, 1.4, 0.4, 1);
        },
      );
      chaser.spoonBone = spoonBone;
      return chaser;
    });
    const scoopPose = makeHandPose('R', [-0.12, 1.08, 0.44], [0.25, -0.45, 0.85], [0.4, -0.7, -0.5]);
    const eatPose = makeHandPose('R', [-0.17, 1.47, 0.31], [0.62, 0.42, -0.66], [0.2, -0.8, -0.4]);
    const ecoBubble = createThoughtSign(
      stage,
      `\u042D\u043A\u043E\u043B\u043E\u0433\u0438\u0447\u0435\u0441\u043A\u0438
\u0447\u0438\u0441\u0442\u044B\u0439!`,
      2.4,
    );
    const catchItBubble = createThoughtSign(stage, 'ДЕРЖИ ЕГО!', 2.4);
    const screamBubble = createThoughtSign(stage, 'А-А-А!', 1.7);
    const ripeBubble = createThoughtSign(stage, 'Спелый!', 1.8);
    const dibsBubble = createThoughtSign(
      stage,
      `\u0427\u0443\u0440, \u043C\u043D\u0435
\u0441\u0435\u0440\u0451\u0434\u043A\u0443`,
      2,
    );
    const rollKeys = [
      [4.9, -5.3],
      [8.7, 7.1],
      [12.5, -6.7],
      [15.7, 4.4],
      [18.2, -1.7],
      [20, 0],
    ];
    return {
      tick(clock: number) {
        clock = loopTime(clock, 32);
        const time = Math.max(0, clock);
        let melonX = rollKeys[0][1];
        let rollSpeed = 0;
        for (let i = 1; i < rollKeys.length; i++) {
          if (time > rollKeys[i - 1][0]) {
            const t = runawayPhase(time, rollKeys[i - 1][0], rollKeys[i][0]);
            const span = rollKeys[i][1] - rollKeys[i - 1][1];
            melonX = rollKeys[i - 1][1] + (span * (1 - Math.cos(t * Math.PI))) / 2;
            rollSpeed = t < 1 ? span * Math.sin(t * Math.PI) : 0;
          }
        }
        const getPumpGrip = (side: number, press: number) => makeTwoHandGrip(0.14, (1.085 - 0.3 * press) / 0.945, 0.43)(side);
        const pumpDuration = 4.4;
        const strokeCount = (time / pumpDuration) * 6;
        const inflation =
          0.14 +
          0.86 *
            Math.min(
              1,
              (Math.floor(Math.min(strokeCount, 6)) + smoothStepPose(strokeCount % 1, 0.35, 0.6) * (strokeCount < 6 ? 1 : 0)) / 6,
            );
        const isSplit = time > 20.6;
        melonBone.set(
          isSplit
            ? HIDDEN_PLACE
            : {
                x: melonX,
                y: getFootbridgeHeight(melonX) + 1.5 * inflation,
                z: 0,
                roll:
                  -(melonX - rollKeys[0][1]) / 1.5 / DEGREE +
                  (time > 20 ? 2 * Math.sin(time * 60) * rampUpDown(time, 20, 20.2, 20.4, 20.6) : 0),
                scale: inflation * (1 + 0.05 * rampUpDown(strokeCount % 1, 0.35, 0.5, 0.6, 0.9) * (strokeCount < 6 ? 1 : 0)),
              },
        );
        const split = smoothStepPose(time, 20.6, 21.7);
        const scooped = runawayPhase(time, 22.6, 27.6);
        const rollApart = smoothStepPose(time, 28.4, 31.6);
        halfBones.forEach((bone, i) => {
          const side = i ? 1 : -1;
          const halfX = side * (0.02 + 1.75 * split) + side * rollApart * 9;
          const rock = 8 * Math.exp(-(time - 21.7) * 1.2) * Math.sin((time - 21.7) * 6) * (split >= 1 ? 1 : 0);
          const halfSpot = {
            x: halfX,
            y: 1.5,
            z: 0.1 * split,
            roll: side * 90 * (1 - split) + rock,
            pitch: 52 * split,
          };
          const tiltRad = halfSpot.pitch * DEGREE;
          bone.set(
            isSplit && rollApart < 0.995
              ? {
                  ...halfSpot,
                  scale: 1 - 0 * rollApart,
                }
              : HIDDEN_PLACE,
          );
          const fleshScale = 1 - 0.8 * scooped;
          const fleshDrop = -1.5 * 0.55 * scooped;
          fleshBones[i].set(
            isSplit && scooped < 1 && rollApart < 0.5
              ? {
                  ...halfSpot,
                  y: 1.5 + fleshDrop * Math.cos(tiltRad) * split,
                  z: halfSpot.z + fleshDrop * Math.sin(tiltRad) * split,
                  scale: [fleshScale, 1 - 0.7 * scooped, fleshScale],
                }
              : HIDDEN_PLACE,
          );
        });
        const pumpPush = time < pumpDuration ? rampUpDown(strokeCount % 1, 0.05, 0.3, 0.4, 0.7) : 0;
        const sellerStep = smoothStepPose(time, 5.2, 6.6);
        const sellerReturn = smoothStepPose(time, 29.4, 31.6);
        const sellerX = lerp(lerp(-6.3, -3.6, sellerStep), -6.3, sellerReturn);
        const sellerZ = lerp(lerp(1.7, 2.3, sellerStep), 1.7, sellerReturn);
        const isSellerWalking = (sellerStep > 0 && sellerStep < 1) || (sellerReturn > 0 && sellerReturn < 1);
        seller
          .at(
            sellerX,
            sellerZ,
            sellerReturn > 0 && sellerReturn < 1 ? -90 : sellerStep > 0 && time < 20 ? 80 : time > 20 && sellerReturn <= 0 ? 60 : 30,
          )
          .pose(
            isSellerWalking
              ? makeRunPose(time * 2)
              : time < 5
                ? {
                    torso: [14 + 22 * pumpPush, 0, 0],
                    rightGrip: getPumpGrip(1, pumpPush),
                    leftGrip: getPumpGrip(-1, pumpPush),
                    leftKnee: 6 + 14 * pumpPush,
                    rightKnee: 6 + 14 * pumpPush,
                    head: [-10, 0, 0],
                  }
                : time < 20
                  ? {
                      rightGrip: handPoses.handOnHead,
                      leftGrip: mirrorHandPose(handPoses.handOnHead),
                      torso: [8 * Math.sin(time * 7), 0, 0],
                      head: [0, melonX * 8, 0],
                    }
                  : blendPoses(namedPoses.relax, cheerPose, rampUpDown(time, 20.8, 21.2, 23.6, 24)),
          );
        pumpBone.set({
          x: -6.1,
          y: 0,
          z: 2.05,
          a: -30,
        });
        handleBone.set({
          x: -6.1,
          y: 1.06 - 0.3 * pumpPush,
          z: 2.05,
          a: -30,
        });
        hoseBone.set(
          time < 4.9
            ? {
                x: -6.1,
                y: 0.08,
                z: 2,
              }
            : HIDDEN_PLACE,
        );
        chasers.forEach((chaser, i) => {
          const lag = 2.25 + i * 0.42;
          const laneZ = [0.55, -0.6, 0.1, -0.95, 0.95][i];
          const isChasing = time > 4.9 && time < 18.2;
          const crowding = clampUnit((Math.abs(melonX) - 3.6) / 2.2);
          const chaseX = clampUnit(melonX + lag, -5, 6.2 + i * 0.3);
          const startX = -2.4 + i * 0.55;
          const eatX = [-2.9, -0.5, 0.35, 2.9, 1.7][i];
          const eatZ = [1.2, 1.75, 1.9, 1.3, 2][i];
          const gather = smoothStepPose(time, 18.4, 20);
          const settle = smoothStepPose(time, 20.7, 21.6);
          const leave = smoothStepPose(time, 28.4, 31.4);
          const x = lerp(
            lerp(lerp(startX, chaseX, smoothStepPose(time, 4.9, 5.8)), lerp(2.4 + i * 0.4, eatX, settle), gather),
            startX,
            leave,
          );
          const z = lerp(
            lerp(laneZ * 1.2 + (chaseX > 5 ? (laneZ > 0 ? 1 : -1) * 0.9 * crowding : 0), lerp(laneZ * 1.4 + 0.6, eatZ, settle), gather),
            laneZ * 1.2,
            leave,
          );
          const heading = isChasing ? (rollSpeed >= 0 ? 90 : -90) : time < 5 ? -90 : Math.atan2((i < 2 ? -1.7 : 1.7) - x, -z) / DEGREE;
          chaser.at(x, z, leave > 0 && leave < 1 ? -90 : heading);
          const isEating = time > 21.6 && time < 28;
          chaser.pose(
            isChasing && Math.abs(rollSpeed) > 1.2
              ? makeRunPose(
                  time * 2.7 + i * 0.21,
                  rollSpeed > 0
                    ? i % 2
                      ? {
                          leftArm: [150, 30, 0],
                          rightArm: [150, 30, 0],
                          leftElbow: 30,
                          rightElbow: 30,
                          head: [0, 0, 0],
                        }
                      : {
                          rightGrip: handPoses.handOnHead,
                        }
                    : i % 2
                      ? {
                          rightArm: [96, 6, 0],
                          rightElbow: 8,
                        }
                      : {
                          leftArm: [96, 6, 0],
                          leftElbow: 8,
                        },
                )
              : leave > 0 && leave < 1
                ? makeWalkPose(time * 1.4 + i * 0.2)
                : isEating
                  ? blendPoses(
                      {
                        ...namedPoses.relax,
                        rightGrip: scoopPose,
                        torso: [18, 0, 0],
                        head: [10, 0, 0],
                      },
                      {
                        ...namedPoses.relax,
                        rightGrip: eatPose,
                        torso: [8, 0, 0],
                        head: [4, 0, 0],
                      },
                      smoothStepPose(Math.sin(time * 4 + i), -0.5, 0.6),
                    )
                  : blendPoses(
                      {
                        ...namedPoses.relax,
                        head: [4, 8 * Math.sin(time * 2 + i), 0],
                      },
                      {
                        rightGrip: handPoses.shrugHand,
                        leftGrip: mirrorHandPose(handPoses.stopHand),
                        torso: [-10, 0, 0],
                      },
                      Math.max(rampUpDown(time, 3.6, 4.2, 4.8, 5.2), rampUpDown(time, 20.3, 20.6, 21.2, 21.7)),
                    ),
          );
          if (isEating) {
            setBoneToHand(chaser.spoonBone!, chaser, 'R');
          } else {
            chaser.spoonBone!.set(HIDDEN_PLACE);
          }
        });
        ecoBubble.show(-5, 2.5, 2.2, rampUpDown(time, 0.6, 0.9, 3.9, 4.2) * 1.1);
        screamBubble.show(
          clampUnit(melonX + 3.2, -4, 6),
          2.6,
          1.2,
          Math.max(rampUpDown(time, 5.8, 6, 8.4, 8.7), rampUpDown(time, 13.2, 13.4, 15.2, 15.5)) * (1.1 + 0.08 * Math.sin(time * 24)),
        );
        catchItBubble.show(clampUnit(melonX + 3.6, -4, 6), 2.6, 1.2, rampUpDown(time, 9.4, 9.6, 12, 12.3) * 1.15);
        ripeBubble.show(-3.2, 2.5, 2.4, rampUpDown(time, 21, 21.3, 23.4, 23.7) * 1.15);
        dibsBubble.show(1.6, 2.5, 2.2, rampUpDown(time, 24, 24.3, 26.8, 27.1) * 1.1);
      },
    };
  },
};
