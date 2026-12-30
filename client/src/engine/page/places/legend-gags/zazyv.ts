// @ts-nocheck
import {
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  ellipseRing,
  linearColor,
  loopTime,
  mirrorHandPose,
  rampUpDown,
  setBoneOnTorso,
} from '../scene-kit.ts';
import { handPoses } from '../scene-kit/hand-poses.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';

export const zazyvScene: Scene = {
  id: 'zazyv',
  title: 'Экскурсии по рекам и каналам',
  words: ['зазывала', 'мегафон', 'экскурсии', 'реки и каналы', 'развод мостов', 'кораблики'],
  x: 587.1,
  y: -456,
  yaw: 194,
  cameraView: [-0.4, 8.2, -0.4, -1, 2],
  clear: 9,
  note: 'На Невском этот голос слышно раньше, чем видно Казанский собор.',
  build(stage) {
    stage.mesh(
      {
        x: -3.4,
        z: -0.3,
      },
      (crate) => {
        crate.box(0, 0, 0, 1, 0.55, 0.8, linearColor('#8a5a30'));
        for (const slatY of [0.1, 0.32]) {
          crate.box(0, slatY, 0.405, 0.96, 0.14, 0.02, linearColor('#a87444'));
        }
      },
    );
    const barker = stage.man({
      x: -3.4,
      z: -0.3,
      a: 90,
      y: 0.55,
      top: '#f2f2ee',
      pants: '#1c2a4a',
      hat: 'cap',
      hatc: '#1c2a4a',
      beard: 1,
      fat: 0.35,
      rightHandPose: 1,
      height: 1.8,
    });
    stage.mesh(
      {
        man: barker,
        hold: 'back',
      },
      (stripes) => {
        for (const stripeY of [-0.32, -0.2, -0.08, 0.04]) {
          stripes.loft(
            [ellipseRing(stripeY, 0, 0.13, 0.2, 0.137, 12), ellipseRing(stripeY + 0.055, 0, 0.13, 0.202, 0.138, 12)],
            linearColor('#1f5fb5'),
          );
        }
      },
    );
    const megaphoneBone = stage.bone();
    stage.mesh(
      {
        bone: megaphoneBone,
      },
      (horn) => {
        horn.loft(
          [
            [-0.2, 0.06],
            [0, 0.08],
            [0.42, 0.17],
            [0.62, 0.32],
          ].map(([z, radius]) => {
            const ring = [];
            for (let i = 0; i < 14; i++) {
              ring.push([Math.cos((i / 7) * Math.PI) * radius, Math.sin((i / 7) * Math.PI) * radius, z]);
            }
            return ring;
          }),
          linearColor('#e8e8e4', 0.1),
          1,
        );
        horn.box(0, -0.21, 0, 0.04, 0.16, 0.05, linearColor('#2a2c33'));
        horn.loft(
          [
            [0.6, 0.32],
            [0.64, 0.335],
            [0.66, 0.32],
          ].map(([z, radius]) => {
            const ring = [];
            for (let i = 0; i < 14; i++) {
              ring.push([Math.cos((i / 7) * Math.PI) * radius, Math.sin((i / 7) * Math.PI) * radius, z]);
            }
            return ring;
          }),
          linearColor('#d8261c'),
        );
      },
    );
    addSignPanel(
      stage,
      {
        x: -3.6,
        y: 1.9,
        z: -2.1,
        a: 8,
      },
      2.1,
      1.41,
      `\u0420\u0415\u041A\u0418 \u0418 \u041A\u0410\u041D\u0410\u041B\u042B
\u0440\u0430\u0437\u0432\u043E\u0434 \u043C\u043E\u0441\u0442\u043E\u0432
01:00`,
      {
        background: '#0f3f86',
        textColor: '#ffffff',
        edge: '#ffffff',
      },
    );
    stage.mesh(
      {
        x: -3.6,
        z: -2.15,
        a: 8,
      },
      (signPosts) => {
        for (const side of [-1, 1]) {
          signPosts.box(side * 0.9, 0, 0, 0.07, 3.2, 0.05, linearColor('#d8d8d4'));
        }
      },
    );
    const soundRings: Bone[] = [];
    for (let i = 0; i < 9; i++) {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (ring) => {
          const circle = [];
          for (let i = 0; i <= 20; i++) {
            circle.push([Math.cos((i / 10) * Math.PI), Math.sin((i / 10) * Math.PI), 0]);
          }
          addTubePath(ring, circle, 0.045, i % 3 == 0 ? linearColor('#ff5a2a', 2) : linearColor('#ffffff', 2), 5);
        },
      );
      soundRings.push(bone);
    }
    const touristLooks: [string, number, string, string][] = [
      ['#b5442a', 0, 'cap', '#e8c040'],
      ['#3f7f5a', 1, 'beanie', '#d84a7a'],
      ['#4a4f8a', 0, 'top', '#17181a'],
      ['#d8a030', 1, 'cap', '#2a8ad0'],
      ['#6a6f76', 0, 'beanie', '#c8281e'],
    ];
    const tourists = touristLooks.map(([topColor, isFemale, hat], i) =>
      stage.man({
        x: 3,
        z: 0,
        isFemale,
        top: topColor,
        pants: '#23262e',
        coat: i % 2,
        hair: '#3a2a1e',
        long: isFemale,
        phone: i % 2,
        height: 1.68 + 0.04 * i,
      }),
    );
    const hats = touristLooks.map(([, , hat, hatColor]) => {
      const bone = stage.bone(HIDDEN_PLACE);
      const paint = linearColor(hatColor);
      stage.mesh(
        {
          bone,
        },
        (mesh) => {
          if (hat == 'top') {
            mesh.cylinder(
              0,
              0,
              0,
              [
                [0.16, 0],
                [0.16, 0.02],
                [0.1, 0.03],
                [0.105, 0.24],
                [0, 0.25],
              ],
              paint,
              14,
            );
          } else {
            mesh.cylinder(
              0,
              0,
              0,
              [
                [0.105, 0],
                [0.1, 0.07],
                [0.05, 0.13],
                [0, 0.14],
              ],
              paint,
              12,
            );
            if (hat == 'cap') {
              mesh.box(0, 0, 0.13, 0.14, 0.02, 0.1, paint);
            } else {
              addSphereShape(mesh, 0, 0.17, 0, 0.045, linearColor('#ffffff'), 7);
            }
          }
        },
      );
      return bone;
    });
    const megaphoneRightPose = makeHandPose('R', [-0.01, 1.5, 0.31], [0, 1, 0.1], [1, 0, 0.1]);
    const megaphoneLeftPose = mirrorHandPose({
      handPoint: [-0.1, 1.5, 0.5],
      fingerDirection: [0.45, 0.35, 0.8],
      palmNormal: [0.5, 0.85, -0.1],
      elbowDirection: [-0.5, -1, -0.1],
    });
    const sleeperMan = stage.man({
      x: 6,
      z: 1.6,
      a: -90,
      top: '#2a2c33',
      coat: 1,
    });
    const sleeperWoman = stage.man({
      x: 6.5,
      z: 1.6,
      a: -90,
      isFemale: 1,
      top: '#c02a4a',
      coat: 1,
      long: 1,
      hair: '#c8a050',
    });
    const toursBubble = createThoughtSign(
      stage,
      `\u042D\u041A\u0421\u041A\u0423\u0420\u0421\u0418\u0418
\u041F\u041E \u0420\u0415\u041A\u0410\u041C
\u0418 \u041A\u0410\u041D\u0410\u041B\u0410\u041C!!!`,
      3.6,
    );
    const weWantBubble = createThoughtSign(
      stage,
      `\u041D\u0430\u043C
\u043D\u0430 \u0440\u0430\u0437\u0432\u043E\u0434`,
      2.1,
    );
    const bridgesBubble = createThoughtSign(stage, 'МОСТОВ?', 2.2);
    const noBubble = createThoughtSign(stage, 'Нет.', 1.1);
    const shoutTimes = [1.6, 7.2];
    return {
      tick(clock: number) {
        clock = loopTime(clock, 26);
        const time = Math.max(0, clock);
        const shouts = shoutTimes.map((startTime) => rampUpDown(time, startTime, startTime + 0.35, startTime + 3.6, startTime + 4));
        const shout = Math.max(...shouts);
        const call = rampUpDown(time, 17.4, 17.6, 18.4, 18.8);
        barker.at(-3.4, -0.3, 90, 0.55).pose({
          rightGrip: megaphoneRightPose,
          leftGrip: megaphoneLeftPose,
          torso: [4 - 16 * shout + 2 * shout * Math.sin(time * 30), 0, 0],
          head: [2 - 10 * shout, 0, 0],
          leftLeg: [14 * shout, 6],
          rightLeg: [-12 * shout, 6],
        });
        setBoneOnTorso(megaphoneBone, barker, {
          y: 1.63,
          z: 0.3,
          pitch: -4 + shout * 2 * Math.sin(time * 40),
          scale: 0.85 * (1 + 0.2 * Math.max(shout, call)),
        });
        soundRings.forEach((ring, i) => {
          const t = (time * 1.15 + i / 9) % 1;
          const isBroadcasting = shout > 0.5 || call > 0.5;
          ring.set(
            isBroadcasting
              ? {
                  x: -2.5 + t * 6.2,
                  y: 1.95 - 0.35 * t,
                  z: -0.1,
                  a: 90,
                  scale: [0.3 + 1.25 * t, 0.3 + 1.25 * t, 1 + t],
                }
              : HIDDEN_PLACE,
          );
        });
        tourists.forEach((tourist, i) => {
          const homeX = 2.25 + i * 0.5 - (i % 2) * 0.2;
          const homeZ = -1 + (i % 3) * 0.9;
          const arrive = smoothStepPose(time, -1, 1.3);
          const firstBlast = smoothStepPose(time, 1.7 + i * 0.14, 2.1 + i * 0.14) * (1 - smoothStepPose(time, 5.6, 6.1));
          const secondBlast = smoothStepPose(time, 7.3 + i * 0.12, 7.7 + i * 0.12) * (1 - smoothStepPose(time, 11.1, 11.6));
          const approach = smoothStepPose(time, 12 + i * 0.35, 14.6 + i * 0.35);
          const leave = smoothStepPose(time, 23.4, 25.6);
          const retreat = 0.7 * smoothStepPose(time, 2, 5.4) + 0.6 * smoothStepPose(time, 7.6, 11);
          const shovedX = homeX - 1.7 + retreat * (0.45 + 0.04 * i);
          const blasted = Math.max(firstBlast, secondBlast);
          const queueX = -1.9 + i * 0.8;
          const x = lerp(lerp(shovedX, queueX, approach), homeX - 1.7, leave);
          const z = lerp(lerp(homeZ, 0.2, approach), homeZ, leave);
          const isWalking = (approach > 0 && approach < 1) || (leave > 0 && leave < 1);
          tourist.at(x, z, leave > 0 && leave < 1 ? 90 : -90);
          tourist.pose(
            isWalking
              ? makeWalkPose((approach + leave) * 3.2 + i * 0.2, 0.9)
              : blendPoses(
                  approach >= 1
                    ? i % 2
                      ? namedPoses.phone
                      : {
                          ...namedPoses.relax,
                          head: [0, 10 * Math.sin(time + i), 0],
                        }
                    : {
                        ...namedPoses.relax,
                        head: [0, 14 * Math.sin(time * 1.4 + i), 0],
                      },
                  {
                    tilt: -20,
                    torso: [14, 0, 0],
                    head: [14, 0, 0],
                    rightGrip: handPoses.shadeEyes,
                    leftGrip: mirrorHandPose(handPoses.stopHand),
                    leftLeg: [36, 5],
                    rightLeg: [2, 5],
                    leftKnee: 8,
                    rightKnee: 26 + 8 * Math.sin(time * 22 + i),
                  },
                  blasted,
                ),
          );
          const head = tourist.head();
          const hatFlight = clampUnit((time - 2 - i * 0.14) / 2.2);
          const isHatOn = approach >= 1 || time < 2 + i * 0.14;
          hats[i].set(
            isHatOn
              ? {
                  x: head.x,
                  y: head.y + 0.02,
                  z: head.z,
                  a: 90,
                }
              : hatFlight < 1
                ? {
                    x: head.x * 0 + homeX - 1.6 + hatFlight * (2.4 + i * 0.1),
                    y: 1.75 + 2.2 * hatFlight * (1 - hatFlight) * 2 - 1.62 * hatFlight,
                    z: homeZ - 0.4 * hatFlight * (i % 2 ? 1 : -1),
                    a: time * 300,
                    roll: time * 420,
                  }
                : {
                    x: homeX + 0.1 + i * 0.1 + (approach > 0 ? -(approach * (homeX + 0.1 + i * 0.1 - queueX)) : 0),
                    y: 0.06 + approach * 1.66,
                    z: lerp(homeZ - 0.4 * (i % 2 ? 1 : -1), 0.2, approach),
                  },
          );
        });
        const comeOut = smoothStepPose(time, 14.4, 16.8);
        const goBack = smoothStepPose(time, 21.2, 24);
        [sleeperMan, sleeperWoman].forEach((sleeper, i) => {
          const outside = comeOut * (1 - goBack);
          const x = lerp(4.2 + i * 0.6, 0.35 + i * 0.62, outside);
          const isMoving = (comeOut > 0 && comeOut < 1) || (goBack > 0 && goBack < 1);
          sleeper.at(x, lerp(12.5, 1.75, outside) + 0.12 * i, isMoving ? (goBack > 0 ? 20 : 200) : -90).pose(
            isMoving
              ? makeWalkPose(outside * 8, 0.9)
              : {
                  ...namedPoses.crossed,
                  head: [-10, i ? 60 : -60, 0],
                },
          );
        });
        toursBubble.show(-1.4, 2.75 + 0.06 * Math.sin(time * 40) * shout, 0.5, shout * 1.1);
        weWantBubble.show(0.5, 2.15, 1.9, rampUpDown(time, 16.8, 17, 20.6, 20.9));
        bridgesBubble.show(-2.6, 2.9, 0.2, call * 1.2);
        noBubble.show(1.3, 2.1, 2.1, rampUpDown(time, 19, 19.2, 20.8, 21));
      },
    };
  },
};
