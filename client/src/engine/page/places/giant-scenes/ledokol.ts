// @ts-nocheck
import {
  EYE_BLACK,
  addAirBone,
  addPaintedBone,
  addSoftPuff,
  addTaperedTube,
  createOnceTrigger,
  createSpeechSign,
  ellipseRing,
  gripOnShaft,
  hashBySeed,
  loftRings,
  playSceneSound,
  poseMatrix,
  setBoneFade,
  splashAt,
  viewpointToward,
} from '../giant-scene-kit.ts';
import { DEGREE, HIDDEN_PLACE, addSignPanel, addSphereShape, addTubePath, linearColor, rampUpDown } from '../scene-kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { Vector3 } from 'three';
import { clampUnit, fract, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';

export const ledokolScene: Scene = {
  id: 'ledokol',
  win: 1,
  title: 'Ледокол Деда Мороза и утки',
  words: 'дед мороз ледокол утки нева подарки новый год пробка лёд переход',
  x: -930,
  y: -65,
  yaw: 140,
  z: -2.2,
  see: 1050,
  seeg: 500,
  near: 420,
  r: 190,
  size: 80,
  lastShadowCascade: 1,
  from: viewpointToward(-866, -136, -922, -68, 5),
  note: 'Первый в мире ледокол арктического класса строили для России в 1899 году. Уток в проекте не учли',
  build(scene) {
    const once = createOnceTrigger();
    const hullRed = linearColor('#b3161f', 0.1);
    const whitePaint = linearColor('#f2f1ec', 0.08);
    const blackPaint = linearColor('#17181a', 0.1);
    const iceColor = [0.74, 0.84, 0.92, 0.1];
    const waterColor = [0.02, 0.07, 0.1, 0.14];
    const shipBone = scene.bone();
    const hullProfile = [
      [-27, 5.2, 6.6, 4],
      [-24, 6.8, 6.3, 4.6],
      [-12, 7.4, 6, 4.8],
      [4, 7.4, 6.2, 4.6],
      [14, 6.2, 7, 3.4],
      [21, 3.6, 8, 1.6],
      [25.5, 0.8, 9.2, 0.3],
    ];
    scene.mesh(
      {
        bone: shipBone,
      },
      (shipBuilder) => {
        const hullRings = hullProfile.map(([sectionX, deckHalfWidth, deckHeight, keelHalfWidth]) => [
          [sectionX - (sectionX > 20 ? 3.4 : sectionX > 10 ? 1.5 : 0), -2, -keelHalfWidth],
          [sectionX - (sectionX > 20 ? 2 : 0), 0.7, -keelHalfWidth * 1.25],
          [sectionX, deckHeight, -deckHalfWidth],
          [sectionX, deckHeight, deckHalfWidth],
          [sectionX - (sectionX > 20 ? 2 : 0), 0.7, keelHalfWidth * 1.25],
          [sectionX - (sectionX > 20 ? 3.4 : sectionX > 10 ? 1.5 : 0), -2, keelHalfWidth],
        ]);
        loftRings(shipBuilder, hullRings, (share, angle, point: number[]) => (point[1] < 1.2 ? blackPaint : hullRed));
        shipBuilder.loft(
          hullProfile.map(([deckX, deckWidth, deckY]) => [
            [deckX, deckY - 0.8, -deckWidth * 0.96],
            [deckX, deckY - 0.75, -deckWidth * 0.96],
            [deckX, deckY - 0.75, deckWidth * 0.96],
            [deckX, deckY - 0.8, deckWidth * 0.96],
          ]),
          linearColor('#7a5a3a'),
          1,
        );
        for (let sectionIndex = 0; sectionIndex < hullProfile.length - 1; sectionIndex++) {
          for (const railSide of [-1, 1]) {
            addTubePath(
              shipBuilder,
              [
                [hullProfile[sectionIndex][0], hullProfile[sectionIndex][2] + 0.1, railSide * hullProfile[sectionIndex][1]],
                [hullProfile[sectionIndex + 1][0], hullProfile[sectionIndex + 1][2] + 0.1, railSide * hullProfile[sectionIndex + 1][1]],
              ],
              0.22,
              whitePaint,
              5,
            );
          }
        }
        shipBuilder.box(-11, 5.3, 0, 17, 4.4, 10, whitePaint);
        shipBuilder.box(-9, 9.7, 0, 12, 3.4, 8.6, whitePaint);
        shipBuilder.box(-5.4, 13.1, 0, 6, 3, 9.6, whitePaint);
        shipBuilder.box(-5.2, 16.1, 0, 6.8, 0.35, 10.4, hullRed);
        shipBuilder.box(-2.34, 14.1, 0, 0.1, 1.5, 8.6, [1, 0.85, 0.5, 0.7]);
        for (const side of [-1, 1]) {
          for (let portIndex = 0; portIndex < 7; portIndex++) {
            shipBuilder.cylinder(
              -17.5 + portIndex * 2.2,
              7.6,
              side * 5.02,
              [
                [0.5, 0],
                [0.5, 0.02],
              ],
              [1, 0.82, 0.45, 0.7],
              8,
            );
          }
          for (let windowIndex = 0; windowIndex < 5; windowIndex++) {
            shipBuilder.box(-13.4 + windowIndex * 2.2, 10.8, side * 4.32, 1.2, 1.1, 0.06, [1, 0.82, 0.45, 0.7]);
          }
          for (let bulbIndex = 0; bulbIndex < 9; bulbIndex++) {
            addSphereShape(
              shipBuilder,
              -18 + bulbIndex * 2.4,
              9.95,
              side * 5.1,
              0.26,
              [
                [0.9, 0.08, 0.1, 0.95],
                [0.95, 0.75, 0.1, 0.95],
                [0.1, 0.7, 0.3, 0.95],
                [0.1, 0.35, 0.95, 0.95],
              ][bulbIndex % 4],
              6,
            );
          }
        }
        for (const funnelX of [-12, -16.5]) {
          shipBuilder.cylinder(
            funnelX,
            12.5,
            0,
            [
              [1.6, 0],
              [1.5, 6.4],
            ],
            linearColor('#f2c21c', 0.1),
            14,
          );
          shipBuilder.cylinder(
            funnelX,
            17.2,
            0,
            [
              [1.56, 0],
              [1.54, 1.8],
            ],
            blackPaint,
            14,
          );
        }
        shipBuilder.cylinder(
          -6,
          16.4,
          0,
          [
            [0.2, 0],
            [0.09, 8],
          ],
          whitePaint,
          6,
        );
        addSphereShape(shipBuilder, 6, 8.6, 0, 3.7, linearColor('#c4121a'), 14, 0.95);
        shipBuilder.cylinder(
          6,
          11.4,
          0,
          [
            [1.1, 0],
            [0.7, 0.7],
            [1.8, 1.8],
          ],
          linearColor('#c4121a'),
          10,
        );
        for (let giftIndex = 0; giftIndex < 11; giftIndex++) {
          const giftX = 1.5 + ((giftIndex * 2.7) % 10);
          const giftZ = (giftIndex % 2 ? 1 : -1) * (2.4 + 1.9 * hashBySeed(giftIndex));
          const giftSize = 1.5 + 1 * hashBySeed(giftIndex, 2);
          const giftColor = linearColor(['#2f5bb7', '#f2c21c', '#2f8a5a', '#e85a9a'][giftIndex % 4]);
          shipBuilder.box(giftX, 5.5, giftZ, giftSize, giftSize, giftSize, giftColor);
          shipBuilder.box(giftX, 5.5, giftZ, giftSize * 1.03, giftSize * 1.03, giftSize * 0.2, whitePaint);
          shipBuilder.box(giftX, 5.5, giftZ, giftSize * 0.2, giftSize * 1.04, giftSize * 1.03, whitePaint);
        }
      },
    );
    for (const nameSide of [-1, 1]) {
      addSignPanel(
        scene,
        {
          bone: shipBone,
          x: 12.4,
          y: 4.6,
          z: nameSide * 7.2,
          a: nameSide > 0 ? 0 : 180,
          pitch: 0,
        },
        7,
        1.3,
        'ДЕДУШКА',
        {
          background: null,
          textColor: '#ffffff',
          pixelsPerMeter: 60,
        },
      );
    }
    const railGrip = gripOnShaft(0, [-0.34, 1.26, 0.24], [0, 1, 0], [1, 0, 0.1], [-0.8, -1, -0.2]);
    const frost = scene.man({
      top: '#c4121a',
      coat: 2,
      pants: '#8a1016',
      hat: 'beanie',
      hatc: '#c4121a',
      beard: 1,
      hair: '#f4f4f2',
      fat: 1.4,
      height: 5.4,
      solid: false,
    });
    const unusedBone = addAirBone(scene, (unusedBuilder) => {});
    const staffBone = addPaintedBone(scene, (staffBuilder) => {
      staffBuilder.cylinder(
        0,
        -2.9,
        0,
        [
          [0.12, 0],
          [0.12, 6.4],
        ],
        linearColor('#cfe6f5', 0.15),
        8,
      );
      addSphereShape(staffBuilder, 0, 3.9, 0, 0.55, [0.7, 0.9, 1, 0.95], 8);
    });
    const beardBone = addPaintedBone(scene, (beardBuilder) => {
      loftRings(
        beardBuilder,
        [
          [0, 0.62, 0.2],
          [-0.6, 0.72, 0.42],
          [-1.4, 0.5, 0.5],
          [-2.1, 0.1, 0.4],
        ].map(([beardY, beardWidth, beardZ]) => ellipseRing([0, beardY, beardZ], [beardWidth, 0, 0], [0, 0, beardWidth * 0.5], 10)),
        () => [0.95, 0.95, 0.94, 0],
      );
    });
    const steamPuffs = [...Array(8)].map(() =>
      addAirBone(scene, (steamBuilder) => {
        addSoftPuff(steamBuilder, 0, 0, 0, 1.2, [0.92, 0.93, 0.95, 0.8], 10);
        addSoftPuff(steamBuilder, 0.6, 0.4, 0.2, 0.85, [0.92, 0.93, 0.95, 0.75], 9);
      }),
    );
    const channelBone = scene.bone();
    scene.mesh(
      {
        bone: channelBone,
      },
      (channelBuilder) => {
        const channelRows = [];
        for (let i = 0; i <= 26; i++) {
          const rowX = -95 + i * 4.6;
          const edgeJag = 0.9 * (hashBySeed(i) - 0.5) * 3;
          channelRows.push([
            [rowX, 0.07, -8.8 + edgeJag],
            [rowX, 0.07, 8.8 - edgeJag * 0.7],
          ]);
        }
        for (let segmentIndex = 0; segmentIndex < 26; segmentIndex++) {
          channelBuilder.indices.push(
            ...(() => {
              const quad = [
                channelRows[segmentIndex][0],
                channelRows[segmentIndex][1],
                channelRows[segmentIndex + 1][1],
                channelRows[segmentIndex + 1][0],
              ].map((corner) => channelBuilder.addVertex(corner, [0, 1, 0], waterColor));
              return [quad[0], quad[1], quad[2], quad[0], quad[2], quad[3]];
            })(),
          );
        }
      },
    );
    const iceFloes = [...Array(26)].map((unusedFloe, floeIndex) =>
      addPaintedBone(scene, (floeBuilder) => {
        const floeRadius = (1.1 + 1.5 * hashBySeed(floeIndex)) * (floeIndex > 18 ? 1.7 : 1);
        loftRings(
          floeBuilder,
          [0, 0.32]
            .map((floeY) => {
              const ring = [];
              for (let i = 0; i < 7; i++) {
                const angle = (i / 7) * 2 * Math.PI;
                const jag = 1 + 0.4 * (hashBySeed(i, floeIndex) - 0.5);
                ring.push([Math.cos(angle) * floeRadius * jag, floeY, Math.sin(angle) * floeRadius * 0.75 * jag]);
              }
              return ring;
            })
            .concat([[...Array(7)].map(() => [0, 0.34, 0])]),
          () => iceColor,
        );
      }),
    );
    scene.mesh(
      {
        y: 0.1,
      },
      (crossingBuilder) => {
        for (let stripeIndex = 0; stripeIndex < 9; stripeIndex++) {
          crossingBuilder.box(34, 0.02, -14 + stripeIndex * 3.5, 5, 0.05, 1.7, linearColor(stripeIndex % 2 ? '#f2c21c' : '#e4e6e8'));
        }
      },
    );
    scene.mesh(
      {
        x: 29.5,
        z: 16,
      },
      (lightPostBuilder) => {
        lightPostBuilder.cylinder(
          0,
          0,
          0,
          [
            [0.12, 0],
            [0.1, 5],
          ],
          linearColor('#4a5560'),
          7,
        );
        lightPostBuilder.box(0, 5, 0, 1.1, 2.7, 0.9, blackPaint);
      },
    );
    const trafficLamps = [0, 1].map((lampIndex) =>
      addPaintedBone(scene, (lampBuilder) =>
        lampBuilder.cylinder(
          0,
          0,
          0,
          [
            [0.4, 0],
            [0.4, 0.05],
          ],
          lampIndex ? [0.1, 1, 0.3, 0.95] : [1, 0.12, 0.08, 0.95],
          10,
        ),
      ),
    );
    const buildDuck = (builder: PropShape, bodyColor: number[], headColor: number[], size: number) => {
      const beakColor = linearColor('#e8801a', 0.1);
      loftRings(
        builder,
        [
          [-0.62, 0.62, 0.04],
          [-0.5, 0.55, 0.2],
          [-0.2, 0.42, 0.36],
          [0.15, 0.42, 0.38],
          [0.42, 0.5, 0.26],
          [0.55, 0.62, 0.12],
        ].map(([bodyZ, bodyY, bodyRadius]) =>
          ellipseRing([0, bodyY * size, bodyZ * size], [bodyRadius * size, 0, 0], [0, bodyRadius * size * 0.85, 0], 10),
        ),
        (share: number, angle, point: number[]) => (point[1] > 0.5 * size && share < 0.8 ? linearColor('#6b5236') : bodyColor),
      );
      addTubePath(
        builder,
        [
          [0, 0.6 * size, 0.42 * size],
          [0, 0.85 * size, 0.5 * size],
          [0, 1 * size, 0.52 * size],
        ],
        [0.15 * size, 0.11 * size, 0.12 * size],
        headColor,
        7,
      );
      addSphereShape(builder, 0, 1.08 * size, 0.56 * size, 0.18 * size, headColor, 8);
      addTaperedTube(
        builder,
        [
          [0, 1.04 * size, 0.7 * size],
          [0, 1.02 * size, 0.98 * size],
        ],
        [0.09 * size, 0.05 * size],
        () => beakColor,
        6,
      );
      for (const eyeSide of [-1, 1]) {
        addSphereShape(builder, eyeSide * 0.13 * size, 1.13 * size, 0.64 * size, 0.035 * size, EYE_BLACK, 5);
      }
    };
    const ducks = [...Array(9)].map((unusedDuck, duckIndex) => {
      const duckSize = duckIndex ? 1.7 : 4;
      return addPaintedBone(scene, (duckBuilder) =>
        buildDuck(
          duckBuilder,
          duckIndex ? linearColor('#e8c84a') : linearColor('#b8b0a0'),
          duckIndex ? linearColor('#f0d25a') : linearColor('#1f6a48', 0.12),
          duckSize,
        ),
      );
    });
    const duckFeet = [...Array(9)].map((unusedFoot, duckNumber) =>
      [0, 1].map((footIndex) =>
        addPaintedBone(scene, (footBuilder) => {
          const footSize = duckNumber ? 1.7 : 4;
          footBuilder.cylinder(
            0,
            0,
            0,
            [
              [0.03 * footSize, 0],
              [0.03 * footSize, 0.24 * footSize],
            ],
            linearColor('#e8801a'),
            5,
          );
          footBuilder.box(0, -0, 0.08 * footSize, 0.16 * footSize, 0.03 * footSize, 0.22 * footSize, linearColor('#e8801a'));
        }),
      ),
    );
    const iceCracks = [0, 1, 2, 3].map((crackSet) =>
      addPaintedBone(scene, (crackBuilder) => {
        for (let rayIndex = 0; rayIndex < 8; rayIndex++) {
          let rayAngle = ((rayIndex + 0.5 * hashBySeed(rayIndex, crackSet)) / 8) * 2 * Math.PI;
          let crackX = 0;
          let crackZ = 0;
          let crackWidth = 0.5;
          for (let stepIndex = 0; stepIndex < 5; stepIndex++) {
            const stepLength = 2.4 + 3 * hashBySeed(rayIndex * 5 + stepIndex, crackSet);
            const nextX = crackX + Math.cos(rayAngle) * stepLength;
            const nextZ = crackZ + Math.sin(rayAngle) * stepLength;
            const nextWidth = crackWidth * 0.72;
            const sideX = -Math.sin(rayAngle);
            const sideZ = Math.cos(rayAngle);
            const quad = [
              [crackX + sideX * crackWidth, crackZ + sideZ * crackWidth],
              [nextX + sideX * nextWidth, nextZ + sideZ * nextWidth],
              [nextX - sideX * nextWidth, nextZ - sideZ * nextWidth],
              [crackX - sideX * crackWidth, crackZ - sideZ * crackWidth],
            ].map((corner) => crackBuilder.addVertex([corner[0], 0.09, corner[1]], [0, 1, 0], waterColor));
            crackBuilder.indices.push(quad[0], quad[1], quad[2], quad[0], quad[2], quad[3]);
            crackX = nextX;
            crackZ = nextZ;
            crackWidth = nextWidth;
            rayAngle += (hashBySeed(rayIndex * 7 + stepIndex, crackSet + 3) - 0.5) * 1.5;
          }
        }
      }),
    );
    const busyNightSign = createSpeechSign(
      scene,
      `\u041C\u041D\u0415 \u0417\u0410 \u041D\u041E\u0427\u042C
\u0412\u0415\u0421\u042C \u0413\u041E\u0420\u041E\u0414 \u041E\u0411\u042A\u0415\u0425\u0410\u0422\u042C!`,
      9,
      3,
    );
    const quackSign = createSpeechSign(scene, 'КРЯ.', 4, 1.7);
    const waitingSign = createSpeechSign(scene, 'ПОНЯЛ. СТОЮ', 7.5, 2.3);
    const unusedIndices = [0, 1, 2, 3, 4, 5, 6, 7];
    return {
      loop: 1,
      tick(time: number) {
        const clock = time < 0 ? 0 : time;
        const cycle = clock % 36;
        const RAM_PERIOD = 2.25;
        const ramIndex = Math.floor(cycle / RAM_PERIOD);
        const ramShare = fract(cycle / RAM_PERIOD);
        const ramStop = (ramNumber: number) => -46 + 11.5 * ramNumber;
        const shipOffset =
          cycle < 9
            ? lerp(ramStop(ramIndex), ramStop(ramIndex + 1), smoothStepPose(ramShare, 0, 0.72))
            : cycle < 24
              ? 0
              : -46 * smoothStepPose(cycle, 24.5, 35.5);
        const unusedJolt = cycle > 9 && cycle < 11 ? Math.exp(-(cycle - 9) * 2.6) : 0;
        const climb = cycle < 9 ? smoothStepPose(ramShare, 0.05, 0.7) * (1 - Math.pow(clampUnit((ramShare - 0.74) / 0.26), 2)) : 0;
        const crash = cycle > RAM_PERIOD && cycle < 11.25 ? Math.exp(-ramShare * 4.5) : 0;
        const shipMatrix = poseMatrix({
          x: shipOffset - 11,
          y: climb * 1.7 - crash * 0.7 * Math.cos(ramShare * 9),
          roll: climb * 6.5 - crash * 3.4 * Math.cos(ramShare * 11),
          pitch: 0.5 * Math.sin(clock * 1.1),
        });
        shipBone.set(shipMatrix);
        channelBone.set({
          x: shipOffset - 8,
          y: 0,
          z: 0,
        });
        iceFloes.forEach((iceFloe, floeNumber) => {
          const floeOffset = -92 + floeNumber * 4.2;
          const floeX = shipOffset - 10 + floeOffset + 3 * hashBySeed(floeNumber, 3);
          const isSideFloe = floeNumber > 18;
          const laneZ = (hashBySeed(floeNumber, 5) - 0.5) * 13;
          const floeZ = isSideFloe ? (floeNumber % 2 ? 1 : -1) * (8.4 + 1.4 * hashBySeed(floeNumber)) : laneZ;
          iceFloe.set({
            x: isSideFloe ? shipOffset - 10 + (floeNumber - 19) * 4 : floeX,
            y:
              -0.12 +
              0.13 * Math.sin(clock * 1.7 + floeNumber) +
              (isSideFloe
                ? 0.5 * climb +
                  (cycle > RAM_PERIOD && cycle < 11.25
                    ? Math.max(0, (4 + 5 * hashBySeed(floeNumber, 8)) * ramShare * RAM_PERIOD - 4.9 * (ramShare * RAM_PERIOD) ** 2)
                    : 0)
                : 0),
            z: floeZ,
            a: floeNumber * 50 + (isSideFloe ? 0 : 8 * Math.sin(clock * 0.4 + floeNumber)),
            roll: isSideFloe
              ? (floeNumber % 2 ? -1 : 1) *
                (12 +
                  16 * climb +
                  (cycle > RAM_PERIOD && cycle < 11.25
                    ? 70 * Math.sin(Math.min(1, ramShare * 1.7) * Math.PI) * hashBySeed(floeNumber, 9)
                    : 0))
              : 4 * Math.sin(clock + floeNumber),
          });
        });
        for (let ramHit = 1; ramHit < 5; ramHit++) {
          once(time < 0 ? -1 : cycle, 'i' + ramHit, ramHit * RAM_PERIOD, () => {
            for (const splashSide of [-1, 1]) {
              splashAt(scene, shipOffset + 11, splashSide * 7, ramHit > 3 ? 14 : 9, 3.5, 0, 4);
              splashAt(scene, shipOffset - 2, splashSide * 9, 5, 2, 0, 2);
            }
            playSceneSound(scene, 460, (ramSounds) => {
              ramSounds.bump(1);
              ramSounds.boom(ramHit > 3 ? 50 : 110);
            });
          });
        }
        iceCracks.forEach((crack, crackIndex) => {
          const crackAge = cycle - (crackIndex + 1) * RAM_PERIOD;
          crack.set(
            crackAge > 0 && cycle < 34
              ? {
                  x: ramStop(crackIndex + 1) + 17,
                  y: 0,
                  z: (crackIndex % 2 ? 1 : -1) * 1.5,
                  a: crackIndex * 50,
                  scale: [
                    0.15 + (crackIndex > 2 ? 1.35 : 1) * smoothStepPose(crackAge, 0, 0.35),
                    1,
                    0.15 + (crackIndex > 2 ? 1.35 : 1) * smoothStepPose(crackAge, 0, 0.35),
                  ],
                }
              : HIDDEN_PLACE,
          );
        });
        once(time < 0 ? -1 : cycle, 'h', 11.2, () => playSceneSound(scene, 460, (hornSounds) => hornSounds.boom(80)));
        once(time < 0 ? -1 : cycle, 'k', 15.5, () => playSceneSound(scene, 300, (chimeSounds) => chimeSounds.sub1('chime')));
        const isSteaming = cycle > 11 && cycle < 14.4;
        steamPuffs.forEach((steamPuff, steamIndex) => {
          const steamAge = isSteaming || (cycle > 14.4 && cycle < 17) ? fract((cycle - 11) * 0.7 + steamIndex / 8) * 2.2 : -1;
          const steamFade = isSteaming ? 1 : 1 - (cycle - 14.4) / 2.6;
          if (steamAge < 0 || cycle < 11 + steamAge * 0.4) {
            return steamPuff.set(HIDDEN_PLACE);
          }
          const funnelPoint = new Vector3(-11.9, 19.5, 0).applyMatrix4(shipMatrix);
          steamPuff.set({
            x: funnelPoint.x - steamAge * 2.4,
            y: funnelPoint.y + steamAge * 4.6,
            z: funnelPoint.z + Math.sin(steamIndex * 2) * steamAge,
            scale: 0.8 + steamAge * 1.9,
          });
          setBoneFade(scene, steamPuff, (1 - steamAge / 2.2) * steamFade);
        });
        const deckPoint = new Vector3(17.6, 6.9, 0).applyMatrix4(shipMatrix);
        const frostWaving = cycle > 11 && cycle < 16;
        frost.at(deckPoint.x, deckPoint.z, frostWaving ? -70 : -52, deckPoint.y).pose(
          frostWaving && cycle < 14.6
            ? composePose('relax', railGrip, {
                ...handPoses.toLeftHand(handPoses.raisedHand),
                handPoint: [0.34 + 0.12 * Math.sin(cycle * 9), 1.98, 0.08],
              })
            : cycle > 16 && cycle < 24
              ? composePose('relax', railGrip, handPoses.toLeftHand(handPoses.handOnHip), {
                  head: [10, 0, 0],
                })
              : composePose(
                  'relax',
                  railGrip,
                  handPoses.toLeftHand({
                    ...handPoses.handOnBelly,
                    handPoint: [-0.02, 1.02, 0.33 + 0.01 * Math.sin(clock * 2)],
                  }),
                ),
        );
        const staffHand = frost.hand('R');
        staffBone.set({
          x: staffHand.x,
          y: staffHand.y,
          z: staffHand.z,
        });
        const frostHead = frost.head();
        const frostYaw = (frostWaving ? -70 : -52) * DEGREE;
        beardBone.set({
          x: frostHead.x - Math.sin(frostYaw) * 0.42,
          y: frostHead.y - 0.72,
          z: frostHead.z + Math.cos(frostYaw) * 0.42,
          a: frostWaving ? -70 : -52,
          scale: 1,
        });
        const ramTime = cycle > RAM_PERIOD && cycle < 11.25 ? fract(cycle / RAM_PERIOD) * RAM_PERIOD : 9;
        const duckHop = (hopIndex: number) => {
          const hopTime = ramTime - 0.04 * hopIndex;
          return hopTime > 0 ? Math.max(0, (hopIndex ? 4.2 : 3) * hopTime - 4.9 * hopTime * hopTime) : 0;
        };
        const marchDistance =
          cycle < 8 ? 0 : cycle < 14.4 ? smoothStepPose(cycle, 8, 14) * 17 : cycle < 17.4 ? 17 : 17 + smoothStepPose(cycle, 17.4, 24) * 36;
        ducks.forEach((duck, duckNumber) => {
          const queueOffset = duckNumber ? 3.6 + duckNumber * 2.5 : 0;
          const walkZ = 17 - (marchDistance - queueOffset * 1) + 0;
          const isWalking = (cycle > 8 && cycle < 14) || (cycle > 17.4 && cycle < 24);
          const isShown = cycle > 0.5 && cycle < 25.5;
          const duckZ = Math.min(19 + queueOffset * 0.9, walkZ);
          const stepPhase = isWalking ? cycle * 13 + duckNumber : 0;
          const duckScale = isShown ? Math.min(1, smoothStepPose(cycle, 0.5, 1.5), 1 - smoothStepPose(cycle, 24.5, 25.5)) : 0;
          if (duckScale < 0.02) {
            duck.set(HIDDEN_PLACE);
            duckFeet[duckNumber][0].set(HIDDEN_PLACE);
            duckFeet[duckNumber][1].set(HIDDEN_PLACE);
            return;
          }
          const isStopping = !duckNumber && cycle > 14.4 && cycle < 17.4;
          const duckYaw = isStopping ? 90 : 180;
          const duckSize = duckNumber ? 1.7 : 4;
          duck.set({
            x: 34 + (duckNumber ? 0.5 * Math.sin(duckNumber * 3) : 0),
            y: (0.2 + 0.05 * Math.abs(Math.sin(stepPhase))) * duckSize * 0.5 + 0.14 + duckHop(duckNumber),
            z: duckZ,
            a: duckYaw,
            roll: isWalking ? 8 * Math.sin(stepPhase) : 0,
            scale: duckScale,
          });
          duckFeet[duckNumber].forEach((foot, footIndex) => {
            const footOffset = (footIndex ? 1 : -1) * 0.12 * duckSize;
            const footSwing = isWalking ? Math.sin(stepPhase + footIndex * Math.PI) : 0;
            const yawRadians = duckYaw * DEGREE;
            foot.set({
              x: 34 + (duckNumber ? 0.5 * Math.sin(duckNumber * 3) : 0) + footOffset * Math.cos(yawRadians),
              y: 0.14 + duckHop(duckNumber) + Math.max(0, footSwing) * 0.1 * duckSize,
              z: duckZ - footSwing * 0.16 * duckSize * (isStopping ? 0 : 1) + footOffset * Math.sin(yawRadians),
              a: duckYaw,
              scale: duckScale,
            });
          });
        });
        trafficLamps[0].set({
          x: 29,
          y: cycle < 8 || cycle > 25 ? 6 : 7,
          z: 16,
          roll: 90,
          scale: cycle < 8 || cycle > 25 ? 0.001 : 1,
        });
        trafficLamps[1].set({
          x: 29,
          y: 6,
          z: 16,
          roll: 90,
          scale: cycle < 8 || cycle > 25 ? 1 : 0.001,
        });
        busyNightSign.show(frostHead.x, frostHead.y + 1.2, frostHead.z, rampUpDown(cycle, 11.2, 11.6, 14.4, 14.8));
        quackSign.show(34, 7, 17 - marchDistance, rampUpDown(cycle, 15, 15.2, 17, 17.3));
        waitingSign.show(frostHead.x, frostHead.y + 1.2, frostHead.z, rampUpDown(cycle, 17.6, 18, 22.4, 22.8));
      },
    };
  },
};
