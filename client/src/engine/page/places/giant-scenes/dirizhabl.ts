// @ts-nocheck
import {
  addAirBone,
  addPaintedBone,
  addTaperedTube,
  attachToHand,
  createOnceTrigger,
  createSpeechSign,
  ellipseRing,
  gripOnShaft,
  loftRings,
  playSceneSound,
  poseMatrix,
  setBoneFade,
  viewpointToward,
} from '../giant-scene-kit.ts';
import { DEGREE, HIDDEN_PLACE, addSignPanel, addSphereShape, addTubePath, linearColor, rampUpDown } from '../scene-kit.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { namedPoses } from '../../people/pose-library.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { Matrix4 } from 'three';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';

export const dirizhablScene: Scene = {
  id: 'dirizhabl',
  title: 'Дирижабль доставляет одну шаверму',
  words: 'дирижабль доставка шаверма курьер площадь восстания соус небо',
  x: 2478,
  y: -868,
  yaw: 124,
  see: 1500,
  near: 520,
  r: 120,
  size: 110,
  lastShadowCascade: 1,
  from: viewpointToward(2546, -897, 2478, -868, 18),
  note: 'Бесплатная доставка от одной шавермы. Соус весит отдельно и летит вторым рейсом',
  build(scene) {
    const once = createOnceTrigger();
    const envelopeWhite = linearColor('#f2ece0', 0.1);
    const envelopeRed = linearColor('#c4121a', 0.1);
    const shipBone = scene.bone();
    const HALF_LENGTH = 34;
    const MAX_RADIUS = 9.5;
    const hullRadius = (along: number) => MAX_RADIUS * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(along * 1.02 + 0.05), 2.3)), 0.62);
    scene.mesh(
      {
        bone: shipBone,
      },
      (shipBuilder) => {
        const rings = [];
        for (let ringIndex = 0; ringIndex <= 28; ringIndex++) {
          const ringShare = -0.98 + (ringIndex / 28) * 1.94;
          const ring = [];
          for (let i = 0; i < 36; i++) {
            const angle = (i / 36) * 2 * Math.PI;
            const radius = hullRadius(ringShare) * (1 + 0.012 * Math.cos(angle * 12));
            ring.push([ringShare * HALF_LENGTH, Math.sin(angle) * radius, Math.cos(angle) * radius]);
          }
          rings.push(ring);
        }
        loftRings(shipBuilder, rings, (share: number, angle: number, point) =>
          Math.sin(angle) < -0.45 || share > 0.93 || share < 0.05 ? envelopeRed : envelopeWhite,
        );
        for (let finIndex = 0; finIndex < 4; finIndex++) {
          const finAngle = (finIndex * Math.PI) / 2 + Math.PI / 4;
          const finCos = Math.cos(finAngle);
          const finSin = Math.sin(finAngle);
          const finOutline = [
            [-HALF_LENGTH * 0.62, 4.6],
            [-HALF_LENGTH * 0.98, 2],
            [-HALF_LENGTH * 1.08, 11.5],
            [-HALF_LENGTH * 0.82, 11.5],
          ].map(([finX, finReach]) => [finX, finSin * finReach, finCos * finReach]);
          const finFaces = [
            [-finSin * 0.35, finCos * 0.35],
            [finSin * 0.35, -finCos * 0.35],
          ];
          shipBuilder.loft(
            finFaces.map(([offsetY, offsetZ]) =>
              finOutline.map((corner) => [
                corner[0],
                corner[1] + offsetZ * 0 + finCos * (offsetZ > 0 ? 0.3 : -0.3) * 1,
                corner[2] - finSin * (offsetZ > 0 ? 0.3 : -0.3),
              ]),
            ),
            envelopeRed,
            1,
          );
        }
        shipBuilder.loft(
          [
            [-9, 0.9, 1.2],
            [-7.6, 2.1, 2.5],
            [5.4, 2.1, 2.7],
            [8, 1.2, 1.8],
          ].map(([gondolaX, gondolaHalfWidth, gondolaDepth]) => [
            [gondolaX, -9.6 - gondolaDepth, -gondolaHalfWidth],
            [gondolaX, -9, -gondolaHalfWidth * 1.08],
            [gondolaX, -9, gondolaHalfWidth * 1.08],
            [gondolaX, -9.6 - gondolaDepth, gondolaHalfWidth],
          ]),
          linearColor('#33507a', 0.1),
          1,
        );
        for (const side of [-1, 1]) {
          for (let windowIndex = 0; windowIndex < 6; windowIndex++) {
            shipBuilder.box(-6.2 + windowIndex * 2.1, -10.9, side * 2.19, 1.4, 1.1, 0.12, [1, 0.85, 0.5, 0.7]);
          }
          shipBuilder.box(-4, -8, side * 6.4, 3, 1.8, 1.6, linearColor('#3a3f46', 0.1));
          addTubePath(
            shipBuilder,
            [
              [-4, -7, side * 3],
              [-4, -7.2, side * 6],
            ],
            0.25,
            linearColor('#3a3f46'),
            5,
          );
        }
        for (const strutX of [-5, 3]) {
          shipBuilder.cylinder(
            strutX,
            -9.4,
            0,
            [
              [0.3, 0],
              [0.3, 2.4],
            ],
            linearColor('#3a3f46'),
            5,
          );
        }
      },
    );
    for (const nameSide of [-1, 1]) {
      addSignPanel(
        scene,
        {
          bone: shipBone,
          x: 1,
          y: 0.4,
          z: nameSide * 9.75,
          a: nameSide > 0 ? 0 : 180,
        },
        34,
        5.6,
        'ШАВЕРМОЛЁТ',
        {
          background: '#c4121a',
          textColor: '#ffffff',
          pixelsPerMeter: 20,
        },
      );
    }
    const propellers = [-1, 1].map(() =>
      addPaintedBone(scene, (propellerBuilder) => {
        for (let bladeIndex = 0; bladeIndex < 3; bladeIndex++) {
          const bladeAngle = (bladeIndex / 3) * 2 * Math.PI;
          addTaperedTube(
            propellerBuilder,
            [
              [0, 0, 0],
              [0.1, Math.cos(bladeAngle) * 2.2, Math.sin(bladeAngle) * 2.2],
            ],
            [0.28, 0.14],
            () => linearColor('#8a5a30'),
            4,
          );
        }
        addSphereShape(propellerBuilder, 0, 0, 0, 0.4, linearColor('#c9ced3', 0.15), 7);
      }),
    );
    const ropeBone = addPaintedBone(scene, (ropeBuilder) =>
      ropeBuilder.cylinder(
        0,
        -1,
        0,
        [
          [0.06, 0],
          [0.06, 1],
        ],
        linearColor('#d8c8a0'),
        5,
      ),
    );
    const hookBone = addPaintedBone(scene, (hookBuilder) => {
      addSphereShape(hookBuilder, 0, 0, 0, 0.24, linearColor('#3a3f46', 0.1), 7);
      addTubePath(
        hookBuilder,
        [
          [0, -0.1, 0],
          [0.18, -0.4, 0],
          [0, -0.62, 0],
          [-0.16, -0.45, 0],
        ],
        0.05,
        linearColor('#3a3f46', 0.1),
        5,
      );
    });
    const buildShawarma = (builder: PropShape, size: number) => {
      loftRings(
        builder,
        [
          [0, 0.05],
          [0.05, 0.13],
          [0.35, 0.17],
          [0.62, 0.18],
        ].map(([wrapY, wrapRadius]) => ellipseRing([0, wrapY * size, 0], [wrapRadius * size, 0, 0], [0, 0, wrapRadius * size], 12)),
        (share) => [0.92, 0.9, 0.84, 0.05],
      );
      loftRings(
        builder,
        [
          [0.6, 0.172],
          [0.8, 0.17],
          [0.9, 0.12],
          [0.92, 0.01],
        ].map(([breadY, breadRadius]) => ellipseRing([0, breadY * size, 0], [breadRadius * size, 0, 0], [0, 0, breadRadius * size], 12)),
        () => [0.72, 0.48, 0.22, 0],
      );
      for (let fillingIndex = 0; fillingIndex < 9; fillingIndex++) {
        addSphereShape(
          builder,
          Math.cos(fillingIndex * 2.4) * 0.1 * size,
          0.92 * size,
          Math.sin(fillingIndex * 2.4) * 0.1 * size,
          0.05 * size,
          linearColor(['#6fae4a', '#d42a1c', '#8a4a22'][fillingIndex % 3]),
          5,
        );
      }
      loftRings(
        builder,
        [
          [0.2, 0.162],
          [0.34, 0.176],
        ].map(([bandY, bandRadius]) => ellipseRing([0, bandY * size, 0], [bandRadius * size, 0, 0], [0, 0, bandRadius * size], 12)),
        () => linearColor('#c4121a'),
      );
    };
    const parcelBone = addPaintedBone(scene, (parcelBuilder) => buildShawarma(parcelBuilder, 0.62));
    const sauceTank = addPaintedBone(scene, (tankBuilder) => {
      tankBuilder.cylinder(
        0,
        -3.6,
        0,
        [
          [1.25, 0],
          [1.3, 0.2],
          [1.3, 2.9],
          [1.1, 3.2],
          [0.4, 3.3],
          [0.35, 3.6],
        ],
        linearColor('#f4f2ea', 0.1),
        16,
      );
      tankBuilder.cylinder(
        0,
        -3,
        0,
        [
          [1.32, 0],
          [1.32, 1.5],
        ],
        linearColor('#2f8a5a', 0.1),
        16,
      );
    });
    for (const labelYaw of [0, 120, 240]) {
      addSignPanel(
        scene,
        {
          bone: sauceTank,
          x: -Math.sin(labelYaw * DEGREE) * 1.36,
          y: -2.25,
          z: Math.cos(labelYaw * DEGREE) * 1.36,
          a: labelYaw,
        },
        1.7,
        0.9,
        `\u0421\u041E\u0423\u0421
200 \u041A\u0413`,
        {
          background: '#f4f2ea',
          textColor: '#17181a',
          pixelsPerMeter: 80,
        },
      );
    }
    const customer = scene.man({
      x: 0,
      z: 0,
      a: 0,
      top: '#c96a1f',
      pants: '#33507a',
      fat: 0.6,
      hair: '#3a2a1c',
      yawSign: 1,
    });
    const bystanders = [...Array(5)].map((unusedBystander, bystanderIndex) =>
      scene.man({
        x: [-4.6, -3.4, 4.2, 5.2, 3.2][bystanderIndex],
        z: [-1.5, -2.8, -1.2, -2.6, -3.4][bystanderIndex],
        a: [-30, -20, 35, 30, 20][bystanderIndex],
        top: ['#33507a', '#8b3fb0', '#3f6a4a', '#54506a', '#a33b2c'][bystanderIndex],
        isFemale: bystanderIndex % 2,
        lite: 1,
        phone: bystanderIndex % 2,
        hat: bystanderIndex == 2 ? 'cap' : 0,
      }),
    );
    const bystanderPoses = [
      composePose('relax', handPoses.jacketPocketGrip, handPoses.toLeftHand(handPoses.jacketPocketGrip)),
      composePose(
        'relax',
        handPoses.phoneGripAt([-0.09, 1.6, 0.32], [-0.02, 1.46, 0], [-0.35, -1, -0.1]),
        handPoses.shiftGrip(handPoses.cameraGripLeft, -0.07, 0, -0.065),
      ),
      composePose('relax', 0, handPoses.toLeftHand(handPoses.shadeEyes)),
      composePose('relax', handPoses.phoneGripAt([-0.18, 1.66, 0.3], [-0.03, 1.5, 0], [-0.35, -1, -0.1])),
      namedPoses.crossed,
    ].map((pose) => ({
      ...pose,
      head: [-34, 0, 0],
    }));
    const receiveGrip = gripOnShaft(0, [-0.12, 1.24, 0.3], [0.05, 1, 0.12], [0.95, 0, 0.3]);
    const sauceSplashes = [...Array(8)].map(() =>
      addAirBone(scene, (splashBuilder) => addSphereShape(splashBuilder, 0, 0, 0, 1, [0.75, 0.72, 0.66, 0.45], 8)),
    );
    const sauceSign = createSpeechSign(scene, 'А СОУС?', 2.2, 0.7);
    const secondTripSign = createSpeechSign(scene, 'ВТОРЫМ РЕЙСОМ', 20, 5);
    const enoughSign = createSpeechSign(scene, 'ХВАТИТ!', 2.2, 0.7);
    return {
      loop: 1,
      tick(time: number) {
        const clock = time < 0 ? 0 : time;
        const cycle = time < 0 ? -1 : time % 40;
        const shipHeight = 47 + 1.1 * Math.sin(clock * 0.5);
        const shipJolt = cycle > 21.5 && cycle < 24 ? 0.8 * Math.sin((cycle - 21.5) * 4) * Math.exp(-(cycle - 21.5)) : 0;
        const shipMatrix = poseMatrix({
          x: 1.5 * Math.sin(clock * 0.23),
          y: shipHeight + shipJolt,
          z: -1 + 1.6 * Math.sin(clock * 0.31),
          roll: 1.6 * Math.sin(clock * 0.4),
          a: 3 * Math.sin(clock * 0.17),
          pitch: 1.2 * Math.sin(clock * 0.6),
        });
        shipBone.set(shipMatrix);
        propellers.forEach((propeller, propellerIndex) =>
          propeller.set(
            shipMatrix
              .clone()
              .multiply(
                poseMatrix({
                  x: -5.8,
                  y: -7.1,
                  z: (propellerIndex ? 1 : -1) * 6.4,
                }),
              )
              .multiply(new Matrix4().makeRotationX(clock * (cycle > 23 && cycle < 30 ? 9 : 16))),
          ),
        );
        const fullDrop = shipHeight - 12.4;
        const STOWED_ROPE = 2.5;
        const lowerParcel = smoothStepPose(cycle, 1, 8);
        const raiseHook = smoothStepPose(cycle, 11, 16.4);
        const lowerSauce = cycle > 17.4 ? Math.min(1, Math.pow(clampUnit((cycle - 17.4) / 4.1), 1.5)) : 0;
        const hoistAway = smoothStepPose(cycle, 30, 37);
        const parcelRope = fullDrop - 2.5;
        const sauceRope = fullDrop - 4.3;
        const ropeLength =
          cycle < 0
            ? STOWED_ROPE
            : cycle < 16.6
              ? lerp(STOWED_ROPE, parcelRope, lowerParcel * (1 - raiseHook))
              : lerp(STOWED_ROPE, sauceRope, lowerSauce * (1 - hoistAway));
        const swing =
          (ropeLength / 60) *
          (0.9 * Math.sin(clock * 1.1) * (1 - 0.8 * lowerParcel * (cycle < 11 ? 1 : 0)) * (1 - 0.9 * (cycle > 21.5 && cycle < 30 ? 1 : 0)));
        const shipDriftZ = 1.5 * Math.sin(clock * 0.23) - 1;
        const driftZ = shipDriftZ * ((cycle > 7 && cycle < 12) || (cycle > 21 && cycle < 31) ? 0 : 1);
        const unusedDriftZ = lerp(driftZ, 0, 0);
        const targetZ = cycle >= 16.6 ? 2.4 : 0.32;
        const hookY = shipHeight - 12.4 - ropeLength;
        const anchorX = shipMatrix.elements[12] - 1;
        const aiming = clampUnit(lowerParcel * (1 - raiseHook) + (cycle > 16.6 ? lowerSauce * (1 - hoistAway) : 0));
        const hookX = lerp(anchorX, cycle > 16.6 ? 2.9 : 0, aiming) + swing;
        const hookZ = lerp(shipMatrix.elements[14], targetZ, aiming);
        const ropeDx = hookX - anchorX;
        const ropeDz = hookZ - shipMatrix.elements[14];
        const ropeStretch = vectorLength(ropeLength, ropeDx, ropeDz);
        ropeBone.set({
          x: anchorX,
          y: shipHeight - 12.2,
          z: shipMatrix.elements[14],
          pitch: -Math.atan2(ropeDz, ropeLength) / DEGREE,
          roll: Math.atan2(ropeDx, ropeLength) / DEGREE,
          scale: [1, ropeStretch, 1],
        });
        hookBone.set({
          x: hookX,
          y: hookY + 0.1,
          z: hookZ,
        });
        const isDelivered = cycle > 9.4;
        if (isDelivered) {
          if (cycle >= 21.3) {
            parcelBone.set(HIDDEN_PLACE);
          }
        } else {
          parcelBone.set({
            x: hookX,
            y: hookY - 1.12,
            z: hookZ,
          });
        }
        sauceTank.set(
          cycle > 16.4 && cycle < 37.4
            ? {
                x: hookX,
                y: hookY - 0.6,
                z: hookZ,
              }
            : HIDDEN_PLACE,
        );
        once(cycle, 't', 9.4, () => playSceneSound(scene, 120, (chimeSounds) => chimeSounds.sub1('chime')));
        once(cycle, 'b', 21.5, () =>
          playSceneSound(scene, 300, (splashSounds) => {
            splashSounds.boom(80);
            splashSounds.bump(1);
          }),
        );
        const sinceSplash = cycle - 21.5;
        const isSplashing = sinceSplash > 0 && sinceSplash < 9;
        sauceSplashes.forEach((splash, splashIndex) => {
          const splashAge = sinceSplash;
          if (splashAge < 0 || splashAge > 2) {
            return splash.set(HIDDEN_PLACE);
          }
          const splashAngle = (splashIndex / 8) * 2 * Math.PI;
          const splashSpread = 1 - Math.exp(-splashAge * 3);
          splash.set({
            x: 2.9 + Math.cos(splashAngle) * (1.2 + 2.4 * splashSpread),
            y: 0.3 + 0.6 * splashSpread,
            z: 2.4 + Math.sin(splashAngle) * (1.2 + 2.4 * splashSpread),
            scale: 0.4 + 0.8 * splashSpread,
          });
          setBoneFade(scene, splash, 1 - splashAge / 2);
        });
        customer.pose(
          cycle >= 0 && cycle < 9.4
            ? {
                ...namedPoses.relax,
                rightArm: [lerp(120, 150, smoothStepPose(cycle, 6, 9)), 2, 0],
                rightElbow: 6,
                leftArm: [lerp(120, 140, smoothStepPose(cycle, 6, 9)), 6, 0],
                leftElbow: 10,
                head: [-34 * (1 - smoothStepPose(cycle, 7.4, 9)), 0, 0],
              }
            : cycle < 11
              ? composePose('relax', receiveGrip, 0, {
                  head: [14, 0, 0],
                })
              : cycle < 21.4
                ? composePose('relax', receiveGrip, handPoses.toLeftHand(handPoses.shrugHand), {
                    head: [-36, 0, 0],
                  })
                : cycle < 30
                  ? {
                      ...composePose('relax', handPoses.stopHand, handPoses.toLeftHand(handPoses.stopHand)),
                      torso: [-6, -20 * smoothStepPose(cycle, 21.5, 22), 0],
                      head: [0, -20, 0],
                      dy: sinceSplash < 0.5 ? 0.18 * Math.sin(Math.PI * sinceSplash * 2) : 0,
                      free: sinceSplash < 0.5 ? 1 : 0,
                    }
                  : namedPoses.relax,
        );
        bystanders.forEach((bystander, bystanderNumber) =>
          bystander.pose(
            isSplashing && sinceSplash < 2.5
              ? composePose('relax', handPoses.handOnHead, handPoses.toLeftHand(handPoses.handOnHead), {
                  dy: 0.12 * Math.abs(Math.sin(sinceSplash * 6 + bystanderNumber)) * (sinceSplash < 1.2 ? 1 : 0),
                  free: 1,
                })
              : bystanderPoses[bystanderNumber],
          ),
        );
        if (isDelivered && cycle < 21.3) {
          parcelBone.set(
            attachToHand(parcelBone, customer).multiply(
              poseMatrix({
                y: -0.16,
              }),
            ),
          );
        }
        const customerHead = customer.head();
        sauceSign.show(customerHead.x, customerHead.y + 0.35, customerHead.z, rampUpDown(cycle, 12.2, 12.6, 16.4, 16.8));
        secondTripSign.show(shipMatrix.elements[12], shipHeight + 12, shipMatrix.elements[14], rampUpDown(cycle, 14.4, 14.8, 19.6, 20));
        enoughSign.show(customerHead.x, customerHead.y + 0.35, customerHead.z, rampUpDown(cycle, 23.4, 23.8, 28.6, 29));
      },
    };
  },
};
