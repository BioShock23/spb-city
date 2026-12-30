// @ts-nocheck
import {
  EYE_BLACK,
  addAirBone,
  addPaintedBone,
  addSoftPuff,
  addTaperedTube,
  createOnceTrigger,
  createSpeechSign,
  hashBySeed,
  headingDegrees,
  lerpColor,
  loftRings,
  playSceneSound,
  poseMatrix,
  setBoneFade,
  viewpointToward,
} from '../giant-scene-kit.ts';
import { DEGREE, HIDDEN_PLACE, addSphereShape, linearColor, rampUpDown } from '../scene-kit.ts';
import { namedPoses } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { Matrix4, Vector3 } from 'three';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';

export const pyshkaScene: Scene = {
  id: 'pyshka',
  title: 'Пышка на Ростральной колонне',
  words: 'петропавловская крепость пушка выстрел полдень пышка стрелка колонна чайки',
  x: -496.3,
  y: 451.6,
  yaw: 62,
  see: 1300,
  seeg: 620,
  near: 900,
  r: 240,
  size: 760,
  lastShadowCascade: 1,
  refl: 1,
  from: viewpointToward(-448, 398, -496, 452, 14),
  note: 'Пушка на Нарышкином бастионе бьёт каждый полдень. Раньше холостыми, теперь с сахарной пудрой',
  build(scene) {
    const once = createOnceTrigger();
    const [cannonX, cannonZ] = scene.at(-32, 972);
    const doughColor = [0.8, 0.42, 0.13];
    const crustColor = [0.5, 0.2, 0.05];
    const sugarColor = [0.97, 0.96, 0.95];
    const SEGMENTS = 10;
    const DONUT_RADIUS = 12.4;
    const TUBE_RADIUS = 5.5;
    const cannonYaw = headingDegrees(-cannonX, -cannonZ);
    const donutSlices = [...Array(SEGMENTS)].map((unusedSlot, sliceIndex) =>
      addPaintedBone(scene, (sliceBuilder) => {
        const rings = [];
        for (let step = 0; step <= 4; step++) {
          const ringAngle = ((sliceIndex + step / 4) / SEGMENTS) * 2 * Math.PI;
          const cosine = Math.cos(ringAngle);
          const sine = Math.sin(ringAngle);
          rings.push(
            [...Array(14)].map((unusedPoint, pointIndex) => {
              const tubeAngle = (pointIndex / 14) * 2 * Math.PI;
              const tubeRadius = TUBE_RADIUS * (1 + 0.03 * Math.sin(ringAngle * 7 + pointIndex));
              return [
                cosine * (DONUT_RADIUS + tubeRadius * Math.cos(tubeAngle)),
                tubeRadius * Math.sin(tubeAngle) * 0.94,
                sine * (DONUT_RADIUS + tubeRadius * Math.cos(tubeAngle)),
              ];
            }),
          );
        }
        loftRings(sliceBuilder, rings, (share, angle, point: number[]) => {
          const heightShare = point[1] / TUBE_RADIUS;
          const drip = 0.5 + 0.5 * Math.sin(point[0] * 2.3 + point[2] * 1.7) * Math.sin(point[2] * 2.9 - point[0]);
          return [
            ...lerpColor(
              lerpColor(doughColor, crustColor, clampUnit(0.8 - Math.abs(heightShare) * 2.2) * 0 + clampUnit(-heightShare * 1.2 - 0.3)),
              sugarColor,
              clampUnit((heightShare - 0.42 + drip * 0.42) * 3.4),
            ),
            0.03,
          ];
        });
        for (const cutEnd of [0, 1]) {
          const cutAngle = ((sliceIndex + cutEnd) / SEGMENTS) * 2 * Math.PI;
          const cutCos = Math.cos(cutAngle);
          const cutSin = Math.sin(cutAngle);
          const cutSign = cutEnd ? -1 : 1;
          const cutRings = [
            [0.985, 0],
            [0.86, 0.25],
            [0.5, 1.5],
            [0.02, 1.9],
          ].map(([ringScale, bulge], ringIndex) =>
            [...Array(14)].map((unusedCut, pointIndex) => {
              const tubeAngle = (pointIndex / 14) * 2 * Math.PI;
              const crumbOffset = bulge * (0.7 + 0.6 * hashBySeed(pointIndex, ringIndex + sliceIndex)) * cutSign;
              const ringRadius = TUBE_RADIUS * ringScale;
              const noise = hashBySeed(pointIndex * 3 + ringIndex, sliceIndex + cutEnd * 5);
              return sliceBuilder.addVertex(
                [
                  cutCos * (DONUT_RADIUS + ringRadius * Math.cos(tubeAngle)) - cutSin * crumbOffset,
                  ringRadius * Math.sin(tubeAngle) * 0.94,
                  cutSin * (DONUT_RADIUS + ringRadius * Math.cos(tubeAngle)) + cutCos * crumbOffset,
                ],
                [cutSin * cutSign * 0.8, 0.3, -cutCos * cutSign * 0.8],
                ringIndex < 1
                  ? [...crustColor, 0]
                  : [...lerpColor([0.9, 0.6, 0.2], [0.62, 0.33, 0.08], noise * (ringIndex < 2 ? 0.5 : 1)), 0],
              );
            }),
          );
          for (let bandIndex = 0; bandIndex < 3; bandIndex++) {
            for (let i = 0; i < 14; i++) {
              const nextPoint = (i + 1) % 14;
              sliceBuilder.indices.push(
                cutRings[bandIndex][i],
                cutRings[bandIndex][nextPoint],
                cutRings[bandIndex + 1][nextPoint],
                cutRings[bandIndex][i],
                cutRings[bandIndex + 1][nextPoint],
                cutRings[bandIndex + 1][i],
              );
            }
          }
        }
      }),
    );
    const groundY = scene.ground(cannonX, cannonZ) || 2;
    scene.mesh(
      {
        x: cannonX,
        y: groundY,
        z: cannonZ,
        a: cannonYaw,
      },
      (carriageBuilder) => {
        for (const wheelSide of [-1, 1]) {
          carriageBuilder.loft(
            [-0.35, 0.35].map((rimOffset) => {
              const rimRing = [];
              for (let i = 0; i < 20; i++) {
                const angle = (i / 20) * 2 * Math.PI;
                rimRing.push([wheelSide * 3.4 + rimOffset, 2.6 + Math.sin(angle) * 2.6, Math.cos(angle) * 2.6]);
              }
              return rimRing;
            }),
            linearColor('#4a3320'),
            1,
          );
          carriageBuilder.loft(
            [-0.42, 0.42].map((hubOffset) => {
              const hubRing = [];
              for (let hubIndex = 0; hubIndex < 14; hubIndex++) {
                const hubAngle = (hubIndex / 14) * 2 * Math.PI;
                hubRing.push([wheelSide * 3.4 + hubOffset, 2.6 + Math.sin(hubAngle) * 0.7, Math.cos(hubAngle) * 0.7]);
              }
              return hubRing;
            }),
            linearColor('#c9a24a', 0.1),
            1,
          );
          carriageBuilder.box(wheelSide * 2.5, 1.6, -3, 0.7, 1.8, 9, linearColor('#5a4028'));
        }
        carriageBuilder.box(0, 1.7, -6, 5, 0.8, 1.2, linearColor('#5a4028'));
      },
    );
    const barrelBone = scene.bone();
    scene.mesh(
      {
        bone: barrelBone,
      },
      (barrelBuilder) => {
        const bronzeColor = linearColor('#6b5a2c', 0.15);
        addTaperedTube(
          barrelBuilder,
          [
            [0, 0, -4.6],
            [0, 0, -4],
            [0, 0, -3.6],
            [0, 0, 0],
            [0, 0, 6],
            [0, 0, 9.6],
            [0, 0, 9.9],
            [0, 0, 10.8],
          ],
          [0.1, 0.9, 2.5, 2.45, 2.05, 1.85, 2.45, 2.4],
          () => bronzeColor,
          20,
        );
        addTaperedTube(
          barrelBuilder,
          [
            [0, 0, 10.82],
            [0, 0, 10.86],
          ],
          [2.1, 0.01],
          () => [0.01, 0.01, 0.01, 0],
          18,
        );
        for (const bandZ of [-1.5, 3.5]) {
          addTaperedTube(
            barrelBuilder,
            [
              [0, 0, bandZ - 0.3],
              [0, 0, bandZ],
              [0, 0, bandZ + 0.3],
            ],
            [2.2, 2.7, 2.2],
            () => linearColor('#8a7436', 0.15),
            20,
          );
        }
      },
    );
    const gunners = ([
      [4.6, -6, '#c4121a'],
      [-5.4, -5, '#17233f'],
    ] as [number, number, string][]).map(([offsetX, offsetZ, coatColor], gunnerIndex) => {
      const yawRadians = cannonYaw * DEGREE;
      const gunnerX = cannonX + offsetX * Math.cos(yawRadians) - offsetZ * Math.sin(yawRadians) * 1;
      const gunnerZ = cannonZ + offsetX * Math.sin(yawRadians) + offsetZ * Math.cos(yawRadians);
      return scene.man({
        x: gunnerX,
        z: gunnerZ,
        y: scene.ground(gunnerX, gunnerZ),
        a: cannonYaw,
        height: 2.3,
        top: coatColor,
        pants: '#f0ede4',
        hat: 'top',
        hatc: '#17181a',
        belt: '#f0ede4',
        solid: false,
      });
    });
    const muzzleFlash = addAirBone(scene, (flashBuilder) => {
      for (let flashIndex = 0; flashIndex < 3; flashIndex++) {
        addSphereShape(
          flashBuilder,
          0,
          0,
          flashIndex * 2.4,
          3.4 - flashIndex * 0.8,
          [1, 0.72 - 0.1 * flashIndex, 0.25, 1.55],
          12,
          1,
          1,
          1.6,
        );
      }
    });
    const smokePuffs = [0, 1, 2, 3, 4, 5, 6].map((smokeIndex) =>
      addAirBone(scene, (smokeBuilder) => {
        addSoftPuff(smokeBuilder, 0, 0, 0, 1.2, [0.82, 0.82, 0.84, 0.75], 12);
        addSoftPuff(smokeBuilder, 0.6, 0.3, 0.2, 0.9, [0.86, 0.86, 0.88, 0.7], 10);
        addSoftPuff(smokeBuilder, -0.5, 0.4, -0.3, 0.85, [0.86, 0.86, 0.88, 0.7], 10);
      }),
    );
    const sugarTrail = [...Array(14)].map((unusedTrail, trailIndex) =>
      addAirBone(scene, (trailBuilder) => {
        addSoftPuff(trailBuilder, 0, 0, 0, 1.2, [0.95, 0.95, 0.97, 0.62], 9);
        addSoftPuff(trailBuilder, 0.7, 0.2, 0.4, 0.75, [0.95, 0.95, 0.97, 0.55], 8);
      }),
    );
    const impactClouds = [...Array(8)].map(() =>
      addAirBone(scene, (cloudBuilder) => addSoftPuff(cloudBuilder, 0, 0, 0, 1.2, [0.97, 0.96, 0.95, 0.85], 11)),
    );
    const gulls = [...Array(SEGMENTS)].map((unusedGull, gullIndex) => {
      const gullBone = scene.bone(HIDDEN_PLACE);
      const wingBones = [-1, 1].map((wingSide) => {
        const wingBone = scene.bone(HIDDEN_PLACE);
        scene.mesh(
          {
            bone: wingBone,
          },
          (wingBuilder) => {
            const wingColor = [0.86, 0.88, 0.9, 0];
            const wingEdgeColor = [0.32, 0.35, 0.4, 0];
            const wingVertices = [
              [0, 0, 0.5],
              [2.6 * wingSide, 0.25, 0.45],
              [4.6 * wingSide, 0, -0.5],
              [2.4 * wingSide, 0.2, -0.5],
              [0, 0, -0.7],
            ].map(([wingX, wingY, wingZ], vertexIndex) =>
              wingBuilder.addVertex(
                [wingX, wingY, wingZ],
                [0, 1, 0],
                vertexIndex == 2 ? [0.05, 0.05, 0.06, 0] : vertexIndex < 2 ? wingEdgeColor : wingColor,
              ),
            );
            wingBuilder.indices.push(
              wingVertices[0],
              wingVertices[1],
              wingVertices[4],
              wingVertices[1],
              wingVertices[3],
              wingVertices[4],
              wingVertices[1],
              wingVertices[2],
              wingVertices[3],
            );
          },
        );
        return wingBone;
      });
      scene.mesh(
        {
          bone: gullBone,
        },
        (gullBuilder) => {
          addTaperedTube(
            gullBuilder,
            [
              [0, 0, -1.9],
              [0, 0, -1],
              [0, 0.05, 0.3],
              [0, 0.15, 1.1],
              [0, 0.3, 1.7],
              [0, 0.25, 2],
            ],
            [0.1, 0.42, 0.62, 0.45, 0.36, 0.08],
            () => [0.9, 0.91, 0.92, 0],
            9,
          );
          gullBuilder.cylinder(
            0,
            0.2,
            2,
            [
              [0.12, 0],
              [0.02, 0.02],
            ],
            linearColor('#f0a020'),
            5,
          );
          addTaperedTube(
            gullBuilder,
            [
              [0, 0.24, 1.95],
              [0, 0.16, 2.7],
            ],
            [0.12, 0.03],
            () => linearColor('#f0a020'),
            5,
          );
          for (const eyeSide of [-1, 1]) {
            addSphereShape(gullBuilder, eyeSide * 0.3, 0.4, 1.72, 0.08, EYE_BLACK, 5);
          }
        },
      );
      return {
        b: gullBone,
        w: wingBones,
      };
    });
    const hitSign = createSpeechSign(scene, 'ПОПАЛИ!', 11, 4);
    const fireSign = createSpeechSign(scene, 'ПЛИ!', 5, 2.4);
    const FLIGHT_TIME = 6.6;
    const FIRE_TIME = 3;
    const COLUMN_TOP = 17.2;
    const muzzlePoint = [
      cannonX + (-cannonX / vectorLength(cannonX, cannonZ)) * 10,
      groundY + 10,
      cannonZ + (-cannonZ / vectorLength(cannonX, cannonZ)) * 10,
    ];
    const launchSpeedY = (COLUMN_TOP + TUBE_RADIUS - muzzlePoint[1] + 4.9 * FLIGHT_TIME * FLIGHT_TIME) / FLIGHT_TIME;
    const shotPoint = (flightTime: number) => {
      const progress = 1 - Math.pow(1 - Math.min(1, flightTime / (FLIGHT_TIME - 0.55)), 1.35);
      return [
        lerp(muzzlePoint[0], 0, progress),
        muzzlePoint[1] + launchSpeedY * flightTime - 4.9 * flightTime * flightTime,
        lerp(muzzlePoint[2], 0, progress),
      ];
    };
    let aimAngle = 0;
    return {
      tick(time: number) {
        const cycle = time < 0 ? -1 : time % 34;
        const sinceShot = cycle - FIRE_TIME;
        const flashStrength = /night|winter/.test(scene.time()) ? 0.35 : 1;
        const recoil = sinceShot > 0 ? Math.exp(-sinceShot * 2.4) * (1 - Math.exp(-sinceShot * 30)) : 0;
        barrelBone.set({
          x: cannonX - muzzlePoint[0] * 0 + (cannonX / vectorLength(cannonX, cannonZ)) * recoil * 3,
          y: groundY + 4.6,
          z: cannonZ + (cannonZ / vectorLength(cannonX, cannonZ)) * recoil * 3,
          a: cannonYaw,
          pitch: -34 - recoil * 6,
        });
        once(cycle, 'b', FIRE_TIME, () =>
          playSceneSound(scene, 1100, (sounds) => {
            sounds.boom(30);
            sounds.boom(90);
          }),
        );
        once(cycle, 'l', FIRE_TIME + FLIGHT_TIME, () => playSceneSound(scene, 500, (hitSounds) => hitSounds.bump(1)));
        gunners.forEach((gunner, gunnerIndex) =>
          gunner.pose(
            sinceShot < 0
              ? {
                  ...namedPoses.relax,
                  rightArm: gunnerIndex ? [40, 8, 0] : [lerp(10, 172, smoothStepPose(cycle, 1.2, 2)), 8, 0],
                  rightElbow: 8,
                  ...(gunnerIndex
                    ? {
                        rightGrip: handPoses.handOnHip,
                        leftGrip: handPoses.toLeftHand(handPoses.handOnHip),
                      }
                    : {
                        leftGrip: handPoses.toLeftHand(handPoses.handOnHip),
                      }),
                }
              : sinceShot < 1
                ? composePose('relax', handPoses.handOnHead, handPoses.toLeftHand(handPoses.handOnHead))
                : sinceShot > FLIGHT_TIME && sinceShot < FLIGHT_TIME + 5
                  ? {
                      ...namedPoses.hands,
                      dy: 0.35 * Math.abs(Math.sin(sinceShot * 6)),
                      free: 1,
                    }
                  : composePose('up', handPoses.shadeEyes, handPoses.toLeftHand(handPoses.handOnHip)),
          ),
        );
        const muzzle = [muzzlePoint[0], muzzlePoint[1] + 1, muzzlePoint[2]];
        muzzleFlash.set(
          sinceShot > 0 && sinceShot < 0.22
            ? {
                x: muzzle[0],
                y: muzzle[1],
                z: muzzle[2],
                a: cannonYaw,
                pitch: -34,
                scale: 1 + sinceShot * 7,
              }
            : HIDDEN_PLACE,
        );
        smokePuffs.forEach((puff, puffIndex) => {
          const puffAge = sinceShot - puffIndex * 0.05;
          const puffShare = puffAge / 7;
          if (puffShare <= 0 || puffShare >= 1) {
            return puff.set(HIDDEN_PLACE);
          }
          const puffAngle = puffIndex * 0.9;
          const puffSpread = 1 - Math.exp(-puffAge * 1.8);
          puff.set({
            x: muzzle[0] + ((-cannonX / 560) * 0.9 + 0.35 * Math.cos(puffAngle)) * 17 * puffSpread + puffAge * 1.1,
            y: muzzle[1] + (7 + 4 * Math.sin(puffAngle * 2)) * puffSpread + puffAge * 0.6,
            z: muzzle[2] + ((-cannonZ / 560) * 0.9 + 0.35 * Math.sin(puffAngle)) * 17 * puffSpread,
            scale: 2.4 + 6 * puffSpread + puffAge * 0.9,
          });
          setBoneFade(scene, puff, flashStrength * Math.min(1, (1 - puffShare) * 1.5));
        });
        if (sinceShot < FLIGHT_TIME) {
          const [playerX, playerZ] = scene.at(scene.player.x, scene.player.y);
          aimAngle = Math.atan2(playerZ, playerX);
        }
        const faceYaw = aimAngle / DEGREE + 105;
        const tipShare = smoothStepPose(sinceShot - FLIGHT_TIME, 0.15, 1.1);
        const tipMatrix = new Matrix4().makeRotationAxis(new Vector3(Math.sin(aimAngle), 0, -Math.cos(aimAngle)), 29 * DEGREE * tipShare);
        let donutMatrix = null;
        if (sinceShot > 0 && sinceShot < FLIGHT_TIME) {
          const shotPos = shotPoint(sinceShot);
          const flightShare = sinceShot / FLIGHT_TIME;
          donutMatrix = poseMatrix({
            x: shotPos[0],
            y: shotPos[1],
            z: shotPos[2],
            pitch: lerp(-560, 0, 1 - Math.pow(1 - flightShare, 1.4)),
            roll: 12 * Math.sin(sinceShot * 2) * (1 - flightShare),
            a: cannonYaw,
            scale: smoothStepPose(sinceShot, -0.1, 0.35),
          }).multiply(
            poseMatrix({
              a: faceYaw - cannonYaw,
            }),
          );
        } else if (sinceShot >= FLIGHT_TIME) {
          const sinceHit = sinceShot - FLIGHT_TIME;
          const wobble = Math.exp(-sinceHit * 1.5);
          const donutY =
            sinceHit < 0.55
              ? COLUMN_TOP + TUBE_RADIUS - 4.9 * sinceHit * sinceHit * 2.3
              : COLUMN_TOP + wobble * 1.1 * Math.abs(Math.sin(sinceHit * 7));
          donutMatrix = poseMatrix({
            x: 0,
            y: Math.max(COLUMN_TOP, donutY),
            z: 0,
            pitch: wobble * 13 * Math.sin(sinceHit * 9),
            roll: wobble * 11 * Math.cos(sinceHit * 8.2),
            scale: [
              1 + 0.05 * wobble * Math.sin(sinceHit * 14),
              1 - 0.12 * wobble * Math.cos(sinceHit * 11),
              1 + 0.05 * wobble * Math.sin(sinceHit * 14),
            ],
          })
            .multiply(tipMatrix)
            .multiply(
              poseMatrix({
                a: faceYaw,
              }),
            );
        }
        sugarTrail.forEach((trailPuff, trailIndex) => {
          const trailStart = FIRE_TIME + 0.35 + trailIndex * 0.42;
          const trailAge = cycle - trailStart;
          if (trailAge < 0 || trailAge > 2.6 || trailStart - FIRE_TIME > FLIGHT_TIME || flashStrength < 1) {
            return trailPuff.set(HIDDEN_PLACE);
          }
          const trailPos = shotPoint(trailStart - FIRE_TIME);
          trailPuff.set({
            x: trailPos[0] + hashBySeed(trailIndex) * 3,
            y: trailPos[1] - 1 - trailAge * 3,
            z: trailPos[2],
            scale: 3.6 + trailAge * 3.6,
          });
          setBoneFade(scene, trailPuff, 1 - trailAge / 2.6);
        });
        impactClouds.forEach((impactCloud, cloudIndex) => {
          const cloudAge = sinceShot - FLIGHT_TIME - 0.35;
          if (cloudAge < 0 || cloudAge > 3) {
            return impactCloud.set(HIDDEN_PLACE);
          }
          const cloudAngle = (cloudIndex / 8) * 2 * Math.PI;
          const cloudSpread = 1 - Math.exp(-cloudAge * 2.4);
          impactCloud.set({
            x: Math.cos(cloudAngle) * (9 + 16 * cloudSpread),
            y: COLUMN_TOP + 1 + 3 * cloudSpread - cloudAge * 1.2 + 2 * Math.sin(cloudIndex * 3),
            z: Math.sin(cloudAngle) * (9 + 16 * cloudSpread),
            scale: 3 + 5 * cloudSpread,
          });
          setBoneFade(scene, impactCloud, flashStrength * (1 - cloudAge / 3));
        });
        donutSlices.forEach((slice, sliceIndex) => {
          const grabOrder = sliceIndex < 5 ? 2 * sliceIndex : 2 * (9 - sliceIndex) + 1;
          const isLateSlice = grabOrder > 4;
          const grabTime = 16.5 + Math.min(grabOrder, 6) * 1.05;
          const sinceGrab = cycle - grabTime;
          const gull = gulls[sliceIndex];
          const leaveAngle = ((isLateSlice ? 5.5 : sliceIndex + 0.5) / SEGMENTS) * 2 * Math.PI + faceYaw * DEGREE - (isLateSlice ? 0.6 : 0);
          const slotAngle = ((sliceIndex + 0.5) / SEGMENTS) * 2 * Math.PI;
          const slicePoint = new Vector3(
            Math.cos(slotAngle) * DONUT_RADIUS,
            TUBE_RADIUS + 0.5,
            Math.sin(slotAngle) * DONUT_RADIUS,
          ).applyMatrix4(
            donutMatrix ||
              poseMatrix({
                y: COLUMN_TOP,
              }),
          );
          const sliceX = slicePoint.x;
          const sliceY = slicePoint.y;
          const sliceZ = slicePoint.z;
          const gullPhase = (sliceIndex * 1.3) % 6.28;
          let gullPos;
          let gullYaw;
          let flapSpeed = 9;
          if (!donutMatrix || cycle < FIRE_TIME) {
            slice.set(HIDDEN_PLACE);
          } else if (sinceGrab < 0) {
            slice.set(donutMatrix);
          }
          if (cycle < 11 || cycle > 31.5) {
            gull.b.set(HIDDEN_PLACE);
            gull.w[0].set(HIDDEN_PLACE);
            gull.w[1].set(HIDDEN_PLACE);
            if (sinceGrab >= 0) {
              slice.set(HIDDEN_PLACE);
            }
            return;
          }
          if (sinceGrab < 0) {
            const circleAngle = cycle * 0.55 + gullPhase;
            const circleRadius = lerp(80, 31 + 4 * Math.sin(sliceIndex), smoothStepPose(cycle, 11, 15));
            const diveShare = smoothStepPose(sinceGrab, -1.1, 0);
            const circleX = Math.cos(circleAngle) * circleRadius;
            const circleZ = Math.sin(circleAngle) * circleRadius;
            const circleY = COLUMN_TOP + 13 + 4 * Math.sin(cycle * 1.2 + sliceIndex * 2) + (1 - smoothStepPose(cycle, 11, 15)) * 16;
            gullPos = [lerp(circleX, sliceX, diveShare), lerp(circleY, sliceY, diveShare), lerp(circleZ, sliceZ, diveShare)];
            gullYaw = headingDegrees(-Math.sin(circleAngle), Math.cos(circleAngle));
          } else {
            const flyDistance = sinceGrab * 13 + sinceGrab * sinceGrab * 3;
            const leaveCos = Math.cos(leaveAngle + 0.6);
            const leaveSin = Math.sin(leaveAngle + 0.6);
            gullPos = [
              sliceX + leaveCos * flyDistance,
              sliceY + sinceGrab * sinceGrab * 1.2 + sinceGrab * 2,
              sliceZ + leaveSin * flyDistance,
            ];
            gullYaw = headingDegrees(leaveCos, leaveSin);
            flapSpeed = 15;
            slice.set(
              poseMatrix({
                x: gullPos[0],
                y: gullPos[1],
                z: gullPos[2],
                pitch: isLateSlice ? 0 : 10 * Math.sin(sinceGrab * 7),
              })
                .multiply(
                  poseMatrix({
                    x: -sliceX,
                    y: -sliceY,
                    z: -sliceZ,
                  }),
                )
                .multiply(donutMatrix),
            );
          }
          const gullMatrix = poseMatrix({
            x: gullPos[0],
            y: gullPos[1],
            z: gullPos[2],
            a: gullYaw,
            scale: 1.9,
          });
          gull.b.set(gullMatrix);
          gull.w.forEach((wing, wingIndex) =>
            wing.set(
              gullMatrix.clone().multiply(
                poseMatrix({
                  y: 0.35,
                  roll: (wingIndex ? 1 : -1) * (8 + 34 * Math.sin(cycle * flapSpeed + sliceIndex * 2)),
                }),
              ),
            ),
          );
        });
        fireSign.show(gunners[0].x, groundY + 8, gunners[0].z, rampUpDown(cycle, 1.4, 1.7, 2.9, 3.1));
        hitSign.show(
          cannonX,
          groundY + 13,
          cannonZ,
          rampUpDown(sinceShot, FLIGHT_TIME + 0.6, FLIGHT_TIME + 0.9, FLIGHT_TIME + 4, FLIGHT_TIME + 4.5),
        );
      },
    };
  },
};
