import {
  EYE_BLACK,
  SPLASH_COLOR,
  addPaintedBone,
  createBigSplash,
  createBoneChain,
  createFoamRing,
  createKayaker,
  createOnceTrigger,
  createSpeechSign,
  ellipseRing,
  hashBySeed,
  lerpColor,
  lerpPoint,
  loftRings,
  playSceneSound,
  poseMatrix,
  splashAt,
  viewpointToward,
} from '../giant-scene-kit.ts';
import { HIDDEN_PLACE, addSignPanel, addSphereShape, linearColor, rampUpDown } from '../scene-kit.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { blendPoses, namedPoses } from '../../people/pose-library.ts';
import { Vector3 } from 'three';
import { clampUnit, fract, lerp } from '../../../shared/math/scalar.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import type { Scene } from '../scene-engine.ts';

export const krakenScene: Scene = {
  id: 'kraken',
  win: 0,
  title: 'Кракен и шаверма',
  words: 'щупальца осьминог кракен нева катер шаверма прогулочный',
  x: 150,
  y: 562,
  yaw: 154,
  z: -2.2,
  see: 950,
  seeg: 440,
  near: 420,
  r: 200,
  size: 75,
  lastShadowCascade: 1,
  refl: 1,
  from: viewpointToward(188, 496, 150, 562, 7),
  note: 'Экскурсия по Неве, полтора часа. Остановка на обед в программе не указана, но всегда случается',
  build(scene) {
    const once = createOnceTrigger();
    const skinColor = [0.34, 0.05, 0.16];
    const spotColor = [0.62, 0.12, 0.2];
    const suckerColor = [0.95, 0.62, 0.55];
    const spotPattern = (point: number[]) => (Math.sin(point[1] * 1.7 + point[0] * 2.1) * Math.sin(point[1] * 0.9 - point[2] * 2.7) > 0.55 ? 1 : 0);
    const TENTACLE_BONES = 11;
    const TENTACLE_SEGMENT = 3;
    const tentacles = [0, 1, 2, 3, 4, 5].map((tentacleIndex) => {
      const chain = createBoneChain(scene, TENTACLE_BONES, TENTACLE_SEGMENT);
      scene.mesh(
        {
          skin: chain.skin,
        },
        (builder) => {
          const rings = [];
          for (let ringIndex = 0; ringIndex <= 26; ringIndex++) {
            const share = ringIndex / 26;
            const radius = lerp(2.15, 0.24, Math.pow(share, 0.8));
            rings.push(ellipseRing([0, share * TENTACLE_BONES * TENTACLE_SEGMENT, 0], [radius, 0, 0], [0, 0, radius], 12));
          }
          loftRings(builder, rings, (along, angle: number, point: number[]) => [
            ...lerpColor(lerpColor(skinColor, spotColor, spotPattern(point)), suckerColor, clampUnit((-Math.cos(angle) - 0.45) * 3.2)),
            0.13,
          ]);
          for (let suckerIndex = 0; suckerIndex < 14; suckerIndex++) {
            const suckerShare = 0.05 + suckerIndex / 15;
            const suckerRadius = lerp(2.15, 0.24, Math.pow(suckerShare, 0.8));
            for (const suckerSide of [-1, 1]) {
              const suckerY = suckerShare * TENTACLE_BONES * TENTACLE_SEGMENT;
              builder.loft(
                [
                  [0, 1],
                  [0.16, 1],
                  [0.2, 0.62],
                  [0.06, 0.5],
                ].map(([cupHeight, cupScale]) =>
                  ellipseRing(
                    [-suckerRadius * 0.93 - cupHeight * suckerRadius, suckerY, suckerSide * suckerRadius * 0.36],
                    [0, suckerRadius * 0.36 * cupScale, 0],
                    [0, 0, suckerRadius * 0.36 * cupScale],
                    6,
                  ),
                ),
                [1, 0.8, 0.72, 0.1],
              );
            }
          }
        },
      );
      return chain;
    });
    const headBone = scene.bone();
    scene.mesh(
      {
        bone: headBone,
      },
      (headBuilder) => {
        loftRings(
          headBuilder,
          [
            [-3, 7.4, 6.6],
            [0, 7.6, 6.8],
            [2.6, 6.9, 6.1],
            [5.4, 6.6, 6],
            [8.4, 6.4, 6.2],
            [11, 5, 5],
            [12.8, 2.8, 2.8],
            [13.4, 0.4, 0.4],
          ].map(([headY, headWidth, headDepth], ringIndex) =>
            ellipseRing([0, headY, -(ringIndex > 3 ? (ringIndex - 3) * 0.9 : 0)], [headWidth, 0, 0], [0, 0, headDepth], 22),
          ),
          (share, angle, point: number[]) => [
            ...lerpColor(skinColor, spotColor, spotPattern([point[0] * 0.6, point[1] * 0.7, point[2] * 0.5])),
            0.13,
          ],
        );
        for (const eyeSide of [-1, 1]) {
          addSphereShape(headBuilder, eyeSide * 4.1, 4.4, 4.5, 2.5, [...skinColor, 0.13], 14);
          addSphereShape(headBuilder, eyeSide * 4.3, 4.6, 5.4, 2.05, [0.98, 0.9, 0.55, 0.6], 16);
        }
      },
    );
    const eyelids = [-1, 1].map((lidSide) => ({
      g: lidSide,
      b: addPaintedBone(scene, (pupilBuilder) => addSphereShape(pupilBuilder, 0, 0, 0, 0.95, EYE_BLACK, 12, 0.55, 1.35, 0.5)),
      lidBone: addPaintedBone(scene, (lidBuilder) => {
        const lidRings = [];
        for (let ringIndex = 0; ringIndex < 5; ringIndex++) {
          const lidAngle = (ringIndex / 4) * 1.5;
          lidRings.push(
            [...Array(14)].map((unusedSlot, i) => {
              const angle = (i / 13) * Math.PI;
              return [Math.cos(angle) * 2.62 * Math.cos(lidAngle * 0.02), 0, 0];
            }),
          );
        }
        addSphereShape(lidBuilder, 0, 0, 0, 2.62, [...skinColor, 0.13], 14);
      }),
    }));
    const boatBone = scene.bone();
    scene.mesh(
      {
        bone: boatBone,
      },
      (boatBuilder) => {
        const hullProfile = [
          [-11, 2, 1.4],
          [-10.4, 2.7, 1.6],
          [-4, 3, 1.55],
          [4, 2.9, 1.6],
          [8, 2, 1.9],
          [10.8, 0.6, 2.4],
          [11.4, 0.1, 2.6],
        ];
        boatBuilder.loft(
          hullProfile.map(([hullX, hullHalfWidth, deckHeight]) => [
            [hullX, -1.1, -hullHalfWidth * 0.55],
            [hullX, -0.2, -hullHalfWidth * 0.95],
            [hullX, deckHeight, -hullHalfWidth],
            [hullX, deckHeight, hullHalfWidth],
            [hullX, -0.2, hullHalfWidth * 0.95],
            [hullX, -1.1, hullHalfWidth * 0.55],
          ]),
          linearColor('#f3f1ea', 0.1),
          1,
        );
        boatBuilder.loft(
          hullProfile.map(([stripeX, stripeHalfWidth, stripeHeight]) => [
            [stripeX, stripeHeight * 0.45, -stripeHalfWidth * 1.012],
            [stripeX, stripeHeight * 0.72, -stripeHalfWidth * 1.015],
            [stripeX, stripeHeight * 0.72, stripeHalfWidth * 1.015],
            [stripeX, stripeHeight * 0.45, stripeHalfWidth * 1.012],
          ]),
          linearColor('#1f4fa3', 0.1),
          1,
        );
        boatBuilder.box(-2, 1.5, 0, 13, 0.2, 5, linearColor('#a97b4a'));
        boatBuilder.box(-3, 1.7, 0, 11, 2.3, 4.6, linearColor('#f3f1ea', 0.1));
        for (const windowSide of [-1, 1]) {
          for (let windowIndex = 0; windowIndex < 6; windowIndex++) {
            boatBuilder.box(-7.4 + windowIndex * 1.76, 2.4, windowSide * 2.32, 1.4, 1.1, 0.06, [0.02, 0.03, 0.04, 0.3]);
          }
        }
        boatBuilder.box(-3, 4, 0, 11.8, 0.22, 5.3, linearColor('#1f4fa3', 0.1));
        for (let postX = -8.4; postX < 3; postX += 1.4) {
          for (const postSide of [-1, 1]) {
            boatBuilder.box(postX, 4.2, postSide * 2.5, 0.07, 0.9, 0.07, linearColor('#d0d4d8', 0.1));
          }
        }
        for (const railSide of [-1, 1]) {
          boatBuilder.box(-3, 5.05, railSide * 2.5, 11.4, 0.07, 0.07, linearColor('#d0d4d8', 0.1));
        }
        for (let benchIndex = 0; benchIndex < 5; benchIndex++) {
          for (const benchSide of [-1, 1]) {
            boatBuilder.box(-7.6 + benchIndex * 2, 4.2, benchSide * 1.2, 0.5, 0.5, 1.3, linearColor('#c4121a'));
          }
        }
      },
    );
    for (const bannerSide of [-1, 1]) {
      addSignPanel(
        scene,
        {
          bone: boatBone,
          x: -3,
          y: 0.1,
          z: bannerSide * 3.06,
          a: bannerSide > 0 ? 0 : 180,
        },
        8,
        0.8,
        'ПО НЕВЕ С ОБЕДОМ',
        {
          background: '#1f4fa3',
          textColor: '#fff',
          pixelsPerMeter: 90,
        },
      );
    }
    const tourists = ([
      [-7.2, 0.9, '#e0337a'],
      [-4.6, -0.8, '#33a05a'],
      [-1.9, 1, '#f2be2c'],
      [0.6, -0.9, '#4a7bd0'],
    ] as [number, number, string][]).map(([touristX, touristZ, shirtColor], touristIndex) => ({
      x: touristX,
      z: touristZ,
      man: scene.man({
        x: 0,
        z: 0,
        top: shirtColor,
        isFemale: touristIndex % 2,
        lite: 1,
        height: 1.9,
        phone: 1,
        solid: false,
      }),
    }));
    const phonePoses = [0, 1, 2, 3].map((poseIndex) =>
      composePose(
        'hands',
        poseIndex % 2 ? handPoses.handOnHead : handPoses.raisedHand,
        poseIndex == 3
          ? handPoses.toLeftHand(handPoses.handOnFace)
          : handPoses.toLeftHand(poseIndex % 2 ? handPoses.handOnHead : handPoses.raisedHand),
        {
          head: [-20, 0, 0],
          torso: [-6, 0, 0],
        },
      ),
    );
    const cook = scene.man({
      top: '#f4f4f2',
      pants: '#23262e',
      hat: 'beanie',
      hatc: '#f4f4f2',
      beard: 1,
      height: 2.1,
      solid: false,
    });
    const shawarmaBone = addPaintedBone(scene, (shawarmaBuilder) => {
      loftRings(
        shawarmaBuilder,
        [
          [-2, 0.1],
          [-1.9, 0.62],
          [0, 0.86],
          [1.5, 0.98],
          [2.4, 0.9],
        ].map(([wrapY, wrapRadius]) => ellipseRing([0, wrapY, 0], [wrapRadius, 0, 0], [0, 0, wrapRadius], 14)),
        (share: number, angle: number) =>
          share < 0.55
            ? [0.9, 0.9, 0.86, 0.1]
            : [...lerpColor([0.86, 0.62, 0.32], [0.55, 0.3, 0.12], Math.sin(angle * 5) > 0.7 ? 1 : 0), 0],
      );
      for (let fillingIndex = 0; fillingIndex < 9; fillingIndex++) {
        const fillingAngle = fillingIndex * 2.4;
        const fillingRadius = 0.2 + (0.5 * (fillingIndex % 3)) / 2;
        addSphereShape(
          shawarmaBuilder,
          Math.cos(fillingAngle) * fillingRadius,
          2.45 + 0.15 * (fillingIndex % 2),
          Math.sin(fillingAngle) * fillingRadius,
          0.3,
          linearColor(['#5e9a35', '#c4392a', '#e8dcc0', '#8a5a2a'][fillingIndex % 4]),
          7,
        );
      }
    });
    const shawarmaSign = createSpeechSign(
      scene,
      `\u0428\u0410\u0412\u0415\u0420\u041C\u0423.
\u0418\u041B\u0418 \u0412\u0421\u0415\u0425`,
      7,
      3,
    );
    const noOnionSign = createSpeechSign(
      scene,
      `\u0411\u0415\u0417 \u041B\u0423\u041A\u0410?
\u0421\u041F\u0410\u0421\u0418\u0411\u041E`,
      7,
      3,
    );
    const doomedSign = createSpeechSign(scene, 'НАМ ХАНА', 4.4, 1.5);
    const tentacleFoam = [0, 1, 2, 3, 4, 5].map(() => createFoamRing(scene, 3.6));
    const headFoam = createFoamRing(scene, 11);
    const boatFoam = createFoamRing(scene, 13, 0.6);
    const bigSplash = createBigSplash(scene, 9, 8);
    const debrisBone = addPaintedBone(scene, (debrisBuilder) => {
      for (let debrisIndex = 0; debrisIndex < 26; debrisIndex++) {
        addSphereShape(
          debrisBuilder,
          (hashBySeed(debrisIndex, 1) - 0.5) * 22,
          0.1,
          (hashBySeed(debrisIndex, 2) - 0.5) * 12 - 4,
          0.25 + 0.5 * hashBySeed(debrisIndex, 3),
          [...SPLASH_COLOR, 0.1],
          6,
          0.6,
        );
      }
    });
    const kayakers = [
      createKayaker(scene, 30, 16, 200, '#33a05a', {
        top: '#e8701a',
        hat: 'cap',
        hatc: '#17233f',
      }),
      createKayaker(scene, -34, 20, -20, '#c4392a', {
        top: '#33507a',
        beard: 1,
      }),
    ];
    const tentacleSpots = [
      [-13, -7],
      [-6, 9],
      [5, 10],
      [14, -3],
      [4, -11],
      [-15, 4],
    ];
    return {
      tick(time: number) {
        const cycle = time < 0 ? -1 : time % 31;
        const riseShare = smoothStepPose(cycle, 3, 5.6) * (1 - smoothStepPose(cycle, 24.5, 28));
        const grabShare = smoothStepPose(cycle, 6.4, 8.6) * (1 - smoothStepPose(cycle, 17.5, 19.6));
        const struggle = rampUpDown(cycle, 7, 8, 12.4, 13.2);
        const handover = rampUpDown(cycle, 12.6, 13.6, 16, 16.4);
        const isEating = cycle > 15.2 && cycle < 26;
        const clock = time < 0 ? 0 : time;
        once(cycle, 'u', 3.2, () => {
          splashAt(scene, -1, -19, 9, 6, 2.4, 7);
          playSceneSound(scene, 380, (sounds) => sounds.boom(60));
        });
        tentacleSpots.forEach(([spotX, spotZ], spotIndex) =>
          once(cycle, 't' + spotIndex, 3.5 + spotIndex * 0.13, () => splashAt(scene, spotX, spotZ, 4, 1.6, 0, 2)),
        );
        once(cycle, 'w', 26.4, () => splashAt(scene, -1, -19, 4, 7, 0.8));
        once(cycle, 'l', 6.6, () => playSceneSound(scene, 380, (bumpSounds) => bumpSounds.bump(1)));
        once(cycle, 'd', 19.4, () => {
          splashAt(scene, 0, 0, 12, 7, 3.2, 8);
          playSceneSound(scene, 380, (slamSounds) => {
            slamSounds.bump(1);
            slamSounds.boom(70);
          });
        });
        const boatY = 0.12 * Math.sin(clock * 1.1) + grabShare * 9.5 + struggle * 1.2 * Math.sin(cycle * 4.2);
        const boatRoll = 1.4 * Math.sin(clock * 0.9) + struggle * 15 * Math.sin(cycle * 3.1) + grabShare * 4;
        const boatPitch = 0.8 * Math.sin(clock * 0.7) + struggle * 6 * Math.sin(cycle * 2.3);
        const boatMatrix = poseMatrix({
          x: 0,
          y: boatY,
          z: 0,
          roll: boatRoll,
          pitch: boatPitch,
        });
        boatBone.set(boatMatrix);
        const onBoat = (localX: number, localY: number, localZ: number) => new Vector3(localX, localY, localZ).applyMatrix4(boatMatrix);
        tourists.forEach(({ man: tourist, x: touristX, z: touristZ }, touristIndex) => {
          const standPoint = onBoat(touristX, 4.22, touristZ);
          tourist.at(standPoint.x, standPoint.z, touristIndex * 77, standPoint.y).pose(
            blendPoses(
              namedPoses.phone,
              {
                ...phonePoses[touristIndex],
                torso: [-6, 0, 5 * Math.sin(cycle * 9 + touristIndex)],
              },
              clampUnit(riseShare * 1.4 - (cycle > 20 ? 1 : 0)),
            ),
          );
        });
        const cookPoint = onBoat(5.6, 1.9, 0.2);
        cook.at(cookPoint.x, cookPoint.z, -20, cookPoint.y).pose(
          blendPoses(
            {
              ...namedPoses.relax,
              head: [-30 * riseShare * (cycle < 20 ? 1 : 0), 0, 0],
            },
            {
              ...namedPoses.reach,
              head: [-28, 0, 0],
            },
            handover,
          ),
        );
        const headRise = smoothStepPose(cycle, 3.6, 6) * (1 - smoothStepPose(cycle, 25, 28.4));
        const headY = lerp(-15, -1.2 + 0.35 * Math.sin(clock * 1.3), headRise);
        const headX = -1;
        const headZ = -21;
        const headMatrix = poseMatrix({
          x: headX,
          y: headY,
          z: headZ,
          pitch: -6,
          a: 6 * Math.sin(clock * 0.5),
        });
        headBone.set(headMatrix);
        const isBlinking = fract(clock * 0.23) > 0.965 ? 1 : 0;
        const squint = smoothStepPose(cycle, 15.6, 16.4) * (1 - smoothStepPose(cycle, 23.5, 24.4));
        for (const { g: lidSide, b: pupilBone, lidBone } of eyelids) {
          pupilBone.set(
            headMatrix.clone().multiply(
              poseMatrix({
                x: lidSide * 4.3 + (handover > 0.1 || isEating ? 0.5 : 0.7 * Math.sin(clock * 0.8)),
                y: 4.8 + (isEating ? 0.5 : 0),
                z: 7.25,
                scale: [1, 1 - 0.55 * squint, 1],
              }),
            ),
          );
          lidBone.set(
            headMatrix.clone().multiply(
              poseMatrix({
                x: lidSide * 4.3,
                y: 4.6 + lerp(1.75, 0, isBlinking) - squint * 0.5,
                z: 5.1 + isBlinking * 0.35,
                scale: [1, 0.62 + isBlinking * 0.3, 1],
              }),
            ),
          );
        }
        kayakers.forEach((kayaker) => kayaker.tick(rampUpDown(cycle, 3.6, 4.6, 27, 29)));
        headFoam.at(headX, headZ, headRise);
        debrisBone.set(
          cycle > 0.6 && cycle < 5
            ? {
                x: 0,
                y: -0.3 + 0.35 * Math.sin(cycle * 9),
                z: 0,
              }
            : HIDDEN_PLACE,
        );
        boatFoam.at(0, 0, grabShare > 0.02 && grabShare < 0.98 ? 1 - grabShare * 0.7 : grabShare > 0.5 ? 0.25 : 0);
        if (cycle < 12) {
          bigSplash.at(-1, -19, cycle - 3.3, 1.25);
        } else {
          bigSplash.at(0, 0, cycle - 19.3, 1.3);
        }
        const takeShare = smoothStepPose(cycle, 14, 15.2);
        const swallowShare = smoothStepPose(cycle, 16.4, 18.4);
        let shawarmaHolder = null;
        tentacles.forEach((tentacle, tentacleIndex) => {
          const [baseX, baseZ] = tentacleSpots[tentacleIndex];
          const phase = tentacleIndex * 1.7;
          const emerge = clampUnit(riseShare * 1.25 - tentacleIndex * 0.05);
          if (emerge < 0.01) {
            tentacle.off();
            tentacleFoam[tentacleIndex].at(0, 0, 0);
            return;
          }
          tentacleFoam[tentacleIndex].at(baseX, baseZ, emerge);
          const spine = [];
          const baseDistance = vectorLength(baseX, baseZ);
          const outwardX = -baseX / baseDistance;
          const outwardZ = -baseZ / baseDistance;
          const grab = tentacleIndex % 2 == 0 && tentacleIndex < 5 ? grabShare : 0;
          const isFeeder = tentacleIndex == 3;
          for (let jointIndex = 0; jointIndex <= TENTACLE_BONES; jointIndex++) {
            const share = jointIndex / TENTACLE_BONES;
            const along = share * TENTACLE_BONES * TENTACLE_SEGMENT;
            let jointX;
            let jointY;
            let jointZ;
            const curlSpeed = 1.5 + 0.35 * Math.sin(clock * 1.1 + phase);
            const curlRadius = 9;
            const curlAngle = share * 2.6 * curlSpeed * 0.62;
            const sway = (0.8 + 2.4 * share) * Math.sin(clock * 1.6 + phase - share * 3) * (1 + struggle * 0.5);
            const curlOut = curlRadius * (1 - Math.cos(curlAngle)) * 0.9;
            const curlUp = 4 + along * 0.62 * (1 - share * 0.28) + curlRadius * Math.sin(curlAngle) * 0.42;
            jointX = baseX + outwardX * curlOut * 1.05 + outwardZ * sway;
            jointZ = baseZ + outwardZ * curlOut * 1.05 - outwardX * sway;
            jointY = curlUp;
            if (grab > 0) {
              const wrapX = lerp(baseX, baseX * -0.16, smoothStepPose(share, 0.32, 0.8));
              const wrapZ = lerp(baseZ, -baseZ * 0.42, smoothStepPose(share, 0.32, 0.86));
              const wrapY =
                boatY +
                (share < 0.55 ? lerp(-boatY - 6, 6.6, smoothStepPose(share, 0, 0.55)) : lerp(6.6, 0.8, smoothStepPose(share, 0.55, 1)));
              jointX = lerp(jointX, wrapX, grab);
              jointZ = lerp(jointZ, wrapZ, grab);
              jointY = lerp(jointY, wrapY, grab);
            }
            if (isFeeder) {
              const deckPoint = [cookPoint.x + 1.4, cookPoint.y + 5.1, cookPoint.z];
              const mouthHold = [17, 17 + 1.2 * Math.sin(clock * 2), 2];
              const mouthPoint = [7, 2.5, -12];
              const targetPoint =
                cycle < 16.4 ? deckPoint : lerpPoint(lerpPoint(mouthHold, mouthHold, 0), mouthPoint, smoothStepPose(cycle, 21.4, 23.8));
              const takeAmount = cycle < 16.4 ? takeShare : 1;
              const carryPoint = lerpPoint(deckPoint, targetPoint, cycle < 16.4 ? 0 : swallowShare);
              const reachWeight = Math.pow(share, 1.6) * takeAmount;
              jointX = lerp(jointX, carryPoint[0] + (1 - share) * 4 * 0, reachWeight);
              jointY = lerp(jointY, carryPoint[1] + 5 * (1 - share) * Math.sin(share * 3), reachWeight);
              jointZ = lerp(jointZ, carryPoint[2], reachWeight);
            }
            spine.push([jointX, lerp(-34 + along * 0.25, jointY, smoothStepPose(emerge, 0, 1)) - (share < 0.01 ? 4 : 0), jointZ]);
          }
          tentacle.set(spine, [outwardZ === 0 ? 0.01 : -outwardX, 0, -outwardZ]);
          if (isFeeder) {
            shawarmaHolder = spine[TENTACLE_BONES];
          }
        });
        if (handover > 0.02 && cycle < 15.2) {
          const rightHand = cook.hand('R');
          const leftHand = cook.hand('L');
          shawarmaBone.set({
            x: (rightHand.x + leftHand.x) / 2,
            y: Math.max(rightHand.y, leftHand.y) + 2,
            z: (rightHand.z + leftHand.z) / 2,
            scale: Math.max(0.01, handover),
          });
        } else if (isEating && shawarmaHolder) {
          shawarmaBone.set({
            x: shawarmaHolder[0] - 0.6,
            y: shawarmaHolder[1] - 1.2,
            z: shawarmaHolder[2],
            roll: 18 * Math.sin(clock * 1.4),
            scale: 1.25 * (1 - smoothStepPose(cycle, 23, 24)),
          });
        } else {
          shawarmaBone.set(HIDDEN_PLACE);
        }
        shawarmaSign.show(headX, headY + 15.5, headZ + 4, rampUpDown(cycle, 8, 8.4, 12.6, 13));
        noOnionSign.show(headX, headY + 15.5, headZ + 4, rampUpDown(cycle, 17.6, 18, 23, 23.5));
        doomedSign.show(-7, boatY + 7.4, 1.4, rampUpDown(cycle, 5.4, 5.7, 7.4, 7.8));
      },
    };
  },
};
