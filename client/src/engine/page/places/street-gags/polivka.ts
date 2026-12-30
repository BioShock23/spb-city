import {
  DEGREE,
  HIDDEN_PLACE,
  addSignPanel,
  addSphereShape,
  addTubePath,
  createThoughtSign,
  linearColor,
  loopTime,
  rampUpDown,
} from '../scene-kit.ts';
import {
  IRON_BLACK,
  PAINT_WHITE,
  STEEL_GREY,
  addDuck,
  addOpenUmbrella,
  addPropSet,
  addPuddle,
  addSceneProp,
  cityScenesState,
  hashNoise,
  headingFromDelta,
  rightGripAt,
} from '../city-scenes/kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { composePose, handPoses } from '../../people/hand-poses.ts';
import { makeWalkPose, namedPoses } from '../../people/pose-library.ts';
import { fract, lerp } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Bone } from '../scene-engine/stage.ts';

export const polivkaScene: Scene = {
  id: 'polivka',
  title: 'Поливалка в ливень',
  words: ['поливалка', 'поливальная машина', 'ливень', 'дождь', 'шампунь', 'душ', 'график'],
  x: 1995,
  y: 2322,
  z: 0,
  yaw: 238,
  cameraView: [0, 12.5, 0, -1, 5],
  clear: 10,
  near: 66,
  size: 40,
  note: 'Поливают по графику. Дождь в график не входит, но помогает.',
  build(stage) {
    const truckOrange = linearColor('#f2801a', 0.1);
    const tankGrey = linearColor('#c8ced2', 0.1);
    const truckBone = stage.bone();
    stage.mesh(
      {
        bone: truckBone,
      },
      (truck) => {
        truck.box(-0.4, 0.62, 0, 7.2, 0.22, 1.5, IRON_BLACK);
        truck.loft(
          [
            [1.75, 2.35],
            [1.75, 2.75],
            [2.6, 2.8],
            [3.35, 2.2],
            [3.55, 1.55],
            [3.55, 0.6],
            [1.75, 0.6],
          ].map((section) => section).length
            ? [-1.05, 1.05].map((sideZ) => [
                [1.75, 0.62, sideZ],
                [3.55, 0.62, sideZ],
                [3.6, 1.55, sideZ],
                [3.3, 2.7, sideZ],
                [1.75, 2.75, sideZ],
              ])
            : [],
          truckOrange,
          1,
        );
        for (const sideZ of [-1.06, 1.06]) {
          truck.box(2.45, 1.62, sideZ, 1.15, 0.8, 0.03, linearColor('#22384a', 0.1));
        }
        truck.loft(
          [
            [3.62, 1.62],
            [3.36, 2.6],
          ].map(([x, y]) => [
            [x, y, -0.92],
            [x, y, 0.92],
            [x - 0.03, y, 0.92],
            [x - 0.03, y, -0.92],
          ]),
          linearColor('#22384a', 0.1),
          1,
        );
        for (const sideZ of [-0.75, 0.75]) {
          addSphereShape(truck, 3.6, 0.98, sideZ, 0.15, [1, 0.95, 0.7, 0.95], 9, 1, 1, 0.7);
        }
        truck.box(3.62, 0.62, 0, 0.12, 0.28, 2.1, linearColor('#f4f4f2'));
        const tankRings = [];
        for (const [ringX, ringRadius] of [
          [-3.9, 0.72],
          [-3.8, 0.98],
          [1.35, 0.98],
          [1.45, 0.72],
        ]) {
          const ring = [];
          for (let i = 0; i < 18; i++) {
            const angle = (i / 18) * 2 * Math.PI;
            ring.push([ringX, 1.82 + Math.sin(angle) * ringRadius, Math.cos(angle) * ringRadius * 1.05]);
          }
          tankRings.push(ring);
        }
        truck.loft(tankRings, tankGrey, 1);
        for (const bandX of [-3.2, -1.2, 0.8]) {
          const bandRings = [];
          for (const offsetX of [-0.06, 0.06]) {
            const ring = [];
            for (let i = 0; i < 18; i++) {
              const angle = (i / 18) * 2 * Math.PI;
              ring.push([bandX + offsetX, 1.82 + Math.sin(angle) * 1, Math.cos(angle) * 1.07]);
            }
            bandRings.push(ring);
          }
          truck.loft(bandRings, truckOrange, 1);
        }
        addTubePath(
          truck,
          [
            [3.75, 0.5, -1],
            [3.75, 0.5, 1],
          ],
          0.07,
          STEEL_GREY,
          7,
        );
        addTubePath(
          truck,
          [
            [-1, 0.5, 1.15],
            [1.4, 0.5, 1.15],
          ],
          0.06,
          STEEL_GREY,
          7,
        );
        addSphereShape(truck, 2.4, 2.9, 0, 0.17, [1, 0.6, 0.1, 0.95], 9);
      },
    );
    addSignPanel(
      stage,
      {
        bone: truckBone,
        x: -1.2,
        y: 1.44,
        z: 1.07,
      },
      4.2,
      0.75,
      'ПОЛИВ ПО ГРАФИКУ',
      {
        background: '#f2801a',
        textColor: '#ffffff',
      },
    );
    const wheels = [-3.1, -2.1, 2.6].flatMap((axleX) =>
      [-0.95, 0.95].map((sideZ): [number, number, Bone] => [
        axleX,
        sideZ,
        addSceneProp(stage, (wheel) => {
          const tyreRings = [-0.15, 0.15].map((ringZ) => {
            const ring = [];
            for (let i = 0; i < 14; i++) {
              const angle = (i / 14) * 2 * Math.PI;
              ring.push([Math.cos(angle) * 0.5, Math.sin(angle) * 0.5, ringZ]);
            }
            return ring;
          });
          wheel.loft(tyreRings, IRON_BLACK, 1);
          for (let boltIndex = 0; boltIndex < 5; boltIndex++) {
            const boltAngle = (boltIndex * 2 * Math.PI) / 5;
            addSphereShape(wheel, Math.cos(boltAngle) * 0.24, Math.sin(boltAngle) * 0.24, sideZ < 0 ? -0.15 : 0.15, 0.06, STEEL_GREY, 5);
          }
        }),
      ]),
    );
    const waterJets = addPropSet(stage, 9, (jet, jetIndex) => {
      const arc = [];
      for (let i = 0; i <= 9; i++) {
        const t = i / 9;
        arc.push([0, 0.5 + 1.35 * 4 * t * (1 - t) * 0.62 - 0.48 * t, t * 3.1]);
      }
      addTubePath(jet, arc, [0.035, 0.07, 0.11], linearColor('#a8d4e6', 0.1), 6);
    });
    const splashDrops = addPropSet(stage, 70, (drop) => addSphereShape(drop, 0, 0, 0, 0.052, linearColor('#a8d0e0', 0.1), 5));
    const rainStreaks = addPropSet(stage, 120, (streak) =>
      streak.cylinder(
        0,
        0,
        0,
        [
          [0.014, 0],
          [0.014, 0.75],
        ],
        linearColor('#a8cadb', 0.1),
        4,
      ),
    );
    const passerby = stage.man({
      x: 0,
      z: 3.4,
      top: '#33507a',
      coat: 1,
      pants: '#22262c',
      hair: '#4a2a1a',
      height: 1.84,
    });
    const umbrella = addSceneProp(stage, (umbrellaMesh) => addOpenUmbrella(umbrellaMesh, '#17181a', '#33363c'));
    const foamLumps = addPropSet(stage, 16, (lump, lumpIndex) => addSphereShape(lump, 0, 0, 0, 0.13, PAINT_WHITE, 8));
    const soapBubbles = addPropSet(stage, 14, (bubble) => addSphereShape(bubble, 0, 0, 0, 0.09, linearColor('#eaf6ff', 0.1), 7));
    const shampooBottle = addSceneProp(stage, (bottle) => {
      bottle.cylinder(
        0,
        -0.12,
        0,
        [
          [0.055, 0],
          [0.055, 0.2],
          [0.025, 0.24],
          [0.025, 0.29],
        ],
        linearColor('#e0307a', 0.1),
        10,
      );
    });
    const backScrubber = stage.man({
      x: 0,
      z: -60,
      rightHandPose: 1,
      leftHandPose: 1,
      top: '#f2801a',
      pants: '#33363c',
      hat: 'cap',
      hatc: '#f2801a',
      beard: 1,
      hair: '#8a8680',
      fat: 0.5,
      height: 1.76,
      solid: false,
    });
    const scrubBrush = addSceneProp(stage, (brush) => {
      addTubePath(
        brush,
        [
          [0, 0, 0],
          [0, 1.5, 0],
        ],
        0.022,
        linearColor('#c08a4c'),
        6,
      );
      brush.box(0, 1.5, 0, 0.42, 0.12, 0.14, linearColor('#e8c878'));
    });
    const ducks = [0, 1, 2, 3].map((duckIndex) =>
      addSceneProp(stage, (duck) =>
        addDuck(duck, duckIndex ? '#e8c23a' : '#8a6a48', duckIndex ? '#e8c23a' : '#1f6b3a', duckIndex ? 1.2 : 2),
      ),
    );
    stage.mesh(
      {
        x: 0,
        z: 3.4,
      },
      (puddle) => addPuddle(puddle, 2.3, 1.3),
    );
    const rainBubble = createThoughtSign(stage, 'Дождь же!', 2);
    const planBubble = createThoughtSign(stage, 'А план?!', 1.9);
    const resignBubble = createThoughtSign(stage, 'Ну раз так…', 2.2);
    const scrubBubble = createThoughtSign(stage, 'Спинку потереть?', 2.8);
    const steamBubble = createThoughtSign(stage, 'С лёгким паром!', 2.6);
    return {
      tick(clock: number, dt: number) {
        cityScenesState.sceneFrameDt = dt || 0.016;
        clock = loopTime(clock, 29);
        const time = Math.max(0, clock);
        let truckX;
        const unusedOne = 1;
        if (time < 5.6) {
          truckX = -19 + time * 6.4;
        } else if (time < 8.4) {
          truckX = 30;
        } else if (time < 12) {
          const braking = smoothStepPose(time, 8.4, 12);
          truckX = lerp(19, -0.4, braking * (2 - braking) * 0.5 + braking * 0.5);
        } else if (time < 25) {
          truckX = -0.4;
        } else {
          truckX = -0.4 + 0.5 * 2.6 * (time - 25) * (time - 25) * 1;
        }
        const isTruckOnStage = truckX < 22;
        const shake = 0.012 * Math.sin(time * 50);
        truckBone.set(
          isTruckOnStage
            ? {
                x: truckX,
                y: shake,
                z: -0.6,
              }
            : HIDDEN_PLACE,
        );
        wheels.forEach(([axleX, sideZ, wheel]) =>
          wheel.set(
            isTruckOnStage
              ? {
                  x: truckX + axleX,
                  y: 0.5,
                  z: -0.6 + sideZ,
                  roll: -truckX / 0.5 / DEGREE,
                }
              : HIDDEN_PLACE,
          ),
        );
        const isSpraying = isTruckOnStage && !(time > 12.4 && time < 13.4);
        waterJets.forEach((jet, i) => {
          jet.set(
            isSpraying
              ? {
                  x: truckX - 1 + i * 0.55 + 0.05 * Math.sin(time * 9 + i),
                  y: -0.02,
                  z: 0.55,
                  scale: [1, 0.94 + 0.08 * Math.sin(time * 21 + i * 2), 0.94 + 0.1 * Math.sin(time * 17 + i)],
                }
              : HIDDEN_PLACE,
          );
        });
        splashDrops.forEach((drop, i) => {
          const age = fract(time * 2.1 + hashNoise(i));
          const sprayX = truckX - 1.2 + hashNoise(i, 2) * 5;
          const height = 0.05 + (1.2 + hashNoise(i, 3) * 1.4) * age - 2.2 * age * age;
          drop.set(
            isSpraying && height > 0
              ? {
                  x: sprayX + (hashNoise(i, 4) - 0.5) * age,
                  y: height,
                  z: 3.4 + age * (0.3 + hashNoise(i, 5) * 0.9),
                }
              : HIDDEN_PLACE,
          );
        });
        rainStreaks.forEach((streak, i) => {
          const fallPhase = fract(time * 1.7 + hashNoise(i));
          streak.set({
            x: (hashNoise(i, 2) - 0.5) * 17 - fallPhase * 1.2,
            y: 7 * (1 - fallPhase) - 0.5,
            z: -2.5 + hashNoise(i, 3) * 8.5,
            roll: -10,
          });
        });
        const isShielding = time > 1.9 && time < 4.6;
        const isDrenched = time > 10.2;
        const isShowering = time > 13.2 && time < 24.6;
        const shieldAmount = smoothStepPose(time, 1.7, 2) * (1 - smoothStepPose(time, 4.8, 5.6));
        passerby.at(
          0,
          3.4,
          time < 1.6
            ? 0
            : time < 5
              ? lerp(0, 170, smoothStepPose(time, 1.6, 2))
              : time < 9
                ? lerp(170, 0, smoothStepPose(time, 5.6, 6.2))
                : ((time > 16.6 && time < 22) as boolean, 0),
        );
        passerby.pose(
          time < 9.8 || time > 27.4
            ? {
                ...composePose(
                  'relax',
                  handPoses.shiftGrip(handPoses.umbrellaGrip, 0, 0.08 * shieldAmount, 0.22 * shieldAmount),
                  isShielding ? handPoses.toLeftHand(handPoses.handOnFace) : handPoses.toLeftHand(handPoses.jacketPocketGrip),
                ),
                torso: [isShielding ? -8 : 4, 0, 0],
                head: [isShielding ? -6 : 6, 0, 0],
              }
            : time < 11.4
              ? composePose('stand', handPoses.shrugHand, handPoses.toLeftHand(handPoses.shrugHand), {
                  head: [-22, 0, 0],
                })
              : isShowering
                ? {
                    ...namedPoses.relax,
                    rightGrip: handPoses.shiftGrip(handPoses.handOnHead, -0.01, 0.02 * Math.sin(time * 13), 0.04 * Math.sin(time * 13 + 1)),
                    leftGrip: handPoses.toLeftHand(
                      handPoses.shiftGrip(handPoses.handOnHead, -0.01, -0.02 * Math.sin(time * 13), -0.04 * Math.sin(time * 13 + 1)),
                    ),
                    head: [6, 0, 6 * Math.sin(time * 6)],
                    torso: [0, 10 * Math.sin(time * 3.2), 0],
                    leftLeg: [6 * Math.sin(time * 6.4), 5],
                    rightLeg: [-6 * Math.sin(time * 6.4), 5],
                  }
                : time < 13.2
                  ? composePose(
                      'relax',
                      handPoses.grip(0, [-0.1, 1.95, 0.1], [0.2, -1, 0.1], [1, 0, 0.2], [-1, -0.2, 0.2]),
                      handPoses.toLeftHand(handPoses.handOnHead),
                      {
                        head: [-4, 0, 0],
                      },
                    )
                  : {
                      ...namedPoses.hands,
                    },
        );
        const rightHand = passerby.hand('R');
        const headPos = passerby.head();
        umbrella.set(
          time < 9.8 || time > 27.4
            ? {
                x: rightHand.x,
                y: rightHand.y,
                z: rightHand.z,
                pitch: time > 1.6 && time < 5.6 ? -74 * shieldAmount : -6,
              }
            : time < 11.4
              ? {
                  x: lerp(rightHand.x, -1.5, smoothStepPose(time, 9.8, 10.6)),
                  y: lerp(rightHand.y, 0.62, smoothStepPose(time, 9.8, 10.6)),
                  z: 4.2,
                  roll: 120 * smoothStepPose(time, 9.8, 10.6),
                }
              : {
                  x: -1.5,
                  y: 0.62,
                  z: 4.2,
                  roll: 120,
                },
        );
        shampooBottle.set(
          time > 11.4 && time < 13.4
            ? {
                x: rightHand.x,
                y: rightHand.y,
                z: rightHand.z,
                roll: 150,
              }
            : time >= 13.4 && time < 27
              ? {
                  x: 0.8,
                  y: 0.13,
                  z: 4,
                }
              : HIDDEN_PLACE,
        );
        const foamAmount = smoothStepPose(time, 13, 15) * (1 - smoothStepPose(time, 24.6, 26));
        foamLumps.forEach((lump, i) => {
          const angle = i * 2.4;
          const radius = 0.13 + 0.06 * hashNoise(i);
          lump.set(
            foamAmount > 0.03
              ? {
                  x: headPos.x + Math.cos(angle) * radius * 1.1,
                  y: headPos.y + 0.08 + hashNoise(i, 2) * 0.3,
                  z: headPos.z + Math.sin(angle) * radius,
                  scale: foamAmount * (1 + 0.12 * Math.sin(time * 8 + i)),
                }
              : HIDDEN_PLACE,
          );
        });
        soapBubbles.forEach((bubble, i) => {
          const rise = fract(time * 0.33 + hashNoise(i));
          bubble.set(
            foamAmount > 0.6
              ? {
                  x: (hashNoise(i, 2) - 0.5) * 1.4 + 0.3 * Math.sin(time * 2 + i),
                  y: 1.6 + rise * 2.6,
                  z: 3.5 + (hashNoise(i, 3) - 0.5),
                  scale: (0.5 + hashNoise(i, 4)) * Math.sin(rise * Math.PI),
                }
              : HIDDEN_PLACE,
          );
        });
        const scrubVisit = smoothStepPose(time, 15.6, 17.2) * (1 - smoothStepPose(time, 22.6, 24.2));
        if (scrubVisit > 0) {
          backScrubber.y = 0;
          const isWalking = time < 17.2 || time > 22.6;
          const stroke = 0.12 * Math.sin(time * 8);
          backScrubber.at(lerp(2.4, 1.45, scrubVisit), lerp(0.9, 3.4, scrubVisit), isWalking ? (time < 17.2 ? -60 : 120) : -90).pose(
            isWalking
              ? makeWalkPose(time * 1.4, 0.8, composePose('relax', rightGripAt(-0.26, 1.1, 0.28)))
              : {
                  ...namedPoses.relax,
                  rightGrip: handPoses.hold(backScrubber, 0, [1.65 - 0.44 + stroke, 0.98 + 0.2, 3.4], [-0.91, 0.41, 0], [1, 0, 0]),
                  leftGrip: handPoses.hold(backScrubber, 1, [1.65 - 0.66 + stroke, 0.98 + 0.297, 3.4], [-0.91, 0.41, 0], [-1, 0, 0]),
                  torso: [10 + 4 * Math.sin(time * 8), 0, 0],
                },
          );
          const scrubberHand = backScrubber.hand('R');
          scrubBrush.set(
            isWalking
              ? {
                  x: scrubberHand.x,
                  y: scrubberHand.y - 0.6,
                  z: scrubberHand.z,
                }
              : {
                  x: 1.65 + stroke,
                  y: 0.98,
                  z: 3.4,
                  roll: 66,
                },
          );
        } else {
          backScrubber.at(0, -60, 0);
          backScrubber.y = -9;
          scrubBrush.set(HIDDEN_PLACE);
        }
        ducks.forEach((duck, i) => {
          const duckX = time < 5.6 || time > 25 ? truckX - 6.2 - i * 0.95 : -60;
          duck.set(
            duckX > -20 && duckX < 16
              ? {
                  x: duckX,
                  y: 0.05 * Math.abs(Math.sin(time * 11 + i)),
                  z: 1.5 + 0.12 * Math.sin(time * 5 + i),
                  a: -90,
                  roll: 8 * Math.sin(time * 11 + i),
                }
              : time > 12.5 && time <= 25
                ? {
                    x: 1.9 + Math.cos(time * 0.9 + i * 1.2) * (0.75 - 0.05 * i),
                    y: 0,
                    z: 3.5 + Math.sin(time * 0.9 + i * 1.2) * 0.6,
                    a: -headingFromDelta(-Math.sin(time * 0.9 + i * 1.2), Math.cos(time * 0.9 + i * 1.2)),
                  }
                : HIDDEN_PLACE,
          );
        });
        rainBubble.show(-0.2, 2.75, 3.4, 1.2 * rampUpDown(time, 5.6, 5.9, 7.6, 7.9));
        planBubble.show(truckX + 2.2, 3.3, 0.4, 1.5 * rampUpDown(time, 8.2, 8.5, 11, 11.3) * (truckX < 9 ? 1 : 0));
        resignBubble.show(0, 2.35, 3.6, 1.2 * rampUpDown(time, 11.6, 11.9, 13.6, 13.9));
        scrubBubble.show(1.3, 2.5, 2.8, 1.2 * rampUpDown(time, 17.2, 17.5, 20.4, 20.7));
        steamBubble.show(truckX + 1.2, 3.3, 0.4, 1.5 * rampUpDown(time, 24, 24.3, 26.6, 26.9) * (truckX < 6 ? 1 : 0));
      },
    };
  },
};
