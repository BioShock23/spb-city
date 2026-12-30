import {
  EYE_BLACK,
  SPLASH_COLOR,
  addAirBone,
  addPaintedBone,
  attachToHand,
  createFoamRing,
  createOnceTrigger,
  createSpeechSign,
  ellipseRing,
  gripOnShaft,
  hashBySeed,
  headingDegrees,
  loftRings,
  playSceneSound,
  poseMatrix,
  setBoneFade,
  splashAt,
  twoHandGrip,
  viewpointToward,
} from '../giant-scene-kit.ts';
import { HIDDEN_PLACE, addSignPanel, addSphereShape, addTubePath, linearColor, rampUpDown } from '../scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { Vector3 } from 'three';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';

export const utkiScene: Scene = {
  id: 'utki',
  win: 0,
  title: 'Уточки сбежали с баржи',
  words: 'утки уточки резиновые баржа малая нева контейнер',
  x: -1040,
  y: 778,
  yaw: 190,
  z: -2.2,
  see: 850,
  near: 360,
  r: 190,
  size: 80,
  lastShadowCascade: 0,
  refl: 1,
  from: viewpointToward(-1032, 721.6, -1036, 778, 2),
  note: 'В 1992 году океан унёс контейнер с игрушечными утками. Часть, видимо, шла к нам своим ходом',
  build(scene) {
    const once = createOnceTrigger();
    const duckYellow = [1, 0.74, 0.05];
    const beakColor = [0.95, 0.36, 0.03, 0.1];
    const buildDuck = (builder: PropShape, duckX: number, duckZ: number, size: number, yaw: number, isSmall: number) => {
      const smoothRings = (rings: number[][][]) =>
        isSmall
          ? rings
          : rings.flatMap((ring, ringIndex: number) =>
              ringIndex == rings.length - 1
                ? [ring]
                : [0, 1, 2].map((step) =>
                    ring.map((point, pointIndex: number) =>
                      point.map((coord, axis: number) => {
                        const t = step / 3;
                        const before = rings[Math.max(0, ringIndex - 1)][pointIndex][axis];
                        const current = point[axis];
                        const after = rings[ringIndex + 1][pointIndex][axis];
                        const beyond = rings[Math.min(rings.length - 1, ringIndex + 2)][pointIndex][axis];
                        return (
                          current +
                          0.5 *
                            t *
                            (after -
                              before +
                              t * (2 * before - 5 * current + 4 * after - beyond + t * (3 * (current - after) + beyond - before)))
                        );
                      }),
                    ),
                  ),
            );
      const cosine = Math.cos(yaw);
      const sine = Math.sin(yaw);
      const place = (localX: number, localY: number, localZ: number) => [
        duckX + (localX * cosine + localZ * sine) * size,
        localY * size,
        duckZ + (localZ * cosine - localX * sine) * size,
      ];
      const ringAt = (ringHeight: number, ringOffset: number, radiusX: number, radiusZ: number) => {
        const ringPoints = [];
        const segments = isSmall ? 6 : 26;
        for (let i = 0; i < segments; i++) {
          const angle = (i / segments) * 2 * Math.PI;
          ringPoints.push(place(Math.cos(angle) * radiusX, ringHeight, ringOffset + Math.sin(angle) * radiusZ));
        }
        return ringPoints;
      };
      const duckColor = (share: number, angle: number, point: number[]) => [
        ...duckYellow.map((channel) => channel * (0.86 + 0.16 * clampUnit(point[1] / size))),
        0.1,
      ];
      loftRings(
        builder,
        isSmall
          ? [ringAt(-0.1, -0.05, 0.3, 0.42), ringAt(0.28, -0.08, 0.5, 0.68), ringAt(0.6, -0.2, 0.1, 0.24)]
          : smoothRings([
              ringAt(-0.15, 0, 0.3, 0.4),
              ringAt(0.05, -0.02, 0.48, 0.64),
              ringAt(0.3, -0.08, 0.52, 0.72),
              ringAt(0.5, -0.16, 0.4, 0.6),
              ringAt(0.6, -0.3, 0.17, 0.32),
              ringAt(0.64, -0.36, 0.02, 0.05),
            ]),
        duckColor,
      );
      loftRings(
        builder,
        isSmall
          ? [ringAt(0.45, 0.22, 0.2, 0.2), ringAt(0.8, 0.26, 0.33, 0.33), ringAt(1.12, 0.24, 0.08, 0.08)]
          : smoothRings([
              ringAt(0.42, 0.2, 0.22, 0.22),
              ringAt(0.62, 0.26, 0.33, 0.33),
              ringAt(0.84, 0.28, 0.36, 0.36),
              ringAt(1.04, 0.26, 0.26, 0.26),
              ringAt(1.13, 0.25, 0.11, 0.11),
              ringAt(1.16, 0.25, 0.01, 0.01),
            ]),
        duckColor,
      );
      const beak = [place(-0.13, 0.8, 0.5), place(0.13, 0.8, 0.5), place(0, 0.74, 0.86), place(0, 0.9, 0.55)].map((corner) =>
        builder.addVertex(corner, [sine, 0.5, cosine], beakColor),
      );
      builder.indices.push(beak[0], beak[1], beak[2], beak[0], beak[2], beak[3], beak[1], beak[3], beak[2]);
      if (!isSmall) {
        addSphereShape(builder, ...(place(0, 0.78, 0.62) as Vec3), 0.2 * size, beakColor, 8, 0.45, 1.2, 1.2);
        for (const side of [-1, 1]) {
          addSphereShape(builder, ...(place(side * 0.2, 0.92, 0.54) as Vec3), 0.075 * size, EYE_BLACK, 8);
          loftRings(
            builder,
            [place(side * 0.46, 0.36, -0.5), place(side * 0.62, 0.4, -0.1), place(side * 0.5, 0.34, 0.3)].map((wingCenter, wingIndex) =>
              ellipseRing(wingCenter, [0, 0.17 * size * (wingIndex == 1 ? 1 : 0.2), 0], [0.1 * size * cosine, 0, -0.1 * size * sine], 8),
            ),
            () => [...duckYellow.map((channel) => channel * 0.93), 0.1],
          );
        }
      }
    };
    const flockBones = [...Array(26)].map((unusedDuck, groupIndex) =>
      addPaintedBone(scene, (groupBuilder) => {
        for (let duckIndex = 0; duckIndex < 13; duckIndex++) {
          const spiralAngle = duckIndex * 2.4 + groupIndex;
          const spiralRadius = 1.15 * Math.sqrt(duckIndex + 0.3) * 1.5;
          buildDuck(
            groupBuilder,
            Math.cos(spiralAngle) * spiralRadius,
            Math.sin(spiralAngle) * spiralRadius,
            0.95 + 0.35 * hashBySeed(duckIndex, groupIndex),
            hashBySeed(duckIndex, groupIndex + 3) * 1.6 - 0.8,
            1,
          );
        }
      }),
    );
    const motherDuck = addPaintedBone(scene, (motherBuilder) => buildDuck(motherBuilder, 0, 0, 10.5, 0, 0));
    const motherFoam = createFoamRing(scene, 9);
    const wakeBone = addAirBone(scene, (wakeBuilder) => {
      for (const wakeSide of [-1, 1]) {
        const corners = [
          [wakeSide * 4, 3, 0.8],
          [wakeSide * 17, -26, 0],
          [wakeSide * 11, -28, 0],
          [wakeSide * 3, -6, 0.45],
        ].map(([cornerX, cornerZ, cornerAlpha]) =>
          wakeBuilder.addVertex([cornerX, 0.14, cornerZ], [0, 1, 0], [...SPLASH_COLOR, cornerAlpha]),
        );
        wakeBuilder.indices.push(corners[0], corners[1], corners[2], corners[0], corners[2], corners[3]);
      }
    });
    const bargeBone = scene.bone();
    scene.mesh(
      {
        bone: bargeBone,
      },
      (bargeBuilder) => {
        bargeBuilder.loft(
          [
            [-17, 3.8, 1.6],
            [-16, 4.6, 1.5],
            [12, 4.6, 1.5],
            [16, 3.4, 2],
            [17.6, 1.2, 2.5],
          ].map(([hullX, hullHalfWidth, deckHeight]) => [
            [hullX, -1, -hullHalfWidth * 0.8],
            [hullX, deckHeight, -hullHalfWidth],
            [hullX, deckHeight, hullHalfWidth],
            [hullX, -1, hullHalfWidth * 0.8],
          ]),
          linearColor('#7a2f25'),
          1,
        );
        bargeBuilder.box(-2, 1.4, 0, 26, 0.3, 7.6, linearColor('#8a8478'));
        bargeBuilder.box(-13, 1.7, 0, 4.6, 3.4, 5.4, linearColor('#ecebe4'));
        bargeBuilder.box(-13, 5.1, 0, 5.2, 0.3, 6, linearColor('#2f5bb7'));
        for (const windowSide of [-1, 1]) {
          bargeBuilder.box(-13, 3.3, windowSide * 2.72, 3.4, 1.1, 0.08, [0.03, 0.05, 0.07, 0.3]);
        }
        bargeBuilder.box(0, 1.7, -1.6, 14, 4.6, 3.6, linearColor('#1f7a55'));
        for (let ribIndex = 0; ribIndex < 14; ribIndex++) {
          bargeBuilder.box(-6.5 + ribIndex, 1.75, 0.24, 0.35, 4.4, 0.12, linearColor('#19684a'));
        }
        bargeBuilder.box(3.4, 1.7, 1.9, 12, 4.6, 3.2, linearColor('#c4571c'));
        for (let secondRib = 0; secondRib < 12; secondRib++) {
          bargeBuilder.box(-2 + secondRib, 1.75, 3.54, 0.35, 4.4, 0.12, linearColor('#a84614'));
        }
        bargeBuilder.box(9.44, 1.9, 1.9, 0.12, 4.2, 2.8, [0.05, 0.04, 0.03, 0]);
      },
    );
    addSignPanel(
      scene,
      {
        bone: bargeBone,
        x: 3.4,
        y: 3,
        z: 3.63,
      },
      8.6,
      1.7,
      'УТКИ, 1000 ШТ.',
      {
        background: '#f4f2ea',
        textColor: '#17181a',
        pixelsPerMeter: 60,
      },
    );
    const containerDoors = [-1, 1].map(() =>
      addPaintedBone(scene, (doorBuilder) => doorBuilder.box(0.05, 0, 0.7, 0.12, 4.3, 1.4, linearColor('#c4571c'))),
    );
    const sailor = scene.man({
      top: '#33507a',
      vest: '#f07a1c',
      stripe: '#eee',
      hat: 'cap',
      hatc: '#17233f',
      fat: 0.5,
      height: 2.6,
      solid: false,
    });
    const netBone = addPaintedBone(scene, (netBuilder) => {
      netBuilder.cylinder(
        0,
        -0.4,
        0,
        [
          [0.05, 0],
          [0.05, 3],
        ],
        linearColor('#c39a63'),
        5,
      );
      addTubePath(
        netBuilder,
        [...Array(13)].map((unusedPoint, pointIndex) => [
          Math.cos((pointIndex / 6) * Math.PI) * 0.8,
          3.3 + Math.sin((pointIndex / 6) * Math.PI) * 0.8,
          0,
        ]),
        0.05,
        linearColor('#c9ced3', 0.1),
        5,
      );
      netBuilder.cylinder(
        0,
        3.3,
        -0.1,
        [
          [0.76, 0],
          [0.3, 0.02],
        ],
        linearColor('#dfe6ea'),
        8,
      );
    });
    const countSign = createSpeechSign(
      scene,
      `\u0422\u042B\u0421\u042F\u0427\u0410.
\u042F \u0421\u0427\u0418\u0422\u0410\u041B`,
      9,
      4,
    );
    const lineUpSign = createSpeechSign(scene, 'СТРОЙСЯ!', 10, 3.5);
    const lastNumberSign = createSpeechSign(
      scene,
      `\u0414\u0415\u0412\u042F\u0422\u042C\u0421\u041E\u0422
\u0414\u0415\u0412\u042F\u041D\u041E\u0421\u0422\u041E \u0414\u0415\u0412\u042F\u0422\u042C`,
      11,
      4,
    );
    return {
      tick(time: number) {
        const clock = time < 0 ? 0 : time;
        const cycle = time < 0 ? -1 : time % 37;
        const bargeBob = 0.18 * Math.sin(clock * 0.9);
        const bargeMatrix = poseMatrix({
          x: -20,
          y: bargeBob,
          z: -22,
          roll: 0.8 * Math.sin(clock * 0.8),
          a: 8,
        });
        bargeBone.set(bargeMatrix);
        const doorsOpen = smoothStepPose(cycle, 1.6, 2.2) * (1 - smoothStepPose(cycle, 34, 35.5));
        containerDoors.forEach((door, doorIndex) =>
          door.set(
            bargeMatrix.clone().multiply(
              poseMatrix({
                x: 9.5,
                y: 1.85,
                z: 1.9 + (doorIndex ? 1.4 : -1.4),
                a: (doorIndex ? 1 : -1) * (120 * doorsOpen) + (doorIndex ? 180 : 0) * 1,
              }),
            ),
          ),
        );
        once(cycle, 'o', 1.8, () => playSceneSound(scene, 330, (openSounds) => openSounds.bump(0.8)));
        for (let chimeIndex = 0; chimeIndex < 4; chimeIndex++) {
          once(cycle, 'd' + chimeIndex, 2.6 + chimeIndex * 0.5, () =>
            playSceneSound(scene, 330, (chimeSounds) => chimeSounds.sub1('chime')),
          );
        }
        const motherTime = cycle - 12.5;
        const motherPath = (pathTime: number) => {
          const pathPhase = 0 + pathTime * 0.115;
          return [40 - pathTime * 3.3 + 4 * Math.sin(pathPhase * 3), -2 + 13 * Math.sin(pathTime * 0.19)];
        };
        const motherRise = smoothStepPose(cycle, 10.5, 13) * (1 - smoothStepPose(cycle, 34, 36.5));
        const [motherX, motherZ] = motherPath(Math.max(0, motherTime));
        const [aheadX, aheadZ] = motherPath(Math.max(0, motherTime) + 0.5);
        const motherYaw = headingDegrees(aheadX - motherX, aheadZ - motherZ);
        const motherY = lerp(-13, 0.2, motherRise) + 0.25 * Math.sin(clock * 1.3) * motherRise;
        motherDuck.set(
          cycle < 10.4 || cycle > 36.6
            ? HIDDEN_PLACE
            : {
                x: motherX,
                y: motherY,
                z: motherZ,
                a: motherYaw,
                roll: 3 * Math.sin(clock * 1.5),
                pitch: -3 + 3 * Math.sin(clock * 1.1) + (cycle > 13.5 && cycle < 16 ? 6 * Math.sin(cycle * 16) : 0),
              },
        );
        motherFoam.at(motherX, motherZ, motherRise);
        once(cycle, 'm', 11.4, () => {
          splashAt(scene, motherX, motherZ, 9, 6, 2.2, 6);
          playSceneSound(scene, 330, (riseSounds) => riseSounds.boom(70));
        });
        once(cycle, 'n', 35, () => splashAt(scene, motherX, motherZ, 5, 6, 1, 5));
        wakeBone.set(
          motherRise > 0.5 && motherTime > 0
            ? {
                x: motherX,
                z: motherZ,
                a: motherYaw,
              }
            : HIDDEN_PLACE,
        );
        setBoneFade(scene, wakeBone, clampUnit(motherTime * 0.5) * motherRise);
        flockBones.forEach((flock, flockIndex) => {
          const dropTime = 2.3 + flockIndex * 0.22;
          const age = cycle - dropTime;
          if (cycle < 0 || age < 0) {
            return flock.set(HIDDEN_PLACE);
          }
          const spreadAngle = (hashBySeed(flockIndex, 1) - 0.5) * 2.5 + 0.35;
          const spreadDistance = 12 + 46 * Math.sqrt(hashBySeed(flockIndex, 2));
          const spreadShare = 1 - Math.exp(-age * 0.42);
          const originX = -10.4;
          const originZ = -21;
          const flockScale = lerp(0.32, 1, clampUnit(age / 1.6));
          let flockX = originX + Math.cos(spreadAngle) * spreadDistance * spreadShare * 1.15;
          let flockZ = originZ + Math.abs(Math.sin(spreadAngle * 0.9) + 0.35) * spreadDistance * spreadShare * 0.62 + 3 * spreadShare;
          let flockYaw = headingDegrees(Math.cos(spreadAngle), Math.abs(Math.sin(spreadAngle)));
          const follow = smoothStepPose(cycle, 15 + flockIndex * 0.12, 19 + flockIndex * 0.2);
          if (follow > 0) {
            const [trailX, trailZ] = motherPath(Math.max(-4, motherTime - 3.2 - flockIndex * 0.52));
            const [nextTrailX, nextTrailZ] = motherPath(Math.max(-4, motherTime - 2.7 - flockIndex * 0.52));
            flockX = lerp(flockX, trailX, follow);
            flockZ = lerp(flockZ, trailZ + (flockIndex % 2 ? 2.2 : -2.2), follow);
            flockYaw = lerp(flockYaw, headingDegrees(nextTrailX - trailX, nextTrailZ - trailZ), follow);
          }
          const leaveShare = smoothStepPose(cycle, 34, 36.5);
          const fallHeight = age < 0.75 ? 2 * (1 - age / 0.75) * (1 + age * 2) : 0;
          flock.set({
            x: flockX,
            y: fallHeight + 0.16 * Math.sin(clock * 2.1 + flockIndex) - leaveShare * 3,
            z: flockZ,
            a: flockYaw + 14 * Math.sin(clock * 0.8 + flockIndex * 2) * (1 - follow),
            scale: flockScale,
            roll: 4 * Math.sin(clock * 1.7 + flockIndex),
          });
        });
        const sailorPoint = new Vector3(11.6, 1.7, -1.4).applyMatrix4(bargeMatrix);
        const isScooping = cycle > 4 && cycle < 11;
        sailor.at(sailorPoint.x, sailorPoint.z, isScooping ? -40 + 30 * Math.sin(cycle * 2) : -60, sailorPoint.y).pose(
          isScooping
            ? composePose('relax', ...twoHandGrip([-0.12, 1.06, 0.17], [0.16, 0.05 + 0.4 * Math.sin(cycle * 4), 0.9], 0.27), {
                torso: [24, 12 * Math.sin(cycle * 4), 0],
              })
            : composePose(
                'relax',
                gripOnShaft(0, [-0.34, 1.1, 0.24], [0, 1, 0.05], [1, 0, 0.1]),
                cycle < 1.8
                  ? handPoses.toLeftHand(handPoses.handOnHeart)
                  : cycle < 14
                    ? handPoses.toLeftHand(handPoses.handOnHead)
                    : handPoses.toLeftHand(handPoses.handOnHip),
                {
                  head: [4, 0, 0],
                },
              ),
        );
        attachToHand(netBone, sailor);
        const headPos = sailor.head();
        countSign.show(headPos.x, headPos.y + 0.5, headPos.z, rampUpDown(cycle, 0.3, 0.6, 2.2, 2.5));
        lastNumberSign.show(headPos.x, headPos.y + 0.5, headPos.z, rampUpDown(cycle, 26, 26.4, 31.5, 32));
        lineUpSign.show(motherX, 14.6, motherZ, rampUpDown(cycle, 13.6, 14, 18, 18.5));
      },
    };
  },
};
