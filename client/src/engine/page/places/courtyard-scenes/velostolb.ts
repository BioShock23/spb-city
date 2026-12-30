import { DEGREE, HIDDEN_PLACE, addSignPanel, addTubePath, createThoughtSign, linearColor, loopTime, rampUpDown } from '../scene-kit.ts';
import { TAU, clampNonNegative, normalizeVector } from '../roadside-gags/kit.ts';
import { addScooter } from '../roadside-gags/samok.ts';
import { aimBone, manLocalToScene } from '../roadside-gags/six.ts';
import { palmDownGrip } from '../roadside-gags.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { pointOnPolyline, polylineLength } from './kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { HatKind } from '../../people/body/outfit.ts';

export const velostolbScene: Scene = {
  id: 'velostolb',
  title: 'Велодорожка ведёт в столб',
  words: ['велодорожка', 'самокат', 'столб', 'проект', 'разметка', 'финляндский вокзал'],
  x: 2238,
  y: 1767,
  yaw: 168,
  cameraView: [-0.3, 9.8, -0.2, 0, 3],
  size: 26,
  clear: 11,
  near: 50,
  r: 30,
  note: 'Дорожку красили по одному проекту, столб ставили по другому. Оба сданы в срок.',
  build(stage) {
    const pathRed = linearColor('#b8402e');
    const markingWhite = linearColor('#f4f4f0');
    const bollardYellow = linearColor('#f2b705');
    const poleGrey = linearColor('#3a4448', 0.1);
    stage.mesh({}, (painter) => {
      painter.box(-3.4, 0, 0, 11.6, 0.022, 1.9, pathRed);
      painter.box(5, 0, 0, 6.4, 0.022, 1.9, pathRed);
      painter.box(2, 0, 0, 1, 0.022, 1.9, pathRed);
      for (const edgeZ of [-0.9, 0.9]) {
        painter.box(-0.6, 0.018, edgeZ, 17.4, 0.012, 0.09, markingWhite);
      }
      for (const arrowX of [-6.4, -3]) {
        painter.loft(
          [
            [
              [arrowX, 0.03, -0.35],
              [arrowX, 0.03, 0.35],
              [arrowX, 0.035, 0.35],
              [arrowX, 0.035, -0.35],
            ],
            [
              [arrowX + 0.9, 0.03, -0.02],
              [arrowX + 0.9, 0.03, 0.02],
              [arrowX + 0.9, 0.035, 0.02],
              [arrowX + 0.9, 0.035, -0.02],
            ],
          ],
          markingWhite,
          1,
        );
      }
      for (const stripeX of [-7, -3.6]) {
        painter.box(stripeX, 0.024, 0, 1.2, 0.01, 0.18, markingWhite);
      }
    });
    stage.panel(
      {
        x: -1.2,
        y: 0.036,
        z: 0.5,
        pitch: -90,
      },
      1.5,
      1,
      stage.paintTexture(260, 170, (ctx, canvasWidth, canvasHeight) => {
        ctx.strokeStyle = '#f4f4f0';
        ctx.lineWidth = 13;
        for (const wheelX of [62, 198]) {
          ctx.beginPath();
          ctx.arc(wheelX, 115, 44, 0, 7);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(62, 115);
        ctx.lineTo(100, 45);
        ctx.lineTo(170, 45);
        ctx.lineTo(198, 115);
        ctx.moveTo(100, 45);
        ctx.lineTo(130, 115);
        ctx.lineTo(170, 45);
        ctx.moveTo(130, 115);
        ctx.lineTo(62, 115);
        ctx.moveTo(80, 38);
        ctx.lineTo(118, 38);
        ctx.moveTo(170, 45);
        ctx.lineTo(164, 22);
        ctx.lineTo(190, 22);
        ctx.stroke();
      }),
    );
    const poleBone = stage.bone();
    const lampBone = stage.bone();
    const poleX = 1.2;
    const detourSignBone = stage.bone();
    stage.mesh(
      {
        bone: poleBone,
      },
      (painter) => {
        painter.cylinder(
          0,
          0,
          0,
          [
            [0.24, 0],
            [0.24, 0.3],
            [0.14, 0.4],
            [0.12, 0.5],
            [0.075, 6],
          ],
          poleGrey,
          10,
        );
        addTubePath(
          painter,
          [
            [0, 5.9, 0],
            [0.15, 6.3, 0],
            [1, 6.45, 0],
          ],
          0.05,
          poleGrey,
          6,
        );
        painter.box(1.1, 6.36, 0, 0.7, 0.1, 0.26, poleGrey);
        for (let i = 0; i < 4; i++) {
          painter.cylinder(
            0,
            0.75 + i * 0.25,
            0,
            [
              [0.125, 0],
              [0.125, 0.13],
            ],
            linearColor(i % 2 ? '#17181a' : '#f2b705'),
            10,
          );
        }
      },
    );
    stage.mesh(
      {
        bone: lampBone,
      },
      (painter) => painter.box(1.1, 6.33, 0, 0.6, 0.03, 0.2, [1, 0.85, 0.5, 0.95]),
    );
    stage.mesh(
      {
        bone: detourSignBone,
      },
      (painter) => {
        painter.cylinder(
          0,
          0,
          0,
          [
            [0.05, 0],
            [0.05, 2.6],
          ],
          linearColor('#9aa0a6', 0.1),
          8,
        );
      },
    );
    addSignPanel(
      stage,
      {
        bone: detourSignBone,
        y: 1.75,
        z: 0.06,
        x: 0,
      },
      1.25,
      0.8,
      `\u041E\u0411\u042A\u0415\u0417\u0414
\u2192`,
      {
        background: '#f2a81e',
        textColor: '#17181a',
        edge: '#17181a',
      },
    );
    const detourPath: number[][] = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      detourPath.push([-1.6 + 5.4 * t, 1.75 * Math.sin(t * Math.PI)]);
    }
    const detourStripes = detourPath.slice(1).map((point, i) => {
      const previous = detourPath[i];
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (painter) => {
          const dx = point[0] - previous[0];
          const dz = point[1] - previous[1];
          const segmentLength = vectorLength(dx, dz);
          const sideX = (-dz / segmentLength) * 0.5;
          const sideZ = (dx / segmentLength) * 0.5;
          const overlap = 0.05;
          painter.loft(
            [
              [
                [previous[0] - dx * overlap + sideX, 0.036, previous[1] - dz * overlap + sideZ],
                [previous[0] - dx * overlap - sideX, 0.036, previous[1] - dz * overlap - sideZ],
                [previous[0] - dx * overlap - sideX, 0.04, previous[1] - dz * overlap - sideZ],
                [previous[0] - dx * overlap + sideX, 0.04, previous[1] - dz * overlap + sideZ],
              ],
              [
                [point[0] + dx * overlap + sideX, 0.036, point[1] + dz * overlap + sideZ],
                [point[0] + dx * overlap - sideX, 0.036, point[1] + dz * overlap - sideZ],
                [point[0] + dx * overlap - sideX, 0.04, point[1] + dz * overlap - sideZ],
                [point[0] + dx * overlap + sideX, 0.04, point[1] + dz * overlap + sideZ],
              ],
            ],
            bollardYellow,
            1,
          );
        },
      );
      return bone;
    });
    const riders = ([
      ['#2f5bb7', '#7ad03a', 'none', 0],
      ['#e0467a', '#f4f4f0', 'none', 1],
      ['#3a7a4a', '#ffd21a', 'beanie', 0],
    ] as [string, string, HatKind, number][]).map(([topColor, scooterColor, hat, isWoman], i) => {
      const scooterBone = stage.bone();
      addScooter(stage, scooterBone, scooterColor);
      return {
        b: scooterBone,
        man: stage.man({
          x: -6 - i,
          z: 0,
          a: 90,
          isFemale: isWoman,
          top: topColor,
          pants: '#2b2e36',
          hat,
          hatc: '#e8502a',
          long: isWoman,
          hair: ['#3a2414', '#c8a050', '#22252b'][i],
          rightHandPose: 1,
          leftHandPose: 1,
          solid: false,
        }),
        startX: -5.6 - i * 1.15,
      };
    });
    const roadWorker = stage.man({
      x: 3,
      z: -1.7,
      a: -60,
      top: '#ff6a13',
      vest: '#c8d400',
      stripe: '#f4f4e8',
      pants: '#4a4a42',
      hat: 'cap',
      hatc: '#f4f4f0',
      fat: 0.6,
      beard: 1,
      rightHandPose: 1,
    });
    const rollerBone = stage.bone();
    const unusedBucket = stage.mesh(
      {
        x: 3.9,
        z: -1.9,
      },
      (painter) => {
        painter.cylinder(
          0,
          0,
          0,
          [
            [0.16, 0],
            [0.19, 0.34],
          ],
          linearColor('#c9ced3', 0.1),
          12,
        );
        painter.cylinder(
          0,
          0.3,
          0,
          [
            [0.17, 0],
            [0, 0.002],
          ],
          bollardYellow,
          12,
        );
      },
    );
    stage.mesh(
      {
        bone: rollerBone,
      },
      (painter) => {
        painter.cylinder(
          0,
          0,
          0,
          [
            [0.018, 0],
            [0.018, 1.35],
          ],
          linearColor('#8a6a42'),
          6,
        );
        addTubePath(
          painter,
          [
            [-0.2, 0, 0],
            [0.2, 0, 0],
          ],
          0.07,
          bollardYellow,
          9,
        );
      },
    );
    const dizzyStars = [0, 1, 2, 3, 4].map(() => {
      const bone = stage.bone(HIDDEN_PLACE);
      stage.mesh(
        {
          bone,
        },
        (painter) => {
          const starYellow = [1, 0.85, 0.1, 0.95];
          painter.box(0, -0.1, 0, 0.05, 0.2, 0.03, starYellow);
          painter.box(0, -0.025, 0, 0.2, 0.05, 0.03, starYellow);
        },
      );
      return bone;
    });
    const bangBubble = createThoughtSign(stage, 'БАМ!', 1.6);
    const whatPoleBubble = createThoughtSign(stage, 'А столб?!', 2);
    const otherProjectBubble = createThoughtSign(
      stage,
      `\u0421\u0442\u043E\u043B\u0431 \u043F\u043E \u0434\u0440\u0443\u0433\u043E\u043C\u0443
\u043F\u0440\u043E\u0435\u043A\u0442\u0443`,
      2.8,
    );
    const detourBubble = createThoughtSign(stage, 'Сделаем объезд', 2.6);
    const otherSignBubble = createThoughtSign(stage, 'И знак по другому', 2.8);
    const secondBangBubble = createThoughtSign(stage, 'БАМ!', 1.6);
    return {
      tick(time: number) {
        time = loopTime(time, 34);
        const clock = clampNonNegative(time);
        const crashTimes: number[] = [];
        riders.forEach(({ b: scooterBone, man: rider, startX }, i) => {
          const startTime = [1, 8.2, 20.4][i];
          const speed = 4.6;
          const stopX = (i == 2 ? 4.3 : poleX) - 0.62;
          const route =
            i == 2
              ? [[startX, 0], [-1.7, 0], ...detourPath.slice(1), [4.3, 0]]
              : [
                  [startX, 0],
                  [stopX + 0.62, 0],
                ];
          const routeLength = polylineLength(route) - 0.62;
          const sinceStart = clock - startTime;
          const crashDelay = 0.35 + routeLength / speed;
          crashTimes[i] = startTime + crashDelay;
          const distance =
            sinceStart < 0
              ? 0
              : sinceStart < crashDelay
                ? Math.max(0, sinceStart < 0.7 ? (speed * sinceStart * sinceStart) / 1.4 : speed * (sinceStart - 0.35))
                : routeLength;
          const sinceCrash = sinceStart - crashDelay;
          const point = pointOnPolyline(route, Math.min(distance, routeLength));
          const ridingPose = {
            rightGrip: palmDownGrip(rider, 0, -0.2, 0.925, 0.46),
            leftGrip: palmDownGrip(rider, 1, 0.2, 0.925, 0.46),
            torso: [8, 0, 0],
            leftLeg: [8, 2],
            rightLeg: [-10, 2],
            leftKnee: 10,
            rightKnee: 14,
          };
          if (sinceCrash < 0) {
            const brake = sinceStart < 0 ? 0 : -10 * smoothStepPose(sinceStart, 0, 0.5) * (1 - smoothStepPose(sinceStart, 0.8, 1.6));
            scooterBone.set({
              x: point[0],
              y: 0,
              z: point[1],
              a: -point[2],
            });
            rider.at(point[0] - 0.1 * Math.sin(point[2] * DEGREE), point[1] - 0.1 * Math.cos(point[2] * DEGREE), point[2], 0.16);
            rider.y = 0.16;
            rider.pose({
              ...ridingPose,
              tilt: sinceStart < 0 ? 0 : 6 + brake * 0,
            });
            return;
          }
          const knockShare = Math.min(1, sinceCrash / 0.16);
          const rubHead = smoothStepPose(sinceCrash, 0.7, 2);
          const getUp = smoothStepPose(sinceCrash, 3.6, 4.4);
          const walkBack = clampUnit((sinceCrash - 4.4) / 4.6);
          const fallX = point[0] + 0.36;
          if (getUp < 1) {
            const wobble = 70 * Math.exp(-sinceCrash * 1.6) * Math.abs(Math.cos(sinceCrash * 5.5)) * (sinceCrash < 2 ? 1 : 0);
            scooterBone.set({
              x: point[0] - 0.35 * smoothStepPose(sinceCrash, 0, 0.6),
              y: 0,
              z: point[1] - 0.1,
              a: -90,
              pitch: sinceCrash < 0.9 ? wobble * 0.5 : 0,
              roll: 86 * smoothStepPose(sinceCrash, 0.5, 1) * (1 - getUp),
            });
            rider.at(lerp(point[0], fallX, knockShare), point[1], 90, 0);
            rider.y = 0;
            const makePoleGrip = (y: number, z: number) => ({
              handPoint: [-0.03, y, z],
              fingerDirection: [1, 0.12, 0.15],
              palmNormal: [0.1, 0, -1],
              elbowDirection: [-1, -0.35, 0.3],
            });
            const reach = i == 2 ? 0.36 : 0.42;
            rider.pose(
              blendPoses(
                {
                  rightGrip: makePoleGrip(1.4, reach),
                  leftGrip: handPoses.toLeftHand(makePoleGrip(1.24, reach)),
                  torso: [-6, 0, 0],
                  head: [-16, 40, 0],
                  leftLeg: [14, 10],
                  rightLeg: [14, 10],
                  leftKnee: 12,
                  rightKnee: 12,
                  free: 1,
                  dy: lerp(0.3, 0.05, rubHead) * (sinceCrash < 0.7 ? 1 : 1 - 0 * rubHead),
                },
                composePose(
                  {
                    ...namedPoses.sit,
                    dy: -0.8,
                    leftLeg: [82, 24],
                    rightLeg: [82, 24],
                    leftKnee: 14,
                    rightKnee: 14,
                    head: [10, 14 * Math.sin(sinceCrash * 5), 0],
                  },
                  handPoses.handOnHead,
                ),
                rubHead * (1 - getUp),
              ),
            );
            if (getUp > 0) {
              rider.pose(
                blendPoses(
                  {
                    ...namedPoses.sit,
                    dy: -0.8,
                    leftLeg: [82, 24],
                    rightLeg: [82, 24],
                    leftKnee: 14,
                    rightKnee: 14,
                  },
                  namedPoses.relax,
                  getUp,
                ),
              );
            }
          } else {
            const getUpSpot = [point[0] - 0.3, point[1]];
            const detourZ = -1.55 * Math.sin(clampUnit(walkBack * 1) * Math.PI) - 0;
            const walkX = lerp(getUpSpot[0] + 0.6, startX, smoothStepPose(walkBack, 0, 1));
            const isHome = walkBack >= 1;
            rider.y = 0;
            if (isHome) {
              scooterBone.set({
                x: startX,
                z: 0,
                a: -90,
              });
              rider.y = 0.16;
              rider.at(startX - 0.1, 0, 90, 0.16).pose(ridingPose);
            } else {
              scooterBone.set({
                x: walkX - 0.02,
                y: 0,
                z: detourZ - 0.06,
                a: 90,
              });
              rider.at(walkX, detourZ + 0.32, -90, 0).pose({
                ...makeWalkPose(walkX / 1.3, 0.9),
                rightGrip: palmDownGrip(rider, 0, -0.24, 1.085, 0.38),
                head: [8, 0, 0],
              });
            }
          }
        });
        const shudder = (hitTime: number, amplitude: number) =>
          clock > hitTime && clock < hitTime + 3 ? Math.exp(-(clock - hitTime) * 2) * amplitude * Math.sin((clock - hitTime) * 34) : 0;
        const poleShake = shudder(crashTimes[0], 2.4) + shudder(crashTimes[1], 2.4);
        poleBone.set({
          x: poleX,
          roll: poleShake,
        });
        lampBone.set(
          (clock > crashTimes[0] && clock < crashTimes[0] + 1.4 && Math.sin(clock * 60) > 0) ||
            (clock > crashTimes[1] && clock < crashTimes[1] + 1.4 && Math.sin(clock * 60) > 0)
            ? HIDDEN_PLACE
            : {
                x: poleX,
                roll: poleShake,
              },
        );
        detourSignBone.set({
          x: 4.3,
          roll: shudder(crashTimes[2], 9),
        });
        const hitIndex = crashTimes.findIndex((time) => clock > time && clock < time + 3.2);
        const hitX = hitIndex == 2 ? 4.3 : poleX;
        dizzyStars.forEach((star, i) => {
          const angle = clock * 5 + (i * TAU) / 5;
          star.set(
            hitIndex >= 0
              ? {
                  x: hitX - 0.3 + Math.cos(angle) * 0.5,
                  y: lerp(1.95, 1.35, smoothStepPose(clock - crashTimes[hitIndex], 0.8, 2)),
                  z: Math.sin(angle) * 0.5,
                  a: clock * 200,
                  scale: 1.2 * rampUpDown(clock - crashTimes[hitIndex], 0, 0.1, 2.6, 3.2),
                }
              : HIDDEN_PLACE,
          );
        });
        const paintProgress = clampUnit((clock - 13.6) / 5);
        const paintFade = smoothStepPose(clock, 30.6, 33.4);
        detourStripes.forEach((stripe, i) => stripe.set(paintProgress * 12 > i + 0.4 && paintFade * 12 < 12 - i ? {} : HIDDEN_PLACE));
        const isPainting = clock > 13.6 && clock < 18.8;
        const from = detourPath[Math.min(12, Math.floor(paintProgress * 12))];
        const to = detourPath[Math.min(12, Math.floor(paintProgress * 12) + 1)];
        const fraction = (paintProgress * 12) % 1;
        const paintX = lerp(from[0], to[0], fraction);
        const paintZ = lerp(from[1], to[1], fraction);
        const goToPaint = smoothStepPose(clock, 12.2, 13.6);
        const goBack = smoothStepPose(clock, 18.6, 20.2);
        const workerX = isPainting || (goToPaint > 0 && goBack < 1) ? lerp(lerp(3, paintX + 0.35, goToPaint), 3, goBack) : 3;
        const workerZ = lerp(lerp(-1.7, paintZ + 0.75, goToPaint), -1.7, goBack);
        roadWorker.at(workerX, workerZ, clock > 12.2 && clock < 13.6 ? -60 : isPainting ? -165 : goBack > 0 && goBack < 1 ? 120 : -50);
        const rollerTip = [paintX, 0.09, paintZ + 0.12 * Math.sin(clock * 7)];
        const hands = manLocalToScene(roadWorker, [-0.12, 1.16, 0.16]);
        const handleDirection = normalizeVector(hands.map((value, k) => value - rollerTip[k]));
        const pointOnHandle = (offset: number) => rollerTip.map((value, k) => value + handleDirection[k] * offset);
        const restGrip = handPoses.grip(0, [-0.33, 1.12, 0.24], [0, 1, 0], [0.95, 0, -0.2], [-0.6, -1, -0.5], {
          root: 1,
        });
        roadWorker.pose(
          isPainting
            ? {
                ...makeWalkPose(clock * 0.9, 0.4),
                rightGrip: handPoses.hold(roadWorker, 0, pointOnHandle(1.22), handleDirection, [1, 0, 0.2], [-1, -0.5, -0.6]),
                leftGrip: handPoses.hold(roadWorker, 1, pointOnHandle(0.86), handleDirection, [-1, 0, 0.2], [1, -0.6, -0.2]),
                torso: [16, 0, 0],
                head: [14, 0, 0],
              }
            : clock > 12.2 && clock < 20.2
              ? {
                  ...makeWalkPose(clock * 1.3, 0.6),
                  rightGrip: restGrip,
                }
              : composePose(
                  'relax',
                  restGrip,
                  (clock > 6.6 && clock < 9) || (clock > 24.6 && clock < 28) ? handPoses.toLeftHand(handPoses.shrugHand) : 0,
                ),
        );
        const rightHand = roadWorker.hand('R');
        if (isPainting) {
          aimBone(rollerBone, rollerTip, pointOnHandle(1));
        } else {
          rollerBone.set({
            x: rightHand.x,
            y: Math.max(0.08, rightHand.y - 0.75),
            z: rightHand.z,
          });
        }
        bangBubble.show(
          poleX - 0.2,
          2.75,
          0.3,
          1.7 *
            (rampUpDown(clock, crashTimes[0], crashTimes[0] + 0.1, crashTimes[0] + 1.1, crashTimes[0] + 1.4) +
              rampUpDown(clock, crashTimes[1], crashTimes[1] + 0.1, crashTimes[1] + 1.1, crashTimes[1] + 1.4)),
        );
        whatPoleBubble.show(
          poleX - 1.2,
          1.5,
          0.6,
          1.35 * rampUpDown(clock, crashTimes[0] + 1.7, crashTimes[0] + 2, crashTimes[0] + 3.7, crashTimes[0] + 4),
        );
        otherProjectBubble.show(3, 2.05, -1.3, 1.25 * rampUpDown(clock, 6.5, 6.8, 9.2, 9.5));
        detourBubble.show(3, 2.05, -1.3, 1.15 * rampUpDown(clock, 10.8, 11.1, 12.8, 13.1));
        secondBangBubble.show(
          4.1,
          2.95,
          0.3,
          1.7 * rampUpDown(clock, crashTimes[2], crashTimes[2] + 0.1, crashTimes[2] + 1.1, crashTimes[2] + 1.4),
        );
        otherSignBubble.show(3, 2.05, -1.3, 1.15 * rampUpDown(clock, 25, 25.3, 28.2, 28.6));
      },
    };
  },
};
